const express = require('express');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const usersController = require('../controllers/users');

const router = express.Router();

router.get('/:username', optionalAuth, usersController.getUserProfile);
router.put('/profile', requireAuth, usersController.updateProfile);

module.exports = router;
