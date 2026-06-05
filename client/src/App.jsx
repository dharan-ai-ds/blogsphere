import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Context
import { AuthProvider } from './context/AuthContext';

// Components
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import Home from './pages/Home';
import PostDetails from './pages/PostDetails';
import Profile from './pages/Profile';
import LoginRegister from './pages/LoginRegister';
import CreateEditPost from './pages/CreateEditPost';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="flex flex-col min-h-screen">
          {/* Header Navigation */}
          <Navbar />
          
          {/* Main Application Routes */}
          <main className="flex-grow">
            <Routes>
              {/* Public Feed / Browse */}
              <Route path="/" element={<Home />} />
              
              {/* Public Authentication */}
              <Route path="/login" element={<LoginRegister mode="login" />} />
              <Route path="/register" element={<LoginRegister mode="register" />} />
              
              <Route path="/post/:slug" element={<PostDetails />} />
              <Route path="/posts/:slug" element={<PostDetails />} />
              <Route path="/profile/:username" element={<Profile />} />
              
              {/* Protected Member-only CRUD */}
              <Route
                path="/create"
                element={
                  <ProtectedRoute>
                    <CreateEditPost />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/edit/:slug"
                element={
                  <ProtectedRoute>
                    <CreateEditPost />
                  </ProtectedRoute>
                }
              />
              
              {/* Fallback to Home */}
              <Route path="*" element={<Home />} />
            </Routes>
          </main>

          {/* Footer Branding */}
          <Footer />
        </div>
        
        {/* Global Toast Notifications */}
        <ToastContainer
          position="bottom-right"
          autoClose={4000}
          hideProgressBar={false}
          newestOnTop={false}
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
          theme="dark"
        />
      </Router>
    </AuthProvider>
  );
}

export default App;
