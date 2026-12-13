import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { uploadImageFile } from '../services/uploadService'
import axios from 'axios'
import toast from 'react-hot-toast'

const feelings = ['😊 Happy', '😢 Sad', '😤 Frustrated', '😌 Calm', '🔥 Motivated', '😴 Tired', '🥳 Excited', '😰 Anxious']

export default function Home() {
  const navigate = useNavigate()
  const { token, user } = useAuthStore()
  const currentUserId = user?.id || user?._id
  const [posts, setPosts] = useState([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [content, setContent] = useState('')
  const [postType, setPostType] = useState('text')
  const [feeling, setFeeling] = useState('')
  const [image, setImage] = useState('')
  const [showComments, setShowComments] = useState(null)
  const [comments, setComments] = useState([])
  const [commentInput, setCommentInput] = useState('')
  const [posting, setPosting] = useState(false)

  const API = import.meta.env.VITE_API_URL

  const fetchPosts = useCallback(async (pageNum = 1, append = false) => {
    try {
      const { data } = await axios.get(`${API}/posts?page=${pageNum}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setPosts(prev => append ? [...prev, ...data.posts] : data.posts)
      setHasMore(Boolean(data.hasMore))
      setPage(pageNum)
    } catch {
      toast.error('Failed to load posts')
    } finally {
      setLoading(false)
    }
  }, [API, token])

  useEffect(() => {
    fetchPosts(1, false)
  }, [fetchPosts])

  const handlePost = async () => {
    if (!content.trim() && !image.trim()) {
      toast.error('Write something first!')
      return
    }
    if (postType === 'feeling' && !feeling) {
      toast.error('Please select a feeling!')
      return
    }
    setPosting(true)
    try {
      const { data } = await axios.post(`${API}/posts`, {
        content,
        postType,
        feeling: postType === 'feeling' ? feeling : null,
        image: postType === 'image' ? image : null
      }, { headers: { Authorization: `Bearer ${token}` } })

      setPosts(prev => [data.post, ...prev])
      setContent('')
      setImage('')
      setFeeling('')
      setPostType('text')
      toast.success('Posted!')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to post')
    } finally {
      setPosting(false)
    }
  }

  const handleLike = async (postId) => {
    try {
      const { data } = await axios.put(`${API}/posts/${postId}/like`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setPosts(prev => prev.map(p =>
        p._id === postId
          ? {
              ...p,
              likesCount: data.likesCount,
              likes: data.liked
                ? [...(p.likes || []), currentUserId]
                : (p.likes || []).filter(id => id !== currentUserId)
            }
          : p
      ))
    } catch {
      toast.error('Failed to like')
    }
  }

  const fetchComments = async (postId) => {
    try {
      const { data } = await axios.get(`${API}/posts/${postId}/comments`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setComments(data.comments)
      setShowComments(postId)
    } catch {
      toast.error('Failed to load comments')
    }
  }

  const handleComment = async (postId) => {
    if (!commentInput.trim()) return
    try {
      const { data } = await axios.post(`${API}/posts/${postId}/comment`,
        { content: commentInput },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setComments(prev => [...prev, data.comment])
      setCommentInput('')
      setPosts(prev => prev.map(p =>
        p._id === postId ? { ...p, commentsCount: p.commentsCount + 1 } : p
      ))
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to comment')
    }
  }

  const handleDelete = async (postId) => {
    try {
      await axios.delete(`${API}/posts/${postId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setPosts(prev => prev.filter(p => p._id !== postId))
      toast.success('Post deleted!')
    } catch {
      toast.error('Failed to delete')
    }
  }

  const handleReportPost = async (postId) => {
    const reason = window.prompt('Why are you reporting this post?')
    if (!reason?.trim()) return
    try {
      const { data } = await axios.post(`${API}/safety/report`, {
        targetType: 'post',
        targetId: postId,
        reason
      }, { headers: { Authorization: `Bearer ${token}` } })
      setPosts(prev => prev.filter(p => p._id !== postId))
      toast.success(data.message || 'Post reported')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to report post')
    }
  }

  const handleUploadImage = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const url = await uploadImageFile(file, token)
      setImage(url)
      toast.success('Image uploaded!')
    } catch (err) {
      toast.error(err.message)
    }
  }

  const getPostTypeIcon = (type) => {
    switch (type) {
      case 'dailywin': return '🏆'
      case 'feeling': return '😊'
      case 'image': return '📸'
      default: return '📝'
    }
  }

  const timeAgo = (date) => {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000)
    if (seconds < 60) return 'just now'
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
    return `${Math.floor(seconds / 86400)}d ago`
  }

  return (
    <div className="home-wrapper">
      <style>{`
        .home-wrapper {
          max-width: 600px;
          margin: 0 auto;
        }
        .create-post {
          background: #1a1a24;
          border: 1px solid #2a2a38;
          border-radius: 12px;
          padding: 16px;
          margin-bottom: 20px;
        }
        .post-types {
          display: flex;
          gap: 8px;
          margin-bottom: 12px;
          flex-wrap: wrap;
        }
        .type-btn {
          padding: 6px 12px;
          border-radius: 20px;
          border: 1px solid #3a3a4a;
          background: #2a2a38;
          color: #888;
          cursor: pointer;
          font-size: 13px;
        }
        .type-btn.active {
          background: #7c5cbf;
          color: #fff;
          border-color: #7c5cbf;
        }
        .post-textarea {
          width: 100%;
          background: #2a2a38;
          border: 1px solid #3a3a4a;
          border-radius: 8px;
          padding: 12px;
          color: #fff;
          font-size: 14px;
          resize: none;
          outline: none;
          font-family: sans-serif;
          margin-bottom: 12px;
        }
        .feeling-select {
          width: 100%;
          background: #2a2a38;
          border: 1px solid #3a3a4a;
          border-radius: 8px;
          padding: 10px 12px;
          color: #fff;
          font-size: 14px;
          outline: none;
          margin-bottom: 12px;
        }
        .image-input {
          width: 100%;
          background: #2a2a38;
          border: 1px solid #3a3a4a;
          border-radius: 8px;
          padding: 10px 12px;
          color: #fff;
          font-size: 14px;
          outline: none;
          margin-bottom: 12px;
        }
        .post-footer {
          display: flex;
          justify-content: flex-end;
        }
        .post-btn {
          background: #7c5cbf;
          color: #fff;
          border: none;
          border-radius: 8px;
          padding: 10px 24px;
          cursor: pointer;
          font-size: 14px;
          font-weight: bold;
        }
        .post-btn:disabled {
          background: #4a3a70;
          cursor: not-allowed;
        }
        .feed { display: flex; flex-direction: column; gap: 16px; }
        .post-card {
          background: #1a1a24;
          border: 1px solid #2a2a38;
          border-radius: 12px;
          padding: 16px;
        }
        .post-header {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 12px;
        }
        .post-avatar {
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
        }
        .post-author { color: #fff; font-size: 14px; font-weight: 500; }
        .post-meta { color: #888; font-size: 12px; }
        .post-type-badge {
          margin-left: auto;
          font-size: 18px;
        }
        .delete-btn {
          background: none;
          border: none;
          color: #888;
          cursor: pointer;
          font-size: 16px;
          margin-left: 8px;
        }
        .post-feeling {
          background: #2a2a38;
          border-radius: 8px;
          padding: 8px 12px;
          color: #aaa;
          font-size: 14px;
          margin-bottom: 10px;
          display: inline-block;
        }
        .post-content {
          color: #ddd;
          font-size: 15px;
          line-height: 1.6;
          margin-bottom: 12px;
          white-space: pre-wrap;
        }
        .post-image {
          width: 100%;
          border-radius: 8px;
          margin-bottom: 12px;
          max-height: 400px;
          object-fit: cover;
        }
        .post-actions {
          display: flex;
          gap: 16px;
          padding-top: 12px;
          border-top: 1px solid #2a2a38;
        }
        .action-btn {
          background: none;
          border: none;
          color: #888;
          cursor: pointer;
          font-size: 14px;
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 4px 8px;
          border-radius: 6px;
        }
        .action-btn:hover { background: #2a2a38; color: #fff; }
        .action-btn.liked { color: #ef4444; }
        .comments-section {
          margin-top: 12px;
          border-top: 1px solid #2a2a38;
          padding-top: 12px;
        }
        .comment {
          display: flex;
          gap: 8px;
          margin-bottom: 10px;
        }
        .comment-avatar {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: #7c5cbf;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 11px;
          color: #fff;
          font-weight: bold;
          flex-shrink: 0;
        }
        .comment-bubble {
          background: #2a2a38;
          border-radius: 8px;
          padding: 8px 12px;
          flex: 1;
        }
        .comment-author { color: #aaa; font-size: 12px; margin-bottom: 2px; }
        .comment-content { color: #ddd; font-size: 13px; }
        .comment-input-row {
          display: flex;
          gap: 8px;
          margin-top: 10px;
        }
        .comment-input {
          flex: 1;
          background: #2a2a38;
          border: 1px solid #3a3a4a;
          border-radius: 8px;
          padding: 8px 12px;
          color: #fff;
          font-size: 13px;
          outline: none;
        }
        .comment-send {
          background: #7c5cbf;
          color: #fff;
          border: none;
          border-radius: 8px;
          padding: 8px 14px;
          cursor: pointer;
          font-size: 13px;
        }
        .loading { color: #888; text-align: center; padding: 40px; }
        .empty { color: #888; text-align: center; padding: 40px; }
      `}</style>

      {/* Create Post */}
      <div className="create-post">
        <div className="post-types">
          {[
            { type: 'text', label: '📝 Text' },
            { type: 'image', label: '📸 Image' },
            { type: 'dailywin', label: '🏆 Daily Win' },
            { type: 'feeling', label: '😊 Feeling' }
          ].map(t => (
            <button
              key={t.type}
              className={`type-btn ${postType === t.type ? 'active' : ''}`}
              onClick={() => setPostType(t.type)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {postType === 'feeling' && (
          <select
            className="feeling-select"
            value={feeling}
            onChange={(e) => setFeeling(e.target.value)}
          >
            <option value="">Select your feeling...</option>
            {feelings.map(f => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
        )}

        {postType === 'image' && (
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '12px' }}>
            <input
              className="image-input"
              style={{ marginBottom: 0, flex: 1 }}
              placeholder="Paste image URL or upload..."
              value={image}
              onChange={(e) => setImage(e.target.value)}
            />
            <label
              style={{
                background: '#2a2a38',
                border: '1px solid #3a3a4a',
                color: '#fff',
                borderRadius: '8px',
                padding: '10px 12px',
                cursor: 'pointer',
                fontSize: '13px',
                whiteSpace: 'nowrap'
              }}
            >
              📷 Upload
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleUploadImage} />
            </label>
          </div>
        )}

        <textarea
          className="post-textarea"
          rows={3}
          placeholder={
            postType === 'dailywin' ? "What did you accomplish today? 🏆" :
            postType === 'feeling' ? "Want to share more about how you feel?" :
            postType === 'image' ? "Add a caption..." :
            "What's on your mind?"
          }
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />

        <div className="post-footer">
          <button
            className="post-btn"
            onClick={handlePost}
            disabled={posting}
          >
            {posting ? 'Posting...' : 'Post'}
          </button>
        </div>
      </div>

      {/* Feed */}
      {loading ? (
        <div className="loading">Loading posts...</div>
      ) : posts.length === 0 ? (
        <div className="empty">
          <p style={{ fontSize: '32px' }}>📭</p>
          <p>No posts yet. Be the first to post!</p>
        </div>
      ) : (
        <div className="feed">
          {posts.map(post => (
            <div key={post._id} className="post-card">
              <div className="post-header">
                <div
                  className="post-avatar"
                  style={{ cursor: 'pointer' }}
                  onClick={() => navigate(`/user/${post.author?._id}`)}
                >
                  {post.author.username[0].toUpperCase()}
                </div>
                <div style={{ cursor: 'pointer' }} onClick={() => navigate(`/user/${post.author?._id}`)}>
                  <div className="post-author">{post.author.username}</div>
                  <div className="post-meta">{timeAgo(post.createdAt)}</div>
                </div>
                <div className="post-type-badge">
                  {getPostTypeIcon(post.postType)}
                </div>
                {post.author?._id === currentUserId ? (
                  <button
                    className="delete-btn"
                    onClick={() => handleDelete(post._id)}
                  >
                    🗑️
                  </button>
                ) : (
                  <button
                    className="delete-btn"
                    title="Report post"
                    onClick={() => handleReportPost(post._id)}
                  >
                    🚩
                  </button>
                )}
              </div>

              {post.feeling && (
                <div className="post-feeling">
                  Feeling {post.feeling}
                </div>
              )}

              {post.content && (
                <div className="post-content">{post.content}</div>
              )}

              {post.image && (
                <img
                  src={post.image}
                  alt="post"
                  className="post-image"
                  onError={(e) => e.target.style.display = 'none'}
                />
              )}

              <div className="post-actions">
                <button
                  className={`action-btn ${post.likes?.includes(currentUserId) ? 'liked' : ''}`}
                  onClick={() => handleLike(post._id)}
                >
                  {post.likes?.includes(currentUserId) ? '❤️' : '🤍'} {post.likesCount}
                </button>
                <button
                  className="action-btn"
                  onClick={() => showComments === post._id
                    ? setShowComments(null)
                    : fetchComments(post._id)
                  }
                >
                  💬 {post.commentsCount}
                </button>
              </div>

              {showComments === post._id && (
                <div className="comments-section">
                  {comments.map((c, i) => (
                    <div key={i} className="comment">
                      <div className="comment-avatar">
                        {c.author.username[0].toUpperCase()}
                      </div>
                      <div className="comment-bubble">
                        <div className="comment-author">{c.author.username}</div>
                        <div className="comment-content">{c.content}</div>
                      </div>
                    </div>
                  ))}
                  <div className="comment-input-row">
                    <input
                      className="comment-input"
                      placeholder="Write a comment..."
                      value={commentInput}
                      onChange={(e) => setCommentInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleComment(post._id)}
                    />
                    <button
                      className="comment-send"
                      onClick={() => handleComment(post._id)}
                    >
                      Send
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
          {hasMore && (
            <button
              className="post-btn"
              style={{ alignSelf: 'center', marginTop: '4px' }}
              onClick={() => fetchPosts(page + 1, true)}
            >
              Load more
            </button>
          )}
        </div>
      )}
    </div>
  )
}