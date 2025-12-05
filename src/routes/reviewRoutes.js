const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const { isAuthenticated } = require('../middlewares/authMiddleware');

router.use(isAuthenticated);

// POST /app/reviews/create
router.post('/create', reviewController.createReview);

module.exports = router;