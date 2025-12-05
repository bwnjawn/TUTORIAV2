const express = require('express');
const router = express.Router();
const groupController = require('../controllers/groupController'); // Asegúrate que este path esté bien
const { isAuthenticated } = require('../middlewares/authMiddleware');

router.use(isAuthenticated);

// Esta es la ruta raíz del grupo. Al usarse con '/app/groups' en server.js,
// esta línea responde a GET http://localhost:3000/app/groups
router.get('/', groupController.renderGroups); 

router.post('/create', groupController.createGroup);
router.post('/join', groupController.joinGroup);
router.get('/:id', groupController.renderGroupChat);
router.post('/:id/messages', groupController.postMessage);

module.exports = router;