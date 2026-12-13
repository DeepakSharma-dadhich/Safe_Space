import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useAuthStore } from './store/authStore'
import Layout from './components/Layout'
import Login from './pages/Login'
import Register from './pages/Register'
import Home from './pages/Home'
import Chat from './pages/Chat'
import Community from './pages/Community'
import Skills from './pages/Skills'
import Profile from './pages/Profile'
import UserProfile from './pages/UserProfile'
import FakeCall from './pages/FakeCall'
import CommunityDetail from './pages/CommunityDetail'
import AICompanion from './pages/AICompanion'
import Admin from './pages/Admin'

function App() {
  const { token, user } = useAuthStore()

  return (
    <Router>
      <Toaster position="top-right" />
      <Routes>
        <Route path="/" element={<Navigate to={token ? "/home" : "/login"} />} />
        <Route path="/login" element={!token ? <Login /> : <Navigate to="/home" />} />
        <Route path="/register" element={!token ? <Register /> : <Navigate to="/home" />} />

        {/* Protected routes with Layout */}
        <Route path="/home" element={token ? <Layout><Home /></Layout> : <Navigate to="/login" />} />
        <Route path="/chat" element={token ? <Layout><Chat /></Layout> : <Navigate to="/login" />} />
        <Route path="/community" element={token ? <Layout><Community /></Layout> : <Navigate to="/login" />} />
        <Route path="/skills" element={token ? <Layout><Skills /></Layout> : <Navigate to="/login" />} />
        <Route path="/profile" element={token ? <Layout><Profile /></Layout> : <Navigate to="/login" />} />
        <Route path="/user/:id" element={token ? <Layout><UserProfile /></Layout> : <Navigate to="/login" />} />
        <Route path="/fakecall" element={token ? <Layout><FakeCall /></Layout> : <Navigate to="/login" />} />
        <Route path="/community/:id" element={token ? <Layout><CommunityDetail /></Layout> : <Navigate to="/login" />} />
        <Route path="/ai" element={token ? <Layout><AICompanion /></Layout> : <Navigate to="/login" />} />
        <Route path="/admin" element={token && user?.isAdmin ? <Layout><Admin /></Layout> : <Navigate to={token ? "/home" : "/login"} />} />
        <Route path="*" element={<Navigate to={token ? "/home" : "/login"} />} />

      </Routes>
    </Router>
  )
}

export default App