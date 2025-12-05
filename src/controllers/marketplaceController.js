const supabase = require('../config/supabaseClient');

const renderMarketplace = async (req, res) => {
    const { subject, modality } = req.query; 

    try {
        // Construimos la consulta base
        let query = supabase
            .from('classes')
            .select(`
                *,
                profiles:tutor_id (
                    first_name,
                    last_name_1,
                    email,
                    avatar_url,
                    role,
                    average_rating,   
                    reviews_count     
                )
            `)
            .eq('is_active', true)
            .order('created_at', { ascending: false });

        // Filtros
        if (subject) {
            query = query.or(`title.ilike.%${subject}%,subject.ilike.%${subject}%`);
        }

        if (modality) {
            query = query.eq('modality', modality);
        }

        const { data: classes, error } = await query;

        if (error) throw error;

        res.render('pages/marketplace', {
            title: 'Marketplace - Encuentra tu Tutor',
            user: req.user, 
            classes: classes,
            filters: { subject, modality }
        });

    } catch (error) {
        console.error('Error cargando marketplace:', error);
        res.render('pages/marketplace', {
            title: 'Marketplace',
            user: req.user,
            classes: [],
            error: 'No pudimos cargar las clases en este momento.'
        });
    }
};

module.exports = {
    renderMarketplace
};