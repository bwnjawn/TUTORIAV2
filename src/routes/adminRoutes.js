const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { isAuthenticated, isAdmin } = require('../middlewares/authMiddleware');

// Middleware Global: Todas las rutas aquí requieren estar logueado Y ser Admin
router.use(isAuthenticated, isAdmin);

// Rutas
router.get('/requests', adminController.renderRequests);
router.post('/requests/:id/approve', adminController.approveRequest);
router.post('/requests/:id/reject', adminController.rejectRequest);

module.exports = router;