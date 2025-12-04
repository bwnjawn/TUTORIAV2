const supabase = require('../config/supabaseClient');

// Registro de Usuario
const register = async (req, res) => {
    const { first_name, last_name_1, last_name_2, rut, email, password, role } = req.body;

    try {
        // 1. Crear usuario en Supabase Auth
        const { data, error } = await supabase.auth.signUp({
            email: email,
            password: password,
            options: {
                data: {
                    first_name,
                    last_name_1,
                    last_name_2,
                    rut,
                    role: role || 'student'
                }
            }
        });

        if (error) throw error;

        // Éxito: Redirigir al login
        res.redirect('/login?alert=registered');

    } catch (error) {
        console.error("Error detallado en registro:", error);
        
        // Mensaje por defecto si no identificamos el error específico
        let errorMessage = "Ocurrió un error inesperado. Por favor, inténtalo de nuevo.";
        
        // Convertimos todo a minúsculas para facilitar la búsqueda de palabras clave
        const errorString = (JSON.stringify(error) + error.message).toLowerCase();

        // --- DICCIONARIO DE ERRORES (Traducción y Manejo) ---

        // 1. Contraseña muy corta (Supabase suele pedir mín 6 caracteres)
        if (errorString.includes("password should be at least")) {
            errorMessage = "La contraseña es muy corta. Debe tener al menos 6 caracteres.";
        }
        // 2. RUT Inválido (Constraint Check de la Base de Datos)
        else if (errorString.includes('check_valid_rut') || errorString.includes('check_violation')) {
            errorMessage = "El RUT ingresado no es válido. Revisa el dígito verificador y el formato.";
        } 
        // 3. RUT Duplicado (Unique Constraint de la Base de Datos)
        else if (errorString.includes('profiles_rut_key') || errorString.includes('unique constraint')) {
            errorMessage = "Este RUT ya está asociado a una cuenta. Intenta iniciar sesión.";
        }
        // 4. Correo ya registrado
        else if (errorString.includes("user already registered") || errorString.includes("email already registered")) {
            errorMessage = "Este correo electrónico ya está registrado. ¿Olvidaste tu contraseña?";
        }
        // 5. Formato de email inválido
        else if (errorString.includes("invalid email") || errorString.includes("validation failed for email")) {
            errorMessage = "El formato del correo electrónico no es válido.";
        }
        // 6. Demasiados intentos (Rate Limit)
        else if (errorString.includes("too many requests") || errorString.includes("rate limit")) {
            errorMessage = "Has realizado demasiados intentos. Por favor espera unos minutos.";
        }
        // 7. Error Genérico de Trigger (Suele esconder un error de validación de datos)
        else if (error.message === "Database error saving new user") {
            errorMessage = "Error al guardar tus datos. Verifica que el RUT sea correcto y único.";
        }

        res.render('auth/register', { 
            title: 'Crear Cuenta - Tutor IA',
            error: errorMessage 
        });
    }
};

// Login de Usuario
const login = async (req, res) => {
    const { email, password } = req.body;

    try {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password
        });

        if (error) throw error;

        // Guardar sesión
        res.cookie('access_token', data.session.access_token, {
            httpOnly: true,
            maxAge: 3600000 * 24 * 7 
        });

        res.cookie('refresh_token', data.session.refresh_token, {
            httpOnly: true,
            maxAge: 3600000 * 24 * 7 
        });

        res.redirect('/app/dashboard');

    } catch (error) {
        console.error("Error en login:", error.message);
        
        let errorMessage = "Credenciales inválidas.";
        const errorString = error.message.toLowerCase();

        // 1. Credenciales inválidas (Usuario no existe o contraseña incorrecta)
        if (errorString.includes("invalid login credentials")) {
            errorMessage = "Correo o contraseña incorrectos.";
        } 
        // 2. Correo no confirmado
        else if (errorString.includes("email not confirmed")) {
            errorMessage = "Debes confirmar tu correo electrónico antes de ingresar.";
        }
        // 3. Demasiados intentos
        else if (errorString.includes("too many requests") || errorString.includes("rate limit")) {
            errorMessage = "Has realizado demasiados intentos fallidos. Intenta más tarde.";
        }

        res.render('auth/login', { 
            title: 'Iniciar Sesión - Tutor IA',
            error: errorMessage
        });
    }
};

// Cerrar Sesión
const logout = async (req, res) => {
    const { error } = await supabase.auth.signOut();
    res.clearCookie('access_token');
    res.clearCookie('refresh_token');
    res.redirect('/');
};

module.exports = {
    register,
    login,
    logout
};