import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { registerPushNotifications } from '../services/pushService'
import { connectSocket } from '../services/socketService'
import FakeCallOverlay from './FakeCallOverlay'
import axios from 'axios'
import toast from 'react-hot-toast'

const navItems = [
  { icon: '🏠', label: 'Home', path: '/home' },
  { icon: '💬', label: 'Chat', path: '/chat' },
  { icon: '🏘️', label: 'Communities', path: '/community' },
  { icon: '🎯', label: 'Skills', path: '/skills' },
  { icon: '🤖', label: 'AI Companion', path: '/ai' },
  { icon: '📞', label: 'Fake Call', path: '/fakecall' },
]

export default function Layout({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout, token, updateUser } = useAuthStore()
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [showNotifications, setShowNotifications] = useState(false)

  const API = import.meta.env.VITE_API_URL

  const fetchNotifications = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/notifications`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setNotifications(data.notifications)
      setUnreadCount(data.unreadCount)
    } catch (err) {
      console.log(err)
    }
  }, [API, token])

  const syncUser = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (data?.user) {
        updateUser(data.user)
      }
    } catch (err) {
      if (err.response?.status === 401) {
        logout()
        navigate('/login')
      }
    }
  }, [API, token, updateUser, logout, navigate])

  useEffect(() => {
    const socket = connectSocket(token)
    socket.emit('join_personal_room')

    const onNewNotification = (notif) => {
      setNotifications(prev => [notif, ...prev].slice(0, 20))
      setUnreadCount(prev => prev + 1)
      toast(notif.message, { icon: '🔔' })
    }

    socket.on('new_notification', onNewNotification)

    const initTimer = setTimeout(() => {
      fetchNotifications()
      syncUser()
      registerPushNotifications(token)
    }, 0)
    const interval = setInterval(fetchNotifications, 30000)
    return () => {
      clearTimeout(initTimer)
      clearInterval(interval)
      socket.off('new_notification', onNewNotification)
    }
  }, [fetchNotifications, syncUser, token])

  const markAllRead = async () => {
    try {
      await axios.put(`${API}/notifications/read`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setUnreadCount(0)
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })))
    } catch (err) {
      console.log(err)
    }
  }

  const handleLogout = () => {
    logout()
    toast.success('Logged out!')
    navigate('/login')
  }

  const timeAgo = (date) => {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000)
    if (seconds < 60) return 'just now'
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
    return `${Math.floor(seconds / 86400)}d ago`
  }

  const notificationIcons = {
    skill_request: '🎯',
    skill_accepted: '✅',
    skill_rejected: '❌',
    post_like: '❤️',
    chat_request: '💬',
    chat_accepted: '🤝',
    daily_win: '🏆'
  }

  const visibleNavItems = user?.isAdmin
    ? [...navItems, { icon: '🛡️', label: 'Admin', path: '/admin' }]
    : navItems

  const isMuted = user?.mutedUntil && new Date(user.mutedUntil) > new Date()

  const currentPage =
    visibleNavItems.find(item => item.path === location.pathname)?.label || 'Safe Space'

  return (
    <>
      <style>{`
        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }

        body {
          font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          background: #08080d;
        }

        .layout-wrapper {
          display: flex;
          min-height: 100vh;
          background:
            radial-gradient(circle at top left, rgba(94, 174, 158, 0.11), transparent 36%),
            radial-gradient(circle at bottom right, rgba(124, 92, 191, 0.14), transparent 38%),
            #08080d;
          color: #fff;
        }

        .sidebar {
          width: 240px;
          min-height: 100vh;
          background: rgba(15, 15, 22, 0.92);
          border-right: 1px solid rgba(255,255,255,0.08);
          display: flex;
          flex-direction: column;
          padding: 26px 14px;
          position: fixed;
          top: 0;
          left: 0;
          bottom: 0;
          z-index: 100;
          backdrop-filter: blur(18px);
        }

        .logo-area {
          margin-bottom: 26px;
          padding: 0 10px 22px;
          border-bottom: 1px solid rgba(255,255,255,0.08);
        }

        .logo-row {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        @keyframes calmBreathe {
          0%, 100% { transform: scale(1); box-shadow: 0 0 18px rgba(126, 200, 184, 0.22); }
          50% { transform: scale(1.05); box-shadow: 0 0 26px rgba(157, 130, 220, 0.34); }
        }

        .logo-icon {
          width: 42px;
          height: 42px;
          border-radius: 50%;
          background: radial-gradient(circle at 30% 30%, rgba(126, 200, 184, 0.28), rgba(124, 92, 191, 0.28));
          border: 1px solid rgba(167, 215, 205, 0.35);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          animation: calmBreathe 6s ease-in-out infinite;
        }

        .logo {
          color: #f5f3ff;
          font-size: 21px;
          font-weight: 700;
          letter-spacing: -0.3px;
        }

        .tagline {
          color: #98a2b3;
          font-size: 12px;
          margin-top: 4px;
          line-height: 1.4;
        }

        .nav {
          display: flex;
          flex-direction: column;
          gap: 6px;
          flex: 1;
        }

        .nav-item {
          display: flex;
          align-items: center;
          padding: 12px 16px;
          border-radius: 12px;
          cursor: pointer;
          color: #9ca3af;
          font-size: 14.5px;
          transition: all 0.2s ease;
          border: 1px solid transparent;
        }

        .nav-item:hover {
          background: rgba(255,255,255,0.06);
          color: #fff;
          transform: translateX(3px);
        }

        .nav-item.active {
          background: linear-gradient(135deg, rgba(124, 92, 191, 0.95), rgba(75, 52, 126, 0.9));
          color: #fff;
          border: 1px solid rgba(255,255,255,0.14);
          box-shadow: 0 12px 28px rgba(124, 92, 191, 0.24);
        }

        .nav-icon {
          font-size: 20px;
          width: 24px;
          text-align: center;
        }

        .nav-label {
          font-weight: 600;
        }

        .sidebar-footer {
          padding: 18px 10px 0;
          border-top: 1px solid rgba(255,255,255,0.08);
          color: #777789;
          font-size: 12px;
          line-height: 1.5;
        }

        .main-content {
          flex: 1;
          margin-left: 240px;
          padding: 24px;
          min-height: 100vh;
        }

        .topbar {
          min-height: 78px;
          background: rgba(17, 17, 27, 0.82);
          border: 1px solid rgba(255,255,255,0.09);
          border-radius: 22px;
          margin-bottom: 24px;
          padding: 16px 20px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          box-shadow: 0 18px 45px rgba(0,0,0,0.28);
          backdrop-filter: blur(16px);
        }

        .topbar-left h2 {
          font-size: 24px;
          color: white;
          font-weight: 800;
          letter-spacing: -0.4px;
        }

        .topbar-left p {
          font-size: 13px;
          color: #9ca3af;
          margin-top: 4px;
        }

        .topbar-right {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .credit-pill {
          background: rgba(255,255,255,0.06);
          border: 1px solid rgba(255,255,255,0.1);
          padding: 10px 15px;
          border-radius: 16px;
          color: #f0c040;
          font-size: 14px;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .top-notif-btn {
          width: 44px;
          height: 44px;
          border-radius: 16px;
          cursor: pointer;
          color: #fff;
          background: rgba(255,255,255,0.06);
          border: 1px solid rgba(255,255,255,0.1);
          position: relative;
          font-size: 19px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: 0.2s ease;
        }

        .top-notif-btn:hover,
        .profile-btn:hover {
          background: rgba(124, 92, 191, 0.22);
          border-color: rgba(124, 92, 191, 0.55);
        }

        .notif-badge {
          background: #ef4444;
          color: #fff;
          border-radius: 999px;
          min-width: 18px;
          height: 18px;
          font-size: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          position: absolute;
          top: -6px;
          right: -6px;
          border: 2px solid #11111b;
        }

        .profile-btn {
          background: rgba(255,255,255,0.06);
          border: 1px solid rgba(255,255,255,0.1);
          padding: 7px 13px 7px 7px;
          border-radius: 999px;
          color: white;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 14px;
          font-weight: 700;
          transition: 0.2s ease;
        }

        .profile-avatar {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: linear-gradient(135deg, #7c5cbf, #a855f7);
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 800;
        }

        .logout-modern {
          background: rgba(239, 68, 68, 0.12);
          border: 1px solid rgba(239, 68, 68, 0.4);
          color: #ff6b6b;
          padding: 12px 16px;
          border-radius: 15px;
          cursor: pointer;
          font-weight: 700;
          transition: 0.2s ease;
        }

        .logout-modern:hover {
          background: #ef4444;
          color: white;
        }

        .notif-panel {
          position: fixed;
          top: 112px;
          right: 24px;
          width: 380px;
          max-height: 72vh;
          background: rgba(17, 17, 27, 0.96);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 22px;
          z-index: 150;
          display: flex;
          flex-direction: column;
          box-shadow: 0 25px 60px rgba(0,0,0,0.45);
          overflow: hidden;
          backdrop-filter: blur(18px);
        }

        .notif-header {
          padding: 18px 18px;
          border-bottom: 1px solid rgba(255,255,255,0.08);
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .notif-title {
          color: #fff;
          font-size: 17px;
          font-weight: 800;
        }

        .mark-read-btn {
          background: none;
          border: none;
          color: #b98cff;
          cursor: pointer;
          font-size: 12px;
          font-weight: 700;
        }

        .notif-list {
          flex: 1;
          overflow-y: auto;
        }

        .notif-item {
          padding: 15px 18px;
          border-bottom: 1px solid rgba(255,255,255,0.07);
          cursor: pointer;
          transition: background 0.2s;
        }

        .notif-item:hover {
          background: rgba(255,255,255,0.05);
        }

        .notif-item.unread {
          background: rgba(124, 92, 191, 0.11);
        }

        .notif-item-top {
          display: flex;
          gap: 12px;
          align-items: flex-start;
        }

        .notif-icon {
          font-size: 20px;
          flex-shrink: 0;
        }

        .notif-message {
          color: #e5e7eb;
          font-size: 13px;
          line-height: 1.45;
          flex: 1;
        }

        .notif-time {
          color: #777789;
          font-size: 11px;
          margin-top: 4px;
        }

        .unread-dot {
          width: 8px;
          height: 8px;
          background: #a855f7;
          border-radius: 50%;
          flex-shrink: 0;
          margin-top: 4px;
        }

        .notif-empty {
          color: #888;
          text-align: center;
          padding: 45px 20px;
          font-size: 14px;
        }

        .bottom-nav {
          display: none;
        }

        @media (max-width: 768px) {
          .sidebar {
            display: none;
          }

          .main-content {
            margin-left: 0;
            padding: 14px;
            padding-bottom: 82px;
          }

          .topbar {
            min-height: auto;
            align-items: flex-start;
            gap: 14px;
            flex-direction: column;
            padding: 16px;
          }

          .topbar-left h2 {
            font-size: 20px;
          }

          .topbar-right {
            width: 100%;
            justify-content: space-between;
            gap: 8px;
          }

          .credit-pill {
            padding: 9px 10px;
            font-size: 12px;
          }

          .profile-btn span:last-child {
            display: none;
          }

          .logout-modern {
            padding: 10px 12px;
            font-size: 12px;
          }

          .notif-panel {
            top: 0;
            right: 0;
            left: 0;
            width: 100%;
            max-height: 100vh;
            height: 100vh;
            border-radius: 0;
          }

          .bottom-nav {
            display: flex;
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            background: rgba(17, 17, 27, 0.96);
            border-top: 1px solid rgba(255,255,255,0.08);
            z-index: 200;
            padding: 6px 0;
            backdrop-filter: blur(16px);
          }

          .bottom-nav-item {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 2px;
            padding: 6px 0;
            cursor: pointer;
            color: #888;
            flex: 1;
            font-size: 10px;
          }

          .bottom-nav-item.active {
            color: #a855f7;
          }

          .bottom-nav-icon {
            font-size: 21px;
          }

          .bottom-nav-label {
            font-size: 9px;
          }
        }
      `}</style>

      <div className="layout-wrapper">

        <div className="sidebar">
          <div className="logo-area">
            <div className="logo-row">
              <div className="logo-icon" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="9" stroke="#a7d7cd" strokeWidth="1.6" strokeOpacity="0.8" />
                  <circle cx="12" cy="12" r="4.5" fill="#c4b5fd" fillOpacity="0.85" />
                </svg>
              </div>
              <div>
                <h1 className="logo">Safe Space</h1>
                <p className="tagline">Breathe easy. You're safe here.</p>
              </div>
            </div>
          </div>

          <nav className="nav">
            {visibleNavItems.map((item) => (
              <div
                key={item.path}
                className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
                onClick={() => navigate(item.path)}
              >
                <span className="nav-label">{item.label}</span>
              </div>
            ))}
          </nav>

          <div className="sidebar-footer">
            <p>© 2026 Safe Space</p>
            <p>A quiet, judgment-free space</p>
          </div>
        </div>

        {showNotifications && (
          <div className="notif-panel">
            <div className="notif-header">
              <div className="notif-title">🔔 Notifications</div>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <button className="mark-read-btn" onClick={markAllRead}>
                  Mark all read
                </button>
                <button
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#888',
                    cursor: 'pointer',
                    fontSize: '18px'
                  }}
                  onClick={() => setShowNotifications(false)}
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="notif-list">
              {notifications.length === 0 ? (
                <div className="notif-empty">
                  <div style={{ fontSize: '32px', marginBottom: '8px' }}>🔔</div>
                  No notifications yet!
                </div>
              ) : (
                notifications.map(notif => (
                  <div
                    key={notif._id}
                    className={`notif-item ${!notif.isRead ? 'unread' : ''}`}
                    onClick={() => {
                      if (notif.link) navigate(notif.link)
                      setShowNotifications(false)
                    }}
                  >
                    <div className="notif-item-top">
                      <span className="notif-icon">
                        {notificationIcons[notif.type] || '🔔'}
                      </span>
                      <div style={{ flex: 1 }}>
                        <div className="notif-message">{notif.message}</div>
                        <div className="notif-time">{timeAgo(notif.createdAt)}</div>
                      </div>
                      {!notif.isRead && <div className="unread-dot" />}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        <div className="main-content">
          <div className="topbar">
            <div className="topbar-left">
              <h2>{currentPage}</h2>
              <p>A quiet, judgment-free space to breathe & share</p>
            </div>

            <div className="topbar-right">
              <div className="credit-pill">
                💰 {user?.credits || 0} Credits
              </div>

              <button
                className="top-notif-btn"
                onClick={() => {
                  const next = !showNotifications
                  setShowNotifications(next)
                  if (next) {
                    fetchNotifications()
                    markAllRead()
                  }
                }}
              >
                🔔
                {unreadCount > 0 && (
                  <span className="notif-badge">{unreadCount}</span>
                )}
              </button>

              <button
                className="profile-btn"
                onClick={() => navigate('/profile')}
              >
                <span className="profile-avatar">
                  {user?.username?.charAt(0)?.toUpperCase() || 'U'}
                </span>
                <span>@{user?.username}</span>
              </button>

              <button className="logout-modern" onClick={handleLogout}>
                Logout
              </button>
            </div>
          </div>

          {isMuted && (
            <div style={{ background: 'rgba(240, 192, 64, 0.12)', border: '1px solid rgba(240, 192, 64, 0.4)', borderRadius: '12px', padding: '10px 14px', color: '#f0c040', fontSize: '13px', marginBottom: '16px' }}>
              ⏳ Posting is temporarily paused while community reports are under review.
            </div>
          )}

          {children}
        </div>

        <div className="bottom-nav">
          {visibleNavItems.map((item) => (
            <div
              key={item.path}
              className={`bottom-nav-item ${location.pathname === item.path ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <span className="bottom-nav-icon">{item.icon}</span>
              <span className="bottom-nav-label">{item.label}</span>
            </div>
          ))}
        </div>

      </div>
      <FakeCallOverlay />
    </>
  )
}