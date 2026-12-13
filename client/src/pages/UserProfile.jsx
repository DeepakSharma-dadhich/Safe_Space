import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import axios from 'axios'
import toast from 'react-hot-toast'

export default function UserProfile() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { token, user } = useAuthStore()
  const currentUserId = user?.id || user?._id
  const [profile, setProfile] = useState(null)
  const [posts, setPosts] = useState([])
  const [isBlocked, setIsBlocked] = useState(false)
  const [loading, setLoading] = useState(true)

  const API = import.meta.env.VITE_API_URL

  const fetchUser = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/users/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setProfile(data.user)
      setPosts(data.posts || [])
      setIsBlocked(Boolean(data.isBlocked))
    } catch {
      toast.error('User not found')
    } finally {
      setLoading(false)
    }
  }, [API, id, token])

  useEffect(() => {
    if (id === currentUserId) {
      navigate('/profile', { replace: true })
      return
    }
    const t = setTimeout(() => {
      fetchUser()
    }, 0)
    return () => clearTimeout(t)
  }, [id, currentUserId, navigate, fetchUser])

  const handleChatRequest = async () => {
    try {
      await axios.post(`${API}/request/send`, { receiverId: id }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      toast.success('Chat request sent!')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not send request')
    }
  }

  const handleToggleBlock = async () => {
    try {
      const { data } = await axios.post(`${API}/safety/block/${id}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setIsBlocked(data.blocked)
      toast.success(data.message)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed')
    }
  }

  const handleReport = async () => {
    const reason = window.prompt('Why are you reporting this user?')
    if (!reason?.trim()) return
    try {
      await axios.post(`${API}/safety/report`, {
        targetType: 'user',
        targetId: id,
        reason
      }, { headers: { Authorization: `Bearer ${token}` } })
      toast.success('Report submitted')
    } catch {
      toast.error('Failed to submit report')
    }
  }

  if (loading) return <div style={{ color: '#888', padding: '40px', textAlign: 'center' }}>Loading profile...</div>
  if (!profile) return <div style={{ color: '#888', padding: '40px', textAlign: 'center' }}>User not found</div>

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto' }}>
      <div style={{ background: '#1a1a24', border: '1px solid #2a2a38', borderRadius: '12px', padding: '24px', marginBottom: '20px' }}>
        <button
          onClick={() => navigate(-1)}
          style={{ background: '#2a2a38', color: '#aaa', border: '1px solid #3a3a4a', borderRadius: '8px', padding: '6px 12px', cursor: 'pointer', marginBottom: '16px', fontFamily: 'inherit' }}
        >
          ← Back
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '16px' }}>
          <div style={{ width: 72, height: 72, borderRadius: '50%', background: '#7c5cbf', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, color: '#fff', fontWeight: 'bold', overflow: 'hidden', flexShrink: 0 }}>
            {profile.avatar && profile.avatar !== 'default-avatar.png' ? (
              <img src={profile.avatar} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              profile.username?.[0]?.toUpperCase()
            )}
          </div>
          <div>
            <div style={{ color: '#fff', fontSize: '20px', fontWeight: 'bold', marginBottom: '4px' }}>
              @{profile.username}
              {profile.isOnline && <span style={{ color: '#22c55e', fontSize: '12px', marginLeft: '8px' }}>● Online</span>}
            </div>
            <div style={{ color: '#aaa', fontSize: '14px' }}>{profile.bio || 'No bio yet'}</div>
          </div>
        </div>

        {profile.interests?.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
            {profile.interests.map(i => (
              <span key={i} style={{ background: '#2a2a38', color: '#a855f7', padding: '4px 12px', borderRadius: '20px', fontSize: '12px' }}>{i}</span>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {!isBlocked && (
            <button
              onClick={handleChatRequest}
              style={{ background: '#7c5cbf', color: '#fff', border: 'none', borderRadius: '8px', padding: '8px 16px', cursor: 'pointer', fontWeight: 'bold', fontFamily: 'inherit' }}
            >
              💬 Send Chat Request
            </button>
          )}
          <button
            onClick={handleToggleBlock}
            style={{ background: '#2a2a38', color: isBlocked ? '#22c55e' : '#ef4444', border: '1px solid #3a3a4a', borderRadius: '8px', padding: '8px 16px', cursor: 'pointer', fontFamily: 'inherit' }}
          >
            {isBlocked ? 'Unblock User' : '🚫 Block User'}
          </button>
          <button
            onClick={handleReport}
            style={{ background: '#2a2a38', color: '#aaa', border: '1px solid #3a3a4a', borderRadius: '8px', padding: '8px 16px', cursor: 'pointer', fontFamily: 'inherit' }}
          >
            🚩 Report
          </button>
        </div>
      </div>

      <h3 style={{ color: '#fff', fontSize: '16px', marginBottom: '12px' }}>Posts ({posts.length})</h3>
      {posts.length === 0 ? (
        <div style={{ color: '#888', textAlign: 'center', padding: '30px' }}>No posts yet.</div>
      ) : (
        posts.map(post => (
          <div key={post._id} style={{ background: '#1a1a24', border: '1px solid #2a2a38', borderRadius: '12px', padding: '16px', marginBottom: '12px' }}>
            {post.feeling && <div style={{ color: '#aaa', fontSize: '13px', marginBottom: '6px' }}>Feeling {post.feeling}</div>}
            {post.content && <div style={{ color: '#ddd', fontSize: '14px', lineHeight: 1.6, marginBottom: '8px' }}>{post.content}</div>}
            {post.image && <img src={post.image} alt="post" style={{ width: '100%', borderRadius: '8px', maxHeight: '300px', objectFit: 'cover', marginBottom: '8px' }} />}
            <div style={{ color: '#888', fontSize: '12px', display: 'flex', gap: '16px' }}>
              <span>❤️ {post.likesCount}</span>
              <span>💬 {post.commentsCount}</span>
            </div>
          </div>
        ))
      )}
    </div>
  )
}
