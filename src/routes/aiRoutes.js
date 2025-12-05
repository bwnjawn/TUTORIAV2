const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const { isAuthenticated } = require('../middlewares/authMiddleware');

router.use(isAuthenticated);

// GET /tutor-ai -> Ver la interfaz
router.get('/', aiController.renderAIChat);

// POST /tutor-ai/message -> Enviar pregunta
router.post('/message', aiController.sendMessage);

// POST /tutor-ai/clear -> Borrar historial
router.post('/clear', aiController.clearHistory);

module.exports = router;