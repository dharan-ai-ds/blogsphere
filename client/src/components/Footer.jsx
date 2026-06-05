import React from 'react';
import { BookOpen } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-slate-900 border-t border-slate-900/60 py-8 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between space-y-4 md:space-y-0">
          <div className="flex items-center space-x-2">
            <div className="bg-slate-900 border border-slate-800 p-1.5 rounded-lg text-brand-400">
              <BookOpen size={16} />
            </div>
            <span className="text-sm font-semibold text-slate-300">BlogSphere</span>
          </div>
          <p className="text-xs text-slate-500">
            &copy; {new Date().getFullYear()} BlogSphere. Built with React, Tailwind, and Node.js. All rights reserved.
          </p>
          <div className="flex space-x-4 text-xs text-slate-400">
            <span className="hover:text-white cursor-pointer transition-colors">Privacy Policy</span>
            <span className="hover:text-white cursor-pointer transition-colors">Terms of Service</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
