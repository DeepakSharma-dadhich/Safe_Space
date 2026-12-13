import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import axios from 'axios'
import toast from 'react-hot-toast'

export default function Admin() {
  const navigate = useNavigate()
  const { token, user } = useAuthStore()
  const currentUserId = user?.id || user?._id
  const [tab, setTab] = useState('open')
  const [stats, setStats] = useState({
    usersCount: 0,
    postsCount: 0,
    communitiesCount: 0,
    openReportsCount: 0,
  })
  const [reports, setReports] = useState([])
  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  const API = import.meta.env.VITE_API_URL

  const fetchOverview = useCallback(async () => {
    try {
      const reportStatus = tab === 'reviewed' ? 'reviewed' : 'open'
      const { data } = await axios.get(`${API}/admin/overview?status=${reportStatus}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setStats(data.stats)
      setReports(data.reports || [])
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load moderation queue')
    } finally {
      setLoading(false)
    }
  }, [API, token, tab])

  const fetchUsers = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/admin/users?q=${encodeURIComponent(search)}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setUsers(data.users || [])
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load users')
    }
  }, [API, token, search])

  useEffect(() => {
    const t = setTimeout(() => {
      fetchOverview()
      if (tab === 'users') fetchUsers()
    }, 0)
    return () => clearTimeout(t)
  }, [fetchOverview, fetchUsers, tab])

  const takeAction = async (reportId, action) => {
    try {
      const { data } = await axios.post(
        `${API}/admin/reports/${reportId}/action`,
        { action },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      toast.success(data.message)
      fetchOverview()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed')
    }
  }

  const takeUserAction = async (userId, action) => {
    try {
      const { data } = await axios.post(
        `${API}/admin/users/${userId}/action`,
        { action },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      toast.success(data.message)
      fetchUsers()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed')
    }
  }

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto' }}>
      <style>{`
        .admin-note {
          background: rgba(124, 92, 191, 0.12);
          border: 1px solid rgba(124, 92, 191, 0.35);
          border-radius: 12px;
          padding: 12px 16px;
          color: #ddd;
          font-size: 13px;
          margin-bottom: 20px;
        }
        .stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
          gap: 12px;
          margin-bottom: 20px;
        }
        .stat-box {
          background: #1a1a24;
          border: 1px solid #2a2a38;
          border-radius: 12px;
          padding: 16px;
        }
        .stat-val { color: #fff; font-size: 24px; font-weight: 800; }
        .stat-lbl { color: #888; font-size: 12px; margin-top: 4px; }
        .admin-tabs {
          display: flex;
          gap: 6px;
          background: #1a1a24;
          border: 1px solid #2a2a38;
          border-radius: 10px;
          padding: 4px;
          width: fit-content;
          margin-bottom: 16px;
        }
        .admin-tab {
          padding: 8px 16px;
          border-radius: 8px;
          cursor: pointer;
          color: #888;
          font-size: 13px;
          font-weight: 600;
        }
        .admin-tab.active { background: #7c5cbf; color: #fff; }
        .report-card {
          background: #1a1a24;
          border: 1px solid #2a2a38;
          border-radius: 12px;
          padding: 18px;
          margin-bottom: 12px;
        }
        .report-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 10px;
        }
        .pill {
          padding: 3px 10px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 700;
          background: #2a2a38;
          color: #ddd;
        }
        .pill-warn { background: #2a2010; color: #f0c040; }
        .pill-danger { background: #2a1212; color: #ef4444; }
        .report-post {
          background: #12121a;
          border: 1px solid #2a2a38;
          border-radius: 8px;
          padding: 10px 12px;
          color: #ccc;
          font-size: 13px;
          margin: 10px 0;
        }
        .actions-row {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          margin-top: 12px;
        }
        .mod-btn {
          border: none;
          border-radius: 8px;
          padding: 7px 12px;
          cursor: pointer;
          font-size: 12px;
          font-weight: 700;
          font-family: inherit;
        }
      `}</style>

      <div className="admin-note">
        🔒 <strong>Privacy Protected:</strong> Moderation only displays anonymous{' '}
        <code>@usernames</code> and reported content — private emails are never exposed.
      </div>

      <div className="stats-grid">
        <div className="stat-box">
          <div className="stat-val">{stats.usersCount}</div>
          <div className="stat-lbl">Anonymous Members</div>
        </div>
        <div className="stat-box">
          <div className="stat-val">{stats.postsCount}</div>
          <div className="stat-lbl">Total Posts</div>
        </div>
        <div className="stat-box">
          <div className="stat-val">{stats.communitiesCount}</div>
          <div className="stat-lbl">Communities</div>
        </div>
        <div className="stat-box">
          <div className="stat-val" style={{ color: stats.openReportsCount > 0 ? '#ef4444' : '#22c55e' }}>
            {stats.openReportsCount}
          </div>
          <div className="stat-lbl">Open Reports</div>
        </div>
      </div>

      <div className="admin-tabs">
        <div
          className={`admin-tab ${tab === 'open' ? 'active' : ''}`}
          onClick={() => setTab('open')}
        >
          Open Reports
        </div>
        <div
          className={`admin-tab ${tab === 'reviewed' ? 'active' : ''}`}
          onClick={() => setTab('reviewed')}
        >
          Reviewed
        </div>
        <div
          className={`admin-tab ${tab === 'users' ? 'active' : ''}`}
          onClick={() => setTab('users')}
        >
          👥 All Users ({stats.usersCount})
        </div>
      </div>

      {tab === 'users' ? (
        <div>
          <input
            style={{
              width: '100%',
              background: '#1a1a24',
              border: '1px solid #2a2a38',
              borderRadius: '10px',
              padding: '10px 14px',
              color: '#fff',
              fontSize: '14px',
              outline: 'none',
              marginBottom: '14px',
              fontFamily: 'inherit',
            }}
            placeholder="Search @username..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          {users.length === 0 ? (
            <div style={{ color: '#888', padding: '40px', textAlign: 'center', background: '#1a1a24', borderRadius: '12px', border: '1px solid #2a2a38' }}>
              No users found.
            </div>
          ) : (
            users.map((u) => {
              const isMuted = u.mutedUntil && new Date(u.mutedUntil) > new Date()
              const isSelf = u._id === currentUserId
              return (
                <div key={u._id} className="report-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <strong
                        style={{ color: '#fff', fontSize: '15px', cursor: 'pointer' }}
                        onClick={() => navigate(`/user/${u._id}`)}
                      >
                        @{u.username}
                      </strong>
                      {u.isAdmin && <span className="pill" style={{ background: '#2a1a3a', color: '#a855f7' }}>Admin</span>}
                      {u.isOnline && <span className="pill" style={{ background: '#0a2a1a', color: '#22c55e' }}>Online</span>}
                      {isMuted && <span className="pill pill-warn">Muted</span>}
                      {u.isBanned && <span className="pill pill-danger">Suspended</span>}
                    </div>
                    <div style={{ color: '#888', fontSize: '12px', marginTop: '4px' }}>
                      💰 {u.credits} credits · Joined {new Date(u.createdAt).toLocaleDateString()}
                    </div>
                  </div>

                  {!isSelf && (
                    <div className="actions-row" style={{ marginTop: 0 }}>
                      {!isMuted ? (
                        <button
                          className="mod-btn"
                          style={{ background: '#f0c040', color: '#000' }}
                          onClick={() => takeUserAction(u._id, 'mute_24h')}
                        >
                          ⏳ Mute 24h
                        </button>
                      ) : (
                        <button
                          className="mod-btn"
                          style={{ background: '#2a2a38', color: '#22c55e' }}
                          onClick={() => takeUserAction(u._id, 'unmute')}
                        >
                          Unmute
                        </button>
                      )}

                      {!u.isBanned ? (
                        <button
                          className="mod-btn"
                          style={{ background: '#991b1b', color: '#fff' }}
                          onClick={() => takeUserAction(u._id, 'ban')}
                        >
                          🚫 Suspend
                        </button>
                      ) : (
                        <button
                          className="mod-btn"
                          style={{ background: '#22c55e', color: '#000' }}
                          onClick={() => takeUserAction(u._id, 'unban')}
                        >
                          Restore
                        </button>
                      )}

                      {!u.isAdmin ? (
                        <button
                          className="mod-btn"
                          style={{ background: '#2a2a38', color: '#a855f7' }}
                          onClick={() => takeUserAction(u._id, 'make_admin')}
                        >
                          + Admin
                        </button>
                      ) : (
                        <button
                          className="mod-btn"
                          style={{ background: '#2a2a38', color: '#aaa' }}
                          onClick={() => takeUserAction(u._id, 'remove_admin')}
                        >
                          - Admin
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      ) : loading ? (
        <div style={{ color: '#888', padding: '30px', textAlign: 'center' }}>Loading reports...</div>
      ) : reports.length === 0 ? (
        <div style={{ color: '#888', padding: '40px', textAlign: 'center', background: '#1a1a24', borderRadius: '12px', border: '1px solid #2a2a38' }}>
          No {tab} reports right now.
        </div>
      ) : (
        reports.map((r) => {
          const isMuted =
            r.reportedUser?.mutedUntil && new Date(r.reportedUser.mutedUntil) > new Date()
          return (
            <div key={r._id} className="report-card">
              <div className="report-top">
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className="pill">{r.targetType.toUpperCase()}</span>
                  {r.post?.isHidden && <span className="pill pill-warn">Auto-Hidden</span>}
                  {isMuted && <span className="pill pill-warn">Muted</span>}
                  {r.reportedUser?.isBanned && <span className="pill pill-danger">Suspended</span>}
                  {r.resolution && <span className="pill">{r.resolution}</span>}
                </div>
                <span style={{ color: '#888', fontSize: '12px' }}>
                  {new Date(r.createdAt).toLocaleString()}
                </span>
              </div>

              <div style={{ color: '#fff', fontSize: '14px', marginBottom: '6px' }}>
                <strong>Reason:</strong> {r.reason}
              </div>
              <div style={{ color: '#aaa', fontSize: '13px' }}>
                Reported by <strong>@{r.reporter?.username || 'unknown'}</strong>
                {r.reportedUser && (
                  <>
                    {' '}· Target:{' '}
                    <span
                      style={{ color: '#a855f7', cursor: 'pointer', fontWeight: 600 }}
                      onClick={() => navigate(`/user/${r.reportedUser._id}`)}
                    >
                      @{r.reportedUser.username}
                    </span>
                  </>
                )}
              </div>

              {r.post && (
                <div className="report-post">
                  <div>{r.post.content || '(Image post)'}</div>
                  {r.post.image && (
                    <img
                      src={r.post.image}
                      alt="reported"
                      style={{ maxHeight: '160px', borderRadius: '6px', marginTop: '8px' }}
                    />
                  )}
                </div>
              )}

              <div className="actions-row">
                {tab === 'open' && (
                  <button
                    className="mod-btn"
                    style={{ background: '#2a2a38', color: '#ddd' }}
                    onClick={() => takeAction(r._id, 'dismiss')}
                  >
                    ✓ Dismiss / Restore
                  </button>
                )}
                {r.targetType === 'post' && r.post && (
                  <button
                    className="mod-btn"
                    style={{ background: '#ef4444', color: '#fff' }}
                    onClick={() => takeAction(r._id, 'delete_post')}
                  >
                    🗑️ Delete Post
                  </button>
                )}
                {r.reportedUser && !isMuted && (
                  <button
                    className="mod-btn"
                    style={{ background: '#f0c040', color: '#000' }}
                    onClick={() => takeAction(r._id, 'mute_24h')}
                  >
                    ⏳ Mute 24h
                  </button>
                )}
                {r.reportedUser && isMuted && (
                  <button
                    className="mod-btn"
                    style={{ background: '#2a2a38', color: '#22c55e' }}
                    onClick={() => takeAction(r._id, 'unmute')}
                  >
                    Unmute
                  </button>
                )}
                {r.reportedUser && !r.reportedUser.isBanned && (
                  <button
                    className="mod-btn"
                    style={{ background: '#991b1b', color: '#fff' }}
                    onClick={() => takeAction(r._id, 'ban')}
                  >
                    🚫 Suspend User
                  </button>
                )}
                {r.reportedUser?.isBanned && (
                  <button
                    className="mod-btn"
                    style={{ background: '#22c55e', color: '#000' }}
                    onClick={() => takeAction(r._id, 'unban')}
                  >
                    Restore User
                  </button>
                )}
              </div>
            </div>
          )
        })
      )}
    </div>
  )
}
