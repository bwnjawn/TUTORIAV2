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
// Importante: La ruta de IA
const aiRoutes = require('./src/routes/aiRoutes'); 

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

// --- 2. REGISTRO DE RUTAS (El orden es vital) ---

// API y Admin primero
app.use('/api/auth', authRoutes);
app.use('/admin', adminRoutes);

// Funcionalidades Específicas
app.use('/app/groups', groupRoutes);
app.use('/tutor-ai', aiRoutes); // <--- Aquí conectamos el Chat IA

// Vistas Generales (Al final, porque '/' atrapa todo lo demás)
app.use('/', viewRoutes);

// Arrancar
app.listen(PORT, () => {
    console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
});