import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import axios from 'axios'
import toast from 'react-hot-toast'

const categories = ['all', 'music', 'art', 'coding', 'gaming', 'language', 'fitness', 'cooking', 'other']

const categoryIcons = {
  music: '🎵', art: '🎨', coding: '💻', gaming: '🎮',
  language: '🗣️', fitness: '💪', cooking: '🍳', other: '✨', all: '🌟'
}

export default function Skills() {
  const navigate = useNavigate()
  const { token, user, updateUser } = useAuthStore()
  const currentUserId = user?.id || user?._id
  const [tab, setTab] = useState('browse')
  const [skills, setSkills] = useState([])
  const [mySkills, setMySkills] = useState([])
  const [category, setCategory] = useState('all')
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [userCredits, setUserCredits] = useState(user?.credits || 0)
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'other',
    creditCost: 10
  })

  const API = import.meta.env.VITE_API_URL

  const fetchSkills = useCallback(async () => {
    try {
      const { data } = await axios.get(
        `${API}/skills?category=${category}`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setSkills(data.skills)
    } catch {
      toast.error('Failed to load skills')
    } finally {
      setLoading(false)
    }
  }, [API, token, category])

  const fetchMySkills = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/skills/my`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setMySkills(data.skills)
    } catch (err) {
      console.log(err)
    }
  }, [API, token])

  const fetchCredits = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/users/me`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setUserCredits(data.user.credits)
      updateUser({ credits: data.user.credits })
    } catch (err) {
      console.log(err)
    }
  }, [API, token, updateUser])

  useEffect(() => {
    fetchSkills()
    fetchMySkills()
    fetchCredits()
  }, [fetchSkills, fetchMySkills, fetchCredits])

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await axios.post(`${API}/skills`, form, {
        headers: { Authorization: `Bearer ${token}` }
      })
      toast.success('Skill posted!')
      setShowCreate(false)
      setForm({ title: '', description: '', category: 'other', creditCost: 10 })
      fetchMySkills()
      fetchSkills()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create skill')
    }
  }

  const handleRequest = async (skillId) => {
    try {
      await axios.post(`${API}/skills/${skillId}/request`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      toast.success('Request sent!')
      fetchSkills()
      fetchCredits()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send request')
    }
  }

  const handleAccept = async (skillId, userId) => {
    try {
      await axios.post(`${API}/skills/accept`, { skillId, userId }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      toast.success('Request accepted! Credits transferred!')
      fetchMySkills()
      fetchCredits()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to accept request')
    }
  }

  const handleReject = async (skillId, userId) => {
    try {
      await axios.post(`${API}/skills/reject`, { skillId, userId }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      toast.success('Request rejected!')
      fetchMySkills()
    } catch {
      toast.error('Failed to reject request')
    }
  }

  const handleDelete = async (skillId) => {
    try {
      await axios.delete(`${API}/skills/${skillId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      toast.success('Skill deleted!')
      fetchMySkills()
      fetchSkills()
    } catch {
      toast.error('Failed to delete skill')
    }
  }

  return (
    <div className="skills-wrapper">
      <style>{`
        .skills-wrapper { max-width: 900px; margin: 0 auto; }

        .skills-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 24px;
        }
        .skills-title { color: #fff; font-size: 24px; font-weight: bold; }
        .credits-badge {
          background: #2a2a38;
          border: 1px solid #3a3a4a;
          border-radius: 20px;
          padding: 8px 16px;
          color: #f0c040;
          font-size: 14px;
          font-weight: bold;
        }
        .add-skill-btn {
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
          transition: all 0.2s;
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
          transition: all 0.2s;
        }
        .cat-btn.active {
          background: #7c5cbf;
          color: #fff;
          border-color: #7c5cbf;
        }

        .skills-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
          gap: 16px;
        }

        .skill-card {
          background: #1a1a24;
          border: 1px solid #2a2a38;
          border-radius: 14px;
          padding: 20px;
          transition: border-color 0.2s;
          position: relative;
          overflow: hidden;
        }
        .skill-card:hover { border-color: #7c5cbf; }
        .skill-card::before {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 3px;
          background: #7c5cbf;
          opacity: 0;
          transition: opacity 0.2s;
        }
        .skill-card:hover::before { opacity: 1; }

        .skill-card-top {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 12px;
        }
        .skill-icon {
          width: 44px;
          height: 44px;
          border-radius: 10px;
          background: #2a2a38;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 22px;
          flex-shrink: 0;
        }
        .skill-owner { color: #888; font-size: 12px; }
        .skill-title { color: #fff; font-size: 16px; font-weight: bold; }
        .skill-desc {
          color: #888;
          font-size: 13px;
          line-height: 1.5;
          margin-bottom: 16px;
          min-height: 40px;
        }
        .skill-card-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .skill-cost {
          background: #2a2a38;
          color: #f0c040;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 13px;
          font-weight: bold;
        }
        .request-btn {
          background: #7c5cbf;
          color: #fff;
          border: none;
          border-radius: 8px;
          padding: 8px 16px;
          cursor: pointer;
          font-size: 13px;
          font-weight: bold;
        }
        .request-btn:disabled {
          background: #4a3a70;
          cursor: not-allowed;
          opacity: 0.6;
        }
        .own-badge {
          background: #2a2a38;
          color: #7c5cbf;
          padding: 6px 14px;
          border-radius: 8px;
          font-size: 12px;
          font-weight: bold;
        }

        .my-skill-card {
          background: #1a1a24;
          border: 1px solid #2a2a38;
          border-radius: 14px;
          padding: 20px;
          margin-bottom: 16px;
        }
        .my-skill-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 12px;
        }
        .my-skill-title { color: #fff; font-size: 16px; font-weight: bold; }
        .delete-btn {
          background: none;
          border: none;
          color: #888;
          cursor: pointer;
          font-size: 18px;
          padding: 4px;
        }
        .delete-btn:hover { color: #ef4444; }
        .requests-section { margin-top: 12px; }
        .requests-title {
          color: #888;
          font-size: 12px;
          margin-bottom: 8px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .request-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: #2a2a38;
          border-radius: 8px;
          padding: 10px 14px;
          margin-bottom: 8px;
        }
        .request-user { color: #fff; font-size: 14px; }
        .request-status {
          padding: 3px 10px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: bold;
        }
        .status-pending { background: #2a2010; color: #f0c040; }
        .status-accepted { background: #0a2a1a; color: #22c55e; }
        .status-rejected { background: #2a0a0a; color: #ef4444; }
        .request-actions { display: flex; gap: 6px; }
        .accept-btn {
          background: #22c55e;
          color: #fff;
          border: none;
          border-radius: 6px;
          padding: 5px 12px;
          cursor: pointer;
          font-size: 12px;
          font-weight: bold;
        }
        .reject-btn {
          background: #ef4444;
          color: #fff;
          border: none;
          border-radius: 6px;
          padding: 5px 12px;
          cursor: pointer;
          font-size: 12px;
          font-weight: bold;
        }

        .empty {
          color: #888;
          text-align: center;
          padding: 60px 20px;
          grid-column: 1/-1;
        }
        .empty-icon { font-size: 48px; margin-bottom: 16px; }
        .empty-text { font-size: 15px; }
      `}</style>

      {/* Header */}
      <div className="skills-header">
        <div>
          <div className="skills-title">🎯 Skill Exchange</div>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <div className="credits-badge">💰 {userCredits} credits</div>
          <button className="add-skill-btn" onClick={() => setShowCreate(!showCreate)}>
            + Offer Skill
          </button>
        </div>
      </div>

      {/* Create Skill Form */}
      {showCreate && (
        <div className="create-form">
          <div className="form-title">✨ Share Your Skill</div>
          <form onSubmit={handleCreate}>
            <div className="form-grid">
              <input
                className="form-input"
                placeholder="Skill title (e.g. Guitar lessons)"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
              <select
                className="form-input"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {categories.filter(c => c !== 'all').map(c => (
                  <option key={c} value={c}>
                    {categoryIcons[c]} {c.charAt(0).toUpperCase() + c.slice(1)}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              className="form-textarea"
              rows={3}
              placeholder="Describe what you'll teach..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <div style={{ marginBottom: '16px' }}>
              <label style={{ color: '#888', fontSize: '13px', display: 'block', marginBottom: '8px' }}>
                💰 Credit cost: <strong style={{ color: '#f0c040' }}>{form.creditCost} credits</strong>
              </label>
              <input
                type="range"
                min="5"
                max="50"
                step="5"
                value={form.creditCost}
                onChange={(e) => setForm({ ...form, creditCost: parseInt(e.target.value) })}
                style={{ width: '100%', accentColor: '#7c5cbf' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#555', fontSize: '12px' }}>
                <span>5</span><span>25</span><span>50</span>
              </div>
            </div>
            <div className="form-buttons">
              <button className="save-btn" type="submit">Post Skill</button>
              <button className="cancel-btn" type="button" onClick={() => setShowCreate(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Tabs */}
      <div className="tabs">
        <div className={`tab ${tab === 'browse' ? 'active' : ''}`} onClick={() => setTab('browse')}>
          🔍 Browse Skills
        </div>
        <div className={`tab ${tab === 'my' ? 'active' : ''}`} onClick={() => setTab('my')}>
          🎯 My Skills {mySkills.length > 0 && `(${mySkills.length})`}
        </div>
      </div>

      {/* Browse Tab */}
      {tab === 'browse' && (
        <>
          <div className="category-filter">
            {categories.map(c => (
              <button
                key={c}
                className={`cat-btn ${category === c ? 'active' : ''}`}
                onClick={() => setCategory(c)}
              >
                {categoryIcons[c]} {c.charAt(0).toUpperCase() + c.slice(1)}
              </button>
            ))}
          </div>

          {loading ? (
            <div style={{ color: '#888', textAlign: 'center', padding: '40px' }}>Loading skills...</div>
          ) : (
            <div className="skills-grid">
              {skills.length === 0 ? (
                <div className="empty">
                  <div className="empty-icon">🎯</div>
                  <div className="empty-text">No skills found. Be the first to offer one!</div>
                </div>
              ) : (
                skills.map(skill => {
                  const myRequest = skill.requests?.find(
                    r => (r.user?._id || r.user) === currentUserId
                  )
                  return (
                  <div key={skill._id} className="skill-card">
                    <div className="skill-card-top">
                      <div className="skill-icon">{categoryIcons[skill.category]}</div>
                      <div>
                        <div className="skill-title">{skill.title}</div>
                        <div
                          className="skill-owner"
                          style={{ cursor: 'pointer' }}
                          onClick={() => navigate(`/user/${skill.owner._id}`)}
                        >
                          by @{skill.owner.username}
                        </div>
                      </div>
                    </div>
                    <div className="skill-desc">
                      {skill.description || 'No description provided'}
                    </div>
                    <div className="skill-card-bottom">
                      <div className="skill-cost">💰 {skill.creditCost} credits</div>
                      {skill.owner._id === currentUserId ? (
                        <span className="own-badge">Your skill</span>
                      ) : myRequest?.status === 'accepted' ? (
                        <button
                          className="request-btn"
                          style={{ background: '#22c55e' }}
                          onClick={() => navigate(`/chat?user=${skill.owner._id}`)}
                        >
                          💬 Open Chat
                        </button>
                      ) : myRequest?.status === 'pending' ? (
                        <button className="request-btn" disabled>
                          ⏳ Requested
                        </button>
                      ) : myRequest?.status === 'rejected' ? (
                        <span className="request-status status-rejected">Rejected</span>
                      ) : (
                        <button
                          className="request-btn"
                          onClick={() => handleRequest(skill._id)}
                          disabled={userCredits < skill.creditCost}
                        >
                          {userCredits < skill.creditCost ? 'Not enough credits' : 'Request'}
                        </button>
                      )}
                    </div>
                  </div>
                  )
                })
              )}
            </div>
          )}
        </>
      )}

      {/* My Skills Tab */}
      {tab === 'my' && (
        <div>
          {mySkills.length === 0 ? (
            <div className="empty">
              <div className="empty-icon">✨</div>
              <div className="empty-text">You haven't offered any skills yet!</div>
            </div>
          ) : (
            mySkills.map(skill => (
              <div key={skill._id} className="my-skill-card">
                <div className="my-skill-header">
                  <div>
                    <div className="my-skill-title">
                      {categoryIcons[skill.category]} {skill.title}
                    </div>
                    <div style={{ color: '#888', fontSize: '13px', marginTop: '4px' }}>
                      💰 {skill.creditCost} credits · {skill.category}
                    </div>
                  </div>
                  <button className="delete-btn" onClick={() => handleDelete(skill._id)}>🗑️</button>
                </div>

                <div style={{ color: '#aaa', fontSize: '14px', marginBottom: '12px' }}>
                  {skill.description}
                </div>

                {skill.requests && skill.requests.length > 0 && (
                  <div className="requests-section">
                    <div className="requests-title">📩 Requests ({skill.requests.length})</div>
                    {skill.requests.map((req, i) => (
                      <div key={i} className="request-item">
                        <div className="request-user">
                          👤 {req.user?.username || 'Unknown'}
                        </div>
                        {req.status === 'pending' ? (
                          <div className="request-actions">
                            <button
                              className="accept-btn"
                              onClick={() => handleAccept(skill._id, req.user._id)}
                            >
                              Accept
                            </button>
                            <button
                              className="reject-btn"
                              onClick={() => handleReject(skill._id, req.user._id)}
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <div className="request-actions" style={{ alignItems: 'center' }}>
                            <span className={`request-status status-${req.status}`}>
                              {req.status.charAt(0).toUpperCase() + req.status.slice(1)}
                            </span>
                            {req.status === 'accepted' && req.user?._id && (
                              <button
                                className="accept-btn"
                                style={{ background: '#7c5cbf' }}
                                onClick={() => navigate(`/chat?user=${req.user._id}`)}
                              >
                                💬 Chat
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}