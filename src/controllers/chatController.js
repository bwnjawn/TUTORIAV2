require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const globalSupabase = require('../config/supabaseClient'); 

const getAuthenticatedClient = (req) => {
    const token = req.cookies.access_token;
    if (!token) return globalSupabase;
    return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY, {
        global: { headers: { Authorization: `Bearer ${token}` } }
    });
};

// --- NUEVA FUNCIÓN: BANDEJA DE ENTRADA ---
const renderInbox = async (req, res) => {
    const myId = req.user.id;
    const supabase = getAuthenticatedClient(req);

    try {
        // Traemos las conversaciones donde participo
        const { data: conversations, error } = await supabase
            .from('conversations')
            .select(`
                id,
                updated_at,
                profile1:user_1 (id, first_name, last_name_1, avatar_url),
                profile2:user_2 (id, first_name, last_name_1, avatar_url)
            `)
            .or(`user_1.eq.${myId},user_2.eq.${myId}`)
            .order('updated_at', { ascending: false });

        if (error) throw error;

        // Procesamos para saber quién es "el otro" en cada charla
        const chats = conversations.map(c => {
            const other = c.profile1.id === myId ? c.profile2 : c.profile1;
            return {
                id: c.id,
                otherUser: other,
                lastDate: new Date(c.updated_at).toLocaleDateString()
            };
        });

        res.render('dashboard/chat/inbox', {
            title: 'Mis Mensajes - Tutor IA',
            user: req.user,
            chats: chats
        });

    } catch (error) {
        console.error('Error cargando inbox:', error);
        res.redirect('/app/dashboard');
    }
};

const startConversation = async (req, res) => {
    const myId = req.user.id;
    const targetUserId = req.params.targetUserId;

    if (myId === targetUserId) return res.redirect('/marketplace?error=self_chat');

    const supabase = getAuthenticatedClient(req);

    try {
        const { data: existingChat } = await supabase
            .from('conversations')
            .select('id')
            .or(`and(user_1.eq.${myId},user_2.eq.${targetUserId}),and(user_1.eq.${targetUserId},user_2.eq.${myId})`)
            .single();

        if (existingChat) return res.redirect(`/app/chat/${existingChat.id}`);

        const { data: newChat, error } = await supabase
            .from('conversations')
            .insert([{ user_1: myId, user_2: targetUserId }])
            .select()
            .single();

        if (error) throw error;
        res.redirect(`/app/chat/${newChat.id}`);

    } catch (error) {
        console.error('Error iniciando chat:', error.message);
        res.redirect('/marketplace');
    }
};

const renderChat = async (req, res) => {
    const chatId = req.params.chatId;
    const myId = req.user.id;
    const supabase = getAuthenticatedClient(req);

    try {
        const { data: conversation, error: convError } = await supabase
            .from('conversations')
            .select(`*, profile1:user_1 (id, first_name, last_name_1, avatar_url), profile2:user_2 (id, first_name, last_name_1, avatar_url)`)
            .eq('id', chatId)
            .single();

        if (convError || !conversation) throw new Error('Chat no encontrado');

        const otherUser = conversation.user_1 === myId ? conversation.profile2 : conversation.profile1;

        const { data: messages } = await supabase
            .from('messages')
            .select('*')
            .eq('conversation_id', chatId)
            .order('created_at', { ascending: true });

        res.render('dashboard/chat/chat-room', {
            title: `Chat con ${otherUser.first_name}`,
            user: req.user,
            chatId: chatId,
            otherUser: otherUser,
            messages: messages || []
        });

    } catch (error) {
        console.error('Error cargando chat:', error.message);
        res.redirect('/app/chat'); // Redirige al Inbox si falla
    }
};

const sendMessage = async (req, res) => {
    const { chatId } = req.params;
    const { content } = req.body;
    const myId = req.user.id;
    const supabase = getAuthenticatedClient(req);

    try {
        if (!content || content.trim() === '') return res.redirect(`/app/chat/${chatId}`);

        const { error } = await supabase
            .from('messages')
            .insert([{ conversation_id: chatId, sender_id: myId, content: content }]);

        if (error) throw error;
        
        // Actualizamos la fecha de la conversación para que suba en el inbox
        await supabase.from('conversations').update({ updated_at: new Date() }).eq('id', chatId);

        res.redirect(`/app/chat/${chatId}`);

    } catch (error) {
        console.error('Error enviando mensaje:', error.message);
        res.redirect(`/app/chat/${chatId}?error=send_failed`);
    }
};

module.exports = {
    renderInbox, // <--- EXPORTAR NUEVA FUNCIÓN
    startConversation,
    renderChat,
    sendMessage
};