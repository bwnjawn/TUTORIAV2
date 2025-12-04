const renderLanding = (req, res) => {
    res.render('pages/landing', { title: 'Tutor IA - Inicio' });
};

// --- LOGIN MODIFICADO ---
const renderLogin = (req, res) => {
    let alertMessage = null;
    
    // Si la URL trae ?alert=registered, mostramos mensaje de éxito
    if (req.query.alert === 'registered') {
        alertMessage = 'Tu cuenta ha sido creada. Por favor inicia sesión.';
    }

    res.render('auth/login', { 
        title: 'Iniciar Sesión - Tutor IA',
        alert: alertMessage // Pasamos el mensaje a la vista
    });
};
// ------------------------

const renderRegister = (req, res) => {
    res.render('auth/register', { title: 'Crear Cuenta - Tutor IA' });
};

const renderDashboard = (req, res) => {
    const user = req.user || {}; 

    let displayName = user.email;
    if (user.first_name) {
        displayName = `${user.first_name} ${user.last_name_1 || ''}`.trim();
    } else if (user.user_metadata && user.user_metadata.first_name) {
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