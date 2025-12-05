require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const path = require('path');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

// Helper de autenticación (igual que en los otros controladores)
const getAuthenticatedClient = (req) => {
    const token = req.cookies.access_token;
    if (token) {
        return createClient(supabaseUrl, supabaseKey, {
            global: { headers: { Authorization: `Bearer ${token}` } }
        });
    }
    return createClient(supabaseUrl, supabaseKey);
};

// 1. Renderizar la vista de Perfil
const renderProfile = async (req, res) => {
    const userId = req.user.id;
    const supabase = getAuthenticatedClient(req);

    try {
        // Obtenemos los datos actualizados del perfil
        const { data: profile, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single();

        if (error) throw error;

        // Renderizamos la vista pasando el usuario completo
        res.render('dashboard/profile/index', {
            title: 'Mi Perfil - Tutor IA',
            user: profile
        });

    } catch (error) {
        console.error("Error cargando perfil:", error);
        res.redirect('/app/dashboard');
    }
};

// 2. Procesar Subida de Avatar
const updateAvatar = async (req, res) => {
    const userId = req.user.id;
    const file = req.file;
    const supabase = getAuthenticatedClient(req);

    try {
        if (!file) throw new Error("Por favor selecciona una imagen.");

        // Validar tamaño (Opcional, multer ya lo hace pero es doble seguridad)
        if (file.size > 2 * 1024 * 1024) throw new Error("La imagen no debe superar los 2MB.");

        // Nombre de archivo único: avatar_ID_TIMESTAMP.ext
        const fileExt = path.extname(file.originalname);
        const fileName = `avatar_${userId}_${Date.now()}${fileExt}`;

        // A. Subir imagen al Bucket 'avatars'
        const { error: storageError } = await supabase
            .storage
            .from('avatars')
            .upload(fileName, file.buffer, {
                contentType: file.mimetype,
                upsert: true // Sobreescribir si existe nombre igual
            });

        if (storageError) throw new Error(`Error subiendo imagen: ${storageError.message}`);

        // B. Obtener URL Pública para mostrarla
        const { data: { publicUrl } } = supabase
            .storage
            .from('avatars')
            .getPublicUrl(fileName);

        // C. Guardar URL en la tabla 'profiles'
        const { error: dbError } = await supabase
            .from('profiles')
            .update({ avatar_url: publicUrl })
            .eq('id', userId);

        if (dbError) throw dbError;

        // Redirigir con éxito
        res.redirect('/app/profile?alert=avatar_updated');

    } catch (error) {
        console.error("Error actualizando avatar:", error.message);
        res.redirect(`/app/profile?error=${encodeURIComponent(error.message)}`);
    }
};

module.exports = {
    renderProfile,
    updateAvatar
};