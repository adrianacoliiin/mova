import { useQuery } from '@tanstack/react-query'
import { statsService } from '../services'

export default function StatsPage() {
  const { data: weeklyData } = useQuery({
    queryKey: ['stats', 'weekly'],
    queryFn:  () => statsService.weekly().then((r) => r.data),
  })

  const { data: habitsData, isLoading } = useQuery({
    queryKey: ['stats', 'habits'],
    queryFn:  () => statsService.habits().then((r) => r.data),
  })

  const weekly = weeklyData?.weekly || []
  const habits = habitsData?.habits || []
  const days   = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

  return (
    <>
      <div>
        <h1 style={{ fontFamily: 'Syne, sans-serif', fontSize: '26px', fontWeight: 700, letterSpacing: '-0.5px' }}>
          Estadísticas
        </h1>
        <p style={{ fontSize: '13px', color: 'var(--text2)', marginTop: '4px' }}>
          Tu progreso de los últimos 30 días
        </p>
      </div>

      {/* Stats globales */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
        <StatCard label="Promedio semanal" value={`${weeklyData?.avgRate || 0}%`} sub="tasa de completado" />
        <StatCard label="Total hábitos"    value={weeklyData?.totalHabits || 0}   sub="activos actualmente" />
        <StatCard label="Mejor día"
          value={weekly.length ? `${Math.max(...weekly.map((d) => d.rate))}%` : '—'}
          sub="esta semana"
        />
      </div>

      {/* Gráfica semanal */}
      {weekly.length > 0 && (
        <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: '16px', padding: '20px' }}>
          <h2 style={{ fontFamily: 'Syne, sans-serif', fontSize: '15px', fontWeight: 600, marginBottom: '20px' }}>
            📊 Últimos 7 días
          </h2>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', height: '120px' }}>
            {weekly.map((day, i) => {
              const d       = new Date(day.date + 'T12:00:00')
              const isToday = i === weekly.length - 1
              const height  = Math.max(day.rate, 4)
              return (
                <div key={day.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', height: '100%', justifyContent: 'flex-end' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text2)' }}>{day.rate}%</span>
                  <div style={{
                    width: '100%', borderRadius: '6px',
                    height: `${height}%`,
                    background: isToday ? 'var(--brand)' : day.rate >= 80 ? 'rgba(45,212,167,0.5)' : 'var(--bg4)',
                    transition: 'height 0.4s ease',
                  }} />
                  <span style={{ fontSize: '10px', color: isToday ? 'var(--brand)' : 'var(--text3)', textTransform: 'uppercase' }}>
                    {days[d.getDay()]}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Stats por hábito */}
      <div>
        <h2 style={{ fontFamily: 'Syne, sans-serif', fontSize: '15px', fontWeight: 600, marginBottom: '14px' }}>
          Rendimiento por hábito
        </h2>
        {isLoading ? (
          <p style={{ color: 'var(--text3)', fontSize: '14px' }}>Cargando...</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {habits.map((h) => (
              <div key={h.id} style={{
                background: 'var(--bg2)', border: '1px solid var(--border)',
                borderRadius: '14px', padding: '16px 20px',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                  <span style={{ fontSize: '18px' }}>{h.icon}</span>
                  <span style={{ fontSize: '14px', fontWeight: 500, flex: 1 }}>{h.name}</span>
                  <span style={{
                    fontSize: '11px', padding: '3px 10px', borderRadius: '99px',
                    background: 'var(--bg4)', color: 'var(--text2)',
                  }}>{h.category}</span>
                  <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--brand)' }}>{h.rate_30d}%</span>
                </div>
                <div style={{ background: 'var(--bg4)', borderRadius: '99px', height: '6px', overflow: 'hidden' }}>
                  <div style={{
                    height: '100%', borderRadius: '99px',
                    background: h.color, width: `${h.rate_30d}%`,
                    transition: 'width 0.5s ease',
                  }} />
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--text3)', marginTop: '6px' }}>
                  Racha actual: {h.current_streak} días · Mejor racha: {h.longest_streak} días
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  )
}

function StatCard({ label, value, sub }) {
  return (
    <div style={{
      background: 'var(--bg2)', border: '1px solid var(--border)',
      borderRadius: '16px', padding: '18px 20px',
    }}>
      <div style={{ fontSize: '11.5px', color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: '0.7px', fontWeight: 500 }}>
        {label}
      </div>
      <div style={{ fontFamily: 'Syne, sans-serif', fontSize: '28px', fontWeight: 700, marginTop: '6px', letterSpacing: '-1px' }}>
        {value}
      </div>
      <div style={{ fontSize: '11.5px', color: 'var(--text3)', marginTop: '4px' }}>{sub}</div>
    </div>
  )
}