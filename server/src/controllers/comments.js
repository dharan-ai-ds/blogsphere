const { z } = require('zod');
const prisma = require('../prisma');

// Zod schemas
const commentCreateSchema = z.object({
  body: z.string().min(1, 'Comment text cannot be empty').max(1000, 'Comment is too long'),
  parentCommentId: z.string().uuid('Invalid parent comment ID').nullable().optional(),
});

const commentUpdateSchema = z.object({
  body: z.string().min(1, 'Comment text cannot be empty').max(1000, 'Comment is too long'),
});

// Fetch comments list for a post
const getComments = async (req, res, next) => {
  try {
    const { postId } = req.params;

    // Verify post exists and is not deleted
    const postExists = await prisma.post.findFirst({
      where: { id: postId, isDeleted: false }
    });

    if (!postExists) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    // Get all comments for the post
    const comments = await prisma.comment.findMany({
      where: { postId },
      orderBy: { createdAt: 'asc' },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            name: true,
            avatarUrl: true,
            role: true
          }
        }
      }
    });

    // Format comments to apply soft delete / tombstone
    const formattedComments = comments.map(comment => {
      if (comment.isDeleted) {
        return {
          id: comment.id,
          body: '[This comment has been deleted]',
          postId: comment.postId,
          parentCommentId: comment.parentCommentId,
          isDeleted: true,
          createdAt: comment.createdAt,
          updatedAt: comment.updatedAt,
          author: {
            id: 'deleted',
            username: 'deleted',
            name: 'Deleted User',
            avatarUrl: 'https://api.dicebear.com/7.x/initials/svg?seed=Deleted'
          }
        };
      }
      return comment;
    });

    // Structure comments into a tree (1-level replies nested under parent)
    const rootComments = [];
    const repliesMap = {};

    // First pass: identify root comments and initialize replies arrays
    formattedComments.forEach(comment => {
      if (!comment.parentCommentId) {
        comment.replies = [];
        rootComments.push(comment);
        repliesMap[comment.id] = comment;
      }
    });

    // Second pass: attach replies to their parent comments
    formattedComments.forEach(comment => {
      if (comment.parentCommentId) {
        const parent = repliesMap[comment.parentCommentId];
        if (parent) {
          parent.replies.push(comment);
        } else {
          // If the parent is a reply itself (which shouldn't happen due to constraints)
          // or if parent comment was completely purged, treat it as a root comment
          comment.replies = [];
          rootComments.push(comment);
        }
      }
    });

    // Filter out root comments that are deleted AND have no replies
    const activeTree = rootComments.filter(comment => {
      if (comment.isDeleted && comment.replies.length === 0) {
        return false;
      }
      return true;
    });

    return res.json(activeTree);
  } catch (error) {
    next(error);
  }
};

// Create a Comment or Reply
const createComment = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const authorId = req.user.id;

    // Verify post exists and is not deleted
    const post = await prisma.post.findFirst({
      where: { id: postId, isDeleted: false }
    });

    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    const validation = commentCreateSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ errors: validation.error.flatten().fieldErrors });
    }

    const { body, parentCommentId } = validation.data;

    if (parentCommentId) {
      // Check if parent comment exists
      const parentComment = await prisma.comment.findUnique({
        where: { id: parentCommentId }
      });

      if (!parentComment) {
        return res.status(404).json({ error: 'Parent comment not found.' });
      }

      // Enforce 1-level of nesting: parent comment cannot have a parent
      if (parentComment.parentCommentId !== null) {
        return res.status(400).json({ error: 'Nesting replies is limited to one level deep.' });
      }
    }

    // Create comment
    const comment = await prisma.comment.create({
      data: {
        body,
        postId,
        authorId,
        parentCommentId: parentCommentId || null
      },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            name: true,
            avatarUrl: true
          }
        }
      }
    });

    // Attach empty replies array if it's a root comment
    if (!comment.parentCommentId) {
      comment.replies = [];
    }

    return res.status(201).json(comment);
  } catch (error) {
    next(error);
  }
};

// Update Comment (Author only)
const updateComment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const authorId = req.user.id;

    const comment = await prisma.comment.findUnique({
      where: { id }
    });

    if (!comment || comment.isDeleted) {
      return res.status(404).json({ error: 'Comment not found.' });
    }

    // Author only edit
    if (comment.authorId !== authorId) {
      return res.status(403).json({ error: 'Access denied. You can only edit your own comments.' });
    }

    const validation = commentUpdateSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ errors: validation.error.flatten().fieldErrors });
    }

    const updatedComment = await prisma.comment.update({
      where: { id },
      data: { body: validation.data.body },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            name: true,
            avatarUrl: true
          }
        }
      }
    });

    return res.json(updatedComment);
  } catch (error) {
    next(error);
  }
};

// Soft Delete Comment (Author or Admin)
const deleteComment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    const comment = await prisma.comment.findUnique({
      where: { id }
    });

    if (!comment || comment.isDeleted) {
      return res.status(404).json({ error: 'Comment not found.' });
    }

    // Author or Admin can delete
    const isAuthor = comment.authorId === userId;
    const isAdmin = userRole === 'ADMIN';

    if (!isAuthor && !isAdmin) {
      return res.status(403).json({ error: 'Access denied. You cannot delete this comment.' });
    }

    // Soft delete
    const updatedComment = await prisma.comment.update({
      where: { id },
      data: { isDeleted: true },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            name: true,
            avatarUrl: true
          }
        }
      }
    });

    return res.json({
      message: 'Comment deleted successfully.',
      comment: {
        id: updatedComment.id,
        body: '[This comment has been deleted]',
        isDeleted: true
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getComments,
  createComment,
  updateComment,
  deleteComment
};
