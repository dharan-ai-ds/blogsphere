const express = require('express');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const postsController = require('../controllers/posts');

const router = express.Router();

router.get('/', postsController.getPosts);
router.get('/:slug', optionalAuth, postsController.getPostBySlug);
router.post('/', requireAuth, postsController.createPost);
router.put('/:id', requireAuth, postsController.updatePost);
router.delete('/:id', requireAuth, postsController.deletePost);

module.exports = router;
