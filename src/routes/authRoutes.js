// src/routes/authRoutes.js
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// Rutas POST para recibir los datos de los formularios
router.post('/register', authController.register);
router.post('/login', authController.login);

// Ruta GET para cerrar sesión
router.get('/logout', authController.logout);

module.exports = router;