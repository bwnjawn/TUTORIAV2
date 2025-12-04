const renderLanding = (req, res) => {
    res.render('pages/landing', { title: 'Tutor IA - Inicio' });
};

const renderLogin = (req, res) => {
    res.render('auth/login', { title: 'Iniciar Sesión - Tutor IA' });
};

const renderRegister = (req, res) => {
    res.render('auth/register', { title: 'Crear Cuenta - Tutor IA' });
};

// --- Dashboard con Nombre Real (Mejorado) ---
const renderDashboard = (req, res) => {
    const user = req.user || {}; 
    
    // Debug: Esto imprimirá en tu terminal los datos del usuario al entrar al dashboard
    console.log("Datos usuario activo:", { 
        email: user.email, 
        profile_name: user.first_name, 
        meta_name: user.user_metadata?.first_name 
    });

    let displayName = user.email;

    // Prioridad 1: Nombre desde la tabla 'profiles' (DB)
    if (user.first_name) {
        displayName = `${user.first_name} ${user.last_name_1 || ''}`.trim();
    } 
    // Prioridad 2: Nombre desde 'user_metadata' (Auth) - PLAN B
    else if (user.user_metadata && user.user_metadata.first_name) {
        displayName = `${user.user_metadata.first_name} ${user.user_metadata.last_name_1 || ''}`.trim();
    }

    res.render('dashboard/home', { 
        title: 'Mi Panel - Tutor IA',
        user: { 
            name: displayName, 
            role: user.role || 'student',
            credits: user.daily_ai_credits 
        } 
    });
};

const renderPlaceholder = (req, res) => {
    res.render('pages/landing', { title: 'Próximamente' }); 
};

module.exports = {
    renderLanding,
    renderLogin,
    renderRegister,
    renderDashboard,
    renderPlaceholder
};