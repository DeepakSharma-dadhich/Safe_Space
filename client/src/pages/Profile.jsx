import { useState, useEffect, useCallback } from 'react'
import { useAuthStore } from '../store/authStore'
import { uploadImageFile } from '../services/uploadService'
import axios from 'axios'
import toast from 'react-hot-toast'

const interestOptions = [
  'Gaming', 'Music', 'Art', 'Coding', 'Sports',
  'Fitness', 'Reading', 'Cooking', 'Travel', 'Movies',
  'Photography', 'Dancing', 'Writing', 'Anime', 'Other'
]

export default function Profile() {
  const { token, updateUser } = useAuthStore()
  const [profile, setProfile] = useState(null)
  const [posts, setPosts] = useState([])
  const [blockedUsers, setBlockedUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [tab, setTab] = useState('posts')
  const [form, setForm] = useState({
    bio: '',
    interests: [],
    avatar: ''
  })

  const API = import.meta.env.VITE_API_URL

  const fetchProfile = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/users/me`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setProfile(data.user)
      setForm({
        bio: data.user.bio || '',
        interests: data.user.interests || [],
        avatar: data.user.avatar || ''
      })
    } catch (err) {
      console.log('Profile error:', err)
    }
  }, [API, token])

  const fetchMyPosts = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/users/me/posts`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setPosts(data.posts)
    } catch (err) {
      console.log('Posts error:', err)
    } finally {
      setLoading(false)
    }
  }, [API, token])

  const fetchBlocked = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/safety/blocked`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setBlockedUsers(data.blockedUsers || [])
    } catch (err) {
      console.log('Blocked error:', err)
    }
  }, [API, token])

  useEffect(() => {
    fetchProfile()
    fetchMyPosts()
    fetchBlocked()
  }, [fetchProfile, fetchMyPosts, fetchBlocked])

  const handleUploadAvatar = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const url = await uploadImageFile(file, token)
      setForm(prev => ({ ...prev, avatar: url }))
      toast.success('Avatar uploaded!')
    } catch (err) {
      toast.error(err.message)
    }
  }

  const handleUnblock = async (userId) => {
    try {
      await axios.post(`${API}/safety/block/${userId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setBlockedUsers(prev => prev.filter(u => u._id !== userId))
      toast.success('User unblocked')
    } catch {
      toast.error('Failed to unblock')
    }
  }

  const handleUpdate = async () => {
    try {
      const { data } = await axios.put(`${API}/users/me`, form, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setProfile(prev => ({ ...prev, ...data.user }))
      setEditing(false)
      updateUser(data.user)
      toast.success('Profile updated!')
    } catch {
      toast.error('Failed to update profile')
    }
  }

  const toggleInterest = (interest) => {
    if (form.interests.includes(interest)) {
      setForm({ ...form, interests: form.interests.filter(i => i !== interest) })
    } else {
      setForm({ ...form, interests: [...form.interests, interest] })
    }
  }

  const timeAgo = (date) => {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000)
    if (seconds < 60) return 'just now'
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
    return `${Math.floor(seconds / 86400)}d ago`
  }

  if (loading) return <div style={{ color: '#888', padding: '40px', textAlign: 'center' }}>Loading profile...</div>

  return (
    <div className="profile-wrapper">
      <style>{`
        .profile-wrapper { max-width: 600px; margin: 0 auto; }
        .profile-card {
          background: #1a1a24;
          border: 1px solid #2a2a38;
          border-radius: 12px;
          padding: 24px;
          margin-bottom: 20px;
        }
        .profile-top {
          display: flex;
          align-items: center;
          gap: 20px;
          margin-bottom: 20px;
        }
        .profile-avatar {
          width: 80px;
          height: 80px;
          border-radius: 50%;
          background: #7c5cbf;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 32px;
          color: #fff;
          font-weight: bold;
          flex-shrink: 0;
          overflow: hidden;
        }
        .profile-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          border-radius: 50%;
        }
        .profile-username {
          color: #fff;
          font-size: 22px;
          font-weight: bold;
          margin-bottom: 4px;
        }
        .profile-bio {
          color: #aaa;
          font-size: 14px;
          margin-bottom: 8px;
        }
        .profile-stats {
          display: flex;
          gap: 16px;
        }
        .stat {
          text-align: center;
        }
        .stat-num {
          color: #7c5cbf;
          font-size: 18px;
          font-weight: bold;
        }
        .stat-label {
          color: #888;
          font-size: 11px;
        }
        .interests-wrap {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 12px;
        }
        .interest-tag {
          background: #2a2a38;
          color: #7c5cbf;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 500;
        }
        .edit-btn {
          background: #2a2a38;
          color: #fff;
          border: 1px solid #3a3a4a;
          border-radius: 8px;
          padding: 8px 20px;
          cursor: pointer;
          font-size: 14px;
          margin-top: 16px;
        }
        .premium-badge {
          background: linear-gradient(135deg, #f0c040, #e0a020);
          color: #000;
          padding: 4px 10px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: bold;
          margin-left: 8px;
        }
        .edit-card {
          background: #1a1a24;
          border: 1px solid #7c5cbf;
          border-radius: 12px;
          padding: 24px;
          margin-bottom: 20px;
        }
        .edit-title {
          color: #fff;
          font-size: 16px;
          font-weight: bold;
          margin-bottom: 16px;
        }
        .edit-label {
          color: #aaa;
          font-size: 13px;
          margin-bottom: 6px;
          display: block;
        }
        .edit-input {
          width: 100%;
          background: #2a2a38;
          border: 1px solid #3a3a4a;
          border-radius: 8px;
          padding: 10px 14px;
          color: #fff;
          font-size: 14px;
          outline: none;
          margin-bottom: 16px;
        }
        .edit-textarea {
          width: 100%;
          background: #2a2a38;
          border: 1px solid #3a3a4a;
          border-radius: 8px;
          padding: 10px 14px;
          color: #fff;
          font-size: 14px;
          outline: none;
          resize: none;
          margin-bottom: 16px;
          font-family: sans-serif;
        }
        .interest-options {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 16px;
        }
        .interest-option {
          padding: 6px 14px;
          border-radius: 20px;
          border: 1px solid #3a3a4a;
          background: #2a2a38;
          color: #888;
          cursor: pointer;
          font-size: 12px;
        }
        .interest-option.selected {
          background: #7c5cbf;
          color: #fff;
          border-color: #7c5cbf;
        }
        .edit-buttons {
          display: flex;
          gap: 10px;
        }
        .save-btn {
          background: #7c5cbf;
          color: #fff;
          border: none;
          border-radius: 8px;
          padding: 10px 24px;
          cursor: pointer;
          font-size: 14px;
          font-weight: bold;
        }
        .cancel-edit-btn {
          background: #2a2a38;
          color: #888;
          border: 1px solid #3a3a4a;
          border-radius: 8px;
          padding: 10px 24px;
          cursor: pointer;
          font-size: 14px;
        }
        .tabs {
          display: flex;
          border-bottom: 1px solid #2a2a38;
          margin-bottom: 16px;
        }
        .tab {
          padding: 10px 20px;
          cursor: pointer;
          color: #888;
          font-size: 14px;
          border-bottom: 2px solid transparent;
        }
        .tab.active {
          color: #7c5cbf;
          border-bottom: 2px solid #7c5cbf;
        }
        .post-card {
          background: #1a1a24;
          border: 1px solid #2a2a38;
          border-radius: 12px;
          padding: 16px;
          margin-bottom: 12px;
        }
        .post-content {
          color: #ddd;
          font-size: 14px;
          line-height: 1.6;
          margin-bottom: 10px;
        }
        .post-meta {
          color: #888;
          font-size: 12px;
          display: flex;
          gap: 16px;
        }
        .post-image {
          width: 100%;
          border-radius: 8px;
          margin-bottom: 10px;
          max-height: 300px;
          object-fit: cover;
        }
        .communities-grid {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .community-item {
          background: #2a2a38;
          border-radius: 8px;
          padding: 12px 16px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .community-name { color: #fff; font-size: 14px; font-weight: 500; }
        .community-category {
          background: #1a1a24;
          color: #7c5cbf;
          padding: 3px 10px;
          border-radius: 20px;
          font-size: 11px;
        }
        .empty-tab {
          color: #888;
          text-align: center;
          padding: 40px;
          font-size: 14px;
        }
      `}</style>

      {/* Profile Card */}
      <div className="profile-card">
        <div className="profile-top">
          <div className="profile-avatar">
            {profile?.avatar && profile.avatar !== 'default-avatar.png' ? (
              <img src={profile.avatar} alt="avatar" onError={(e) => e.target.style.display = 'none'} />
            ) : (
              profile?.username?.[0]?.toUpperCase()
            )}
          </div>
          <div style={{ flex: 1 }}>
            <div className="profile-username">
              @{profile?.username}
              {profile?.isPremium && <span className="premium-badge">⭐ Premium</span>}
            </div>
            <div className="profile-bio">{profile?.bio || 'No bio yet'}</div>
            <div className="profile-stats">
              <div className="stat">
                <div className="stat-num">{profile?.credits}</div>
                <div className="stat-label">Credits</div>
              </div>
              <div className="stat">
                <div className="stat-num">{profile?.communities?.length || 0}</div>
                <div className="stat-label">Communities</div>
              </div>
              <div className="stat">
                <div className="stat-num">{posts.length}</div>
                <div className="stat-label">Posts</div>
              </div>
            </div>
          </div>
        </div>

        {profile?.interests?.length > 0 && (
          <div className="interests-wrap">
            {profile.interests.map(i => (
              <span key={i} className="interest-tag">{i}</span>
            ))}
          </div>
        )}

        <button className="edit-btn" onClick={() => setEditing(!editing)}>
          ✏️ Edit Profile
        </button>
      </div>

      {/* Edit Form */}
      {editing && (
        <div className="edit-card">
          <div className="edit-title">Edit Profile</div>

          <label className="edit-label">Avatar URL or Upload</label>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '16px' }}>
            <input
              className="edit-input"
              style={{ marginBottom: 0, flex: 1 }}
              placeholder="Paste image URL or upload..."
              value={form.avatar}
              onChange={(e) => setForm({ ...form, avatar: e.target.value })}
            />
            <label style={{ background: '#2a2a38', border: '1px solid #3a3a4a', color: '#fff', borderRadius: '8px', padding: '10px 12px', cursor: 'pointer', fontSize: '12px', whiteSpace: 'nowrap' }}>
              📷 Upload
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleUploadAvatar} />
            </label>
          </div>

          <label className="edit-label">Bio</label>
          <textarea
            className="edit-textarea"
            rows={3}
            placeholder="Tell people about yourself..."
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
          />

          <label className="edit-label">Interests</label>
          <div className="interest-options">
            {interestOptions.map(i => (
              <button
                key={i}
                className={`interest-option ${form.interests.includes(i) ? 'selected' : ''}`}
                onClick={() => toggleInterest(i)}
              >
                {i}
              </button>
            ))}
          </div>

          <div className="edit-buttons">
            <button className="save-btn" onClick={handleUpdate}>Save Changes</button>
            <button className="cancel-edit-btn" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="tabs">
        <div
          className={`tab ${tab === 'posts' ? 'active' : ''}`}
          onClick={() => setTab('posts')}
        >
          📝 My Posts ({posts.length})
        </div>
        <div
          className={`tab ${tab === 'communities' ? 'active' : ''}`}
          onClick={() => setTab('communities')}
        >
          🏘️ Communities ({profile?.communities?.length || 0})
        </div>
        <div
          className={`tab ${tab === 'blocked' ? 'active' : ''}`}
          onClick={() => setTab('blocked')}
        >
          🚫 Blocked ({blockedUsers.length})
        </div>
      </div>

      {/* Posts Tab */}
      {tab === 'posts' && (
        posts.length === 0 ? (
          <div className="empty-tab">No posts yet. Share something!</div>
        ) : (
          posts.map(post => (
            <div key={post._id} className="post-card">
              {post.feeling && (
                <div style={{ color: '#aaa', fontSize: '13px', marginBottom: '8px' }}>
                  Feeling {post.feeling}
                </div>
              )}
              {post.image && (
                <img
                  src={post.image}
                  alt="post"
                  className="post-image"
                  onError={(e) => e.target.style.display = 'none'}
                />
              )}
              {post.content && (
                <div className="post-content">{post.content}</div>
              )}
              <div className="post-meta">
                <span>❤️ {post.likesCount} likes</span>
                <span>💬 {post.commentsCount} comments</span>
                <span>{timeAgo(post.createdAt)}</span>
              </div>
            </div>
          ))
        )
      )}

      {/* Communities Tab */}
      {tab === 'communities' && (
        profile?.communities?.length === 0 ? (
          <div className="empty-tab">Not part of any community yet!</div>
        ) : (
          <div className="communities-grid">
            {profile?.communities?.map(c => (
              <div key={c._id} className="community-item">
                <div className="community-name">🏘️ {c.name}</div>
                <span className="community-category">{c.category}</span>
              </div>
            ))}
          </div>
        )
      )}

      {/* Blocked Users Tab */}
      {tab === 'blocked' && (
        blockedUsers.length === 0 ? (
          <div className="empty-tab">You have not blocked anyone.</div>
        ) : (
          <div className="communities-grid">
            {blockedUsers.map(u => (
              <div key={u._id} className="community-item">
                <div className="community-name">@{u.username}</div>
                <button className="cancel-edit-btn" style={{ padding: '5px 12px', fontSize: '12px' }} onClick={() => handleUnblock(u._id)}>
                  Unblock
                </button>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  )
}