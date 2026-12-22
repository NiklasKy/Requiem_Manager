import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Box } from '@mui/material';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import AuthCallback from './pages/AuthCallback';
import Unauthorized from './pages/Unauthorized';
import LandingPage from './pages/LandingPage';

const MemberHome = React.lazy(() => import('./pages/MemberHome'));
const Dashboard = React.lazy(() => import('./pages/Dashboard'));
const Users = React.lazy(() => import('./pages/Users'));
const UserDetail = React.lazy(() => import('./pages/UserDetail'));
const RecentChanges = React.lazy(() => import('./pages/RecentChanges'));
const AdminPanel = React.lazy(() => import('./pages/AdminPanel'));
const Profile = React.lazy(() => import('./pages/Profile'));
const Events = React.lazy(() => import('./pages/Events'));
const Leaderboard = React.lazy(() => import('./pages/Leaderboard'));
const News = React.lazy(() => import('./pages/News'));

/**
 * Layout wrapper for all authenticated pages.
 * Navbar takes its natural height; content area fills the rest
 * with overflow-y: auto so pages can scroll when needed.
 */
const AuthLayout = ({ children }) => (
  <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
    <Navbar />
    <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'hidden', bgcolor: '#08080f' }}>
      <React.Suspense fallback={<Box role="status" sx={{ p: 3 }}>Loading...</Box>}>
        {children}
      </React.Suspense>
    </Box>
  </Box>
);

// Root route: public landing page or member home depending on auth state
const RootRoute = () => {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated()) {
    return (
      <ProtectedRoute>
        <AuthLayout>
          <MemberHome />
        </AuthLayout>
      </ProtectedRoute>
    );
  }
  return <LandingPage />;
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <div className="app">
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<RootRoute />} />
              <Route path="/login" element={<Login />} />
              <Route path="/auth/callback" element={<AuthCallback />} />
              <Route path="/unauthorized" element={<Unauthorized />} />

              {/* Protected routes â€” all wrapped in AuthLayout */}
              <Route
                path="/*"
                element={
                  <ProtectedRoute>
                    <AuthLayout>
                      <Routes>
                        <Route path="/profile" element={<Profile />} />
                        <Route path="/events" element={<Events />} />
                        <Route path="/leaderboard" element={<Leaderboard />} />
                        <Route path="/news" element={<News />} />
                        <Route path="/changes" element={<RecentChanges />} />
                        <Route path="/users" element={<Users />} />
                        <Route path="/users/:userId" element={<UserDetail />} />
                        <Route
                          path="/dashboard"
                          element={
                            <ProtectedRoute requireAdmin={true}>
                              <Dashboard />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/admin"
                          element={
                            <ProtectedRoute requireAdmin={true}>
                              <AdminPanel />
                            </ProtectedRoute>
                          }
                        />
                      </Routes>
                    </AuthLayout>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </div>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
