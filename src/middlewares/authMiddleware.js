const supabase = require('../config/supabaseClient');

const isAuthenticated = async (req, res, next) => {
    // 1. Obtenemos el token de la cookie
    const token = req.cookies.access_token;

    if (!token) {
        return res.redirect('/login');
    }

    // 2. Verificamos el token con Supabase
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
        // Si el token es inválido o expiró, borramos cookies y mandamos al login
        res.clearCookie('access_token');
        res.clearCookie('refresh_token');
        return res.redirect('/login');
    }

    // 3. Obtenemos los datos del perfil (nombre, rol, etc.) de nuestra tabla
    const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

    // 4. Guardamos el usuario en la petición para usarlo en las vistas
    // Combinamos datos de Auth (email) con datos de Perfil (nombre, rut)
    req.user = { ...user, ...profile };
    
    // 5. Dejamos pasar
    next();
};

module.exports = { isAuthenticated };