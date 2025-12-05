const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { isAuthenticated, isAdmin } = require('../middlewares/authMiddleware');

// Middleware Global: Todas las rutas aquí requieren estar logueado Y ser Admin
router.use(isAuthenticated, isAdmin);

// --- Solicitudes de Tutores ---
router.get('/requests', adminController.renderRequests);
router.post('/requests/:id/approve', adminController.approveRequest);
router.post('/requests/:id/reject', adminController.rejectRequest);

// --- Reportes de Contenido (NUEVO) ---
router.get('/reports', adminController.renderReports);
router.post('/reports/:id/dismiss', adminController.dismissReport);       // Ignorar reporte
router.post('/reports/:id/delete', adminController.deleteReportedContent); // Borrar contenido

module.exports = router;