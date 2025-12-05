const supabase = require('../config/supabaseClient');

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
            .select(`
                joined_at,
                groups:group_id (
                    id,
                    name,
                    description,
                    short_id,
                    created_at,
                    owner_id
                )
            `)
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
        console.error("Error cargando grupos:", error);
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
            .insert([{
                owner_id: userId,
                name,
                description,
                short_id: shortId
            }])
            .select()
            .single();

        if (groupError) throw groupError;

        await supabase.from('group_members').insert([{ group_id: group.id, user_id: userId }]);

        res.redirect(`/app/groups/${group.id}`);
    } catch (error) {
        console.error("Error creando grupo:", error);
        res.redirect('/app/groups?error=create_failed');
    }
};

// 3. Unirse a Grupo (POR ID O NOMBRE) - MEJORADO
const joinGroup = async (req, res) => {
    const { search_term } = req.body; // Cambiamos nombre del input a algo más genérico
    const userId = req.user.id;
    const term = search_term.trim();

    try {
        // Lógica de búsqueda flexible:
        // Intentamos buscar por ID corto (exacto) O por nombre (exacto, ignorando mayúsculas/minúsculas)
        const { data: groups, error: searchError } = await supabase
            .from('groups')
            .select('id')
            .or(`short_id.eq.${term.toUpperCase()},name.ilike.${term}`)
            .limit(1); // Tomamos el primero que encuentre

        // Si no encuentra nada o hay error
        if (searchError || !groups || groups.length === 0) {
            return res.redirect('/app/groups?error=not_found');
        }

        const group = groups[0];

        // Verificar si ya es miembro
        const { data: member } = await supabase
            .from('group_members')
            .select('id')
            .eq('group_id', group.id)
            .eq('user_id', userId)
            .single();

        if (!member) {
            // Si no es miembro, lo unimos
            const { error: joinError } = await supabase.from('group_members').insert([{ group_id: group.id, user_id: userId }]);
            if (joinError) throw joinError;
        }

        res.redirect(`/app/groups/${group.id}`);

    } catch (error) {
        console.error("Error uniéndose:", error);
        res.redirect('/app/groups?error=join_failed');
    }
};

// 4. Ver Chat
const renderGroupChat = async (req, res) => {
    const { id } = req.params;
    
    try {
        const { data: group } = await supabase.from('groups').select('*').eq('id', id).single();
        
        if (!group) return res.redirect('/app/groups');

        const { data: messages } = await supabase
            .from('group_messages')
            .select(`*, profiles:user_id(first_name, avatar_url)`)
            .eq('group_id', id)
            .order('created_at', { ascending: true });

        res.render('dashboard/groups/chat', {
            title: group.name,
            user: req.user,
            group,
            messages: messages || []
        });
    } catch (error) {
        console.error(error);
        res.redirect('/app/groups');
    }
};

// 5. Enviar Mensaje
const postMessage = async (req, res) => {
    const { id } = req.params;
    const { content } = req.body;
    
    try {
        const { error } = await supabase.from('group_messages').insert([{
            group_id: id,
            user_id: req.user.id,
            content
        }]);
        
        if (error) {
            console.error("Error Supabase Insert:", error); // Debug en consola si falla
        }

        res.redirect(`/app/groups/${id}`);
    } catch (error) {
        console.error("Catch Error:", error);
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