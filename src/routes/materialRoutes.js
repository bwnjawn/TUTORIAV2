const express = require('express');
const router = express.Router();
const materialController = require('../controllers/materialController');
const upload = require('../middlewares/uploadMiddleware');
const { isAuthenticated } = require('../middlewares/authMiddleware');

router.use(isAuthenticated);

// Ver y Subir
router.get('/', materialController.renderMaterials);
router.post('/upload', upload.single('file'), materialController.uploadMaterial);

// NUEVAS RUTAS
router.post('/delete/:id', materialController.deleteMaterial);
router.post('/report/:id', materialController.reportMaterial);

module.exports = router;