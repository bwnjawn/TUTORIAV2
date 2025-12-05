const { createClient } = require('@supabase/supabase-js');
const { getAIResponse } = require('../utils/geminiService');
require('dotenv').config();

// --- HELPER DE AUTENTICACIÓN ---
const getAuthClient = (req) => {
    const token = req.cookies.access_token;
    const options = token ? { 
        global: { headers: { Authorization: `Bearer ${token}` } } 
    } : {};
    return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY, options);
};

// --- LÓGICA DE RECARGA DIARIA (LAZY RESET) ---
const checkAndResetCredits = async (supabase, userId, profile) => {
    // Si es premium, no nos importa recargar
    if (profile.is_premium) return profile;

    const lastReset = new Date(profile.last_reset_at);
    const now = new Date();

    // Verificamos si ya pasó al menos un día calendario (es decir, hoy es un día distinto al del último reset)
    const isNewDay = lastReset.getDate() !== now.getDate() || 
                     lastReset.getMonth() !== now.getMonth() || 
                     lastReset.getFullYear() !== now.getFullYear();

    if (isNewDay) {
        console.log(`🔄 Recargando créditos diarios para usuario ${userId}...`);
        
        // Recargamos a 5 créditos y actualizamos la fecha
        const { data: updatedProfile, error } = await supabase
            .from('profiles')
            .update({ 
                daily_ai_credits: 5, 
                last_reset_at: now.toISOString() 
            })
            .eq('id', userId)
            .select('daily_ai_credits, is_premium, first_name, last_reset_at')
            .single();
        
        if (!error && updatedProfile) {
            return updatedProfile; // Retornamos el perfil actualizado
        }
    }
    
    return profile; // Retornamos el perfil original si no hubo cambios
};


// 1. Renderizar la vista del Chat
const renderAIChat = async (req, res) => {
    const userId = req.user.id;
    const supabase = getAuthClient(req);

    try {
        // A. Obtener perfil
        let { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('daily_ai_credits, is_premium, first_name, last_reset_at')
            .eq('id', userId)
            .single();
        
        if (profileError) throw new Error(`Perfil: ${profileError.message}`);

        // B. VERIFICAR Y RECARGAR CRÉDITOS SI ES NECESARIO
        profile = await checkAndResetCredits(supabase, userId, profile);

        // C. Obtener historial
        const { data: history, error: historyError } = await supabase
            .from('ai_chat_history')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: true });

        if (historyError) throw new Error(`Historial: ${historyError.message}`);

        res.render('dashboard/ai/chat', {
            title: 'Tutor IA Personal',
            user: { ...req.user, ...profile },
            messages: history || []
        });

    } catch (error) {
        console.error("Error renderAIChat:", error);
        res.status(500).send(`Error cargando chat: ${error.message}`);
    }
};

// 2. Procesar y Enviar Mensaje
const sendMessage = async (req, res) => {
    const { message } = req.body;
    const userId = req.user.id;
    const supabase = getAuthClient(req);

    try {
        // A. Obtener perfil para validar
        let { data: profile } = await supabase
            .from('profiles')
            .select('daily_ai_credits, is_premium, last_reset_at')
            .eq('id', userId)
            .single();

        // B. VERIFICAR RECARGA ANTES DE GASTAR
        profile = await checkAndResetCredits(supabase, userId, profile);

        // C. Verificar si tiene saldo (después de la posible recarga)
        if (!profile.is_premium && profile.daily_ai_credits <= 0) {
            return res.redirect('/tutor-ai?error=no_credits');
        }

        // D. Guardar mensaje del usuario
        const { error: userMsgError } = await supabase.from('ai_chat_history').insert([{
            user_id: userId,
            role: 'user',
            content: message
        }]);
        if (userMsgError) throw new Error(`Error guardando tu mensaje: ${userMsgError.message}`);

        // E. Contexto para la IA
        const { data: recentHistory } = await supabase
            .from('ai_chat_history')
            .select('role, content')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(10);
        
        const context = recentHistory ? recentHistory.reverse() : [];

        // F. Llamada a Gemini
        const aiResponseText = await getAIResponse(context, message);

        // G. Guardar respuesta IA
        const { error: aiMsgError } = await supabase.from('ai_chat_history').insert([{
            user_id: userId,
            role: 'model',
            content: aiResponseText
        }]);
        if (aiMsgError) throw new Error(`Error guardando respuesta IA: ${aiMsgError.message}`);

        // H. Descontar crédito
        if (!profile.is_premium) {
            // Usamos RPC o Update manual
            const { error: rpcError } = await supabase.rpc('decrement_ai_credits', { user_id_param: userId });
            if (rpcError) {
                await supabase
                    .from('profiles')
                    .update({ daily_ai_credits: Math.max(0, profile.daily_ai_credits - 1) })
                    .eq('id', userId);
            }
        }

        res.redirect('/tutor-ai');

    } catch (error) {
        console.error("Error sendMessage:", error);
        res.status(500).send(`<h1>Error</h1><pre>${error.message}</pre><button onclick="window.history.back()">Volver</button>`);
    }
};

// 3. Borrar Historial
const clearHistory = async (req, res) => {
    const supabase = getAuthClient(req);
    await supabase.from('ai_chat_history').delete().eq('user_id', req.user.id);
    res.redirect('/tutor-ai');
};

module.exports = {
    renderAIChat,
    sendMessage,
    clearHistory
};