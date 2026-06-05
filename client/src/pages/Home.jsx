import React, { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import api from '../api';
import { Search, Tag, Calendar, User as UserIcon, MessageSquare, ArrowRight, ArrowLeft } from 'lucide-react';
import { BlogCard } from '../components/BlogCard';
import { FlickeringGrid } from '../components/FlickeringGrid';

// Static popular tags list to seed sidebar filtering
const POPULAR_TAGS = ['Technology', 'Programming', 'Design', 'Life', 'Business', 'Web3', 'AI', 'Tutorial'];

const Home = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Pagination & Filters State
  const page = parseInt(searchParams.get('page')) || 1;
  const tag = searchParams.get('tag') || '';
  const searchInput = searchParams.get('search') || '';
  const [searchVal, setSearchVal] = useState(searchInput);
  const [meta, setMeta] = useState({
    totalPages: 1,
    totalPosts: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });

  useEffect(() => {
    setSearchVal(searchInput);
  }, [searchInput]);

  useEffect(() => {
    const fetchPosts = async () => {
      setLoading(true);
      setError('');
      try {
        const params = {
          page,
          limit: 6,
          ...(tag && { tag }),
          ...(searchInput && { search: searchInput })
        };
        
        const res = await api.get('/posts', { params });
        setPosts(res.data.posts);
        setMeta(res.data.meta);
      } catch (err) {
        console.error('Error fetching posts:', err);
        setError('Failed to load posts. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchPosts();
  }, [page, tag, searchInput]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearchParams((prev) => {
      if (searchVal.trim()) {
        prev.set('search', searchVal);
      } else {
        prev.delete('search');
      }
      prev.set('page', '1'); // Reset to page 1
      return prev;
    });
  };

  const handleTagClick = (clickedTag) => {
    setSearchParams((prev) => {
      if (tag === clickedTag) {
        // Toggle off if clicking the active tag
        prev.delete('tag');
      } else {
        prev.set('tag', clickedTag);
      }
      prev.set('page', '1');
      return prev;
    });
  };

  const handleClearFilters = () => {
    setSearchParams({});
    setSearchVal('');
  };

  const handlePageChange = (newPage) => {
    setSearchParams((prev) => {
      prev.set('page', newPage.toString());
      return prev;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Helper for formatting date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  // Helper for generating gradients if cover image is missing
  const getGradientSeed = (id) => {
    const gradients = [
      'from-brand-600 to-indigo-800',
      'from-violet-600 to-purple-800',
      'from-blue-600 to-sky-800',
      'from-indigo-600 to-rose-800',
      'from-fuchsia-600 to-pink-800',
    ];
    // Hash based on string length/char codes
    const code = id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return gradients[code % gradients.length];
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Hero Banner */}
      {!tag && !searchInput && page === 1 && (
        <div className="relative rounded-3xl overflow-hidden mb-12 bg-gradient-to-r from-slate-900 to-brand-950/40 border border-slate-900 shadow-2xl min-h-[250px]">
          <div className="absolute inset-0 z-0" style={{maskImage: "linear-gradient(to top, transparent 25%, black 95%)"}}>
            <FlickeringGrid squareSize={4} gridGap={6} color="#6B7280" maxOpacity={0.2} flickerChance={0.05} className="absolute inset-0" />
          </div>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-brand-600/10 via-transparent to-transparent opacity-60 z-0"></div>
          <div className="relative z-10 px-8 py-16 sm:px-12 sm:py-20 md:max-w-3xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-brand-500/10 text-brand-400 border border-brand-500/20 mb-6 animate-pulse">
              Welcome to BlogSphere
            </span>
            <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight leading-tight">
              Share your stories. <br />
              <span className="gradient-text">Empower your ideas.</span>
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-400 leading-relaxed">
              Explore professional insights, programming tutorials, design deep-dives, and creative stories written by our community.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/create" className="px-6 py-3.5 rounded-xl font-semibold text-sm gradient-button flex items-center gap-2">
                Start Writing <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Main Grid: Left Feed, Right Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Post Feed */}
        <main className="lg:col-span-8 space-y-8">
          {/* Section Header */}
          <div className="flex items-center justify-between border-b border-slate-900 pb-4">
            <h2 className="text-2xl font-bold tracking-tight text-white">
              {tag ? `Tag: ${tag}` : searchInput ? `Search results for "${searchInput}"` : 'Recent Articles'}
            </h2>
            {(tag || searchInput) && (
              <button
                onClick={handleClearFilters}
                className="text-xs font-semibold text-brand-400 hover:text-brand-300 transition-colors"
              >
                Clear Filters
              </button>
            )}
          </div>

          {/* Loading Skeletons */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="glass-panel border border-slate-900 rounded-2xl overflow-hidden h-96 flex flex-col animate-pulse">
                  <div className="h-48 bg-slate-900 shimmer"></div>
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2.5">
                      <div className="h-4 bg-slate-900 rounded shimmer w-1/3"></div>
                      <div className="h-6 bg-slate-900 rounded shimmer w-3/4"></div>
                      <div className="h-4 bg-slate-900 rounded shimmer w-full"></div>
                    </div>
                    <div className="flex items-center space-x-3 mt-4">
                      <div className="w-8 h-8 rounded-full bg-slate-900 shimmer"></div>
                      <div className="h-3 bg-slate-900 rounded shimmer w-1/4"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-16 bg-slate-900/20 border border-slate-900 rounded-2xl">
              <p className="text-slate-400 mb-4">{error}</p>
              <button
                onClick={() => setSearchParams(searchParams)} // Trigger reload
                className="px-4 py-2 text-sm font-semibold gradient-button rounded-xl"
              >
                Retry
              </button>
            </div>
          ) : posts.length === 0 ? (
            <div className="text-center py-20 bg-slate-900/20 border border-slate-900 rounded-3xl">
              <span className="inline-flex p-4 rounded-full bg-slate-900 border border-slate-800 text-slate-500 mb-4">
                <Tag size={32} />
              </span>
              <h3 className="text-xl font-bold text-white mb-2">No articles found</h3>
              <p className="text-slate-400 max-w-sm mx-auto text-sm mb-6">
                We couldn't find any articles matching your search query or tag. Try adjusting your filters.
              </p>
              <button onClick={handleClearFilters} className="px-5 py-2.5 rounded-xl text-sm font-semibold gradient-button">
                Clear Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {posts.map((post) => (
                  <BlogCard
                    key={post.id}
                    url={`/posts/${post.slug}`}
                    title={post.title}
                    description={post.body.replace(/[#*`\[\]]/g, '')}
                    date={formatDate(post.createdAt)}
                    thumbnail={post.coverImageUrl}
                  />
                ))}
              </div>

              {/* Pagination Controls */}
              {meta.totalPages > 1 && (
                <div className="flex items-center justify-between pt-6 border-t border-slate-900">
                  <button
                    disabled={!meta.hasPrevPage}
                    onClick={() => handlePageChange(page - 1)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold border border-slate-900 text-slate-400 hover:text-white hover:bg-slate-900/50 disabled:opacity-30 disabled:hover:bg-transparent transition-all"
                  >
                    <ArrowLeft size={16} /> Prev
                  </button>
                  <span className="text-sm text-slate-500 font-medium">
                    Page {meta.page} of {meta.totalPages}
                  </span>
                  <button
                    disabled={!meta.hasNextPage}
                    onClick={() => handlePageChange(page + 1)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold border border-slate-900 text-slate-400 hover:text-white hover:bg-slate-900/50 disabled:opacity-30 disabled:hover:bg-transparent transition-all"
                  >
                    Next <ArrowRight size={16} />
                  </button>
                </div>
              )}
            </>
          )}
        </main>

        {/* Right Column: Sidebar */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Search Card */}
          <div className="glass-panel border border-slate-900 rounded-3xl p-6 shadow-md">
            <h3 className="text-base font-bold text-white mb-4">Search Articles</h3>
            <form onSubmit={handleSearchSubmit} className="relative">
              <input
                type="text"
                value={searchVal}
                onChange={(e) => setSearchVal(e.target.value)}
                placeholder="Type keywords..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-900/60 border border-slate-800 focus:border-brand-500 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500 transition-all"
              />
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                <Search size={16} />
              </div>
              <button type="submit" className="hidden">Search</button>
            </form>
          </div>

          {/* Popular Tags */}
          <div className="glass-panel border border-slate-900 rounded-3xl p-6 shadow-md">
            <h3 className="text-base font-bold text-white mb-4">Popular Tags</h3>
            <div className="flex flex-wrap gap-2">
              {POPULAR_TAGS.map((t) => {
                const isSelected = tag === t;
                return (
                  <button
                    key={t}
                    onClick={() => handleTagClick(t)}
                    className={`text-xs px-3 py-1.5 rounded-xl font-medium border transition-all ${
                      isSelected
                        ? 'bg-brand-600 border-brand-500 text-white shadow-lg shadow-indigo-950/20'
                        : 'bg-slate-900/40 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-900 hover:border-slate-700'
                    }`}
                  >
                    #{t}
                  </button>
                );
              })}
            </div>
          </div>

          {/* About Widget */}
          <div className="glass-panel border border-slate-900 rounded-3xl p-6 shadow-md">
            <h3 className="text-base font-bold text-white mb-3">About BlogSphere</h3>
            <p className="text-xs text-slate-400 leading-relaxed mb-4">
              BlogSphere is a premium blogging platform built with React, Node.js, Express, and PostgreSQL. It supports markdown editing, nested comments, and responsive designs.
            </p>
            <div className="border-t border-slate-800 pt-4 text-center">
              <p className="text-[10px] text-slate-500 font-mono">Status: Connected to Node Server</p>
            </div>
          </div>
        </aside>

      </div>
    </div>
  );
};

export default Home;
