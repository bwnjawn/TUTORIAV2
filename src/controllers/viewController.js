const renderLanding = (req, res) => {
    res.render('pages/landing', { title: 'Tutor IA - Inicio' });
};

const renderLogin = (req, res) => {
    res.render('auth/login', { title: 'Iniciar Sesión - Tutor IA' });
};

const renderRegister = (req, res) => {
    res.render('auth/register', { title: 'Crear Cuenta - Tutor IA' });
};

const renderDashboard = (req, res) => {
    // Simulamos un usuario para el diseño (en la Fase 3 será real)
    res.render('dashboard/home', { 
        title: 'Mi Panel - Tutor IA',
        user: { name: 'Estudiante', role: 'student' } 
    });
};

// Placeholders para páginas que están en el menú pero no tienen diseño aún
const renderPlaceholder = (req, res) => {
    res.render('pages/landing', { title: 'Próximamente' }); 
    // Por ahora redirigimos a landing o podrías crear una vista 'coming-soon'
};

module.exports = {
    renderLanding,
    renderLogin,
    renderRegister,
    renderDashboard,
    renderPlaceholder
};