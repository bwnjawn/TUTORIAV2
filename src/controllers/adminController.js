const supabase = require('../config/supabaseClient');

// Ver lista de solicitudes
const renderRequests = async (req, res) => {
    try {
        // Traemos las solicitudes y los datos del perfil asociado (JOIN)
        const { data: requests, error } = await supabase
            .from('tutor_requests')
            .select(`
                *,
                profiles:user_id (first_name, last_name_1, email)
            `)
            .eq('status', 'pending') // Solo las pendientes
            .order('created_at', { ascending: false });

        if (error) throw error;

        res.render('admin/requests', {
            title: 'Solicitudes de Tutores - Admin',
            user: req.user,
            requests: requests
        });

    } catch (error) {
        console.error("Error cargando solicitudes:", error);
        res.redirect('/app/dashboard');
    }
};

// Aprobar Solicitud
const approveRequest = async (req, res) => {
    const { id } = req.params;

    try {
        // Llamamos a la función SQL (RPC) que creamos
        const { error } = await supabase.rpc('approve_tutor_request', {
            request_id: id
        });

        if (error) throw error;

        res.redirect('/admin/requests?alert=approved');

    } catch (error) {
        console.error("Error aprobando:", error);
        res.redirect('/admin/requests?error=failed');
    }
};

// Rechazar Solicitud
const rejectRequest = async (req, res) => {
    const { id } = req.params;

    try {
        // Solo cambiamos el estado a 'rejected'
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

module.exports = {
    renderRequests,
    approveRequest,
    rejectRequest
};