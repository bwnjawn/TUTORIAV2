const supabase = require('../config/supabaseClient');

// Renderizar el formulario de creación
const renderCreateClass = (req, res) => {
    res.render('dashboard/classes/create', { 
        title: 'Nueva Clase - Tutor IA',
        user: req.user 
    });
};

// Procesar la creación de la clase (POST)
const createClass = async (req, res) => {
    const { title, subject, price, modality, description } = req.body;
    const userId = req.user.id;

    try {
        const { error } = await supabase
            .from('classes')
            .insert([
                {
                    tutor_id: userId,
                    title,
                    subject,
                    price,
                    modality,
                    description,
                    is_active: true
                }
            ]);

        if (error) throw error;

        // Éxito: Redirigir a "Mis Clases"
        res.redirect('/app/my-classes?alert=created');

    } catch (error) {
        console.error('Error creando clase:', error.message);
        res.render('dashboard/classes/create', {
            title: 'Nueva Clase - Tutor IA',
            user: req.user,
            error: 'Hubo un error al publicar tu clase.'
        });
    }
};

// Listar las clases del tutor (Vista "Mis Clases")
const renderMyClasses = async (req, res) => {
    const userId = req.user.id;

    try {
        const { data: classes, error } = await supabase
            .from('classes')
            .select('*')
            .eq('tutor_id', userId)
            .order('created_at', { ascending: false });

        if (error) throw error;

        res.render('dashboard/classes/index', { // Crearemos esta vista en el sig. paso
            title: 'Mis Clases - Tutor IA',
            user: req.user,
            classes: classes
        });

    } catch (error) {
        console.error('Error listando clases:', error);
        res.redirect('/app/dashboard');
    }
};

module.exports = {
    renderCreateClass,
    createClass,
    renderMyClasses
};