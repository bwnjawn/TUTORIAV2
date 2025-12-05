const express = require('express');
const router = express.Router();

// Importación de Controladores
const viewController = require('../controllers/viewController');
const tutorController = require('../controllers/tutorController');
const classController = require('../controllers/classController');
const marketplaceController = require('../controllers/marketplaceController');

// Middleware de Seguridad
// Importamos optionalAuth para las páginas públicas
const { isAuthenticated, optionalAuth } = require('../middlewares/authMiddleware');

// --- RUTAS PÚBLICAS (Con Autenticación Opcional) ---
// Ahora el servidor verificará si hay sesión antes de mostrar estas páginas.
router.get('/', optionalAuth, viewController.renderLanding);
router.get('/marketplace', optionalAuth, marketplaceController.renderMarketplace);

// Rutas de Acceso (Login/Register no necesitan auth, si ya estás dentro te redirigen)
router.get('/login', viewController.renderLogin);
router.get('/register', viewController.renderRegister);

// --- RUTAS PRIVADAS (Requieren Autenticación Estricta) ---
router.get('/app/dashboard', isAuthenticated, viewController.renderDashboard);

// Perfil Tutor
router.get('/app/be-tutor', isAuthenticated, tutorController.renderBeTutor);
router.post('/app/be-tutor', isAuthenticated, tutorController.applyForTutor);

// Clases
router.get('/app/my-classes', isAuthenticated, classController.renderMyClasses);
router.get('/app/my-classes/create', isAuthenticated, classController.renderCreateClass);
router.post('/app/my-classes/create', isAuthenticated, classController.createClass);

// Redirecciones
router.get('/groups', (req, res) => res.redirect('/app/groups'));
router.get('/materiales', (req, res) => res.redirect('/app/materials'));

// Placeholders
router.get('/pricing', viewController.renderPlaceholder);

module.exports = router;