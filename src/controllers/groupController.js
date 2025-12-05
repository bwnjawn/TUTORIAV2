const supabase = require('../config/supabaseClient');
const { getAIResponse } = require('../utils/geminiService');

// Helper para ID corto
function generateShortId() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '#G-';
    for (let i = 0; i < 4; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

// 1. Renderizar la lista de grupos
const renderGroups = async (req, res) => {
    const userId = req.user.id;
    try {
        const { data: memberships, error } = await supabase
            .from('group_members')
            .select(`joined_at, groups:group_id (id, name, description, short_id, created_at, owner_id)`)
            .eq('user_id', userId)
            .order('joined_at', { ascending: false });

        if (error) throw error;
        const myGroups = memberships ? memberships.map(m => m.groups) : [];

        res.render('dashboard/groups/index', {
            title: 'Mis Grupos de Estudio',
            user: req.user,
            groups: myGroups
        });
    } catch (error) {
        console.error("❌ Error cargando grupos:", error.message);
        res.render('dashboard/home', { 
            title: 'Mi Panel', 
            user: req.user, 
            error: 'No se pudieron cargar los grupos.' 
        });
    }
};

// 2. Crear Grupo
const createGroup = async (req, res) => {
    const { name, description } = req.body;
    const userId = req.user.id;
    const shortId = generateShortId();

    try {
        const { data: group, error: groupError } = await supabase
            .from('groups')
            .insert([{ owner_id: userId, name, description, short_id: shortId }])
            .select()
            .single();

        if (groupError) throw groupError;
        await supabase.from('group_members').insert([{ group_id: group.id, user_id: userId }]);
        res.redirect(`/app/groups/${group.id}`);
    } catch (error) {
        console.error("❌ Error creando grupo:", error.message);
        res.redirect('/app/groups?error=create_failed');
    }
};

// 3. Unirse a Grupo
const joinGroup = async (req, res) => {
    const { search_term } = req.body;
    const userId = req.user.id;
    const term = search_term.trim();

    try {
        const { data: groups, error: searchError } = await supabase
            .from('groups')
            .select('id')
            .or(`short_id.eq.${term.toUpperCase()},name.ilike.${term}`)
            .limit(1);

        if (searchError || !groups || groups.length === 0) {
            return res.redirect('/app/groups?error=not_found');
        }
        const group = groups[0];
        const { data: member } = await supabase
            .from('group_members')
            .select('id')
            .eq('group_id', group.id)
            .eq('user_id', userId)
            .single();

        if (!member) {
            const { error: joinError } = await supabase.from('group_members').insert([{ group_id: group.id, user_id: userId }]);
            if (joinError) throw joinError;
        }
        res.redirect(`/app/groups/${group.id}`);
    } catch (error) {
        console.error("❌ Error uniéndose:", error.message);
        res.redirect('/app/groups?error=join_failed');
    }
};

// 4. Ver Chat
const renderGroupChat = async (req, res) => {
    const { id } = req.params;
    try {
        const { data: group } = await supabase.from('groups').select('*').eq('id', id).single();
        if (!group) return res.redirect('/app/groups');

        const { data: messages, error } = await supabase
            .from('group_messages')
            .select(`*, profiles:user_id(first_name, avatar_url)`)
            .eq('group_id', id)
            .order('created_at', { ascending: true });
        
        if (error) console.error("⚠️ Error cargando mensajes:", error.message);

        res.render('dashboard/groups/chat', {
            title: group.name,
            user: req.user,
            group,
            messages: messages || []
        });
    } catch (error) {
        console.error("❌ Error renderGroupChat:", error.message);
        res.redirect('/app/groups');
    }
};

// 5. Enviar Mensaje (CON FORMATO ATRACTIVO)
const postMessage = async (req, res) => {
    const { id } = req.params; // group_id
    const { content } = req.body;
    const userId = req.user.id;
    
    try {
        // A. Guardar mensaje del usuario
        const { error: userMsgError } = await supabase.from('group_messages').insert([{
            group_id: id,
            user_id: userId,
            content: content,
            is_ai_response: false
        }]);

        if (userMsgError) throw userMsgError;

        // B. Detectar Bot
        if (content.toLowerCase().startsWith('/bot')) {
            console.log("🤖 Comando /bot detectado.");
            
            const { data: profile } = await supabase.from('profiles').select('daily_ai_credits, is_premium').eq('id', userId).single();

            if (profile && (profile.is_premium || profile.daily_ai_credits > 0)) {
                const prompt = content.replace(/^\/bot\s*/i, '');
                
                // Historial para contexto
                const { data: recentMsgs } = await supabase
                    .from('group_messages')
                    .select(`content, is_ai_response, profiles(first_name)`)
                    .eq('group_id', id)
                    .order('created_at', { ascending: false })
                    .limit(10);

                // --- INYECCIÓN DE SISTEMA PARA FORMATO ---
                const systemInstruction = {
                    role: 'user',
                    content: `[INSTRUCCIÓN DE SISTEMA]: Eres Tutor IA, un asistente académico amigable dentro de un grupo de estudio. 
                    Tu objetivo es ser claro y visualmente atractivo.
                    REGLAS DE FORMATO OBLIGATORIAS:
                    1. Usa SIEMPRE títulos Markdown (### Título) para dividir temas.
                    2. Usa negritas (**texto**) para conceptos clave.
                    3. Usa listas (- item) para pasos o enumeraciones.
                    4. Usa emojis 📚🚀💡 para hacerlo amigable.
                    5. Sé conciso pero didáctico. No des bloques gigantes de texto plano.`
                };

                const history = (recentMsgs || []).reverse().map(msg => ({
                    role: msg.is_ai_response ? 'model' : 'user',
                    content: msg.is_ai_response ? msg.content : `${msg.profiles?.first_name || 'Alguien'}: ${msg.content}`
                }));

                // Ponemos la instrucción al inicio del historial falso
                history.unshift(systemInstruction);

                console.log("🧠 Enviando a Gemini con instrucciones de formato...");
                const aiResponseText = await getAIResponse(history, prompt);

                // Insertar respuesta (con auto-repair)
                const { error: aiInsertError } = await supabase.from('group_messages').insert([{
                    group_id: id,
                    user_id: null,
                    content: aiResponseText,
                    is_ai_response: true
                }]);

                if (aiInsertError && aiInsertError.code === '42501') {
                    await supabase.from('group_messages').insert([{
                        group_id: id,
                        user_id: userId,
                        content: aiResponseText,
                        is_ai_response: true
                    }]);
                }

                if (!profile.is_premium) {
                    await supabase.rpc('decrement_ai_credits', { user_id_param: userId });
                }
            }
        }

        res.redirect(`/app/groups/${id}`);

    } catch (error) {
        console.error("❌ Error en postMessage:", error);
        res.redirect(`/app/groups/${id}`);
    }
};

module.exports = {
    renderGroups,
    createGroup,
    joinGroup,
    renderGroupChat,
    postMessage
};