const express = require('express');
const router = express.Router();
const viewController = require('../controllers/viewController');
// Importamos el middleware
const { isAuthenticated } = require('../middlewares/authMiddleware');

// Rutas Públicas
router.get('/', viewController.renderLanding);
router.get('/login', viewController.renderLogin);
router.get('/register', viewController.renderRegister);

// Rutas de Menú (Placeholders)
router.get('/marketplace', viewController.renderPlaceholder);
router.get('/groups', viewController.renderPlaceholder);
router.get('/tutor-ai', viewController.renderPlaceholder);
router.get('/materiales', viewController.renderPlaceholder);
router.get('/pricing', viewController.renderPlaceholder);

// Rutas Privadas (Dashboard)
// AQUI AGREGAMOS "isAuthenticated"
router.get('/app/dashboard', isAuthenticated, viewController.renderDashboard);

module.exports = router;