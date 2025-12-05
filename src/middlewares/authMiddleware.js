const supabase = require('../config/supabaseClient');

// 1. Autenticación Estricta (Para rutas privadas /app/*)
// Si no hay usuario, TE ECHA al login.
const isAuthenticated = async (req, res, next) => {
    const token = req.cookies.access_token;

    if (!token) {
        return res.redirect('/login');
    }

    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
        res.clearCookie('access_token');
        res.clearCookie('refresh_token');
        return res.redirect('/login');
    }

    const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

    req.user = { ...user, ...profile };
    next();
};

// 2. Autenticación Opcional (Para rutas públicas como Marketplace)
// Si hay usuario lo carga, si no, deja pasar como anónimo. NO REDIRIGE.
const optionalAuth = async (req, res, next) => {
    const token = req.cookies.access_token;

    if (!token) {
        req.user = null; // No hay usuario, seguimos como invitado
        return next();
    }

    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
        req.user = null; // Token inválido, seguimos como invitado
        return next();
    }

    // Si el token es válido, buscamos el perfil
    const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

    // Guardamos el usuario encontrado
    req.user = { ...user, ...profile };
    next();
};

// 3. Verificación de Admin
const isAdmin = (req, res, next) => {
    if (req.user && req.user.role === 'admin') {
        return next();
    }
    return res.redirect('/app/dashboard');
};

module.exports = { isAuthenticated, optionalAuth, isAdmin };