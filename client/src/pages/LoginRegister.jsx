import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { Mail, Lock, User as UserIcon, BookOpen, AlertCircle, ArrowRight } from 'lucide-react';

const LoginRegister = ({ mode = 'login' }) => {
  const { login, register, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Form State
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Redirect if already authenticated
  const from = location.state?.from?.pathname || '/';

  useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, from]);

  // Reset errors when mode changes
  useEffect(() => {
    setFieldErrors({});
    setGeneralError('');
  }, [mode]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setGeneralError('');
    setIsSubmitting(true);

    if (mode === 'login') {
      const result = await login(email, password);
      setIsSubmitting(false);
      if (result.success) {
        toast.success('Welcome back to BlogSphere!');
        navigate(from, { replace: true });
      } else {
        setGeneralError(result.error);
        toast.error(result.error);
      }
    } else {
      const result = await register(email, username, password, name);
      setIsSubmitting(false);
      if (result.success) {
        toast.success(result.message || 'Registration successful! Please login.');
        // Redirect to login page
        navigate('/login');
      } else {
        if (result.errors) {
          setFieldErrors(result.errors);
          // Highlight first error in toast
          const firstErrKey = Object.keys(result.errors)[0];
          const firstErrMsg = result.errors[firstErrKey][0];
          toast.error(`${firstErrKey}: ${firstErrMsg}`);
        } else {
          setGeneralError('Registration failed. Please try again.');
          toast.error('Registration failed.');
        }
      }
    }
  };

  const isLogin = mode === 'login';

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 glass-panel border border-slate-900 rounded-3xl p-8 sm:p-10 shadow-2xl relative overflow-hidden">
        {/* Decorative ambient light */}
        <div className="absolute -top-16 -left-16 w-32 h-32 bg-brand-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-16 -right-16 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>

        {/* Logo and Header */}
        <div className="text-center">
          <Link to="/" className="inline-flex items-center space-x-2 text-white justify-center">
            <div className="bg-gradient-to-tr from-brand-600 to-indigo-500 p-2.5 rounded-xl text-white shadow-lg">
              <BookOpen size={24} className="stroke-[2.5]" />
            </div>
            <span className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-white to-indigo-300 bg-clip-text text-transparent">
              BlogSphere
            </span>
          </Link>
          <h2 className="mt-6 text-3xl font-extrabold text-white">
            {isLogin ? 'Sign in to your account' : 'Create a new account'}
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Or{' '}
            <Link
              to={isLogin ? '/register' : '/login'}
              className="font-medium text-brand-400 hover:text-brand-300 transition-colors inline-flex items-center gap-0.5"
            >
              {isLogin ? 'start your blogging journey today' : 'log in to your existing account'}
              <ArrowRight size={12} className="mt-0.5" />
            </Link>
          </p>
        </div>

        {/* General Error Alert */}
        {generalError && (
          <div className="bg-rose-950/20 border border-rose-800/40 rounded-xl p-4 flex items-start space-x-3 text-sm text-rose-300 animate-in fade-in duration-200">
            <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
            <span>{generalError}</span>
          </div>
        )}

        {/* Form */}
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-4">
            {/* Full Name (Register Only) */}
            {!isLogin && (
              <div>
                <label htmlFor="name" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <UserIcon size={18} />
                  </div>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="John Doe"
                    className={`block w-full pl-10 pr-4 py-3 bg-slate-900/60 border ${
                      fieldErrors.name ? 'border-rose-500/80 focus:ring-rose-500' : 'border-slate-800 focus:border-brand-500'
                    } rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500 transition-all text-sm`}
                  />
                </div>
                {fieldErrors.name && (
                  <p className="mt-1 text-xs text-rose-400 flex items-center gap-1">
                    <AlertCircle size={12} /> {fieldErrors.name[0]}
                  </p>
                )}
              </div>
            )}

            {/* Username (Register Only) */}
            {!isLogin && (
              <div>
                <label htmlFor="username" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                  Username
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <span className="text-sm font-semibold">@</span>
                  </div>
                  <input
                    id="username"
                    name="username"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="johndoe"
                    className={`block w-full pl-10 pr-4 py-3 bg-slate-900/60 border ${
                      fieldErrors.username ? 'border-rose-500/80 focus:ring-rose-500' : 'border-slate-800 focus:border-brand-500'
                    } rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500 transition-all text-sm`}
                  />
                </div>
                {fieldErrors.username && (
                  <p className="mt-1 text-xs text-rose-400 flex items-center gap-1">
                    <AlertCircle size={12} /> {fieldErrors.username[0]}
                  </p>
                )}
              </div>
            )}

            {/* Email Address */}
            <div>
              <label htmlFor="email-address" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Mail size={18} />
                </div>
                <input
                  id="email-address"
                  name="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className={`block w-full pl-10 pr-4 py-3 bg-slate-900/60 border ${
                    fieldErrors.email ? 'border-rose-500/80 focus:ring-rose-500' : 'border-slate-800 focus:border-brand-500'
                  } rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500 transition-all text-sm`}
                />
              </div>
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-rose-400 flex items-center gap-1">
                  <AlertCircle size={12} /> {fieldErrors.email[0]}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Lock size={18} />
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`block w-full pl-10 pr-4 py-3 bg-slate-900/60 border ${
                    fieldErrors.password ? 'border-rose-500/80 focus:ring-rose-500' : 'border-slate-800 focus:border-brand-500'
                  } rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500 transition-all text-sm`}
                />
              </div>
              {fieldErrors.password && (
                <p className="mt-1 text-xs text-rose-400 flex items-center gap-1">
                  <AlertCircle size={12} /> {fieldErrors.password[0]}
                </p>
              )}
            </div>
          </div>

          {/* Submit Button */}
          <div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex justify-center py-3.5 px-4 border border-transparent rounded-xl text-sm font-semibold text-white gradient-button focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-950 focus:ring-brand-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all relative overflow-hidden group"
            >
              {isSubmitting ? (
                <div className="w-5 h-5 rounded-full border-2 border-slate-300 border-t-transparent animate-spin"></div>
              ) : (
                <span className="flex items-center gap-1.5">
                  {isLogin ? 'Sign In' : 'Create Account'}
                </span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LoginRegister;
