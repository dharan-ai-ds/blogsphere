const express = require('express');
const { requireAuth } = require('../middleware/auth');
const commentsController = require('../controllers/comments');

const router = express.Router();

// Fetch and create comments on a specific post
router.get('/posts/:postId/comments', commentsController.getComments);
router.post('/posts/:postId/comments', requireAuth, commentsController.createComment);

// Direct CRUD actions on comments
router.put('/comments/:id', requireAuth, commentsController.updateComment);
router.delete('/comments/:id', requireAuth, commentsController.deleteComment);

module.exports = router;
