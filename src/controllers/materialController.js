require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const path = require('path');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

const getAuthenticatedClient = (req) => {
    const token = req.cookies.access_token;
    if (token) {
        return createClient(supabaseUrl, supabaseKey, {
            global: { headers: { Authorization: `Bearer ${token}` } }
        });
    }
    return createClient(supabaseUrl, supabaseKey);
};

const getDisplayUser = (reqUser) => {
    if (!reqUser) return null;
    let displayName = reqUser.email;
    if (reqUser.first_name) {
        displayName = `${reqUser.first_name} ${reqUser.last_name_1 || ''}`.trim();
    } else if (reqUser.user_metadata && reqUser.user_metadata.first_name) {
        displayName = `${reqUser.user_metadata.first_name} ${reqUser.user_metadata.last_name_1 || ''}`.trim();
    }
    return { ...reqUser, name: displayName, role: reqUser.role || 'student' };
};

// --- CONTROLADORES EXISTENTES ---

const renderMaterials = async (req, res) => {
    const { category, search } = req.query;
    const supabase = getAuthenticatedClient(req);
    
    try {
        let query = supabase
            .from('study_materials')
            .select(`*, profiles:uploader_id (first_name, last_name_1, avatar_url)`)
            .eq('status', 'safe')
            .order('created_at', { ascending: false });

        if (category) query = query.eq('category', category);
        if (search) query = query.ilike('title', `%${search}%`);

        const { data: rawMaterials, error } = await query;
        if (error) throw error;

        const materials = (rawMaterials || []).map(m => ({
            ...m,
            url: m.url || m.file_url
        }));

        res.render('dashboard/materials/index', {
            title: 'Repositorio de Apuntes - Tutor IA',
            user: getDisplayUser(req.user),
            materials: materials,
            filters: { category, search }
        });

    } catch (error) {
        console.error("Error cargando materiales:", error);
        res.redirect('/app/dashboard');
    }
};

const uploadMaterial = async (req, res) => {
    const { title, category } = req.body;
    const userId = req.user.id;
    const file = req.file;
    const supabase = getAuthenticatedClient(req);

    try {
        if (!file) throw new Error("Debes seleccionar un archivo.");

        const fileExt = path.extname(file.originalname);
        const cleanTitle = title.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 20);
        const fileName = `${userId}/${Date.now()}_${cleanTitle}${fileExt}`;

        const { error: storageError } = await supabase.storage
            .from('materials').upload(fileName, file.buffer, { contentType: file.mimetype, upsert: false });

        if (storageError) throw new Error(`Error Storage: ${storageError.message}`);

        const { data: { publicUrl } } = supabase.storage.from('materials').getPublicUrl(fileName);

        const { error: dbError } = await supabase.from('study_materials').insert([{
            uploader_id: userId, title, category, file_path: fileName, status: 'safe', file_url: publicUrl
        }]);

        if (dbError) {
            await supabase.storage.from('materials').remove([fileName]);
            throw new Error(dbError.message);
        }

        res.redirect('/app/materials?alert=success');
    } catch (error) {
        console.error("Error subida:", error.message);
        res.redirect(`/app/materials?error=${encodeURIComponent(error.message)}`);
    }
};

// --- NUEVAS FUNCIONES ---

// 3. Borrar Material
const deleteMaterial = async (req, res) => {
    const { id } = req.params;
    const supabase = getAuthenticatedClient(req);

    try {
        // 1. Obtener info del archivo para saber su path en Storage
        const { data: file, error: fetchError } = await supabase
            .from('study_materials')
            .select('file_path, uploader_id')
            .eq('id', id)
            .single();

        if (fetchError || !file) throw new Error("Archivo no encontrado o acceso denegado.");

        // Validacion doble (aunque RLS protege, es bueno verificar en logica)
        if (file.uploader_id !== req.user.id) throw new Error("No tienes permiso para borrar este archivo.");

        // 2. Borrar de Storage
        if (file.file_path) {
            await supabase.storage.from('materials').remove([file.file_path]);
        }

        // 3. Borrar de Base de Datos
        const { error: deleteError } = await supabase
            .from('study_materials')
            .delete()
            .eq('id', id);

        if (deleteError) throw deleteError;

        res.redirect('/app/materials?alert=deleted');

    } catch (error) {
        console.error("Error borrando:", error.message);
        res.redirect(`/app/materials?error=${encodeURIComponent(error.message)}`);
    }
};

// 4. Reportar Material
const reportMaterial = async (req, res) => {
    const { id } = req.params; // ID del material
    const { reason } = req.body;
    const userId = req.user.id;
    const supabase = getAuthenticatedClient(req);

    try {
        const { error } = await supabase
            .from('content_reports')
            .insert([{
                reporter_id: userId,
                material_id: id,
                reason: reason
            }]);

        if (error) throw error;

        res.redirect('/app/materials?alert=reported');

    } catch (error) {
        console.error("Error reportando:", error.message);
        res.redirect(`/app/materials?error=${encodeURIComponent("Error al enviar reporte")}`);
    }
};

module.exports = {
    renderMaterials,
    uploadMaterial,
    deleteMaterial,
    reportMaterial
};