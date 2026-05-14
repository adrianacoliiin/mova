import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { habitsService, statsService, gamificationService } from '../services'
import { useAuthStore } from '../store/authStore'

export default function DashboardPage() {
  const user        = useAuthStore((s) => s.user)
  const queryClient = useQueryClient()

  const { data: todayData, isLoading: loadingHabits } = useQuery({
    queryKey: ['habits', 'today'],
    queryFn:  () => habitsService.getToday().then((r) => r.data),
  })

  const { data: weeklyData } = useQuery({
    queryKey: ['stats', 'weekly'],
    queryFn:  () => statsService.weekly().then((r) => r.data),
  })

  const { data: gamData } = useQuery({
    queryKey: ['gamification', 'profile'],
    queryFn:  () => gamificationService.profile().then((r) => r.data),
  })

  const checkIn = useMutation({
    mutationFn: (id) => habitsService.checkIn(id),
    onSuccess:  () => {
      queryClient.invalidateQueries({ queryKey: ['habits'] })
      queryClient.invalidateQueries({ queryKey: ['gamification'] })
      queryClient.invalidateQueries({ queryKey: ['stats'] })
    },
  })

  const habits  = todayData?.habits  || []
  const weekly  = weeklyData?.weekly || []
  const done    = habits.filter((h) => h.completed_today).length
  const total   = habits.length
  const avgRate = weeklyData?.avgRate || 0

  const greeting = () => {
    const h = new Date().getHours()
    if (h < 12) return 'Buenos días'
    if (h < 19) return 'Buenas tardes'
    return 'Buenas noches'
  }

  const days = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

  return (
    <>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontFamily: 'Syne, sans-serif', fontSize: '26px', fontWeight: 700, letterSpacing: '-0.5px' }}>
            {greeting()}, {user?.username} 👋
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text2)', marginTop: '4px' }}>
            {done} de {total} hábitos completados hoy
          </p>
        </div>
      </div>

      {/* Stats cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
        <StatCard label="Racha actual"    value={gamData?.total_streak ?? user?.total_streak ?? 0} sub="días consecutivos 🔥" accent />
        <StatCard label="Hoy completados" value={`${done}/${total}`}                               sub="hábitos del día" />
        <StatCard label="Esta semana"     value={`${avgRate}%`}                                    sub="tasa de completado" />
        <StatCard label="Puntos XP"       value={(gamData?.xp ?? user?.xp ?? 0).toLocaleString()}  sub={`Nivel ${gamData?.level ?? user?.level ?? 1}`} />
      </div>

      {/* XP progress bar */}
      {gamData && (
        <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: '16px', padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text2)', marginBottom: '8px' }}>
            <span>Nivel {gamData.level} → Nivel {gamData.level + 1}</span>
            <span>{gamData.xp_progress} / {gamData.xp_needed} XP</span>
          </div>
          <div style={{ background: 'var(--bg4)', borderRadius: '99px', height: '8px', overflow: 'hidden' }}>
            <div style={{
              height: '100%', borderRadius: '99px',
              background: 'linear-gradient(90deg, var(--brand), #7C6FE8)',
              width: `${gamData.xp_percent}%`, transition: 'width 0.5s ease',
            }} />
          </div>
        </div>
      )}

      {/* Hábitos de hoy */}
      <div>
        <h2 style={{ fontFamily: 'Syne, sans-serif', fontSize: '16px', fontWeight: 600, marginBottom: '14px' }}>
          ☀️ Hábitos de hoy
        </h2>
        {loadingHabits ? (
          <p style={{ color: 'var(--text3)', fontSize: '14px' }}>Cargando...</p>
        ) : habits.length === 0 ? (
          <EmptyHabits />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            {habits.map((h) => (
              <HabitCard
                key={h.id}
                habit={h}
                onCheckIn={() => checkIn.mutate(h.id)}
                loading={checkIn.isPending && checkIn.variables === h.id}
              />
            ))}
          </div>
        )}
      </div>

      {/* Vista semanal */}
      {weekly.length > 0 && (
        <div>
          <h2 style={{ fontFamily: 'Syne, sans-serif', fontSize: '16px', fontWeight: 600, marginBottom: '14px' }}>
            📅 Esta semana
          </h2>
          <div style={{ display: 'flex', gap: '8px' }}>
            {weekly.map((day, i) => {
              const d      = new Date(day.date + 'T12:00:00')
              const isToday = i === weekly.length - 1
              return (
                <div key={day.date} style={{
                  flex: 1, background: 'var(--bg2)',
                  border: `1px solid ${isToday ? 'var(--brand)' : 'var(--border)'}`,
                  borderRadius: '12px', padding: '10px 6px', textAlign: 'center',
                }}>
                  <div style={{ fontSize: '10px', color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {days[d.getDay()]}
                  </div>
                  <div style={{ fontSize: '16px', fontWeight: 600, marginTop: '4px', color: isToday ? 'var(--brand)' : 'var(--text)' }}>
                    {d.getDate()}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text3)', marginTop: '4px' }}>{day.rate}%</div>
                  <div style={{
                    width: '6px', height: '6px', borderRadius: '50%', margin: '6px auto 0',
                    background: day.rate >= 80 ? 'var(--brand)' : day.rate >= 50 ? '#F59E0B' : 'var(--bg4)',
                  }} />
                </div>
              )
            })}
          </div>
        </div>
      )}
    </>
  )
}

