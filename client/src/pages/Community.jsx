import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import axios from 'axios'
import toast from 'react-hot-toast'

const categories = [
  { value: 'all', label: 'All', icon: '🌟' },
  { value: 'mental_health', label: 'Mental Health', icon: '🧠' },
  { value: 'introvert_support', label: 'Introvert Support', icon: '🤫' },
  { value: 'education', label: 'Education', icon: '🎓' },
  { value: 'sports', label: 'Sports', icon: '⚽' },
  { value: 'tech', label: 'Tech', icon: '💻' },
  { value: 'art', label: 'Art', icon: '🎨' },
  { value: 'other', label: 'Other', icon: '✨' }
]

export default function Community() {
  const navigate = useNavigate()
  const { token, user } = useAuthStore()
  const currentUserId = user?.id || user?._id
  const [communities, setCommunities] = useState([])
  const [myCommunities, setMyCommunities] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('browse')
  const [category, setCategory] = useState('all')
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({
    name: '',
    description: '',
    rules: '',
    category: 'other',
    isPrivate: false,
    icon: ''
  })

  const API = import.meta.env.VITE_API_URL

  const fetchCommunities = useCallback(async () => {
    try {
      const { data } = await axios.get(
        `${API}/community?category=${category}`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setCommunities(data.communities)
    } catch {
      toast.error('Failed to load communities')
    } finally {
      setLoading(false)
    }
  }, [API, token, category])

  const fetchMyCommunities = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/community/my`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setMyCommunities(data.communities)
    } catch (err) {
      console.log(err)
    }
  }, [API, token])

  useEffect(() => {
    fetchCommunities()
    fetchMyCommunities()
  }, [fetchCommunities, fetchMyCommunities])

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await axios.post(`${API}/community`, form, {
        headers: { Authorization: `Bearer ${token}` }
      })
      toast.success('Community created!')
      setShowCreate(false)
      setForm({ name: '', description: '', rules: '', category: 'other', isPrivate: false, icon: '' })
      fetchCommunities()
      fetchMyCommunities()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create')
    }
  }

  const handleJoin = async (id) => {
    try {
      await axios.post(`${API}/community/${id}/join`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      toast.success('Joined!')
      fetchCommunities()
      fetchMyCommunities()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to join')
    }
  }

  const handleLeave = async (id) => {
    try {
      await axios.post(`${API}/community/${id}/leave`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      toast.success('Left community!')
      fetchCommunities()
      fetchMyCommunities()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to leave')
    }
  }

  const isMember = (community) => {
    return community.members?.some(
      m => (m?._id || m) === currentUserId
    )
  }

  const getCategoryIcon = (cat) => {
    return categories.find(c => c.value === cat)?.icon || '✨'
  }

  return (
    <div className="comm-wrapper">
      <style>{`
        .comm-wrapper { max-width: 900px; margin: 0 auto; }

        .comm-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 24px;
        }
        .comm-title { color: #fff; font-size: 24px; font-weight: bold; }
        .create-btn {
          background: #7c5cbf;
          color: #fff;
          border: none;
          border-radius: 10px;
          padding: 10px 20px;
          cursor: pointer;
          font-size: 14px;
          font-weight: bold;
        }

        .tabs {
          display: flex;
          gap: 4px;
          margin-bottom: 20px;
          background: #1a1a24;
          border-radius: 10px;
          padding: 4px;
          border: 1px solid #2a2a38;
          width: fit-content;
        }
        .tab {
          padding: 8px 20px;
          border-radius: 8px;
          cursor: pointer;
          color: #888;
          font-size: 14px;
          font-weight: 500;
        }
        .tab.active { background: #7c5cbf; color: #fff; }

        .create-form {
          background: #1a1a24;
          border: 1px solid #7c5cbf;
          border-radius: 12px;
          padding: 24px;
          margin-bottom: 24px;
        }
        .form-title { color: #fff; font-size: 16px; font-weight: bold; margin-bottom: 16px; }
        .form-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          margin-bottom: 12px;
        }
        .form-input {
          background: #2a2a38;
          border: 1px solid #3a3a4a;
          border-radius: 8px;
          padding: 10px 14px;
          color: #fff;
          font-size: 14px;
          outline: none;
          width: 100%;
        }
        .form-textarea {
          background: #2a2a38;
          border: 1px solid #3a3a4a;
          border-radius: 8px;
          padding: 10px 14px;
          color: #fff;
          font-size: 14px;
          outline: none;
          width: 100%;
          resize: none;
          font-family: sans-serif;
          margin-bottom: 12px;
        }
        .form-buttons { display: flex; gap: 10px; }
        .save-btn {
          background: #7c5cbf;
          color: #fff;
          border: none;
          border-radius: 8px;
          padding: 10px 24px;
          cursor: pointer;
          font-weight: bold;
        }
        .cancel-btn {
          background: #2a2a38;
          color: #888;
          border: 1px solid #3a3a4a;
          border-radius: 8px;
          padding: 10px 24px;
          cursor: pointer;
        }
        .private-toggle {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #aaa;
          font-size: 14px;
          margin-bottom: 12px;
          cursor: pointer;
        }

        .category-filter {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          margin-bottom: 20px;
        }
        .cat-btn {
          padding: 6px 14px;
          border-radius: 20px;
          border: 1px solid #3a3a4a;
          background: #2a2a38;
          color: #888;
          cursor: pointer;
          font-size: 13px;
        }
        .cat-btn.active {
          background: #7c5cbf;
          color: #fff;
          border-color: #7c5cbf;
        }

        .comm-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
          gap: 16px;
        }

        .comm-card {
          background: #1a1a24;
          border: 1px solid #2a2a38;
          border-radius: 14px;
          padding: 20px;
          cursor: pointer;
          transition: border-color 0.2s;
          position: relative;
        }
        .comm-card:hover { border-color: #7c5cbf; }

        .comm-card-top {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 12px;
        }
        .comm-icon {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          background: #2a2a38;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
          flex-shrink: 0;
        }
        .comm-name { color: #fff; font-size: 16px; font-weight: bold; }
        .comm-category { color: #7c5cbf; font-size: 12px; margin-top: 2px; }
        .comm-desc {
          color: #888;
          font-size: 13px;
          line-height: 1.5;
          margin-bottom: 16px;
          min-height: 38px;
        }
        .comm-card-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .member-count { color: #888; font-size: 13px; }
        .join-btn {
          padding: 7px 16px;
          border-radius: 8px;
          border: none;
          cursor: pointer;
          font-size: 13px;
          font-weight: bold;
        }
        .join-btn.join { background: #7c5cbf; color: #fff; }
        .join-btn.joined {
          background: #2a2a38;
          color: #7c5cbf;
          border: 1px solid #7c5cbf;
        }
        .private-badge {
          position: absolute;
          top: 12px;
          right: 12px;
          background: #2a2a38;
          color: #888;
          padding: 3px 8px;
          border-radius: 10px;
          font-size: 11px;
        }

        .my-comm-card {
          background: #1a1a24;
          border: 1px solid #2a2a38;
          border-radius: 14px;
          padding: 20px;
          margin-bottom: 12px;
          display: flex;
          align-items: center;
          gap: 16px;
          cursor: pointer;
          transition: border-color 0.2s;
        }
        .my-comm-card:hover { border-color: #7c5cbf; }
        .my-comm-icon {
          width: 52px;
          height: 52px;
          border-radius: 12px;
          background: #2a2a38;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 26px;
          flex-shrink: 0;
        }
        .my-comm-info { flex: 1; }
        .my-comm-name { color: #fff; font-size: 16px; font-weight: bold; margin-bottom: 4px; }
        .my-comm-meta { color: #888; font-size: 13px; }
        .role-badge {
          padding: 4px 10px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: bold;
        }
        .role-creator { background: #2a1a3a; color: #7c5cbf; }
        .role-mod { background: #1a2a3a; color: #3b82f6; }
        .role-member { background: #2a2a38; color: #888; }

        .empty {
          color: #888;
          text-align: center;
          padding: 60px 20px;
          grid-column: 1/-1;
        }
        .empty-icon { font-size: 48px; margin-bottom: 16px; }
      `}</style>

      {/* Header */}
      <div className="comm-header">
        <div className="comm-title">🏘️ Communities</div>
        <button className="create-btn" onClick={() => setShowCreate(!showCreate)}>
          + Create Community
        </button>
      </div>

      {/* Create Form */}
      {showCreate && (
        <div className="create-form">
          <div className="form-title">🏘️ Create a Community</div>
          <form onSubmit={handleCreate}>
            <div className="form-grid">
              <input
                className="form-input"
                placeholder="Community name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
              <input
                className="form-input"
                placeholder="Icon (emoji) e.g. 🎮"
                value={form.icon}
                onChange={(e) => setForm({ ...form, icon: e.target.value })}
              />
            </div>
            <textarea
              className="form-textarea"
              rows={2}
              placeholder="Description..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <textarea
              className="form-textarea"
              rows={2}
              placeholder="Community rules (optional)..."
              value={form.rules}
              onChange={(e) => setForm({ ...form, rules: e.target.value })}
            />
            <select
              className="form-input"
              style={{ marginBottom: '12px' }}
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {categories.filter(c => c.value !== 'all').map(c => (
                <option key={c.value} value={c.value}>
                  {c.icon} {c.label}
                </option>
              ))}
            </select>
            <label className="private-toggle">
              <input
                type="checkbox"
                checked={form.isPrivate}
                onChange={(e) => setForm({ ...form, isPrivate: e.target.checked })}
              />
              🔒 Private community
            </label>
            <div className="form-buttons">
              <button className="save-btn" type="submit">Create</button>
              <button className="cancel-btn" type="button" onClick={() => setShowCreate(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Tabs */}
      <div className="tabs">
        <div className={`tab ${tab === 'browse' ? 'active' : ''}`} onClick={() => setTab('browse')}>
          🔍 Browse
        </div>
        <div className={`tab ${tab === 'my' ? 'active' : ''}`} onClick={() => setTab('my')}>
          🏘️ My Communities {myCommunities.length > 0 && `(${myCommunities.length})`}
        </div>
      </div>

      {/* Browse Tab */}
      {tab === 'browse' && (
        <>
          <div className="category-filter">
            {categories.map(c => (
              <button
                key={c.value}
                className={`cat-btn ${category === c.value ? 'active' : ''}`}
                onClick={() => setCategory(c.value)}
              >
                {c.icon} {c.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div style={{ color: '#888', textAlign: 'center', padding: '40px' }}>Loading...</div>
          ) : (
            <div className="comm-grid">
              {communities.length === 0 ? (
                <div className="empty">
                  <div className="empty-icon">🏘️</div>
                  <div>No communities found. Create the first one!</div>
                </div>
              ) : (
                communities.map(community => (
                  <div
                    key={community._id}
                    className="comm-card"
                    onClick={() => navigate(`/community/${community._id}`)}
                  >
                    {community.isPrivate && (
                      <span className="private-badge">🔒 Private</span>
                    )}
                    <div className="comm-card-top">
  <div className="comm-icon">
    {community.icon && community.icon !== 'default-community.png'
      ? community.icon
      : getCategoryIcon(community.category)
    }
  </div>
  <div>
    <div className="comm-name">{community.name}</div>
    <div className="comm-category">
      {getCategoryIcon(community.category)} {community.category?.replace('_', ' ')}
    </div>
  </div>
</div>
                    <div className="comm-desc">
                      {community.description || 'No description'}
                    </div>
                    <div className="comm-card-bottom">
                      <span className="member-count">👥 {community.memberCount} members</span>
                      <button
                        className={`join-btn ${isMember(community) ? 'joined' : 'join'}`}
                        onClick={(e) => {
                          e.stopPropagation()
                          isMember(community)
                            ? handleLeave(community._id)
                            : handleJoin(community._id)
                        }}
                      >
                        {isMember(community) ? '✓ Joined' : 'Join'}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}

      {/* My Communities Tab */}
      {tab === 'my' && (
        <div>
          {myCommunities.length === 0 ? (
            <div className="empty">
              <div className="empty-icon">🏘️</div>
              <div>You haven't joined any communities yet!</div>
            </div>
          ) : (
            myCommunities.map(community => {
              const isCreator = community.creator === currentUserId
              const isMod = community.moderators?.includes(currentUserId)

              return (
                <div
                  key={community._id}
                  className="my-comm-card"
                  onClick={() => navigate(`/community/${community._id}`)}
                >
                  <div className="my-comm-icon">
                    {community.icon || getCategoryIcon(community.category)}
                  </div>
                  <div className="my-comm-info">
                    <div className="my-comm-name">{community.name}</div>
                    <div className="my-comm-meta">
                      👥 {community.memberCount} members · {community.category?.replace('_', ' ')}
                    </div>
                  </div>
                  <span className={`role-badge ${isCreator ? 'role-creator' : isMod ? 'role-mod' : 'role-member'}`}>
                    {isCreator ? '👑 Creator' : isMod ? '🛡️ Mod' : '👤 Member'}
                  </span>
                </div>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}