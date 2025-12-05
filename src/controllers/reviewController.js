require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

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

// Guardar una nueva reseña
const createReview = async (req, res) => {
    const { tutor_id, rating, comment } = req.body;
    const studentId = req.user.id;
    const supabase = getAuthenticatedClient(req);

    try {
        // Validar que no se califique a sí mismo
        if (tutor_id === studentId) {
            throw new Error("No puedes calificarte a ti mismo.");
        }

        const { error } = await supabase
            .from('reviews')
            .insert([{
                tutor_id: tutor_id,
                student_id: studentId,
                rating: parseInt(rating),
                comment: comment
            }]);

        if (error) {
            if (error.code === '23505') { // Código de duplicado
                throw new Error("Ya has calificado a este tutor.");
            }
            throw error;
        }

        // Redirigir de vuelta al perfil del tutor o marketplace
        // Asumimos que venimos de una página de perfil público (que crearemos/usaremos)
        res.redirect(`/marketplace?alert=review_success`);

    } catch (error) {
        console.error("Error creando reseña:", error);
        res.redirect(`/marketplace?error=${encodeURIComponent(error.message)}`);
    }
};

module.exports = {
    createReview
};