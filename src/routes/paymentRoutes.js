const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { optionalAuth, isAuthenticated } = require('../middlewares/authMiddleware');

// GET /pricing -> Ver planes (Auth es opcional para ver la página, pero necesaria para pagar)
router.get('/', optionalAuth, paymentController.renderPricing);

// POST /pricing/checkout -> Procesar pago (Solo usuarios logueados)
router.post('/checkout', isAuthenticated, paymentController.processPayment);

module.exports = router;