import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authService } from '../services'
import { useAuthStore } from '../store/authStore'

export default function RegisterPage() {
  const navigate = useNavigate()
  const login    = useAuthStore((s) => s.login)
  const [form, setForm]       = useState({ email: '', password: '', username: '', fullName: '' })
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await authService.register(form)
      login(data.user, data.token)
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.error || 'Error al registrarse')
    } finally {
      setLoading(false)
    }
  }

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  return (
    <div style={{
      minHeight: '100vh', display: 'flex',
      alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg)',
    }}>
      <div style={{
        width: '100%', maxWidth: '420px',
        background: 'var(--bg2)',
        border: '1px solid var(--border)',
        borderRadius: '20px', padding: '40px',
      }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{
            fontFamily: 'Syne, sans-serif', fontSize: '28px',
            fontWeight: 800, color: 'var(--brand)', marginBottom: '8px',
          }}>
            Mova
          </div>
          <p style={{ color: 'var(--text2)', fontSize: '14px' }}>
            Crea tu cuenta y empieza hoy
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <Field label="Nombre completo" type="text" placeholder="Juan López" onChange={set('fullName')} value={form.fullName} />
          <Field label="Username" type="text" placeholder="juanlopez" onChange={set('username')} value={form.username} required />
          <Field label="Email" type="email" placeholder="juan@example.com" onChange={set('email')} value={form.email} required />
          <Field label="Contraseña" type="password" placeholder="Mínimo 8 caracteres" onChange={set('password')} value={form.password} required />

          {error && (
            <div style={{
              background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: '10px', padding: '10px 14px',
              fontSize: '13px', color: '#FCA5A5',
            }}>
              {error}
            </div>
          )}

          <button type="submit" disabled={loading} style={{
            width: '100%', padding: '12px',
            background: 'var(--brand)', border: 'none',
            borderRadius: '10px', color: '#0D1A14',
            fontSize: '14px', fontWeight: 600,
            cursor: 'pointer', fontFamily: 'DM Sans, sans-serif',
            marginTop: '4px',
          }}>
            {loading ? 'Creando cuenta...' : 'Crear cuenta'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '24px', fontSize: '13px', color: 'var(--text2)' }}>
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" style={{ color: 'var(--brand)', textDecoration: 'none', fontWeight: 500 }}>
            Inicia sesión
          </Link>
        </p>
      </div>
    </div>
  )
}

function Field({ label, ...props }) {
  return (
    <div>
      <label style={{
        fontSize: '12px', color: 'var(--text2)', fontWeight: 500,
        textTransform: 'uppercase', letterSpacing: '0.5px',
        display: 'block', marginBottom: '6px',
      }}>
        {label}
      </label>
      <input style={{
        width: '100%', padding: '10px 14px',
        background: 'var(--bg3)', border: '1px solid var(--border)',
        borderRadius: '10px', color: 'var(--text)',
        fontSize: '14px', fontFamily: 'DM Sans, sans-serif', outline: 'none',
      }} {...props} />
    </div>
  )
}