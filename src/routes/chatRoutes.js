const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const { isAuthenticated } = require('../middlewares/authMiddleware');

// Proteger todas las rutas de chat
router.use(isAuthenticated);

// 1. Bandeja de Entrada (Inbox)
// GET /app/chat
router.get('/', chatController.renderInbox);

// 2. Iniciar Conversación (Desde el botón "Contactar" del Marketplace)
// GET /app/chat/start/:targetUserId
router.get('/start/:targetUserId', chatController.startConversation);

// 3. Ver Sala de Chat Específica
// GET /app/chat/:chatId
router.get('/:chatId', chatController.renderChat);

// 4. Enviar Mensaje
// POST /app/chat/:chatId/send
router.post('/:chatId/send', chatController.sendMessage);

module.exports = router;