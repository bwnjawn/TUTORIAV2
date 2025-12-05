const express = require('express');
const router = express.Router();
const profileController = require('../controllers/profileController');
const upload = require('../middlewares/uploadMiddleware'); // Usamos el mismo middleware de multer
const { isAuthenticated } = require('../middlewares/authMiddleware');

// Todas las rutas requieren login
router.use(isAuthenticated);

// GET /app/profile -> Ver perfil
router.get('/', profileController.renderProfile);

// POST /app/profile/avatar -> Subir foto
// 'avatar' es el nombre del campo en el formulario HTML (name="avatar")
router.post('/avatar', upload.single('avatar'), profileController.updateAvatar);

module.exports = router;