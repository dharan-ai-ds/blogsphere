import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { Calendar, User as UserIcon, MessageSquare, Trash2, Edit, CornerDownRight, Reply, Send, ArrowLeft, ArrowRight, MoreHorizontal } from 'lucide-react';

const PostDetails = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin, isAuthenticated } = useAuth();

  // Post & Comments State
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [error, setError] = useState('');

  // Comment Creation States
  const [newCommentBody, setNewCommentBody] = useState('');
  const [activeReplyId, setActiveReplyId] = useState(null); // ID of comment being replied to
  const [replyBody, setReplyBody] = useState('');

  // Comment Editing States
  const [activeEditCommentId, setActiveEditCommentId] = useState(null);
  const [editCommentBody, setEditCommentBody] = useState('');

  // Fetch Post and Comments
  useEffect(() => {
    const fetchPostAndComments = async () => {
      setLoading(true);
      setError('');
      try {
        const postRes = await api.get(`/posts/${slug}`);
        setPost(postRes.data);
        
        // Fetch comments after getting post ID
        fetchComments(postRes.data.id);
      } catch (err) {
        console.error('Error fetching post:', err);
        const errMsg = err.response?.data?.error || 'Article not found.';
        setError(errMsg);
      } finally {
        setLoading(false);
      }
    };

    fetchPostAndComments();
  }, [slug]);

  const fetchComments = async (postId) => {
    setCommentsLoading(true);
    try {
      const commentsRes = await api.get(`/posts/${postId}/comments`);
      setComments(commentsRes.data);
    } catch (err) {
      console.error('Error fetching comments:', err);
    } finally {
      setCommentsLoading(false);
    }
  };

  // Post Actions
  const handlePostDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this article?')) return;

    try {
      await api.delete(`/posts/${post.id}`);
      toast.success('Article deleted successfully.');
      navigate('/');
    } catch (err) {
      console.error('Error deleting post:', err);
      toast.error('Failed to delete article.');
    }
  };

  // Comments Actions
  const handleAddCommentSubmit = async (e) => {
    e.preventDefault();
    if (!newCommentBody.trim()) return;

    try {
      const res = await api.post(`/posts/${post.id}/comments`, {
        body: newCommentBody.trim(),
      });
      toast.success('Comment posted!');
      setNewCommentBody('');
      
      // Update comments list by appending the new comment locally or refetching
      setComments((prev) => [...prev, res.data]);
    } catch (err) {
      console.error('Error adding comment:', err);
      toast.error('Failed to post comment.');
    }
  };

  const handleAddReplySubmit = async (e, parentId) => {
    e.preventDefault();
    if (!replyBody.trim()) return;

    try {
      const res = await api.post(`/posts/${post.id}/comments`, {
        body: replyBody.trim(),
        parentCommentId: parentId,
      });
      toast.success('Reply posted!');
      setReplyBody('');
      setActiveReplyId(null);
      
      // Nest comment inside parent replies array locally
      setComments((prev) =>
        prev.map((c) => {
          if (c.id === parentId) {
            return {
              ...c,
              replies: [...(c.replies || []), res.data],
            };
          }
          return c;
        })
      );
    } catch (err) {
      console.error('Error posting reply:', err);
      toast.error('Failed to post reply.');
    }
  };

  const handleEditCommentSubmit = async (e, commentId, parentId = null) => {
    e.preventDefault();
    if (!editCommentBody.trim()) return;

    try {
      const res = await api.put(`/comments/${commentId}`, {
        body: editCommentBody.trim(),
      });
      toast.success('Comment updated!');
      setActiveEditCommentId(null);
      setEditCommentBody('');

      // Update local comments state
      if (!parentId) {
        setComments((prev) =>
          prev.map((c) => (c.id === commentId ? { ...c, body: res.data.body } : c))
        );
      } else {
        setComments((prev) =>
          prev.map((c) => {
            if (c.id === parentId) {
              return {
                ...c,
                replies: c.replies.map((r) => (r.id === commentId ? { ...r, body: res.data.body } : r)),
              };
            }
            return c;
          })
        );
      }
    } catch (err) {
      console.error('Error updating comment:', err);
      toast.error('Failed to update comment.');
    }
  };

  const handleCommentDelete = async (commentId, parentId = null) => {
    if (!window.confirm('Are you sure you want to delete this comment?')) return;

    try {
      const res = await api.delete(`/comments/${commentId}`);
      toast.success('Comment deleted.');

      // Update locally to apply soft delete tombstone
      if (!parentId) {
        setComments((prev) =>
          prev.map((c) =>
            c.id === commentId
              ? {
                  ...c,
                  body: '[This comment has been deleted]',
                  isDeleted: true,
                  author: {
                    ...c.author,
                    name: 'Deleted User',
                    avatarUrl: 'https://api.dicebear.com/7.x/initials/svg?seed=Deleted',
                  },
                }
              : c
          ).filter(c => !(c.isDeleted && c.replies?.length === 0)) // Filter out if deleted and no replies
        );
      } else {
        setComments((prev) =>
          prev.map((c) => {
            if (c.id === parentId) {
              return {
                ...c,
                replies: c.replies.filter((r) => r.id !== commentId), // Replies can be directly removed since they have no sub-replies
              };
            }
            return c;
          })
        );
      }
    } catch (err) {
      console.error('Error deleting comment:', err);
      toast.error('Failed to delete comment.');
    }
  };

  // Helper date formatter
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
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
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <div className="bg-slate-900/40 border border-slate-900 rounded-3xl p-8 shadow-md">
          <h2 className="text-2xl font-bold text-white mb-2">Oops! Something went wrong</h2>
          <p className="text-slate-400 mb-6">{error}</p>
          <Link to="/" className="px-5 py-2.5 rounded-xl text-sm font-semibold gradient-button inline-flex items-center gap-1.5">
            <ArrowLeft size={16} /> Back to explore
          </Link>
        </div>
      </div>
    );
  }

  const isAuthor = user?.id === post.authorId;
  const showEditDelete = isAuthor || isAdmin;

  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Back link */}
      <div className="mb-6">
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white transition-colors">
          <ArrowLeft size={14} /> Back to feed
        </Link>
      </div>

      {/* Post Cover image */}
      <div className="relative rounded-3xl overflow-hidden aspect-video max-h-[420px] mb-8 bg-slate-900 border border-slate-900 shadow-xl">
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
          className={`absolute inset-0 flex items-center justify-center bg-gradient-to-tr ${getGradientSeed(
            post.id
          )} text-white font-black text-5xl sm:text-6xl tracking-wider select-none`}
          style={{ display: post.coverImageUrl ? 'none' : 'flex' }}
        >
          BlogSphere
        </div>
        
        {/* Draft Badge */}
        {post.status === 'DRAFT' && (
          <div className="absolute top-4 left-4 bg-amber-600/90 backdrop-blur border border-amber-500/30 text-white font-bold text-xs uppercase tracking-wider px-3.5 py-1.5 rounded-xl shadow-lg">
            Draft Mode
          </div>
        )}
      </div>

      {/* Metadata Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-900 pb-5 mb-8">
        <div className="flex items-center space-x-3">
          <Link to={`/profile/${post.author.username}`} className="flex items-center space-x-2 group">
            <img
              src={post.author.avatarUrl}
              alt={post.author.username}
              className="w-10 h-10 rounded-full border border-slate-800 bg-slate-800 object-cover"
            />
            <div>
              <p className="text-sm font-bold text-slate-200 group-hover:text-white transition-colors">
                {post.author.name || post.author.username}
              </p>
              <p className="text-xs text-slate-500">@{post.author.username}</p>
            </div>
          </Link>
          <span className="text-slate-800">|</span>
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <Calendar size={13} />
            {formatDate(post.createdAt)}
          </span>
        </div>

        {/* Edit / Delete Buttons */}
        {showEditDelete && (
          <div className="flex items-center space-x-2">
            <Link
              to={`/edit/${post.slug}`}
              className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700 transition-all"
              title="Edit Article"
            >
              <Edit size={16} />
            </Link>
            <button
              onClick={handlePostDelete}
              className="p-2.5 rounded-xl bg-rose-950/20 border border-rose-900/30 text-rose-400 hover:text-rose-300 hover:border-rose-700 transition-all"
              title="Delete Article"
            >
              <Trash2 size={16} />
            </button>
          </div>
        )}
      </div>

      {/* Article content */}
      <header className="mb-6">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
          {post.title}
        </h1>
      </header>

      {/* Main Markdown Body */}
      <main className="markdown-content mb-12">
        <ReactMarkdown>{post.body}</ReactMarkdown>
      </main>

      {/* Tags list */}
      {post.tags?.length > 0 && (
        <div className="flex flex-wrap gap-2 border-b border-slate-900 pb-8 mb-8">
          {post.tags.map((t) => (
            <Link
              key={t}
              to={`/?tag=${t}`}
              className="text-xs font-semibold px-3.5 py-1.5 bg-slate-900 border border-slate-850 hover:border-slate-700 text-slate-400 hover:text-white rounded-xl transition-all"
            >
              #{t}
            </Link>
          ))}
        </div>
      )}

      {/* Author Bio Card */}
      <div className="glass-panel border border-slate-900 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-6 mb-16">
        <Link to={`/profile/${post.author.username}`} className="flex-shrink-0">
          <img
            src={post.author.avatarUrl}
            alt={post.author.username}
            className="w-20 h-20 rounded-full border border-slate-800 bg-slate-800 object-cover"
          />
        </Link>
        <div className="space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <Link to={`/profile/${post.author.username}`} className="text-lg font-bold text-white hover:text-brand-400 transition-colors">
              {post.author.name || post.author.username}
            </Link>
            <span className="text-xs text-slate-500 font-mono hidden sm:inline">@{post.author.username}</span>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed max-w-xl">
            {post.author.bio || "This writer hasn't added a bio yet."}
          </p>
          <div>
            <Link
              to={`/profile/${post.author.username}`}
              className="text-xs font-semibold text-brand-400 hover:text-brand-300 transition-colors inline-flex items-center gap-0.5"
            >
              See all articles by this author <ArrowRight size={12} />
            </Link>
          </div>
        </div>
      </div>

      {/* Comments Area */}
      <section className="space-y-6">
        <div className="flex items-center space-x-2.5 border-b border-slate-900 pb-4">
          <MessageSquare size={20} className="text-brand-400" />
          <h2 className="text-xl font-bold text-white">
            Discussion ({comments.reduce((acc, c) => acc + 1 + (c.replies?.length || 0), 0)})
          </h2>
        </div>

        {/* Comment input form */}
        {isAuthenticated ? (
          <form onSubmit={handleAddCommentSubmit} className="space-y-4">
            <textarea
              value={newCommentBody}
              onChange={(e) => setNewCommentBody(e.target.value)}
              placeholder="What are your thoughts on this article? Add your comment..."
              required
              rows={3}
              className="w-full px-4 py-3 bg-slate-900/60 border border-slate-800 focus:border-brand-500 rounded-2xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500 transition-all resize-y leading-relaxed"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl text-xs font-bold gradient-button flex items-center gap-1.5"
              >
                <Send size={12} /> Post Comment
              </button>
            </div>
          </form>
        ) : (
          <div className="bg-slate-900/30 border border-slate-900 rounded-2xl p-5 text-center">
            <p className="text-slate-400 text-sm mb-3">Join the discussion by signing in.</p>
            <Link to="/login" className="px-4 py-2 rounded-xl text-xs font-bold gradient-button inline-block">
              Sign In to Comment
            </Link>
          </div>
        )}

        {/* Comments Tree list */}
        {commentsLoading ? (
          <div className="space-y-4 pt-4">
            {[1, 2].map((i) => (
              <div key={i} className="flex gap-4 animate-pulse">
                <div className="w-9 h-9 rounded-full bg-slate-900 shimmer"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 bg-slate-900 rounded shimmer w-1/4"></div>
                  <div className="h-3 bg-slate-900 rounded shimmer w-full"></div>
                </div>
              </div>
            ))}
          </div>
        ) : comments.length === 0 ? (
          <p className="text-slate-500 text-sm italic py-8 text-center">No comments posted yet. Be the first to start the discussion!</p>
        ) : (
          <div className="space-y-6 pt-4">
            {comments.map((comment) => (
              <div key={comment.id} className="space-y-4">
                
                {/* Root Comment Box */}
                <div className="glass-panel border border-slate-900/80 rounded-2xl p-5 relative">
                  
                  {/* Top Author Metadata */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2.5">
                      <img
                        src={comment.author.avatarUrl}
                        alt={comment.author.username}
                        className="w-8 h-8 rounded-full border border-slate-800 bg-slate-800 object-cover"
                      />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-200">{comment.author.name || comment.author.username}</span>
                          {comment.author.id === post.authorId && (
                            <span className="text-[9px] font-bold uppercase bg-brand-950 text-brand-400 px-1.5 py-0.5 rounded border border-brand-900/30">
                              Author
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-500">{formatDate(comment.createdAt)}</span>
                      </div>
                    </div>

                    {/* Actions dropdown/buttons (for own comment and not deleted) */}
                    {!comment.isDeleted && isAuthenticated && (
                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => {
                            setActiveReplyId(activeReplyId === comment.id ? null : comment.id);
                            setReplyBody('');
                          }}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-slate-900 transition-colors"
                          title="Reply"
                        >
                          <Reply size={14} />
                        </button>
                        {user.id === comment.authorId && (
                          <>
                            <button
                              onClick={() => {
                                setActiveEditCommentId(activeEditCommentId === comment.id ? null : comment.id);
                                setEditCommentBody(comment.body);
                              }}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-slate-900 transition-colors"
                              title="Edit"
                            >
                              <Edit size={14} />
                            </button>
                            <button
                              onClick={() => handleCommentDelete(comment.id)}
                              className="p-1.5 rounded-lg text-rose-500/60 hover:text-rose-400 hover:bg-rose-950/10 transition-colors"
                              title="Delete"
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Body Content / Edit Form */}
                  {activeEditCommentId === comment.id ? (
                    <form onSubmit={(e) => handleEditCommentSubmit(e, comment.id)} className="space-y-3 mt-2">
                      <textarea
                        value={editCommentBody}
                        onChange={(e) => setEditCommentBody(e.target.value)}
                        required
                        className="w-full px-3.5 py-2 bg-slate-900 border border-slate-800 focus:border-brand-500 rounded-xl text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-brand-500 transition-all"
                      />
                      <div className="flex items-center space-x-2 justify-end">
                        <button
                          type="button"
                          onClick={() => setActiveEditCommentId(null)}
                          className="px-3.5 py-1.5 rounded-xl border border-slate-800 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-3.5 py-1.5 rounded-xl text-xs font-bold gradient-button"
                        >
                          Update
                        </button>
                      </div>
                    </form>
                  ) : (
                    <p className={`text-sm leading-relaxed ${comment.isDeleted ? 'text-slate-500 italic' : 'text-slate-300'}`}>
                      {comment.body}
                    </p>
                  )}

                  {/* Reply Form */}
                  {activeReplyId === comment.id && (
                    <form onSubmit={(e) => handleAddReplySubmit(e, comment.id)} className="space-y-3 mt-4 border-t border-slate-900/50 pt-4">
                      <div className="flex items-start gap-2">
                        <CornerDownRight size={16} className="text-slate-500 mt-2.5 flex-shrink-0" />
                        <textarea
                          value={replyBody}
                          onChange={(e) => setReplyBody(e.target.value)}
                          placeholder={`Replying to ${comment.author.name || comment.author.username}...`}
                          required
                          className="flex-1 px-3.5 py-2 bg-slate-900 border border-slate-800 focus:border-brand-500 rounded-xl text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-brand-500 transition-all resize-y"
                        />
                      </div>
                      <div className="flex items-center space-x-2 justify-end">
                        <button
                          type="button"
                          onClick={() => setActiveReplyId(null)}
                          className="px-3.5 py-1.5 rounded-xl border border-slate-800 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-3.5 py-1.5 rounded-xl text-xs font-bold gradient-button flex items-center gap-1"
                        >
                          <Send size={10} /> Reply
                        </button>
                      </div>
                    </form>
                  )}

                </div>

                {/* Nested Replies list */}
                {comment.replies?.length > 0 && (
                  <div className="pl-6 sm:pl-10 space-y-4 border-l border-slate-900/80 ml-4 sm:ml-6">
                    {comment.replies.map((reply) => (
                      <div key={reply.id} className="bg-slate-900/10 border border-slate-950 rounded-2xl p-4 flex gap-3.5 relative">
                        <CornerDownRight size={16} className="text-slate-600 mt-2 flex-shrink-0" />
                        
                        <div className="flex-1 space-y-2.5">
                          {/* Reply Author */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              <img
                                src={reply.author.avatarUrl}
                                alt={reply.author.username}
                                className="w-6.5 h-6.5 rounded-full border border-slate-800 bg-slate-800 object-cover"
                              />
                              <div>
                                <div className="flex items-center gap-1">
                                  <span className="text-xs font-bold text-slate-200">{reply.author.name || reply.author.username}</span>
                                  {reply.author.id === post.authorId && (
                                    <span className="text-[8px] font-bold uppercase bg-brand-950 text-brand-400 px-1 py-0.2 rounded border border-brand-900/30">
                                      Author
                                    </span>
                                  )}
                                </div>
                                <span className="text-[9px] text-slate-500">{formatDate(reply.createdAt)}</span>
                              </div>
                            </div>

                            {/* Reply Actions */}
                            {isAuthenticated && user.id === reply.authorId && (
                              <div className="flex items-center space-x-0.5">
                                <button
                                  onClick={() => {
                                    setActiveEditCommentId(activeEditCommentId === reply.id ? null : reply.id);
                                    setEditCommentBody(reply.body);
                                  }}
                                  className="p-1 rounded text-slate-500 hover:text-slate-300 hover:bg-slate-900/80 transition-colors"
                                  title="Edit"
                                >
                                  <Edit size={12} />
                                </button>
                                <button
                                  onClick={() => handleCommentDelete(reply.id, comment.id)}
                                  className="p-1 rounded text-rose-500/60 hover:text-rose-400 hover:bg-rose-950/10 transition-colors"
                                  title="Delete"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Reply Body / Edit Form */}
                          {activeEditCommentId === reply.id ? (
                            <form onSubmit={(e) => handleEditCommentSubmit(e, reply.id, comment.id)} className="space-y-3">
                              <textarea
                                value={editCommentBody}
                                onChange={(e) => setEditCommentBody(e.target.value)}
                                required
                                className="w-full px-3.5 py-2 bg-slate-900 border border-slate-850 focus:border-brand-500 rounded-xl text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-brand-500 transition-all"
                              />
                              <div className="flex items-center space-x-2 justify-end">
                                <button
                                  type="button"
                                  onClick={() => setActiveEditCommentId(null)}
                                  className="px-3.5 py-1.5 rounded-xl border border-slate-800 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="submit"
                                  className="px-3.5 py-1.5 rounded-xl text-xs font-bold gradient-button"
                                >
                                  Update
                                </button>
                              </div>
                            </form>
                          ) : (
                            <p className="text-xs text-slate-300 leading-relaxed">{reply.body}</p>
                          )}
                        </div>

                      </div>
                    ))}
                  </div>
                )}

              </div>
            ))}
          </div>
        )}
      </section>

    </article>
  );
};

export default PostDetails;
