const supabase = require('../config/supabaseClient');

// Verifica si está logueado
const isAuthenticated = async (req, res, next) => {
    const token = req.cookies.access_token;

    if (!token) {
        console.log("AuthMiddleware: No hay token, redirigiendo a login.");
        return res.redirect('/login');
    }

    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
        console.log("AuthMiddleware: Token inválido o usuario no encontrado en Auth.");
        res.clearCookie('access_token');
        res.clearCookie('refresh_token');
        return res.redirect('/login');
    }

    // Obtenemos el perfil completo desde la tabla 'profiles'
    // IMPORTANTE: Aquí es donde buscamos el rol actualizado
    const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

    if (profileError || !profile) {
        console.log("AuthMiddleware: Error al buscar perfil en DB.", profileError);
        // Si no hay perfil, usamos los datos básicos de Auth (fallback)
        req.user = user;
    } else {
        // Combinamos datos
        req.user = { ...user, ...profile };
    }
    
    next();
};

// --- Verifica si es Admin ---
const isAdmin = (req, res, next) => {
    console.log("IsAdmin Check:", {
        email: req.user.email,
        role_in_object: req.user.role // ¿Qué rol está viendo el código aquí?     
    });

    if (req.user && req.user.role === 'admin') {
        return next();
    }
    
    console.log("Acceso denegado: El usuario NO es admin. Redirigiendo al dashboard.");
    return res.redirect('/app/dashboard');
};

module.exports = { isAuthenticated, isAdmin };