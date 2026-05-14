import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { gamificationService } from '../services'

export default function ChallengesPage() {
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['gamification', 'challenges'],
    queryFn:  () => gamificationService.challenges().then((r) => r.data),
  })

  const joinMutation = useMutation({
    mutationFn: (id) => gamificationService.joinChallenge(id),
    onSuccess:  () => queryClient.invalidateQueries({ queryKey: ['gamification', 'challenges'] }),
  })

  const challenges = data?.challenges || []
  const active     = challenges.filter((c) => c.user_progress?.status === 'active')
  const available  = challenges.filter((c) => !c.user_progress)
  const completed  = challenges.filter((c) => c.user_progress?.status === 'completed')

  return (
    <>
      <div>
        <h1 style={{ fontFamily: 'Syne, sans-serif', fontSize: '26px', fontWeight: 700, letterSpacing: '-0.5px' }}>
          Retos
        </h1>
        <p style={{ fontSize: '13px', color: 'var(--text2)', marginTop: '4px' }}>
          Desafíos para mantener la motivación
        </p>
      </div>

      {isLoading ? (
        <p style={{ color: 'var(--text3)', fontSize: '14px' }}>Cargando...</p>
      ) : (
        <>
          {/* Retos activos */}
          {active.length > 0 && (
            <Section title="🔥 En progreso">
              {active.map((c) => (
                <ChallengeCard key={c.id} challenge={c} variant="active" />
              ))}
            </Section>
          )}

          {/* Retos disponibles */}
          {available.length > 0 && (
            <Section title="⚡ Disponibles">
              {available.map((c) => (
                <ChallengeCard
                  key={c.id} challenge={c} variant="available"
                  onJoin={() => joinMutation.mutate(c.id)}
                  joining={joinMutation.isPending && joinMutation.variables === c.id}
                />
              ))}
            </Section>
          )}

          {/* Retos completados */}
          {completed.length > 0 && (
            <Section title="✅ Completados">
              {completed.map((c) => (
                <ChallengeCard key={c.id} challenge={c} variant="completed" />
              ))}
            </Section>
          )}

          {challenges.length === 0 && (
            <div style={{
              textAlign: 'center', padding: '64px',
              background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: '16px',
            }}>
              <div style={{ fontSize: '40px', marginBottom: '12px' }}>🏆</div>
              <div style={{ fontSize: '15px', fontWeight: 500 }}>No hay retos disponibles aún</div>
            </div>
          )}
        </>
      )}
    </>
  )
}

function Section({ title, children }) {
  return (
    <div>
      <h2 style={{ fontFamily: 'Syne, sans-serif', fontSize: '15px', fontWeight: 600, marginBottom: '12px' }}>
        {title}
      </h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {children}
      </div>
    </div>
  )
}

function ChallengeCard({ challenge: c, variant, onJoin, joining }) {
  const progress = c.user_progress?.progress || 0
  const pct      = Math.round((progress / c.duration_days) * 100)

  return (
    <div style={{
      background: 'var(--bg2)', border: `1px solid ${variant === 'completed' ? 'rgba(45,212,167,0.3)' : 'var(--border)'}`,
      borderRadius: '16px', padding: '18px 20px',
      display: 'flex', alignItems: 'center', gap: '16px',
      opacity: variant === 'completed' ? 0.75 : 1,
    }}>
      <div style={{ fontSize: '28px', flexShrink: 0 }}>{c.icon}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: '14px', fontWeight: 500, marginBottom: '6px' }}>{c.title}</div>
        {c.description && (
          <div style={{ fontSize: '12px', color: 'var(--text2)', marginBottom: '8px' }}>{c.description}</div>
        )}
        {variant !== 'available' && (
          <>
            <div style={{ background: 'var(--bg4)', borderRadius: '99px', height: '5px', overflow: 'hidden', marginBottom: '5px' }}>
              <div style={{
                height: '100%', borderRadius: '99px',
                background: variant === 'completed' ? 'var(--brand)' : 'var(--brand)',
                width: `${pct}%`, transition: 'width 0.5s ease',
              }} />
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--text3)' }}>
              {progress} / {c.duration_days} días · {pct}%
            </div>
          </>
        )}
        {variant === 'available' && (
          <div style={{ fontSize: '11.5px', color: 'var(--text3)' }}>
            {c.duration_days} días · +{c.xp_reward} XP al completar
          </div>
        )}
      </div>
      <div style={{ flexShrink: 0 }}>
        {variant === 'active' && (
          <span style={{
            fontSize: '11px', padding: '4px 12px', borderRadius: '99px',
            background: 'var(--brand-dim)', color: 'var(--brand)', fontWeight: 500,
          }}>
            Activo
          </span>
        )}
        {variant === 'completed' && (
          <span style={{
            fontSize: '11px', padding: '4px 12px', borderRadius: '99px',
            background: 'rgba(245,158,11,0.15)', color: '#F59E0B', fontWeight: 500,
          }}>
            ✓ Completado
          </span>
        )}
        {variant === 'available' && (
          <button
            onClick={onJoin}
            disabled={joining}
            style={{
              padding: '8px 16px', background: 'var(--brand)',
              border: 'none', borderRadius: '10px', color: '#0D1A14',
              fontSize: '13px', fontWeight: 600, cursor: 'pointer',
              fontFamily: 'DM Sans, sans-serif',
            }}
          >
            {joining ? '...' : 'Unirse'}
          </button>
        )}
      </div>
    </div>
  )
}