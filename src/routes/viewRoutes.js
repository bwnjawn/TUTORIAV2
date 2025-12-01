const express = require('express');
const router = express.Router();
const viewController = require('../controllers/viewController');

// Rutas Públicas
router.get('/', viewController.renderLanding);
router.get('/login', viewController.renderLogin);
router.get('/register', viewController.renderRegister);

// Rutas de Menú (Placeholders por ahora)
router.get('/marketplace', viewController.renderPlaceholder);
router.get('/groups', viewController.renderPlaceholder);
router.get('/tutor-ai', viewController.renderPlaceholder);
router.get('/materiales', viewController.renderPlaceholder);
router.get('/pricing', viewController.renderPlaceholder);

// Rutas Privadas (Dashboard)
// Nota: En la Fase 3 agregaremos el middleware de protección aquí
router.get('/app/dashboard', viewController.renderDashboard);

module.exports = router;