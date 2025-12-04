const express = require('express');
const router = express.Router();

// 1. Importación de Controladores
const viewController = require('../controllers/viewController');
const tutorController = require('../controllers/tutorController');
const classController = require('../controllers/classController');
const marketplaceController = require('../controllers/marketplaceController');

// 2. Importación de Middleware de Seguridad
const { isAuthenticated } = require('../middlewares/authMiddleware');

// --- RUTAS PÚBLICAS (Accesibles para todos) ---
router.get('/', viewController.renderLanding);
router.get('/login', viewController.renderLogin);
router.get('/register', viewController.renderRegister);

// Marketplace Público (Buscador de clases)
router.get('/marketplace', marketplaceController.renderMarketplace);


// --- RUTAS PRIVADAS (Requieren estar logueado) ---

// Dashboard Principal (Vista de inicio del usuario)
router.get('/app/dashboard', isAuthenticated, viewController.renderDashboard);

// Gestión de Perfil Tutor (Para estudiantes que quieren enseñar)
router.get('/app/be-tutor', isAuthenticated, tutorController.renderBeTutor);
router.post('/app/be-tutor', isAuthenticated, tutorController.applyForTutor);

// Gestión de Clases (Para tutores aprobados)
router.get('/app/my-classes', isAuthenticated, classController.renderMyClasses);        // Ver lista
router.get('/app/my-classes/create', isAuthenticated, classController.renderCreateClass); // Ver formulario
router.post('/app/my-classes/create', isAuthenticated, classController.createClass);      // Guardar clase


// --- RUTAS DE MENÚ (Placeholders / En construcción) ---
// Estas rutas muestran la página "Próximamente" por ahora
router.get('/groups', viewController.renderPlaceholder);
router.get('/tutor-ai', viewController.renderPlaceholder);
router.get('/materiales', viewController.renderPlaceholder);
router.get('/pricing', viewController.renderPlaceholder);

module.exports = router;