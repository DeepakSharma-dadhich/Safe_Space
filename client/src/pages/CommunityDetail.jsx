import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { connectSocket, getSocket } from '../services/socketService'
import { uploadImageFile } from '../services/uploadService'
import axios from 'axios'
import toast from 'react-hot-toast'

export default function CommunityDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { token, user } = useAuthStore()
  const currentUserId = user?.id || user?._id
  const [community, setCommunity] = useState(null)
  const [messages, setMessages] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [media, setMedia] = useState([])
  const [input, setInput] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('chat')
  const [editForm, setEditForm] = useState({ description: '', rules: '', icon: '' })
  const messagesEndRef = useRef(null)

  const API = import.meta.env.VITE_API_URL

  const fetchCommunity = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/community/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setCommunity(data.community)
      setMessages(data.messages)
      setAnnouncements(data.announcements)
      setMedia(data.media)
      setEditForm({
        description: data.community.description || '',
        rules: data.community.rules || '',
        icon: data.community.icon || ''
      })
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load community')
    } finally {
      setLoading(false)
    }
  }, [API, id, token])

  useEffect(() => {
    fetchCommunity()
    const socket = connectSocket(token)
    socket.emit('join_room', id)

    const onReceiveMessage = (message) => {
      if (message.community !== id) return
      if (message.messageType === 'community') {
        setMessages(prev => [...prev, message])
      } else if (message.messageType === 'announcement') {
        setAnnouncements(prev => [...prev, message])
      }
    }

    const onReceiveMedia = (message) => {
      if (message.community !== id) return
      setMedia(prev => [...prev, message])
    }

    socket.on('receive_message', onReceiveMessage)
    socket.on('receive_media', onReceiveMedia)

    return () => {
      socket.emit('leave_room', id)
      socket.off('receive_message', onReceiveMessage)
      socket.off('receive_media', onReceiveMedia)
    }
  }, [id, token, fetchCommunity])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, announcements, media])

  const isCreator = community?.creator?._id === currentUserId
  const isMod = community?.moderators?.some(m => m._id === currentUserId)
  const isMember = community?.members?.some(m => m._id === currentUserId)
  const canAnnounce = isCreator || isMod

  const sendMessage = (type = 'community') => {
    if (!input.trim()) return
    const socket = getSocket()
    socket.emit('send_message', { roomId: id, content: input, messageType: type })
    setInput('')
  }

  const sendMedia = () => {
    if (!imageUrl.trim()) return
    const socket = getSocket()
    socket.emit('send_media', { roomId: id, content: input, image: imageUrl })
    setInput('')
    setImageUrl('')
  }

  const handleUploadMedia = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const url = await uploadImageFile(file, token)
      setImageUrl(url)
      toast.success('Image uploaded!')
    } catch (err) {
      toast.error(err.message)
    }
  }

  const handleJoinLeave = async () => {
    try {
      const authHeaders = { headers: { Authorization: `Bearer ${token}` } }
      if (isMember) {
        await axios.post(`${API}/community/${id}/leave`, {}, authHeaders)
        toast.success('Left community!')
      } else {
        await axios.post(`${API}/community/${id}/join`, {}, authHeaders)
        toast.success('Joined community!')
      }
      fetchCommunity()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed')
    }
  }

  const handleKick = async (userId) => {
    try {
      await axios.post(`${API}/community/${id}/kick`, { userId }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      toast.success('Member kicked!')
      fetchCommunity()
    } catch {
      toast.error('Failed to kick member')
    }
  }

  const handleAddMod = async (userId) => {
    try {
      await axios.post(`${API}/community/${id}/moderator/add`, { userId }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      toast.success('Moderator added!')
      fetchCommunity()
    } catch {
      toast.error('Failed to add moderator')
    }
  }

  const handleRemoveMod = async (userId) => {
    try {
      await axios.post(`${API}/community/${id}/moderator/remove`, { userId }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      toast.success('Moderator removed!')
      fetchCommunity()
    } catch {
      toast.error('Failed to remove moderator')
    }
  }

  const handleUpdate = async () => {
    try {
      await axios.put(`${API}/community/${id}`, editForm, {
        headers: { Authorization: `Bearer ${token}` }
      })
      toast.success('Community updated!')
      fetchCommunity()
    } catch {
      toast.error('Failed to update')
    }
  }

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this community?')) return
    try {
      await axios.delete(`${API}/community/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      toast.success('Community deleted!')
      navigate('/community')
    } catch {
      toast.error('Failed to delete')
    }
  }

  const timeAgo = (date) => {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000)
    if (seconds < 60) return 'just now'
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
    return `${Math.floor(seconds / 86400)}d ago`
  }

  const categories = {
    mental_health: '🧠', introvert_support: '🤫',
    education: '🎓', sports: '⚽', tech: '💻', art: '🎨', other: '✨'
  }

  if (loading) return <div style={{ color: '#888', padding: '40px', textAlign: 'center' }}>Loading...</div>
  if (!community) return <div style={{ color: '#888', padding: '40px', textAlign: 'center' }}>Community not found</div>

  return (
    <div className="cd-wrapper">
      <style>{`
        .cd-wrapper { height: calc(100vh - 154px); min-height: 460px; display: flex; flex-direction: column; }

        .cd-header {
          background: #1a1a24;
          border: 1px solid #2a2a38;
          border-radius: 12px;
          padding: 14px 20px;
          margin-bottom: 12px;
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .back-btn {
          background: #2a2a38;
          color: #fff;
          border: 1px solid #3a3a4a;
          border-radius: 8px;
          padding: 6px 12px;
          cursor: pointer;
          font-size: 13px;
          flex-shrink: 0;
        }
        .cd-icon {
          width: 44px; height: 44px;
          border-radius: 10px;
          background: #2a2a38;
          display: flex; align-items: center; justify-content: center;
          font-size: 22px;
          flex-shrink: 0;
        }
        .cd-info { flex: 1; min-width: 0; }
        .cd-name { color: #fff; font-size: 18px; font-weight: bold; }
        .cd-meta { color: #888; font-size: 12px; margin-top: 2px; }
        .header-actions { display: flex; gap: 8px; flex-shrink: 0; }
        .manage-btn {
          background: #2a2a38;
          color: #aaa;
          border: 1px solid #3a3a4a;
          border-radius: 8px;
          padding: 7px 14px;
          cursor: pointer;
          font-size: 13px;
        }
        .join-btn {
          padding: 7px 16px;
          border-radius: 8px;
          border: none;
          cursor: pointer;
          font-size: 13px;
          font-weight: bold;
        }
        .join-btn.join { background: #7c5cbf; color: #fff; }
        .join-btn.leave { background: #2a2a38; color: #888; border: 1px solid #3a3a4a; }

        .cd-tabs {
          display: flex;
          gap: 4px;
          margin-bottom: 12px;
          background: #1a1a24;
          border-radius: 10px;
          padding: 4px;
          border: 1px solid #2a2a38;
          width: fit-content;
        }
        .cd-tab {
          padding: 7px 16px;
          border-radius: 8px;
          cursor: pointer;
          color: #888;
          font-size: 13px;
          font-weight: 500;
        }
        .cd-tab.active { background: #7c5cbf; color: #fff; }

        .chat-box {
          flex: 1;
          background: #1a1a24;
          border: 1px solid #2a2a38;
          border-radius: 12px;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }

        .messages-area {
          flex: 1;
          overflow-y: auto;
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .message { display: flex; gap: 10px; align-items: flex-start; }
        .message.mine { flex-direction: row-reverse; }
        .msg-avatar {
          width: 32px; height: 32px;
          border-radius: 50%;
          background: #7c5cbf;
          display: flex; align-items: center; justify-content: center;
          font-size: 13px; color: #fff; font-weight: bold;
          flex-shrink: 0;
        }
        .msg-sender { color: #888; font-size: 11px; margin-bottom: 2px; }
        .bubble {
          max-width: 65%;
          padding: 10px 14px;
          border-radius: 12px;
          background: #2a2a38;
          color: #fff;
          font-size: 14px;
          line-height: 1.5;
        }
        .message.mine .bubble { background: #7c5cbf; }
        .msg-time { color: #555; font-size: 10px; margin-top: 4px; }

        .announcement-msg {
          background: #1e2a1e;
          border: 1px solid #22c55e;
          border-radius: 10px;
          padding: 12px 16px;
        }
        .announcement-header {
          display: flex; align-items: center; gap: 8px;
          margin-bottom: 8px;
        }
        .announcement-badge {
          background: #22c55e;
          color: #000;
          padding: 2px 8px;
          border-radius: 10px;
          font-size: 11px;
          font-weight: bold;
        }
        .announcement-author { color: #888; font-size: 12px; }
        .announcement-content { color: #ddd; font-size: 14px; }

        .media-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
          gap: 12px;
          padding: 16px;
        }
        .media-item {
          background: #2a2a38;
          border-radius: 10px;
          overflow: hidden;
        }
        .media-item img {
          width: 100%;
          height: 160px;
          object-fit: cover;
        }
        .media-item-info {
          padding: 8px 12px;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .media-sender { color: #888; font-size: 12px; }
        .media-caption { color: #ddd; font-size: 13px; }

        .input-area {
          padding: 12px 16px;
          background: #1a1a24;
          border-top: 1px solid #2a2a38;
        }
        .input-row { display: flex; gap: 10px; margin-bottom: 8px; }
        .msg-input {
          flex: 1;
          background: #2a2a38;
          border: 1px solid #3a3a4a;
          border-radius: 8px;
          padding: 10px 14px;
          color: #fff;
          font-size: 14px;
          outline: none;
        }
        .send-btn {
          background: #7c5cbf;
          color: #fff;
          border: none;
          border-radius: 8px;
          padding: 10px 18px;
          cursor: pointer;
          font-weight: bold;
          font-size: 14px;
        }
        .announce-btn {
          background: #22c55e;
          color: #fff;
          border: none;
          border-radius: 8px;
          padding: 10px 14px;
          cursor: pointer;
          font-size: 13px;
          font-weight: bold;
        }
        .not-member-bar {
          padding: 12px;
          text-align: center;
          color: #888;
          font-size: 13px;
          border-top: 1px solid #2a2a38;
        }

        .members-list { padding: 16px; }
        .member-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 0;
          border-bottom: 1px solid #2a2a38;
        }
        .member-item:last-child { border-bottom: none; }
        .member-avatar {
          width: 38px; height: 38px;
          border-radius: 50%;
          background: #7c5cbf;
          display: flex; align-items: center; justify-content: center;
          font-size: 15px; color: #fff; font-weight: bold;
          position: relative;
        }
        .online-dot {
          width: 9px; height: 9px;
          background: #22c55e;
          border-radius: 50%;
          position: absolute; bottom: 0; right: 0;
          border: 2px solid #1a1a24;
        }
        .member-name { color: #fff; font-size: 14px; font-weight: 500; flex: 1; }
        .member-role {
          padding: 3px 8px;
          border-radius: 10px;
          font-size: 11px;
          font-weight: bold;
        }
        .role-creator { background: #2a1a3a; color: #7c5cbf; }
        .role-mod { background: #1a2a3a; color: #3b82f6; }
        .member-actions { display: flex; gap: 6px; }
        .mod-action-btn {
          background: #2a2a38;
          color: #888;
          border: 1px solid #3a3a4a;
          border-radius: 6px;
          padding: 4px 10px;
          cursor: pointer;
          font-size: 11px;
        }
        .kick-btn { color: #ef4444; border-color: #ef4444; }

        .about-section { padding: 20px; }
        .about-card {
          background: #2a2a38;
          border-radius: 10px;
          padding: 16px;
          margin-bottom: 12px;
        }
        .about-label { color: #888; font-size: 12px; margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.5px; }
        .about-value { color: #fff; font-size: 14px; line-height: 1.6; }

        .manage-section { padding: 16px; }
        .manage-input {
          width: 100%;
          background: #2a2a38;
          border: 1px solid #3a3a4a;
          border-radius: 8px;
          padding: 10px 14px;
          color: #fff;
          font-size: 14px;
          outline: none;
          margin-bottom: 10px;
        }
        .manage-textarea {
          width: 100%;
          background: #2a2a38;
          border: 1px solid #3a3a4a;
          border-radius: 8px;
          padding: 10px 14px;
          color: #fff;
          font-size: 14px;
          outline: none;
          resize: none;
          margin-bottom: 10px;
          font-family: sans-serif;
        }
        .update-btn {
          background: #7c5cbf;
          color: #fff;
          border: none;
          border-radius: 8px;
          padding: 10px 20px;
          cursor: pointer;
          font-weight: bold;
          margin-right: 10px;
        }
        .delete-comm-btn {
          background: #2a1a1a;
          color: #ef4444;
          border: 1px solid #ef4444;
          border-radius: 8px;
          padding: 10px 20px;
          cursor: pointer;
          font-weight: bold;
        }

        .empty-tab {
          color: #888;
          text-align: center;
          padding: 40px;
          font-size: 14px;
        }
      `}</style>

      {/* Header */}
      <div className="cd-header">
        <button className="back-btn" onClick={() => navigate('/community')}>← Back</button>
        <div className="cd-icon">
          {community.icon || categories[community.category] || '✨'}
        </div>
        <div className="cd-info">
          <div className="cd-name">{community.name}</div>
          <div className="cd-meta">
            👥 {community.memberCount} members ·
            {categories[community.category]} {community.category?.replace('_', ' ')}
          </div>
        </div>
        <div className="header-actions">
          {isCreator && (
            <button className="manage-btn" onClick={() => setTab('manage')}>
              ⚙️ Manage
            </button>
          )}
          {!isCreator && (
            <button
              className={`join-btn ${isMember ? 'leave' : 'join'}`}
              onClick={handleJoinLeave}
            >
              {isMember ? 'Leave' : 'Join'}
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="cd-tabs">
        <div className={`cd-tab ${tab === 'chat' ? 'active' : ''}`} onClick={() => setTab('chat')}>💬 Chat</div>
        <div className={`cd-tab ${tab === 'announcements' ? 'active' : ''}`} onClick={() => setTab('announcements')}>📢 Announcements</div>
        <div className={`cd-tab ${tab === 'media' ? 'active' : ''}`} onClick={() => setTab('media')}>📸 Media</div>
        <div className={`cd-tab ${tab === 'members' ? 'active' : ''}`} onClick={() => setTab('members')}>👥 Members</div>
        <div className={`cd-tab ${tab === 'about' ? 'active' : ''}`} onClick={() => setTab('about')}>ℹ️ About</div>
        {isCreator && (
          <div className={`cd-tab ${tab === 'manage' ? 'active' : ''}`} onClick={() => setTab('manage')}>⚙️ Manage</div>
        )}
      </div>

      {community.category === 'mental_health' && (
        <div style={{ background: 'rgba(124, 92, 191, 0.12)', border: '1px solid rgba(124, 92, 191, 0.35)', borderRadius: '10px', padding: '8px 14px', marginBottom: '10px', fontSize: '12px', color: '#ddd' }}>
          💙 If you or someone you know is in crisis, call or text <strong>988</strong> (US/Canada), <strong>111</strong> (UK), or contact local emergency services.
        </div>
      )}

      {/* Chat Tab */}
      {tab === 'chat' && (
        <div className="chat-box">
          <div className="messages-area">
            {messages.length === 0 && (
              <div className="empty-tab">No messages yet. Say hello! 👋</div>
            )}
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`message ${msg.sender._id === user?.id || msg.sender._id === user?._id ? 'mine' : ''}`}
              >
                <div className="msg-avatar">{msg.sender.username[0].toUpperCase()}</div>
                <div>
                  <div className="msg-sender">{msg.sender.username}</div>
                  <div className="bubble">{msg.content}</div>
                  <div className="msg-time">{timeAgo(msg.createdAt)}</div>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {isMember ? (
            <div className="input-area">
              <div className="input-row">
                <input
                  className="msg-input"
                  placeholder="Type a message..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && sendMessage('community')}
                />
                <button className="send-btn" onClick={() => sendMessage('community')}>Send</button>
              </div>
            </div>
          ) : (
            <div className="not-member-bar">Join this community to send messages</div>
          )}
        </div>
      )}

      {/* Announcements Tab */}
      {tab === 'announcements' && (
        <div className="chat-box">
          <div className="messages-area">
            {announcements.length === 0 && (
              <div className="empty-tab">No announcements yet.</div>
            )}
            {announcements.map((msg, i) => (
              <div key={i} className="announcement-msg">
                <div className="announcement-header">
                  <span className="announcement-badge">📢 Announcement</span>
                  <span className="announcement-author">by @{msg.sender.username} · {timeAgo(msg.createdAt)}</span>
                </div>
                <div className="announcement-content">{msg.content}</div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {canAnnounce && (
            <div className="input-area">
              <div className="input-row">
                <input
                  className="msg-input"
                  placeholder="Write an announcement..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && sendMessage('announcement')}
                />
                <button className="announce-btn" onClick={() => sendMessage('announcement')}>
                  📢 Post
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Media Tab */}
      {tab === 'media' && (
        <div className="chat-box">
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {media.length === 0 ? (
              <div className="empty-tab">No media shared yet.</div>
            ) : (
              <div className="media-grid">
                {media.map((msg, i) => (
                  <div key={i} className="media-item">
                    {msg.image && (
                      <img
                        src={msg.image}
                        alt="media"
                        onError={(e) => e.target.style.display = 'none'}
                      />
                    )}
                    <div className="media-item-info">
                      <div>
                        <div className="media-sender">@{msg.sender.username}</div>
                        {msg.content && <div className="media-caption">{msg.content}</div>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {isMember && (
            <div className="input-area">
              <div className="input-row">
                <input
                  className="msg-input"
                  placeholder="Image URL or upload..."
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                />
                <label style={{ background: '#2a2a38', border: '1px solid #3a3a4a', color: '#fff', borderRadius: '8px', padding: '10px 12px', cursor: 'pointer', fontSize: '13px', whiteSpace: 'nowrap' }}>
                  📷 Upload
                  <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleUploadMedia} />
                </label>
              </div>
              <div className="input-row">
                <input
                  className="msg-input"
                  placeholder="Caption (optional)..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                />
                <button className="send-btn" onClick={sendMedia}>Share</button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Members Tab */}
      {tab === 'members' && (
        <div className="chat-box">
          <div className="members-list">
            {community.members.map(member => {
              const memberIsCreator = member._id === community.creator._id
              const memberIsMod = community.moderators?.some(m => m._id === member._id)

              return (
                <div key={member._id} className="member-item">
                  <div className="member-avatar" style={{ cursor: 'pointer' }} onClick={() => navigate(`/user/${member._id}`)}>
                    {member.username[0].toUpperCase()}
                    {member.isOnline && <div className="online-dot" />}
                  </div>
                  <div className="member-name" style={{ cursor: 'pointer' }} onClick={() => navigate(`/user/${member._id}`)}>@{member.username}</div>
                  {memberIsCreator && <span className="member-role role-creator">👑 Creator</span>}
                  {!memberIsCreator && memberIsMod && <span className="member-role role-mod">🛡️ Mod</span>}
                  {(isCreator || isMod) && !memberIsCreator && (
                    <div className="member-actions">
                      {isCreator && !memberIsMod && (
                        <button
                          className="mod-action-btn"
                          onClick={() => handleAddMod(member._id)}
                        >
                          + Mod
                        </button>
                      )}
                      {isCreator && memberIsMod && (
                        <button
                          className="mod-action-btn"
                          onClick={() => handleRemoveMod(member._id)}
                        >
                          - Mod
                        </button>
                      )}
                      <button
                        className="mod-action-btn kick-btn"
                        onClick={() => handleKick(member._id)}
                      >
                        Kick
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* About Tab */}
      {tab === 'about' && (
        <div className="chat-box">
          <div className="about-section">
            <div className="about-card">
              <div className="about-label">Description</div>
              <div className="about-value">{community.description || 'No description'}</div>
            </div>
            {community.rules && (
              <div className="about-card">
                <div className="about-label">Rules</div>
                <div className="about-value">{community.rules}</div>
              </div>
            )}
            <div className="about-card">
              <div className="about-label">Created by</div>
              <div className="about-value">@{community.creator.username}</div>
            </div>
            <div className="about-card">
              <div className="about-label">Category</div>
              <div className="about-value">
                {categories[community.category]} {community.category?.replace('_', ' ')}
              </div>
            </div>
            <div className="about-card">
              <div className="about-label">Members</div>
              <div className="about-value">{community.memberCount} members</div>
            </div>
          </div>
        </div>
      )}

      {/* Manage Tab */}
      {isCreator && tab === 'manage' && (
        <div className="chat-box">
          <div className="manage-section">
            <div style={{ color: '#aaa', fontSize: '13px', marginBottom: '12px' }}>Edit Community</div>
            <input
              className="manage-input"
              placeholder="Icon (emoji)"
              value={editForm.icon}
              onChange={(e) => setEditForm({ ...editForm, icon: e.target.value })}
            />
            <textarea
              className="manage-textarea"
              rows={3}
              placeholder="Description..."
              value={editForm.description}
              onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
            />
            <textarea
              className="manage-textarea"
              rows={3}
              placeholder="Rules..."
              value={editForm.rules}
              onChange={(e) => setEditForm({ ...editForm, rules: e.target.value })}
            />
            <div>
              <button className="update-btn" onClick={handleUpdate}>Save Changes</button>
              {isCreator && (
                <button className="delete-comm-btn" onClick={handleDelete}>
                  🗑️ Delete Community
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}