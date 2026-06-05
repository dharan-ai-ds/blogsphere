import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import { toast } from 'react-toastify';
import { User as UserIcon, BookOpen, Calendar, Edit3, MessageSquare, Trash2, CheckCircle, Sliders, Settings } from 'lucide-react';

const Profile = () => {
  const { username } = useParams();
  const navigate = useNavigate();
  const { user: currentUser, updateUserState, isAdmin } = useAuth();

  // Profile Data States
  const [profileUser, setProfileUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Editing Profile Form States
  const [editMode, setEditMode] = useState(false);
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [updating, setUpdating] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const isOwner = currentUser?.username?.toLowerCase() === username?.toLowerCase();

  // Load profile user and posts
  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/users/${username}`);
        setProfileUser(res.data.user);
        setPosts(res.data.posts);
        
        // Initialize editing inputs
        setName(res.data.user.name || '');
        setBio(res.data.user.bio || '');
        setAvatarUrl(res.data.user.avatarUrl || '');
      } catch (err) {
        console.error('Error fetching profile:', err);
        setError(err.response?.data?.error || 'Profile not found.');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [username]);

  const handleProfileUpdateSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setUpdating(true);

    try {
      const res = await api.put('/users/profile', {
        name,
        bio,
        avatarUrl,
      });

      toast.success('Profile updated successfully!');
      
      // Update local states
      setProfileUser(res.data.user);
      
      // Update the AuthContext user session state so Navbar updates
      updateUserState(res.data.user);
      setEditMode(false);
    } catch (err) {
      console.error('Error updating profile:', err);
      if (err.response?.data?.errors) {
        setFieldErrors(err.response.data.errors);
      } else {
        toast.error(err.response?.data?.error || 'Failed to update profile.');
      }
    } finally {
      setUpdating(false);
    }
  };

  const handlePostDelete = async (postId) => {
    if (!window.confirm('Are you sure you want to delete this article?')) return;

    try {
      await api.delete(`/posts/${postId}`);
      toast.success('Article deleted successfully.');
      // Remove from local list
      setPosts(posts.filter((p) => p.id !== postId));
    } catch (err) {
      console.error('Error deleting post:', err);
      toast.error('Failed to delete article.');
    }
  };

  // Helper date formatter
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  };

  const getGradientSeed = (id) => {
    const gradients = [
      'from-brand-600 to-indigo-800',
      'from-violet-600 to-purple-800',
      'from-blue-600 to-sky-800',
      'from-indigo-600 to-rose-800',
      'from-fuchsia-600 to-pink-800',
    ];
    const code = id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return gradients[code % gradients.length];
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <div className="relative w-16 h-16">
          <div className="absolute inset-0 rounded-full border-4 border-indigo-950"></div>
          <div className="absolute inset-0 rounded-full border-4 border-t-brand-500 border-r-transparent border-b-transparent border-l-transparent animate-spin"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="glass-panel border border-slate-900 rounded-3xl p-8 shadow-md">
          <h2 className="text-xl font-bold text-white mb-2">User Not Found</h2>
          <p className="text-slate-400 text-sm mb-6">{error}</p>
          <Link to="/" className="px-4 py-2.5 rounded-xl text-xs font-semibold gradient-button inline-block">
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      
      {/* Profile Header section */}
      <div className="relative rounded-3xl overflow-hidden bg-slate-900 border border-slate-900/60 shadow-xl mb-10">
        
        {/* Banner cover background */}
        <div className="h-32 sm:h-40 bg-gradient-to-r from-brand-900/40 via-indigo-950/40 to-slate-900 border-b border-slate-900/50"></div>
        
        {/* Profile Card Contents */}
        <div className="px-6 pb-6 sm:px-8 sm:pb-8 flex flex-col sm:flex-row items-center sm:items-end gap-5 -mt-14 sm:-mt-16">
          <img
            src={profileUser.avatarUrl}
            alt={profileUser.username}
            className="w-28 h-28 sm:w-32 sm:h-32 rounded-full border-4 border-slate-950 bg-slate-800 object-cover shadow-2xl relative z-10"
          />
          <div className="flex-1 text-center sm:text-left space-y-1 pb-1">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 justify-center sm:justify-start">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                {profileUser.name || profileUser.username}
              </h1>
              <span className="text-xs font-bold uppercase tracking-wider bg-slate-800/80 border border-slate-700/50 text-slate-300 px-2 py-0.5 rounded-md self-center">
                {profileUser.role}
              </span>
            </div>
            <p className="text-sm text-slate-400">@{profileUser.username}</p>
            <p className="text-xs text-slate-500 flex items-center justify-center sm:justify-start gap-1">
              <Calendar size={12} /> Member since {formatDate(profileUser.createdAt)}
            </p>
          </div>

          {/* Edit Profile Button */}
          {isOwner && (
            <button
              onClick={() => setEditMode(!editMode)}
              className="mt-4 sm:mt-0 px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-900 border border-slate-800 text-slate-300 hover:text-white transition-all flex items-center gap-1.5"
            >
              <Settings size={14} />
              <span>{editMode ? 'Cancel Edit' : 'Edit Profile'}</span>
            </button>
          )}
        </div>

        {/* Bio block (only displayed when not editing) */}
        {!editMode && (
          <div className="px-6 pb-6 sm:px-8 sm:pb-8 border-t border-slate-900/60 pt-6">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Biography</h3>
            <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">
              {profileUser.bio || "This user hasn't added a bio yet. Set up your biography using the edit button above!"}
            </p>
          </div>
        )}

        {/* Edit Profile Form (displayed inline when editMode is active) */}
        {editMode && (
          <form onSubmit={handleProfileUpdateSubmit} className="px-6 pb-6 sm:px-8 sm:pb-8 border-t border-slate-900/40 pt-6 space-y-4 animate-in fade-in duration-200">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-2">Edit Your Profile</h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Display Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Display Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Doe"
                  className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-800 focus:border-brand-500 rounded-xl text-xs text-slate-200 focus:outline-none"
                />
                {fieldErrors.name && <p className="mt-1 text-[10px] text-rose-400">{fieldErrors.name[0]}</p>}
              </div>

              {/* Avatar URL */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Avatar URL</label>
                <input
                  type="text"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://example.com/avatar.png"
                  className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-800 focus:border-brand-500 rounded-xl text-xs text-slate-200 focus:outline-none"
                />
                {fieldErrors.avatarUrl && <p className="mt-1 text-[10px] text-rose-400">{fieldErrors.avatarUrl[0]}</p>}
              </div>
            </div>

            {/* Bio */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Short Bio</label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Write something about yourself..."
                rows={3}
                className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-800 focus:border-brand-500 rounded-xl text-xs text-slate-200 focus:outline-none resize-y"
              />
              {fieldErrors.bio && <p className="mt-1 text-[10px] text-rose-400">{fieldErrors.bio[0]}</p>}
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditMode(false)}
                className="px-4 py-2 border border-slate-850 hover:bg-slate-900 rounded-xl text-xs font-semibold text-slate-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={updating}
                className="px-4 py-2 rounded-xl text-xs font-bold gradient-button disabled:opacity-50"
              >
                {updating ? 'Updating...' : 'Save Profile'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* User's articles list */}
      <section className="space-y-6">
        <div className="border-b border-slate-900 pb-4">
          <h2 className="text-xl font-bold text-white tracking-tight">
            Articles by {profileUser.name || profileUser.username} ({posts.length})
          </h2>
        </div>

        {posts.length === 0 ? (
          <div className="text-center py-16 bg-slate-900/10 border border-slate-900 rounded-3xl">
            <span className="inline-flex p-3.5 rounded-full bg-slate-900 border border-slate-850 text-slate-600 mb-3">
              <BookOpen size={24} />
            </span>
            <p className="text-slate-400 text-sm italic">No articles published by this user yet.</p>
            {isOwner && (
              <Link to="/write" className="mt-4 px-4 py-2.5 rounded-xl text-xs font-bold gradient-button inline-block">
                Write Your First Post
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {posts.map((post) => (
              <div
                key={post.id}
                className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm border border-slate-900/60"
              >
                {/* Info and Title */}
                <div className="flex items-center space-x-4">
                  {/* Small Image Thumbnail */}
                  <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-xl overflow-hidden bg-slate-900 flex-shrink-0 border border-slate-850">
                    {post.coverImageUrl ? (
                      <img
                        src={post.coverImageUrl}
                        alt={post.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.nextSibling.style.display = 'flex';
                        }}
                      />
                    ) : null}
                    <div
                      className={`w-full h-full flex items-center justify-center bg-gradient-to-tr ${getGradientSeed(
                        post.id
                      )} text-white font-black text-xs select-none`}
                      style={{ display: post.coverImageUrl ? 'none' : 'flex' }}
                    >
                      BS
                    </div>
                  </div>
                  
                  {/* Details */}
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Link to={`/post/${post.slug}`} className="text-base font-bold text-slate-100 hover:text-brand-400 transition-colors">
                        {post.title}
                      </Link>
                      
                      {/* Post Status Badge */}
                      {post.status === 'DRAFT' && (
                        <span className="text-[8px] font-black uppercase tracking-wider bg-amber-950/60 border border-amber-900/40 text-amber-400 px-1.5 py-0.5 rounded">
                          Draft
                        </span>
                      )}
                    </div>
                    
                    <div className="flex items-center space-x-3 text-xs text-slate-500">
                      <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                      <span className="flex items-center gap-0.5">
                        <MessageSquare size={11} className="mt-0.5" /> {post._count?.comments || 0}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Edit / Delete quick buttons */}
                {(isOwner || isAdmin) && (
                  <div className="flex items-center space-x-1.5 self-end sm:self-center">
                    <Link
                      to={`/edit/${post.slug}`}
                      className="p-2.5 rounded-xl bg-slate-900 border border-slate-850 text-slate-400 hover:text-white hover:border-slate-700 transition-all text-xs font-semibold flex items-center gap-1"
                    >
                      <Edit3 size={12} />
                      <span className="hidden sm:inline">Edit</span>
                    </Link>
                    <button
                      onClick={() => handlePostDelete(post.id)}
                      className="p-2.5 rounded-xl bg-rose-950/20 border border-rose-900/30 text-rose-400 hover:text-rose-300 hover:border-rose-700 transition-all text-xs font-semibold flex items-center gap-1"
                    >
                      <Trash2 size={12} />
                      <span className="hidden sm:inline">Delete</span>
                    </button>
                  </div>
                )}

              </div>
            ))}
          </div>
        )}
      </section>

    </div>
  );
};

export default Profile;
