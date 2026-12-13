import { useState, useEffect, useRef, useCallback } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { connectSocket, getSocket } from '../services/socketService'
import { useAuthStore } from '../store/authStore'
import axios from 'axios'
import toast from 'react-hot-toast'

export default function Chat() {
  const navigate = useNavigate()
  const { token, user } = useAuthStore()
  const [searchParams] = useSearchParams()
  const targetUserId = searchParams.get('user')
  const currentUserId = user?.id || user?._id
  const [tab, setTab] = useState('chats')
  const [chats, setChats] = useState([])
  const [discoverUsers, setDiscoverUsers] = useState([])
  const [incomingRequests, setIncomingRequests] = useState([])
  const [selectedUser, setSelectedUser] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const messagesEndRef = useRef(null)
  const selectedUserRef = useRef(null)
  const typingTimeoutRef = useRef(null)

  const API = import.meta.env.VITE_API_URL

  useEffect(() => {
    selectedUserRef.current = selectedUser
  }, [selectedUser])

  const fetchChats = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/request/accepted`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setChats(data.chats)
    } catch (err) { console.log(err) }
  }, [API, token])

  const fetchIncoming = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/request/incoming`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setIncomingRequests(data.requests)
    } catch (err) { console.log(err) }
  }, [API, token])

  const fetchDiscover = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/request/discover`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setDiscoverUsers(data.users)
    } catch (err) { console.log(err) }
  }, [API, token])

  useEffect(() => {
    const socket = connectSocket(token)
    socket.emit('join_personal_room')

    const onDirectMessage = (message) => {
      const active = selectedUserRef.current
      const senderId = message.sender?._id || message.sender
      const receiverId = message.receiver?._id || message.receiver
      const isCurrentChat =
        active &&
        ((senderId === active._id && receiverId === currentUserId) ||
          (senderId === currentUserId && receiverId === active._id))
      if (isCurrentChat) {
        setMessages((prev) => [...prev, message])
      } else if (receiverId === currentUserId) {
        setChats((prev) =>
          prev.map((c) =>
            c._id === senderId ? { ...c, unreadCount: (c.unreadCount || 0) + 1 } : c
          )
        )
      }
    }

    const onUserTyping = ({ senderId, username }) => {
      const active = selectedUserRef.current
      if (active && senderId === active._id && username !== user?.username) {
        setTyping(true)
      }
    }

    const onUserStopTyping = ({ senderId }) => {
      const active = selectedUserRef.current
      if (!active || senderId === active._id) {
        setTyping(false)
      }
    }

    socket.on('receive_direct_message', onDirectMessage)
    socket.on('user_typing', onUserTyping)
    socket.on('user_stop_typing', onUserStopTyping)

    const initTimer = setTimeout(() => {
      fetchChats()
      fetchIncoming()
      fetchDiscover()
    }, 0)

    return () => {
      clearTimeout(initTimer)
      socket.off('receive_direct_message', onDirectMessage)
      socket.off('user_typing', onUserTyping)
      socket.off('user_stop_typing', onUserStopTyping)
      clearTimeout(typingTimeoutRef.current)
    }
  }, [token, currentUserId, user?.username, fetchChats, fetchIncoming, fetchDiscover])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendRequest = async (userId) => {
    try {
      await axios.post(`${API}/request/send`, { receiverId: userId }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      toast.success('Request sent!')
      fetchDiscover()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send request')
    }
  }

  const acceptRequest = async (requestId) => {
    try {
      await axios.put(`${API}/request/accept/${requestId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      toast.success('Request accepted!')
      fetchIncoming()
      fetchChats()
      fetchDiscover()
    } catch {
      toast.error('Failed to accept request')
    }
  }

  const rejectRequest = async (requestId) => {
    try {
      await axios.put(`${API}/request/reject/${requestId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      toast.success('Request rejected!')
      fetchIncoming()
      fetchDiscover()
    } catch {
      toast.error('Failed to reject request')
    }
  }

  const selectUser = useCallback(async (u) => {
    setSelectedUser(u)
    setTyping(false)
    setChats(prev => prev.map(c => (c._id === u._id ? { ...c, unreadCount: 0 } : c)))
    try {
      const { data } = await axios.get(`${API}/chat/direct/${u._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setMessages(data.messages)
    } catch (err) { console.log(err) }
  }, [API, token])

  const handleBlockChatUser = async () => {
    if (!selectedUser || !window.confirm(`Block @${selectedUser.username}?`)) return
    try {
      await axios.post(`${API}/safety/block/${selectedUser._id}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      toast.success(`Blocked @${selectedUser.username}`)
      setSelectedUser(null)
      setMessages([])
      fetchChats()
      fetchDiscover()
    } catch {
      toast.error('Failed to block user')
    }
  }

  const handleReportChatUser = async () => {
    if (!selectedUser) return
    const reason = window.prompt(`Report @${selectedUser.username}: enter reason`)
    if (!reason?.trim()) return
    try {
      await axios.post(`${API}/safety/report`, {
        targetType: 'user',
        targetId: selectedUser._id,
        reason
      }, { headers: { Authorization: `Bearer ${token}` } })
      toast.success('Report submitted')
    } catch {
      toast.error('Failed to submit report')
    }
  }

  useEffect(() => {
    if (!targetUserId || chats.length === 0) return
    const match = chats.find(c => c._id === targetUserId)
    if (match && selectedUserRef.current?._id !== match._id) {
      const t = setTimeout(() => {
        setTab('chats')
        selectUser(match)
      }, 0)
      return () => clearTimeout(t)
    }
  }, [targetUserId, chats, selectUser])

  const sendMessage = () => {
    if (!input.trim() || !selectedUser) return
    const socket = getSocket()
    socket.emit('send_direct_message', {
      receiverId: selectedUser._id,
      content: input
    })
    setInput('')
  }

  const handleTyping = () => {
    const socket = getSocket()
    if (!selectedUser || !socket) return
    socket.emit('typing', { roomId: `user_${selectedUser._id}` })
    clearTimeout(typingTimeoutRef.current)
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('stop_typing', { roomId: `user_${selectedUser._id}` })
    }, 1000)
  }

  return (
    <div className="chat-wrapper">
      <style>{`
        .chat-wrapper {
          display: flex;
          height: calc(100vh - 154px);
          min-height: 460px;
          background: #0f0f13;
          border-radius: 14px;
          overflow: hidden;
          border: 1px solid #2a2a38;
          font-family: inherit;
        }
        .left-panel {
          width: 280px;
          background: #1a1a24;
          border-right: 1px solid #2a2a38;
          display: flex;
          flex-direction: column;
          flex-shrink: 0;
          min-height: 0;
        }
        .tabs {
          display: flex;
          border-bottom: 1px solid #2a2a38;
        }
        .tab {
          flex: 1;
          padding: 12px 6px;
          text-align: center;
          cursor: pointer;
          color: #9ca3af;
          font-size: 12.5px;
          font-weight: 600;
          white-space: nowrap;
          border-bottom: 2px solid transparent;
          font-family: inherit;
        }
        .tab.active {
          color: #a855f7;
          border-bottom: 2px solid #7c5cbf;
        }
        .panel-list {
          flex: 1;
          overflow-y: auto;
          min-height: 0;
        }
        .user-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 14px;
          cursor: pointer;
          border-bottom: 1px solid #2a2a38;
        }
        .user-item:hover { background: #2a2a38; }
        .user-item.selected { background: #2a2a38; }
        .avatar {
          width: 38px;
          height: 38px;
          border-radius: 50%;
          background: #7c5cbf;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: bold;
          color: #fff;
          font-size: 15px;
          flex-shrink: 0;
          position: relative;
        }
        .online-dot {
          width: 9px;
          height: 9px;
          background: #22c55e;
          border-radius: 50%;
          position: absolute;
          bottom: 0;
          right: 0;
          border: 2px solid #1a1a24;
        }
        .user-info { flex: 1; min-width: 0; }
        .user-name {
          color: #fff;
          font-size: 14px;
          font-weight: 600;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .user-status { color: #9ca3af; font-size: 12px; }
        .add-btn {
          background: #7c5cbf;
          color: #fff;
          border: none;
          border-radius: 6px;
          padding: 5px 10px;
          cursor: pointer;
          font-size: 12px;
          font-weight: 600;
          font-family: inherit;
          flex-shrink: 0;
        }
        .request-item {
          padding: 12px 16px;
          border-bottom: 1px solid #2a2a38;
        }
        .request-name { color: #fff; font-size: 14px; margin-bottom: 8px; }
        .request-btns { display: flex; gap: 8px; }
        .accept-btn {
          background: #22c55e;
          color: #fff;
          border: none;
          border-radius: 6px;
          padding: 5px 12px;
          cursor: pointer;
          font-size: 12px;
          font-weight: 600;
          font-family: inherit;
        }
        .reject-btn {
          background: #ef4444;
          color: #fff;
          border: none;
          border-radius: 6px;
          padding: 5px 12px;
          cursor: pointer;
          font-size: 12px;
          font-weight: 600;
          font-family: inherit;
        }
        .chat-area {
          flex: 1;
          min-width: 0;
          min-height: 0;
          display: flex;
          flex-direction: column;
        }
        .chat-header {
          padding: 15px 18px;
          background: #1a1a24;
          border-bottom: 1px solid #2a2a38;
          color: #fff;
          font-weight: 700;
          font-size: 15px;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .messages-area {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .message { display: flex; gap: 10px; align-items: flex-start; }
        .message.mine { flex-direction: row-reverse; }
        .msg-avatar {
          width: 30px;
          height: 30px;
          border-radius: 50%;
          background: #7c5cbf;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          color: #fff;
          font-weight: bold;
          flex-shrink: 0;
        }
        .bubble {
          max-width: 72%;
          padding: 10px 14px;
          border-radius: 12px;
          background: #2a2a38;
          color: #fff;
          font-size: 14px;
          line-height: 1.5;
          word-break: break-word;
          overflow-wrap: anywhere;
        }
        .message.mine .bubble { background: #7c5cbf; }
        .msg-time { font-size: 11px; color: #9ca3af; margin-top: 4px; }
        .message.mine .msg-time { text-align: right; }
        .typing { padding: 8px 16px; color: #9ca3af; font-size: 13px; font-style: italic; }
        .input-area {
          padding: 14px 16px;
          background: #1a1a24;
          border-top: 1px solid #2a2a38;
          display: flex;
          gap: 10px;
        }
        .msg-input {
          flex: 1;
          background: #2a2a38;
          border: 1px solid #3a3a4a;
          border-radius: 8px;
          padding: 10px 14px;
          color: #fff;
          font-size: 14px;
          font-family: inherit;
          outline: none;
        }
        .send-btn {
          background: #7c5cbf;
          color: #fff;
          border: none;
          border-radius: 8px;
          padding: 10px 20px;
          cursor: pointer;
          font-size: 14px;
          font-weight: 700;
          font-family: inherit;
        }
        .empty-chat {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #888;
          font-size: 15px;
          flex-direction: column;
          gap: 8px;
        }
        .empty-icon { font-size: 48px; }
        .badge {
          background: #ef4444;
          color: #fff;
          border-radius: 50%;
          width: 16px;
          height: 16px;
          font-size: 10px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          margin-left: 4px;
        }
        @media (max-width: 768px) {
          .chat-wrapper { flex-direction: column; height: calc(100vh - 140px); }
          .left-panel { width: 100%; height: 220px; border-right: none; border-bottom: 1px solid #2a2a38; }
        }
      `}</style>

      {/* Left Panel */}
      <div className="left-panel">
        <div className="tabs">
          <div
            className={`tab ${tab === 'chats' ? 'active' : ''}`}
            onClick={() => setTab('chats')}
          >
            💬 Chats
          </div>
          <div
            className={`tab ${tab === 'requests' ? 'active' : ''}`}
            onClick={() => setTab('requests')}
          >
            📩 Requests
            {incomingRequests.length > 0 && (
              <span className="badge">{incomingRequests.length}</span>
            )}
          </div>
          <div
            className={`tab ${tab === 'discover' ? 'active' : ''}`}
            onClick={() => setTab('discover')}
          >
            🔍 Discover
          </div>
        </div>

        <div className="panel-list">
          {/* Chats Tab */}
          {tab === 'chats' && (
            chats.length === 0 ? (
              <p style={{ color: '#888', padding: '16px', fontSize: '13px' }}>
                No chats yet. Discover users!
              </p>
            ) : (
              chats.map((u) => (
                <div
                  key={u._id}
                  className={`user-item ${selectedUser?._id === u._id ? 'selected' : ''}`}
                  onClick={() => selectUser(u)}
                >
                  <div className="avatar">
                    {u.username[0].toUpperCase()}
                    {u.isOnline && <div className="online-dot" />}
                  </div>
                  <div className="user-info">
                    <div className="user-name">{u.username}</div>
                    <div className="user-status">{u.isOnline ? 'Online' : 'Offline'}</div>
                  </div>
                  {u.unreadCount > 0 && <span className="badge">{u.unreadCount}</span>}
                </div>
              ))
            )
          )}

          {/* Requests Tab */}
          {tab === 'requests' && (
            incomingRequests.length === 0 ? (
              <p style={{ color: '#888', padding: '16px', fontSize: '13px' }}>
                No incoming requests
              </p>
            ) : (
              incomingRequests.map((req) => (
                <div key={req._id} className="request-item">
                  <div className="request-name">
                    👤 {req.sender.username} wants to chat
                  </div>
                  <div className="request-btns">
                    <button
                      className="accept-btn"
                      onClick={() => acceptRequest(req._id)}
                    >
                      Accept
                    </button>
                    <button
                      className="reject-btn"
                      onClick={() => rejectRequest(req._id)}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))
            )
          )}

          {/* Discover Tab */}
          {tab === 'discover' && (
            discoverUsers.length === 0 ? (
              <p style={{ color: '#888', padding: '16px', fontSize: '13px' }}>
                No new users to discover
              </p>
            ) : (
              discoverUsers.map((u) => (
                <div key={u._id} className="user-item">
                  <div className="avatar">
                    {u.username[0].toUpperCase()}
                    {u.isOnline && <div className="online-dot" />}
                  </div>
                  <div className="user-info">
                    <div className="user-name">{u.username}</div>
                    <div className="user-status">{u.isOnline ? 'Online' : 'Offline'}</div>
                  </div>
                  <button
                    className="add-btn"
                    onClick={() => sendRequest(u._id)}
                  >
                    + Add
                  </button>
                </div>
              ))
            )
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="chat-area">
        {selectedUser ? (
          <>
            <div className="chat-header" style={{ justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }} onClick={() => navigate(`/user/${selectedUser._id}`)}>
                💬 {selectedUser.username}
                {selectedUser.isOnline
                  ? <span style={{ color: '#22c55e', fontSize: '12px' }}>● Online</span>
                  : <span style={{ color: '#888', fontSize: '12px' }}>● Offline</span>
                }
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="reject-btn" style={{ background: '#2a2a38', color: '#aaa' }} onClick={handleReportChatUser}>🚩 Report</button>
                <button className="reject-btn" onClick={handleBlockChatUser}>🚫 Block</button>
              </div>
            </div>

            <div className="messages-area">
              {messages.map((msg, i) => (
                <div
                  key={i}
                  className={`message ${(msg.sender?._id || msg.sender) === currentUserId ? 'mine' : ''}`}
                >
                  <div className="msg-avatar">
                    {msg.sender.username[0].toUpperCase()}
                  </div>
                  <div>
                    <div className="bubble">{msg.content}</div>
                    <div className="msg-time">
                      {new Date(msg.createdAt).toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              ))}
              {typing && (
                <div className="typing">{selectedUser.username} is typing...</div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="input-area">
              <input
                className="msg-input"
                placeholder="Type a message..."
                value={input}
                onChange={(e) => {
                  setInput(e.target.value)
                  handleTyping()
                }}
                onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
              />
              <button className="send-btn" onClick={sendMessage}>Send</button>
            </div>
          </>
        ) : (
          <div className="empty-chat">
            <div className="empty-icon">💬</div>
            <p>Select a chat to start messaging</p>
            <p style={{ fontSize: '13px' }}>Or discover new people to connect with</p>
          </div>
        )}
      </div>
    </div>
  )
}