function StatCard({ label, value, sub, accent }) {
  return (
    <div style={{
      background: accent ? 'rgba(45,212,167,0.06)' : 'var(--bg2)',
      border: `1px solid ${accent ? 'rgba(45,212,167,0.25)' : 'var(--border)'}`,
      borderRadius: '16px', padding: '18px 20px',
    }}>
      <div style={{ fontSize: '11.5px', color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: '0.7px', fontWeight: 500 }}>
        {label}
      </div>
      <div style={{ fontFamily: 'Syne, sans-serif', fontSize: '30px', fontWeight: 700, marginTop: '6px', letterSpacing: '-1px', color: accent ? 'var(--brand)' : 'var(--text)' }}>
        {value}
      </div>
      <div style={{ fontSize: '11.5px', color: 'var(--text3)', marginTop: '4px' }}>{sub}</div>
    </div>
  )
}

function HabitCard({ habit, onCheckIn, loading }) {
  return (
    <div style={{
      background: habit.completed_today ? 'rgba(45,212,167,0.04)' : 'var(--bg2)',
      border: `1px solid ${habit.completed_today ? 'rgba(45,212,167,0.3)' : 'var(--border)'}`,
      borderRadius: '16px', padding: '16px 18px',
      display: 'flex', alignItems: 'center', gap: '14px',
    }}>
      <div style={{
        width: '44px', height: '44px', borderRadius: '12px',
        background: habit.color + '22',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '20px', flexShrink: 0,
      }}>
        {habit.icon}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: '14px', fontWeight: 500 }}>{habit.name}</div>
        <div style={{ fontSize: '11.5px', color: 'var(--text2)', marginTop: '2px' }}>
          Racha: <span style={{ color: '#F59E0B', fontWeight: 600 }}>
            {habit.habit_streaks?.current_streak || 0} días 🔥
          </span>
        </div>
      </div>
      <button
        onClick={onCheckIn}
        disabled={habit.completed_today || loading}
        style={{
          width: '28px', height: '28px', borderRadius: '50%', flexShrink: 0,
          border: `2px solid ${habit.completed_today ? 'var(--brand)' : 'var(--border2)'}`,
          background: habit.completed_today ? 'var(--brand)' : 'none',
          cursor: habit.completed_today ? 'default' : 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '13px', color: habit.completed_today ? '#0D1A14' : 'transparent',
        }}
      >
        ✓
      </button>
    </div>
  )
}

function EmptyHabits() {
  return (
    <div style={{
      textAlign: 'center', padding: '48px',
      background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: '16px',
    }}>
      <div style={{ fontSize: '36px', marginBottom: '12px' }}>🌱</div>
      <div style={{ fontSize: '15px', fontWeight: 500, marginBottom: '6px' }}>No tienes hábitos aún</div>
      <div style={{ fontSize: '13px', color: 'var(--text2)' }}>Ve a "Mis hábitos" para crear tu primero</div>
    </div>
  )
}