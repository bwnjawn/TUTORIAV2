require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

// Helper para mantener la sesión del admin en las peticiones a Supabase
const getAuthenticatedClient = (req) => {
    const token = req.cookies.access_token;
    if (token) {
        return createClient(supabaseUrl, supabaseKey, {
            global: { headers: { Authorization: `Bearer ${token}` } }
        });
    }
    return createClient(supabaseUrl, supabaseKey);
};

// --- SOLICITUDES DE TUTORES (Existente) ---
const renderRequests = async (req, res) => {
    const supabase = getAuthenticatedClient(req);
    try {
        const { data: requests, error } = await supabase
            .from('tutor_requests')
            .select(`*, profiles:user_id (first_name, last_name_1, email)`)
            .eq('status', 'pending')
            .order('created_at', { ascending: false });

        if (error) throw error;

        res.render('admin/requests', {
            title: 'Solicitudes de Tutores',
            user: req.user,
            requests: requests || []
        });
    } catch (error) {
        console.error("Error cargando solicitudes:", error);
        res.redirect('/app/dashboard');
    }
};

const approveRequest = async (req, res) => {
    const { id } = req.params;
    const supabase = getAuthenticatedClient(req);
    try {
        const { error } = await supabase.rpc('approve_tutor_request', { request_id: id });
        if (error) throw error;
        res.redirect('/admin/requests?alert=approved');
    } catch (error) {
        console.error("Error aprobando:", error);
        res.redirect('/admin/requests?error=failed');
    }
};

const rejectRequest = async (req, res) => {
    const { id } = req.params;
    const supabase = getAuthenticatedClient(req);
    try {
        const { error } = await supabase
            .from('tutor_requests')
            .update({ status: 'rejected' })
            .eq('id', id);
        if (error) throw error;
        res.redirect('/admin/requests?alert=rejected');
    } catch (error) {
        console.error("Error rechazando:", error);
        res.redirect('/admin/requests?error=failed');
    }
};

// --- NUEVO: REPORTES DE CONTENIDO ---

// 1. Ver Reportes
const renderReports = async (req, res) => {
    const supabase = getAuthenticatedClient(req);
    try {
        // Traemos el reporte, quién reportó y los datos del material reportado
        const { data: reports, error } = await supabase
            .from('content_reports')
            .select(`
                *,
                reporter:reporter_id (first_name, last_name_1, email),
                material:material_id (id, title, url, file_path, uploader_id)
            `)
            .eq('status', 'pending')
            .order('created_at', { ascending: false });

        if (error) throw error;

        res.render('admin/reports', {
            title: 'Moderación de Contenido',
            user: req.user,
            reports: reports || []
        });

    } catch (error) {
        console.error("Error cargando reportes:", error.message);
        res.redirect('/app/dashboard');
    }
};

// 2. Descartar Reporte (El contenido es seguro)
const dismissReport = async (req, res) => {
    const { id } = req.params; // ID del reporte
    const supabase = getAuthenticatedClient(req);

    try {
        const { error } = await supabase
            .from('content_reports')
            .update({ status: 'dismissed' })
            .eq('id', id);

        if (error) throw error;
        res.redirect('/admin/reports?alert=dismissed');

    } catch (error) {
        console.error("Error descartando reporte:", error);
        res.redirect('/admin/reports?error=failed');
    }
};

// 3. Eliminar Contenido (El reporte era válido)
const deleteReportedContent = async (req, res) => {
    const { id } = req.params; // ID del reporte
    const supabase = getAuthenticatedClient(req);

    try {
        // Primero obtenemos el reporte para saber qué material borrar
        const { data: report } = await supabase
            .from('content_reports')
            .select('material_id, material:material_id(file_path)')
            .eq('id', id)
            .single();

        if (report && report.material) {
            // A. Borrar archivo del Storage
            if (report.material.file_path) {
                await supabase.storage.from('materials').remove([report.material.file_path]);
            }

            // B. Borrar registro de la Base de Datos (Material)
            // Al borrar el material, el reporte se borra en cascada si configuramos ON DELETE CASCADE,
            // pero por seguridad marcamos el reporte como 'resolved' antes o dejamos que la FK actúe.
            // Vamos a borrar el material directamente.
            const { error: deleteError } = await supabase
                .from('study_materials')
                .delete()
                .eq('id', report.material_id);
            
            if (deleteError) throw deleteError;
            
            // C. Actualizamos el estado del reporte (si no se borró por cascada)
            // Nota: Si usaste el SQL anterior con ON DELETE CASCADE, esto no es necesario, 
            // pero no hace daño intentar actualizar por si acaso.
             await supabase
                .from('content_reports')
                .update({ status: 'resolved' })
                .eq('id', id);
        }

        res.redirect('/admin/reports?alert=deleted');

    } catch (error) {
        console.error("Error borrando contenido reportado:", error);
        res.redirect('/admin/reports?error=failed');
    }
};

module.exports = {
    renderRequests,
    approveRequest,
    rejectRequest,
    renderReports,
    dismissReport,
    deleteReportedContent
};