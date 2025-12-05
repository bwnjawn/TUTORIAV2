require('dotenv').config();
const express = require('express');
const path = require('path');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const cors = require('cors');

// --- 1. IMPORTACIÓN DE RUTAS ---
const viewRoutes = require('./src/routes/viewRoutes');
const authRoutes = require('./src/routes/authRoutes');
const adminRoutes = require('./src/routes/adminRoutes');
const groupRoutes = require('./src/routes/groupRoutes');
const aiRoutes = require('./src/routes/aiRoutes');
const materialRoutes = require('./src/routes/materialRoutes');
const paymentRoutes = require('./src/routes/paymentRoutes');
const profileRoutes = require('./src/routes/profileRoutes');
const reviewRoutes = require('./src/routes/reviewRoutes'); // <-- NUEVA RUTA
const chatRoutes = require('./src/routes/chatRoutes');     // <-- RUTA FALTANTE DEL CHAT

const app = express();
const PORT = process.env.PORT || 3000;

// --- MIDDLEWARES GLOBALES ---
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(cors());

// Configuración de Vistas EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));

// Middleware para pasar 'req' a todas las vistas (Necesario para el navbar y optionalAuth)
app.use((req, res, next) => {
    res.locals.req = req;
    next();
});

// --- 2. REGISTRO DE RUTAS ---

// API y Backoffice
app.use('/api/auth', authRoutes);
app.use('/admin', adminRoutes);

// Funcionalidades de la App (Requieren Login)
app.use('/app/groups', groupRoutes);
app.use('/tutor-ai', aiRoutes);
app.use('/app/materials', materialRoutes);
app.use('/app/profile', profileRoutes);
app.use('/app/reviews', reviewRoutes); 
app.use('/app/chat', chatRoutes); // <--- CONEXIÓN CRÍTICA DEL CHAT

// Pagos
app.use('/pricing', paymentRoutes);

// Vistas Generales (Landing, Marketplace, Login/Register) - Al final
app.use('/', viewRoutes);

// --- ARRANQUE DEL SERVIDOR ---
app.listen(PORT, () => {
    console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
});