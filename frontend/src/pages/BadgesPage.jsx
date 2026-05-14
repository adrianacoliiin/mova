import { useQuery } from '@tanstack/react-query'
import { gamificationService } from '../services'
import { useAuthStore } from '../store/authStore'

export default function BadgesPage() {
  const user = useAuthStore((s) => s.user)

  const { data: gamData } = useQuery({
    queryKey: ['gamification', 'profile'],
    queryFn:  () => gamificationService.profile().then((r) => r.data),
  })

  const { data, isLoading } = useQuery({
    queryKey: ['gamification', 'badges'],
    queryFn:  () => gamificationService.badges().then((r) => r.data),
  })

  const badges = data?.badges || []
  const earned = data?.earned || 0
  const total  = data?.total  || 0
  const gam    = gamData || {}

  return (
    <>
      <div>
        <h1 style={{ fontFamily: 'Syne, sans-serif', fontSize: '26px', fontWeight: 700, letterSpacing: '-0.5px' }}>
          Logros
        </h1>
        <p style={{ fontSize: '13px', color: 'var(--text2)', marginTop: '4px' }}>
          {earned} de {total} badges desbloqueados
        </p>
      </div>

      {/* Nivel y XP */}
      <div style={{
        background: 'var(--bg2)', border: '1px solid var(--border)',
        borderRadius: '16px', padding: '20px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '14px' }}>
          <div style={{
            width: '52px', height: '52px', borderRadius: '50%',
            background: 'linear-gradient(135deg, var(--brand), #7C6FE8)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'Syne, sans-serif', fontSize: '18px', fontWeight: 700, color: '#fff',
          }}>
            {gam.level || user?.level || 1}
          </div>
          <div>
            <div style={{ fontFamily: 'Syne, sans-serif', fontSize: '16px', fontWeight: 600 }}>
              Nivel {gam.level || user?.level || 1}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text2)' }}>
              {gam.xp || user?.xp || 0} XP totales
            </div>
          </div>
          <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
            <div style={{ fontSize: '12px', color: 'var(--text2)' }}>
              {gam.xp_progress || 0} / {gam.xp_needed || 300} XP
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text3)' }}>para nivel {(gam.level || 1) + 1}</div>
          </div>
        </div>
        <div style={{ background: 'var(--bg4)', borderRadius: '99px', height: '8px', overflow: 'hidden' }}>
          <div style={{
            height: '100%', borderRadius: '99px',
            background: 'linear-gradient(90deg, var(--brand), #7C6FE8)',
            width: `${gam.xp_percent || 0}%`, transition: 'width 0.5s ease',
          }} />
        </div>
      </div>

      {/* Grid de badges */}
      {isLoading ? (
        <p style={{ color: 'var(--text3)', fontSize: '14px' }}>Cargando...</p>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
          {badges.map((b) => (
            <div key={b.id} style={{
              background: b.earned ? 'rgba(45,212,167,0.06)' : 'var(--bg2)',
              border: `1px solid ${b.earned ? 'rgba(45,212,167,0.3)' : 'var(--border)'}`,
              borderRadius: '16px', padding: '20px 16px',
              textAlign: 'center', opacity: b.earned ? 1 : 0.45,
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px',
            }}>
              <div style={{ fontSize: '32px' }}>{b.icon}</div>
              <div style={{ fontSize: '13px', fontWeight: 600 }}>{b.name}</div>
              <div style={{ fontSize: '11px', color: 'var(--text2)', lineHeight: 1.4 }}>{b.description}</div>
              <div style={{ fontSize: '11px', fontWeight: 600, color: b.earned ? 'var(--brand)' : 'var(--text3)', marginTop: '2px' }}>
                {b.earned ? '✓ Obtenido' : `+${b.xp_reward} XP`}
              </div>
              {b.earned && b.earned_at && (
                <div style={{ fontSize: '10px', color: 'var(--text3)' }}>
                  {new Date(b.earned_at).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  )
}