import { useState, useEffect, useRef, useCallback } from 'react'
import { useAuthStore } from '../store/authStore'
import axios from 'axios'
import toast from 'react-hot-toast'

export default function AICompanion() {
  const { token, user, updateUser } = useAuthStore()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [chatsUsed, setChatsUsed] = useState(0)
  const [chatsLimit, setChatsLimit] = useState(30)
  const [isPremium, setIsPremium] = useState(false)
  const [limitReached, setLimitReached] = useState(false)
  const [showCrisisBanner, setShowCrisisBanner] = useState(false)
  const messagesEndRef = useRef(null)

  const API = import.meta.env.VITE_API_URL

  const fetchHistory = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/ai/history`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setMessages(data.messages)
      setChatsUsed(data.chatsUsed)
      setChatsLimit(data.chatsLimit)
      setIsPremium(data.isPremium)
      if (!data.isPremium && data.chatsUsed >= data.chatsLimit) {
        setLimitReached(true)
      }
    } catch (err) {
      console.log(err)
    }
  }, [API, token])

  useEffect(() => {
    fetchHistory()
  }, [fetchHistory])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async () => {
    if (!input.trim() || loading) return

    const userMessage = input.trim()
    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: userMessage }])
    setLoading(true)

    try {
      const { data } = await axios.post(
        `${API}/ai/message`,
        { message: userMessage },
        { headers: { Authorization: `Bearer ${token}` } }
      )

      setMessages(prev => [...prev, { role: 'assistant', content: data.message }])
      setChatsUsed(data.chatsUsed)
      if (data.showCrisisSupport) {
        setShowCrisisBanner(true)
      }

      if (!data.isPremium && data.chatsUsed >= data.chatsLimit) {
        setLimitReached(true)
      }
    } catch (err) {
      if (err.response?.data?.limitReached) {
        setLimitReached(true)
        toast.error('Free limit reached! Upgrade to premium.')
      } else {
        toast.error('Failed to get response')
        setMessages(prev => prev.slice(0, -1))
      }
    } finally {
      setLoading(false)
    }
  }

  const handleUpgrade = async () => {
    try {
      const { data } = await axios.post(`${API}/ai/upgrade`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setIsPremium(true)
      setLimitReached(false)
      updateUser({ isPremium: true, credits: data.credits })
      toast.success('Upgraded to Premium! ⭐')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upgrade')
    }
  }

  const clearHistory = async () => {
    try {
      await axios.delete(`${API}/ai/history`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setMessages([])
      toast.success('Chat history cleared!')
    } catch {
      toast.error('Failed to clear history')
    }
  }

  const suggestedPrompts = [
    "How was your day?",
    "I'm feeling anxious today",
    "I accomplished something today!",
    "I'm feeling lonely",
    "Help me feel more confident",
    "I need someone to talk to"
  ]

  return (
    <div className="ai-wrapper">
      <style>{`
        .ai-wrapper {
          max-width: 700px;
          margin: 0 auto;
          height: calc(100vh - 154px);
          min-height: 460px;
          display: flex;
          flex-direction: column;
        }
        .ai-header {
          background: #1a1a24;
          border: 1px solid #2a2a38;
          border-radius: 12px;
          padding: 16px 20px;
          margin-bottom: 16px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .ai-title {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .ai-avatar {
          width: 44px;
          height: 44px;
          border-radius: 50%;
          background: linear-gradient(135deg, #7c5cbf, #5c3cbf);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 22px;
        }
        .ai-name { color: #fff; font-size: 16px; font-weight: bold; }
        .ai-status { color: #22c55e; font-size: 12px; }
        .ai-header-right {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .usage-badge {
          background: #2a2a38;
          border-radius: 20px;
          padding: 4px 12px;
          font-size: 12px;
          color: #888;
        }
        .usage-badge.warning { color: #f0c040; }
        .usage-badge.danger { color: #ef4444; }
        .clear-btn {
          background: #2a2a38;
          color: #888;
          border: 1px solid #3a3a4a;
          border-radius: 8px;
          padding: 6px 12px;
          cursor: pointer;
          font-size: 12px;
        }
        .premium-badge {
          background: linear-gradient(135deg, #f0c040, #e0a020);
          color: #000;
          padding: 4px 10px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: bold;
        }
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
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .welcome-msg {
          text-align: center;
          padding: 40px 20px;
        }
        .welcome-icon { font-size: 48px; margin-bottom: 16px; }
        .welcome-title { color: #fff; font-size: 20px; font-weight: bold; margin-bottom: 8px; }
        .welcome-subtitle { color: #888; font-size: 14px; margin-bottom: 24px; }
        .suggested-prompts {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          justify-content: center;
        }
        .prompt-btn {
          background: #2a2a38;
          color: #aaa;
          border: 1px solid #3a3a4a;
          border-radius: 20px;
          padding: 8px 16px;
          cursor: pointer;
          font-size: 13px;
          transition: all 0.2s;
        }
        .prompt-btn:hover {
          background: #7c5cbf;
          color: #fff;
          border-color: #7c5cbf;
        }
        .message {
          display: flex;
          gap: 12px;
          align-items: flex-start;
        }
        .message.user { flex-direction: row-reverse; }
        .msg-avatar {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 16px;
          flex-shrink: 0;
        }
        .msg-avatar.ai {
          background: linear-gradient(135deg, #7c5cbf, #5c3cbf);
        }
        .msg-avatar.user-av {
          background: #2a2a38;
          color: #fff;
          font-weight: bold;
          font-size: 14px;
        }
        .bubble {
          max-width: 70%;
          padding: 12px 16px;
          border-radius: 12px;
          font-size: 14px;
          line-height: 1.6;
        }
        .bubble.ai {
          background: #2a2a38;
          color: #fff;
          border-radius: 12px 12px 12px 4px;
        }
        .bubble.user {
          background: #7c5cbf;
          color: #fff;
          border-radius: 12px 12px 4px 12px;
        }
        .typing-bubble {
          background: #2a2a38;
          padding: 12px 16px;
          border-radius: 12px;
          display: flex;
          gap: 4px;
          align-items: center;
        }
        .dot {
          width: 8px;
          height: 8px;
          background: #888;
          border-radius: 50%;
          animation: bounce 1.2s infinite;
        }
        .dot:nth-child(2) { animation-delay: 0.2s; }
        .dot:nth-child(3) { animation-delay: 0.4s; }
        @keyframes bounce {
          0%, 60%, 100% { transform: translateY(0); }
          30% { transform: translateY(-6px); }
        }
        .limit-banner {
          background: #2a1a1a;
          border: 1px solid #ef4444;
          border-radius: 8px;
          padding: 16px;
          text-align: center;
          margin: 12px 16px;
        }
        .limit-title { color: #ef4444; font-size: 15px; font-weight: bold; margin-bottom: 8px; }
        .limit-text { color: #aaa; font-size: 13px; margin-bottom: 12px; }
        .upgrade-btn {
          background: linear-gradient(135deg, #f0c040, #e0a020);
          color: #000;
          border: none;
          border-radius: 8px;
          padding: 8px 20px;
          cursor: pointer;
          font-weight: bold;
          font-size: 13px;
        }
        .input-area {
          padding: 16px;
          background: #1a1a24;
          border-top: 1px solid #2a2a38;
          display: flex;
          gap: 10px;
        }
        .ai-input {
          flex: 1;
          background: #2a2a38;
          border: 1px solid #3a3a4a;
          border-radius: 8px;
          padding: 12px 16px;
          color: #fff;
          font-size: 14px;
          outline: none;
          font-family: sans-serif;
        }
        .ai-input:disabled { opacity: 0.5; cursor: not-allowed; }
        .send-btn {
          background: #7c5cbf;
          color: #fff;
          border: none;
          border-radius: 8px;
          padding: 12px 20px;
          cursor: pointer;
          font-size: 14px;
          font-weight: bold;
        }
        .send-btn:disabled {
          background: #4a3a70;
          cursor: not-allowed;
        }
      `}</style>

      {/* Header */}
      <div className="ai-header">
        <div className="ai-title">
          <div className="ai-avatar">🤖</div>
          <div>
            <div className="ai-name">Safe Space AI</div>
            <div className="ai-status">● Always here for you</div>
          </div>
        </div>
        <div className="ai-header-right">
          {isPremium ? (
            <span className="premium-badge">⭐ Premium</span>
          ) : (
            <span className={`usage-badge ${chatsUsed >= chatsLimit * 0.8 ? 'warning' : ''} ${chatsUsed >= chatsLimit ? 'danger' : ''}`}>
  💬 {chatsUsed}/{chatsLimit} free chats
</span>
          )}
          <button className="clear-btn" onClick={clearHistory}>Clear</button>
        </div>
      </div>

      {/* Chat Box */}
      <div className="chat-box">
        <div className="messages-area">

          {messages.length === 0 && (
            <div className="welcome-msg">
              <div className="welcome-icon">🤗</div>
              <div className="welcome-title">Hi {user?.username}! I'm here for you</div>
              <div className="welcome-subtitle">
                Share your thoughts, feelings, or daily wins. I'm listening!
              </div>
              <div className="suggested-prompts">
                {suggestedPrompts.map((prompt, i) => (
                  <button
                    key={i}
                    className="prompt-btn"
                    onClick={() => setInput(prompt)}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i} className={`message ${msg.role === 'user' ? 'user' : ''}`}>
              <div className={`msg-avatar ${msg.role === 'assistant' ? 'ai' : 'user-av'}`}>
                {msg.role === 'assistant' ? '🤖' : user?.username?.[0]?.toUpperCase()}
              </div>
              <div className={`bubble ${msg.role === 'assistant' ? 'ai' : 'user'}`}>
                {msg.content}
              </div>
            </div>
          ))}

          {loading && (
            <div className="message">
              <div className="msg-avatar ai">🤖</div>
              <div className="typing-bubble">
                <div className="dot" />
                <div className="dot" />
                <div className="dot" />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {showCrisisBanner && (
          <div style={{ background: 'rgba(124, 92, 191, 0.15)', borderTop: '1px solid rgba(124, 92, 191, 0.4)', padding: '10px 16px', fontSize: '12.5px', color: '#e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
            <span>💙 You don't have to carry this alone. Call/text <strong>988</strong> (US/CA), text <strong>HOME</strong> to <strong>741741</strong>, or reach out to local emergency support anytime.</span>
            <button onClick={() => setShowCrisisBanner(false)} style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: '14px' }}>✕</button>
          </div>
        )}

        {limitReached && !isPremium && (
          <div className="limit-banner">
            <div className="limit-title">🔒 Free limit reached!</div>
            <div className="limit-text">
  You have used all {chatsLimit} free AI chats this month. Upgrade to Premium for unlimited access!
</div>
            <button className="upgrade-btn" onClick={handleUpgrade}>⭐ Upgrade to Premium (50 credits)</button>
          </div>
        )}

        <div className="input-area">
          <input
            className="ai-input"
            placeholder={limitReached && !isPremium ? "Upgrade to premium to continue..." : "Share what's on your mind..."}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
            disabled={limitReached && !isPremium}
          />
          <button
            className="send-btn"
            onClick={sendMessage}
            disabled={loading || (limitReached && !isPremium)}
          >
            {loading ? '...' : 'Send'}
          </button>
        </div>
      </div>
    </div>
  )
}