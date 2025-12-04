const supabase = require('../config/supabaseClient');

const renderMarketplace = async (req, res) => {
    // Obtenemos los parámetros de búsqueda de la URL
    // 'subject' ahora puede venir del input de texto principal (búsqueda general)
    // 'modality' viene del select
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
                    role
                )
            `)
            .eq('is_active', true) // Solo clases activas
            .order('created_at', { ascending: false });

        // --- LÓGICA DE FILTRADO MEJORADA ---
        
        // Si el usuario escribió algo en el buscador principal (que en tu vista se llama 'subject')
        if (subject) {
            // Buscamos coincidencias en el Título O en la Materia
            // Usamos 'or' para que busque en ambos campos
            // Sintaxis: columna.operador.valor,columna.operador.valor
            query = query.or(`title.ilike.%${subject}%,subject.ilike.%${subject}%`);
        }

        // Filtro por modalidad (si se seleccionó alguna)
        if (modality) {
            query = query.eq('modality', modality);
        }

        const { data: classes, error } = await query;

        if (error) throw error;

        res.render('pages/marketplace', {
            title: 'Marketplace - Encuentra tu Tutor',
            user: req.user, 
            classes: classes,
            // Pasamos los filtros de vuelta a la vista para mantenerlos en los inputs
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