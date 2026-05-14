import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'

const navItems = [
  { to: '/',            icon: '⊞',  label: 'Dashboard'    },
  { to: '/habits',      icon: '✓',  label: 'Mis hábitos'  },
  { to: '/stats',       icon: '↗',  label: 'Estadísticas' },
  { to: '/challenges',  icon: '⚡', label: 'Retos'        },
  { to: '/badges',      icon: '★',  label: 'Logros'       },
]

export default function Layout() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  const initials = user?.username?.slice(0, 2).toUpperCase() || 'MV'

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      {/* Sidebar */}
      <nav style={{
        width: '220px', minWidth: '220px',
        background: 'var(--bg2)',
        borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column',
        padding: '24px 16px', gap: '4px',
      }}>
        {/* Logo */}
        <div style={{
          fontFamily: 'Syne, sans-serif',
          fontSize: '22px', fontWeight: 800,
          color: 'var(--brand)',
          padding: '0 8px', marginBottom: '16px',
          display: 'flex', alignItems: 'center', gap: '8px',
        }}>
          <div style={{
            width: '8px', height: '8px', borderRadius: '50%',
            background: 'var(--brand)',
          }} />
          Mova
        </div>

        {/* Nav items */}
        {navItems.map(({ to, icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: '10px',
              padding: '9px 10px', borderRadius: '10px',
              textDecoration: 'none', fontSize: '13.5px',
              fontWeight: isActive ? 500 : 400,
              color:      isActive ? 'var(--brand)' : 'var(--text2)',
              background: isActive ? 'var(--brand-dim)' : 'transparent',
            })}
          >
            <span style={{ fontSize: '16px' }}>{icon}</span>
            {label}
          </NavLink>
        ))}

        {/* Usuario */}
        <div style={{ marginTop: 'auto' }}>
          <div style={{
            padding: '12px 10px', borderRadius: '10px',
            background: 'var(--bg3)',
            display: 'flex', alignItems: 'center', gap: '10px',
          }}>
            <div style={{
              width: '32px', height: '32px', borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--brand), #7C6FE8)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '12px', fontWeight: 600, color: '#fff', flexShrink: 0,
            }}>
              {initials}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '13px', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user?.username}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--brand)' }}>
                ⚡ Nivel {user?.level || 1}
              </div>
            </div>
            <button
              onClick={handleLogout}
              title="Cerrar sesión"
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                color: 'var(--text3)', fontSize: '16px', padding: '2px',
              }}
            >
              ⇥
            </button>
          </div>
        </div>
      </nav>

      {/* Contenido principal */}
      <main style={{
        flex: 1, overflowY: 'auto',
        padding: '32px',
        display: 'flex', flexDirection: 'column', gap: '24px',
      }}>
        <Outlet />
      </main>
    </div>
  )
}