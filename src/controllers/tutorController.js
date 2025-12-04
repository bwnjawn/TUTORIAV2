const supabase = require('../config/supabaseClient');

// Renderizar formulario
const renderBeTutor = (req, res) => {
    res.render('dashboard/be-tutor', { 
        title: 'Ser Tutor - Tutor IA',
        user: req.user 
    });
};

// Procesar formulario
const applyForTutor = async (req, res) => {
    // 1. Recibimos el nuevo campo 'area' del formulario
    const { area, specialty, bio, evidence_url } = req.body;
    const userId = req.user.id; 

    try {
        // Verificar si ya tiene una solicitud pendiente
        const { data: existingRequest } = await supabase
            .from('tutor_requests')
            .select('*')
            .eq('user_id', userId)
            .eq('status', 'pending')
            .single();

        if (existingRequest) {
            return res.render('dashboard/be-tutor', {
                title: 'Ser Tutor - Tutor IA',
                user: req.user,
                error: 'Ya tienes una solicitud pendiente de revisión.'
            });
        }

        // 2. Insertamos los datos limpiamente en sus columnas correspondientes
        const { error } = await supabase
            .from('tutor_requests')
            .insert([
                {
                    user_id: userId,
                    area: area,           // Guardamos el área en su nueva columna
                    specialty: specialty, // Guardamos el título específico
                    bio: bio,
                    evidence_url: evidence_url || null,
                    status: 'pending'
                }
            ]);

        if (error) throw error;

        // Éxito
        res.render('dashboard/be-tutor', {
            title: 'Ser Tutor - Tutor IA',
            user: req.user,
            success: true
        });

    } catch (error) {
        console.error('Error aplicando a tutor:', error.message);
        res.render('dashboard/be-tutor', {
            title: 'Ser Tutor - Tutor IA',
            user: req.user,
            error: 'Hubo un problema al enviar tu solicitud. Intenta nuevamente.'
        });
    }
};

module.exports = {
    renderBeTutor,
    applyForTutor
};