const { z } = require('zod');
const prisma = require('../prisma');

// Zod schema
const updateProfileSchema = z.object({
  name: z.string().max(50, 'Name is too long').optional(),
  bio: z.string().max(500, 'Bio is too long').optional(),
  avatarUrl: z.string().url('Invalid avatar URL').optional().or(z.literal('')),
});

// Get User Profile & Posts
const getUserProfile = async (req, res, next) => {
  try {
    const { username } = req.params;
    const currentUserId = req.user?.id;
    const currentUserRole = req.user?.role;

    const user = await prisma.user.findUnique({
      where: { username: username.toLowerCase() },
      select: {
        id: true,
        username: true,
        email: true, // Only expose if own profile? Standard is to hide email for privacy or show only to admin/owner. Let's filter it.
        name: true,
        bio: true,
        avatarUrl: true,
        role: true,
        createdAt: true
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'User profile not found.' });
    }

    // Privacy logic: only expose email to the user themselves or an admin
    const isOwner = currentUserId === user.id;
    const isAdmin = currentUserRole === 'ADMIN';
    if (!isOwner && !isAdmin) {
      delete user.email;
    }

    // Fetch posts by this user.
    // If the viewer is the owner or an admin, show all posts (drafts and published).
    // Otherwise, show only published posts.
    const showDrafts = isOwner || isAdmin;

    const posts = await prisma.post.findMany({
      where: {
        authorId: user.id,
        isDeleted: false,
        ...(showDrafts ? {} : { status: 'PUBLISHED' })
      },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { comments: { where: { isDeleted: false } } }
        }
      }
    });

    return res.json({
      user,
      posts
    });
  } catch (error) {
    next(error);
  }
};

// Update Profile
const updateProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const validation = updateProfileSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ errors: validation.error.flatten().fieldErrors });
    }

    const { name, bio, avatarUrl } = validation.data;

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (bio !== undefined) updateData.bio = bio;
    if (avatarUrl !== undefined) updateData.avatarUrl = avatarUrl || null;

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        username: true,
        email: true,
        name: true,
        bio: true,
        avatarUrl: true,
        role: true
      }
    });

    return res.json({
      message: 'Profile updated successfully.',
      user: updatedUser
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUserProfile,
  updateProfile
};
