require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

// Usamos un cliente autenticado si existe sesión para actualizar la DB
const getAuthenticatedClient = (req) => {
    const token = req.cookies.access_token;
    if (token) {
        return createClient(supabaseUrl, supabaseKey, {
            global: { headers: { Authorization: `Bearer ${token}` } }
        });
    }
    return createClient(supabaseUrl, supabaseKey);
};

// 1. Renderizar Página de Precios
const renderPricing = (req, res) => {
    res.render('pages/pricing', {
        title: 'Planes y Precios - Tutor IA',
        user: req.user
    });
};

// 2. Simular Procesamiento de Pago
const processPayment = async (req, res) => {
    const userId = req.user.id;
    const supabase = getAuthenticatedClient(req);

    try {
        // Simulamos un pequeño delay de procesamiento bancario (1.5s)
        await new Promise(resolve => setTimeout(resolve, 1500));

        // ACTUALIZAR PERFIL A PREMIUM
        // Cambiamos is_premium a true y (opcionalmente) damos créditos "infinitos"
        const { error } = await supabase
            .from('profiles')
            .update({ 
                is_premium: true,
                daily_ai_credits: 1000 // Valor simbólico alto, o la lógica ignora el contador si es premium
            })
            .eq('id', userId);

        if (error) throw error;

        // Renderizar pantalla de éxito
        res.render('dashboard/payment/success', {
            title: '¡Bienvenido a Premium!',
            user: { ...req.user, is_premium: true } // Actualizamos el usuario localmente para la vista
        });

    } catch (error) {
        console.error("Error procesando pago simulado:", error);
        res.redirect('/pricing?error=payment_failed');
    }
};

module.exports = {
    renderPricing,
    processPayment
};