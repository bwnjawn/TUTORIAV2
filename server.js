require('dotenv').config();
const express = require('express');
const path = require('path');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const cors = require('cors');

// 1. Importar Rutas
const viewRoutes = require('./src/routes/viewRoutes');
const authRoutes = require('./src/routes/authRoutes');
const adminRoutes = require('./src/routes/adminRoutes'); // <--- Nueva ruta de Admin

// Inicializar App
const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(cors());

// Configuración de Motor de Vistas (EJS)
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Archivos Estáticos
app.use(express.static(path.join(__dirname, 'public')));

// --- 2. DEFINICIÓN DE RUTAS ---
app.use('/', viewRoutes);           // Rutas de vistas (Landing, Dashboard, Login visual)
app.use('/api/auth', authRoutes);   // Rutas de lógica de Auth (Register, Login, Logout)
app.use('/admin', adminRoutes);     // Rutas de Backoffice (Solo Admins)

// Arrancar Servidor
app.listen(PORT, () => {
    console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
});