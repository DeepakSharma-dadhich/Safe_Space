import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { registerUser } from '../services/api'
import { useAuthStore } from '../store/authStore'
import toast from 'react-hot-toast'

export default function Register() {
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: ''
  })

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const { data } = await registerUser(form)
      setAuth(data.token, data.user)
      toast.success('Account created successfully!')
      navigate('/home')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.haloWrap} aria-hidden="true">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="9" stroke="#a7d7cd" strokeWidth="1.6" strokeOpacity="0.85" />
            <circle cx="12" cy="12" r="4.5" fill="#c4b5fd" fillOpacity="0.85" />
          </svg>
        </div>
        <h1 style={styles.title}>Safe Space</h1>
        <p style={styles.subtitle}>Breathe easy — create your quiet, anonymous space</p>

        <form onSubmit={handleSubmit} style={styles.form}>
          <input
            style={styles.input}
            type="text"
            name="username"
            placeholder="Choose a username"
            value={form.username}
            onChange={handleChange}
            required
          />
          <input
            style={styles.input}
            type="email"
            name="email"
            placeholder="Your email (kept private)"
            value={form.email}
            onChange={handleChange}
            required
          />
          <input
            style={styles.input}
            type="password"
            name="password"
            placeholder="Password"
            value={form.password}
            onChange={handleChange}
            required
          />
          <button
            style={loading ? styles.buttonDisabled : styles.button}
            type="submit"
            disabled={loading}
          >
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p style={styles.link}>
          Already have an account?{' '}
          <Link to="/login" style={styles.linkText}>Login</Link>
        </p>
      </div>
    </div>
  )
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#08080d',
    backgroundImage:
      'radial-gradient(circle at top left, rgba(94, 174, 158, 0.12), transparent 40%), radial-gradient(circle at bottom right, rgba(124, 92, 191, 0.15), transparent 42%)',
  },
  haloWrap: {
    width: '52px',
    height: '52px',
    borderRadius: '50%',
    margin: '0 auto 14px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'radial-gradient(circle at 30% 30%, rgba(126, 200, 184, 0.25), rgba(124, 92, 191, 0.25))',
    border: '1px solid rgba(167, 215, 205, 0.35)',
    boxShadow: '0 0 24px rgba(126, 200, 184, 0.18)',
  },
  card: {
    backgroundColor: '#1a1a24',
    padding: '40px',
    borderRadius: '16px',
    width: '100%',
    maxWidth: '400px',
    boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
  },
  title: {
    color: '#ffffff',
    fontSize: '28px',
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: '8px',
  },
  subtitle: {
    color: '#888',
    textAlign: 'center',
    marginBottom: '32px',
    fontSize: '14px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  input: {
    backgroundColor: '#2a2a38',
    border: '1px solid #3a3a4a',
    borderRadius: '8px',
    padding: '12px 16px',
    color: '#ffffff',
    fontSize: '15px',
    outline: 'none',
  },
  button: {
    backgroundColor: '#7c5cbf',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    padding: '13px',
    fontSize: '16px',
    fontWeight: 'bold',
    cursor: 'pointer',
    marginTop: '8px',
  },
  buttonDisabled: {
    backgroundColor: '#4a3a70',
    color: '#aaa',
    border: 'none',
    borderRadius: '8px',
    padding: '13px',
    fontSize: '16px',
    cursor: 'not-allowed',
    marginTop: '8px',
  },
  link: {
    color: '#888',
    textAlign: 'center',
    marginTop: '24px',
    fontSize: '14px',
  },
  linkText: {
    color: '#7c5cbf',
    textDecoration: 'none',
    fontWeight: 'bold',
  }
}