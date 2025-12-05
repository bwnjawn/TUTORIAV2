require('dotenv').config();
const express = require('express');
const path = require('path');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const cors = require('cors');

// 1. Importar Rutas
const viewRoutes = require('./src/routes/viewRoutes');
const authRoutes = require('./src/routes/authRoutes');
const adminRoutes = require('./src/routes/adminRoutes');
const groupRoutes = require('./src/routes/groupRoutes');
const aiRoutes = require('./src/routes/aiRoutes');
const materialRoutes = require('./src/routes/materialRoutes');
// Nueva ruta de pagos
const paymentRoutes = require('./src/routes/paymentRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(cors());

// Vistas
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));

// Middleware global para pasar 'req' a todas las vistas
app.use((req, res, next) => {
    res.locals.req = req;
    next();
});

// --- 2. REGISTRO DE RUTAS ---

// API y Admin
app.use('/api/auth', authRoutes);
app.use('/admin', adminRoutes);

// Funcionalidades Específicas
app.use('/app/groups', groupRoutes);
app.use('/tutor-ai', aiRoutes);
app.use('/app/materials', materialRoutes);

// Ruta de Precios y Pagos
app.use('/pricing', paymentRoutes); // <-- AQUÍ ESTÁ LA NUEVA RUTA

// Vistas Generales (Al final)
app.use('/', viewRoutes);

// Arrancar
app.listen(PORT, () => {
    console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
});