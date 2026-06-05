import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { Save, Eye, Edit2, FileText, Image, Tag as TagIcon, Plus, X, ArrowLeft } from 'lucide-react';

const CreateEditPost = () => {
  const { slug } = useParams(); // If present, we are in edit mode
  const navigate = useNavigate();
  const { user } = useAuth();
  const isEditMode = !!slug;

  // Form State
  const [postId, setPostId] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [status, setStatus] = useState('DRAFT'); // DRAFT or PUBLISHED

  // UI State
  const [activeTab, setActiveTab] = useState('write'); // 'write' or 'preview'
  const [loading, setLoading] = useState(isEditMode);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  // Fetch post details if in edit mode
  useEffect(() => {
    if (isEditMode) {
      const fetchPostDetails = async () => {
        try {
          const res = await api.get(`/posts/${slug}`);
          const post = res.data;

          // Check if the current user is the author or an admin
          if (post.authorId !== user?.id && user?.role !== 'ADMIN') {
            toast.error('You are not authorized to edit this post.');
            navigate('/');
            return;
          }

          setPostId(post.id);
          setTitle(post.title);
          setBody(post.body);
          setCoverImageUrl(post.coverImageUrl || '');
          setTags(post.tags || []);
          setStatus(post.status);
        } catch (err) {
          console.error('Error fetching post:', err);
          toast.error('Failed to load article details.');
          navigate('/');
        } finally {
          setLoading(false);
        }
      };

      fetchPostDetails();
    }
  }, [slug, isEditMode, navigate, user]);

  // Tag list helpers
  const handleAddTag = (e) => {
    e.preventDefault();
    const cleanTag = tagInput.trim();
    if (cleanTag && !tags.includes(cleanTag)) {
      setTags([...tags, cleanTag]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddTag(e);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});

    if (!title.trim()) {
      setFieldErrors({ title: ['Title is required'] });
      toast.error('Title is required');
      return;
    }
    if (body.trim().length < 10) {
      setFieldErrors({ body: ['Body content must be at least 10 characters'] });
      toast.error('Article content is too short');
      return;
    }

    setSaving(true);
    const postPayload = {
      title,
      body,
      tags,
      coverImageUrl: coverImageUrl.trim() || undefined,
      status,
    };

    try {
      let res;
      if (isEditMode) {
        res = await api.put(`/posts/${postId}`, postPayload);
        toast.success('Article updated successfully!');
      } else {
        res = await api.post('/posts', postPayload);
        toast.success('Article published successfully!');
      }

      // Redirect to the post's page
      navigate(`/post/${res.data.slug}`);
    } catch (err) {
      console.error('Error saving post:', err);
      if (err.response?.data?.errors) {
        setFieldErrors(err.response.data.errors);
        toast.error('Please correct the highlighted errors.');
      } else {
        const errMsg = err.response?.data?.error || 'Failed to save article. Please try again.';
        toast.error(errMsg);
      }
    } finally {
      setSaving(false);
    }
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

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Back button */}
      <div className="mb-6">
        <Link
          to={isEditMode ? `/post/${slug}` : '/'}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft size={14} /> Back to {isEditMode ? 'Article' : 'Feed'}
        </Link>
      </div>

      {/* Main Form container */}
      <form onSubmit={handleSubmit} className="space-y-8">
        
        {/* Header and Action buttons */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-900 pb-6">
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              {isEditMode ? 'Edit Article' : 'Write a New Article'}
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Create a rich blogging experience using Markdown formatting.
            </p>
          </div>
          <div className="flex items-center space-x-3 w-full sm:w-auto">
            {/* Status Select */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 flex items-center gap-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Status:</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="bg-transparent text-sm font-semibold text-white focus:outline-none cursor-pointer"
              >
                <option value="DRAFT" className="bg-slate-900 text-slate-300">Draft</option>
                <option value="PUBLISHED" className="bg-slate-900 text-slate-300">Published</option>
              </select>
            </div>

            {/* Save Button */}
            <button
              type="submit"
              disabled={saving}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold gradient-button disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? (
                <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin"></div>
              ) : (
                <>
                  <Save size={16} />
                  <span>{isEditMode ? 'Update' : 'Publish'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Input fields */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          
          {/* Main write panel */}
          <div className="md:col-span-8 space-y-6">
            
            {/* Title */}
            <div>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter a catchy title..."
                className={`w-full bg-transparent border-b ${
                  fieldErrors.title ? 'border-rose-500' : 'border-slate-800 focus:border-brand-500'
                } py-3 text-2xl sm:text-3xl font-black text-white placeholder-slate-600 focus:outline-none transition-colors`}
              />
              {fieldErrors.title && (
                <p className="mt-1.5 text-xs text-rose-400">{fieldErrors.title[0]}</p>
              )}
            </div>

            {/* Tabs for Write / Preview */}
            <div className="border-b border-slate-900 flex space-x-4">
              <button
                type="button"
                onClick={() => setActiveTab('write')}
                className={`pb-2.5 text-sm font-semibold border-b-2 flex items-center gap-1.5 transition-colors ${
                  activeTab === 'write'
                    ? 'border-brand-500 text-white'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <Edit2 size={14} /> Write
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('preview')}
                className={`pb-2.5 text-sm font-semibold border-b-2 flex items-center gap-1.5 transition-colors ${
                  activeTab === 'preview'
                    ? 'border-brand-500 text-white'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <Eye size={14} /> Preview
              </button>
            </div>

            {/* Markdown Text Area or Preview */}
            {activeTab === 'write' ? (
              <div>
                <textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Tell your story... You can use markdown formats like # Headers, **bold**, *italics*, [links](url), code blocks, and images."
                  className={`w-full min-h-[400px] bg-slate-900/30 border ${
                    fieldErrors.body ? 'border-rose-500' : 'border-slate-900 focus:border-slate-800'
                  } rounded-2xl p-5 text-base text-slate-300 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-slate-800 transition-all font-sans leading-relaxed resize-y`}
                />
                {fieldErrors.body && (
                  <p className="mt-1 text-xs text-rose-400">{fieldErrors.body[0]}</p>
                )}
              </div>
            ) : (
              <div className="w-full min-h-[400px] bg-slate-900/10 border border-slate-900 rounded-2xl p-6 overflow-y-auto max-h-[600px]">
                {body.trim() ? (
                  <div className="markdown-content">
                    <ReactMarkdown>{body}</ReactMarkdown>
                  </div>
                ) : (
                  <div className="h-full flex items-center justify-center text-slate-600 text-sm italic py-20">
                    Nothing to preview. Start writing in the editor tab!
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sidebar configurations */}
          <div className="md:col-span-4 space-y-6">
            
            {/* Cover Image Widget */}
            <div className="glass-panel border border-slate-900 rounded-3xl p-6 shadow-md">
              <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-1.5">
                <Image size={16} className="text-slate-400" /> Cover Image
              </h3>
              <div className="space-y-4">
                <input
                  type="text"
                  value={coverImageUrl}
                  onChange={(e) => setCoverImageUrl(e.target.value)}
                  placeholder="https://example.com/image.jpg"
                  className="w-full px-3.5 py-2.5 bg-slate-900/60 border border-slate-800 focus:border-brand-500 rounded-xl text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-brand-500 transition-all"
                />
                {coverImageUrl.trim() && (
                  <div className="relative rounded-xl overflow-hidden border border-slate-800 aspect-video bg-slate-900">
                    <img
                      src={coverImageUrl}
                      alt="Cover Preview"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                    <div className="absolute inset-0 hidden items-center justify-center bg-slate-900 text-[10px] text-rose-400 p-2 text-center">
                      Invalid Image URL
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Tags Widget */}
            <div className="glass-panel border border-slate-900 rounded-3xl p-6 shadow-md">
              <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-1.5">
                <TagIcon size={16} className="text-slate-400" /> Tags
              </h3>
              
              <div className="space-y-4">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Add tag (e.g. Tutorial)"
                    className="flex-1 px-3.5 py-2.5 bg-slate-900/60 border border-slate-800 focus:border-brand-500 rounded-xl text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-brand-500 transition-all"
                  />
                  <button
                    type="button"
                    onClick={handleAddTag}
                    className="p-2.5 rounded-xl bg-slate-900 border border-slate-850 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
                  >
                    <Plus size={16} />
                  </button>
                </div>

                {tags.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {tags.map((t) => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold bg-brand-950/40 border border-brand-900/60 text-brand-300 pl-2.5 pr-1 py-1 rounded-md"
                      >
                        #{t}
                        <button
                          type="button"
                          onClick={() => handleRemoveTag(t)}
                          className="p-0.5 rounded-full hover:bg-brand-900/60 text-brand-400 hover:text-white transition-colors"
                        >
                          <X size={10} />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 italic">No tags added yet. Tags help users discover your articles.</p>
                )}
              </div>
            </div>

            {/* Markdown Guide Widget */}
            <div className="glass-panel border border-slate-900 rounded-3xl p-5 shadow-md">
              <h3 className="text-sm font-bold text-white mb-2.5 flex items-center gap-1.5">
                <FileText size={16} className="text-slate-400" /> Editor Guide
              </h3>
              <div className="space-y-2 text-[11px] text-slate-400 leading-normal">
                <p><code className="bg-slate-900 px-1 py-0.5 rounded text-indigo-300 font-mono"># Header 1</code> - Large Header</p>
                <p><code className="bg-slate-900 px-1 py-0.5 rounded text-indigo-300 font-mono">## Header 2</code> - Medium Header</p>
                <p><code className="bg-slate-900 px-1 py-0.5 rounded text-indigo-300 font-mono">**text**</code> - Bold Text</p>
                <p><code className="bg-slate-900 px-1 py-0.5 rounded text-indigo-300 font-mono">`code`</code> - Inline Code</p>
                <p><code className="bg-slate-900 px-1 py-0.5 rounded text-indigo-300 font-mono">```js ... ```</code> - Code Block</p>
                <p><code className="bg-slate-900 px-1 py-0.5 rounded text-indigo-300 font-mono">[Link](http://...)</code> - Anchor Link</p>
                <p><code className="bg-slate-900 px-1 py-0.5 rounded text-indigo-300 font-mono">![alt](http://...)</code> - Embed Image</p>
              </div>
            </div>

          </div>

        </div>

      </form>
    </div>
  );
};

export default CreateEditPost;
