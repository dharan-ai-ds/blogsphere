const { z } = require('zod');
const prisma = require('../prisma');

// Slugify helper
const slugify = (text) => {
  const base = text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')           // Replace spaces with -
    .replace(/[^\w\-]+/g, '')       // Remove all non-word chars
    .replace(/\-\-+/g, '-')         // Replace multiple - with single -
    .replace(/^-+/, '')             // Trim - from start of text
    .replace(/-+$/, '');            // Trim - from end of text
  
  const suffix = Math.random().toString(36).substring(2, 8);
  return `${base || 'post'}-${suffix}`;
};

// Zod post schemas
const postCreateSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(100, 'Title must be under 100 characters'),
  body: z.string().min(10, 'Body must be at least 10 characters'),
  tags: z.array(z.string()).default([]),
  coverImageUrl: z.string().url('Invalid cover image URL').optional().or(z.literal('')),
  status: z.enum(['DRAFT', 'PUBLISHED']).default('DRAFT'),
});

const postUpdateSchema = postCreateSchema.partial();

// Get Paginated Feed
const getPosts = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const { tag, search } = req.query;

    // Build Prisma query filter
    const where = {
      isDeleted: false,
      status: 'PUBLISHED',
    };

    if (tag) {
      where.tags = {
        has: tag, // Prisma PostgreSQL-specific scalar list array helper
      };
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { body: { contains: search, mode: 'insensitive' } }
      ];
    }

    // Fetch posts and total count
    const [posts, totalPosts] = await prisma.$transaction([
      prisma.post.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          author: {
            select: {
              id: true,
              username: true,
              name: true,
              avatarUrl: true
            }
          },
          _count: {
            select: { comments: { where: { isDeleted: false } } }
          }
        }
      }),
      prisma.post.count({ where })
    ]);

    const totalPages = Math.ceil(totalPosts / limit);

    return res.json({
      posts,
      meta: {
        page,
        limit,
        totalPosts,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get Single Post by Slug
const getPostBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const userId = req.user?.id;
    const userRole = req.user?.role;

    const post = await prisma.post.findUnique({
      where: { slug },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            name: true,
            avatarUrl: true,
            bio: true
          }
        }
      }
    });

    if (!post || post.isDeleted) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    // Access control for DRAFT posts
    if (post.status === 'DRAFT') {
      const isAuthor = userId === post.authorId;
      const isAdmin = userRole === 'ADMIN';

      if (!isAuthor && !isAdmin) {
        return res.status(403).json({ error: 'Access denied. This post is a draft.' });
      }
    }

    return res.json(post);
  } catch (error) {
    next(error);
  }
};

// Create Post
const createPost = async (req, res, next) => {
  try {
    const validation = postCreateSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ errors: validation.error.flatten().fieldErrors });
    }

    const { title, body, tags, coverImageUrl, status } = validation.data;
    const authorId = req.user.id;
    const slug = slugify(title);

    const post = await prisma.post.create({
      data: {
        title,
        slug,
        body,
        tags,
        coverImageUrl: coverImageUrl || null,
        status,
        authorId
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

    return res.status(201).json(post);
  } catch (error) {
    next(error);
  }
};

// Update Post
const updatePost = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    const post = await prisma.post.findUnique({
      where: { id }
    });

    if (!post || post.isDeleted) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    // Access check: only author or admin
    const isAuthor = post.authorId === userId;
    const isAdmin = userRole === 'ADMIN';

    if (!isAuthor && !isAdmin) {
      return res.status(403).json({ error: 'Access denied. You cannot edit this post.' });
    }

    const validation = postUpdateSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ errors: validation.error.flatten().fieldErrors });
    }

    const { title, body, tags, coverImageUrl, status } = validation.data;

    const data = {};
    if (title !== undefined) {
      data.title = title;
      // If title changed, update slug
      if (title !== post.title) {
        data.slug = slugify(title);
      }
    }
    if (body !== undefined) data.body = body;
    if (tags !== undefined) data.tags = tags;
    if (coverImageUrl !== undefined) data.coverImageUrl = coverImageUrl || null;
    if (status !== undefined) data.status = status;

    const updatedPost = await prisma.post.update({
      where: { id },
      data,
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

    return res.json(updatedPost);
  } catch (error) {
    next(error);
  }
};

// Soft Delete Post
const deletePost = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    const post = await prisma.post.findUnique({
      where: { id }
    });

    if (!post || post.isDeleted) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    // Access check: only author or admin
    const isAuthor = post.authorId === userId;
    const isAdmin = userRole === 'ADMIN';

    if (!isAuthor && !isAdmin) {
      return res.status(403).json({ error: 'Access denied. You cannot delete this post.' });
    }

    // Soft delete
    await prisma.post.update({
      where: { id },
      data: { isDeleted: true }
    });

    return res.json({ message: 'Post deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPosts,
  getPostBySlug,
  createPost,
  updatePost,
  deletePost
};
