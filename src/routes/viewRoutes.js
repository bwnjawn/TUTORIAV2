const express = require('express');
const router = express.Router();

// Importación de Controladores
const viewController = require('../controllers/viewController');
const tutorController = require('../controllers/tutorController');
const classController = require('../controllers/classController');
const marketplaceController = require('../controllers/marketplaceController');

// Middleware de Seguridad
const { isAuthenticated } = require('../middlewares/authMiddleware');

// --- RUTAS PÚBLICAS ---
router.get('/', viewController.renderLanding);
router.get('/login', viewController.renderLogin);
router.get('/register', viewController.renderRegister);
router.get('/marketplace', marketplaceController.renderMarketplace);

// --- RUTAS PRIVADAS ---
router.get('/app/dashboard', isAuthenticated, viewController.renderDashboard);

// Perfil Tutor
router.get('/app/be-tutor', isAuthenticated, tutorController.renderBeTutor);
router.post('/app/be-tutor', isAuthenticated, tutorController.applyForTutor);

// Clases
router.get('/app/my-classes', isAuthenticated, classController.renderMyClasses);
router.get('/app/my-classes/create', isAuthenticated, classController.renderCreateClass);
router.post('/app/my-classes/create', isAuthenticated, classController.createClass);

// Redirección Grupos
router.get('/groups', (req, res) => res.redirect('/app/groups'));

// --- ELIMINAMOS LA LÍNEA DE TUTOR-AI DE AQUÍ ---
// router.get('/tutor-ai', ...) <--- ESTO ESTABA ROBANDO LA RUTA

// Placeholders restantes
router.get('/materiales', viewController.renderPlaceholder);
router.get('/pricing', viewController.renderPlaceholder);

module.exports = router;