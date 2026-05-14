import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { habitsService } from '../services'

const CATEGORIES = ['Salud', 'Mente', 'Fitness', 'Trabajo', 'Social', 'General']
const COLORS     = ['#2DD4A7', '#7C6FE8', '#F59E0B', '#EF4444', '#3B82F6', '#EC4899', '#06B6D4', '#84CC16']
const ICONS      = ['🧘', '🏃', '📚', '💧', '🥗', '😴', '💪', '🎯', '✍️', '🎨', '🎵', '💼']

const emptyForm = {
  name: '', description: '', icon: '⭐', color: '#2DD4A7',
  category: 'General', frequency: 'daily', reminder_time: '',
}

export default function HabitsPage() {
  const queryClient = useQueryClient()
  const [showForm, setShowForm]   = useState(false)
  const [editing, setEditing]     = useState(null)
  const [form, setForm]           = useState(emptyForm)
  const [confirmDelete, setConfirmDelete] = useState(null)

  const { data, isLoading } = useQuery({
    queryKey: ['habits', 'all'],
    queryFn:  () => habitsService.getAll().then((r) => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data) => habitsService.create(data),
    onSuccess:  () => { queryClient.invalidateQueries({ queryKey: ['habits'] }); closeForm() },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => habitsService.update(id, data),
    onSuccess:  () => { queryClient.invalidateQueries({ queryKey: ['habits'] }); closeForm() },
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => habitsService.delete(id),
    onSuccess:  () => { queryClient.invalidateQueries({ queryKey: ['habits'] }); setConfirmDelete(null) },
  })

  function openCreate() {
    setEditing(null)
    setForm(emptyForm)
    setShowForm(true)
  }

  function openEdit(habit) {
    setEditing(habit)
    setForm({
      name:          habit.name,
      description:   habit.description || '',
      icon:          habit.icon,
      color:         habit.color,
      category:      habit.category,
      frequency:     habit.frequency,
      reminder_time: habit.reminder_time || '',
    })
    setShowForm(true)
  }

  function closeForm() {
    setShowForm(false)
    setEditing(null)
    setForm(emptyForm)
  }

  function handleSubmit(e) {
    e.preventDefault()
    const payload = { ...form }
    if (!payload.reminder_time) delete payload.reminder_time
    if (!payload.description)   delete payload.description
    if (editing) {
      updateMutation.mutate({ id: editing.id, data: payload })
    } else {
      createMutation.mutate(payload)
    }
  }

  const habits  = data?.habits || []
  const isPending = createMutation.isPending || updateMutation.isPending

  return (
    <>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontFamily: 'Syne, sans-serif', fontSize: '26px', fontWeight: 700, letterSpacing: '-0.5px' }}>
            Mis hábitos
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text2)', marginTop: '4px' }}>
            {habits.length} hábitos activos
          </p>
        </div>
        <button onClick={openCreate} style={btnPrimaryStyle}>
          + Nuevo hábito
        </button>
      </div>

      {/* Formulario */}
      {showForm && (
        <div style={{
          background: 'var(--bg2)', border: '1px solid var(--border)',
          borderRadius: '16px', padding: '24px',
        }}>
          <h2 style={{ fontFamily: 'Syne, sans-serif', fontSize: '16px', fontWeight: 600, marginBottom: '20px' }}>
            {editing ? 'Editar hábito' : 'Nuevo hábito'}
          </h2>
          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>

              {/* Nombre */}
              <div style={{ gridColumn: '1 / -1' }}>
                <FormLabel>Nombre</FormLabel>
                <input
                  required value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="ej. Meditar 10 minutos"
                  style={inputStyle}
                />
              </div>

              {/* Descripción */}
              <div style={{ gridColumn: '1 / -1' }}>
                <FormLabel>Descripción (opcional)</FormLabel>
                <input
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="ej. Antes de dormir"
                  style={inputStyle}
                />
              </div>

              {/* Categoría */}
              <div>
                <FormLabel>Categoría</FormLabel>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} style={inputStyle}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              {/* Frecuencia */}
              <div>
                <FormLabel>Frecuencia</FormLabel>
                <select value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })} style={inputStyle}>
                  <option value="daily">Todos los días</option>
                  <option value="weekdays">Lunes a viernes</option>
                  <option value="weekends">Fines de semana</option>
                </select>
              </div>

              {/* Recordatorio */}
              <div>
                <FormLabel>Recordatorio (opcional)</FormLabel>
                <input
                  type="time" value={form.reminder_time}
                  onChange={(e) => setForm({ ...form, reminder_time: e.target.value })}
                  style={inputStyle}
                />
              </div>

              {/* Icono */}
              <div>
                <FormLabel>Ícono</FormLabel>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '2px' }}>
                  {ICONS.map((ic) => (
                    <button
                      key={ic} type="button"
                      onClick={() => setForm({ ...form, icon: ic })}
                      style={{
                        width: '36px', height: '36px', borderRadius: '8px', fontSize: '18px',
                        background: form.icon === ic ? 'var(--brand-dim)' : 'var(--bg3)',
                        border: `1px solid ${form.icon === ic ? 'var(--brand)' : 'var(--border)'}`,
                        cursor: 'pointer',
                      }}
                    >
                      {ic}
                    </button>
                  ))}
                </div>
              </div>

              {/* Color */}
              <div style={{ gridColumn: '1 / -1' }}>
                <FormLabel>Color</FormLabel>
                <div style={{ display: 'flex', gap: '10px', marginTop: '2px' }}>
                  {COLORS.map((c) => (
                    <button
                      key={c} type="button"
                      onClick={() => setForm({ ...form, color: c })}
                      style={{
                        width: '28px', height: '28px', borderRadius: '50%',
                        background: c, border: `3px solid ${form.color === c ? '#fff' : 'transparent'}`,
                        cursor: 'pointer',
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Botones */}
            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button type="submit" disabled={isPending} style={btnPrimaryStyle}>
                {isPending ? 'Guardando...' : editing ? 'Guardar cambios' : 'Crear hábito'}
              </button>
              <button type="button" onClick={closeForm} style={btnGhostStyle}>
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lista de hábitos */}
      {isLoading ? (
        <p style={{ color: 'var(--text3)', fontSize: '14px' }}>Cargando...</p>
      ) : habits.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: '64px',
          background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: '16px',
        }}>
          <div style={{ fontSize: '40px', marginBottom: '12px' }}>🌱</div>
          <div style={{ fontSize: '15px', fontWeight: 500, marginBottom: '6px' }}>No tienes hábitos aún</div>
          <div style={{ fontSize: '13px', color: 'var(--text2)', marginBottom: '20px' }}>Crea tu primer hábito para empezar</div>
          <button onClick={openCreate} style={btnPrimaryStyle}>+ Crear hábito</button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          {habits.map((h) => (
            <div key={h.id} style={{
              background: 'var(--bg2)', border: '1px solid var(--border)',
              borderRadius: '16px', padding: '16px 18px',
              display: 'flex', alignItems: 'center', gap: '14px',
            }}>
              <div style={{
                width: '44px', height: '44px', borderRadius: '12px',
                background: h.color + '22', display: 'flex', alignItems: 'center',
                justifyContent: 'center', fontSize: '20px', flexShrink: 0,
              }}>
                {h.icon}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '14px', fontWeight: 500 }}>{h.name}</div>
                <div style={{ fontSize: '11.5px', color: 'var(--text2)', marginTop: '2px' }}>
                  {h.category} · Racha: <span style={{ color: '#F59E0B', fontWeight: 600 }}>
                    {h.habit_streaks?.current_streak || 0} días 🔥
                  </span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                <button onClick={() => openEdit(h)} style={btnIconStyle} title="Editar">✏️</button>
                <button onClick={() => setConfirmDelete(h)} style={btnIconStyle} title="Eliminar">🗑️</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal confirmar eliminación */}
      {confirmDelete && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50,
        }}>
          <div style={{
            background: 'var(--bg2)', border: '1px solid var(--border)',
            borderRadius: '16px', padding: '28px', maxWidth: '360px', width: '100%',
          }}>
            <div style={{ fontSize: '32px', marginBottom: '12px' }}>🗑️</div>
            <div style={{ fontSize: '16px', fontWeight: 600, marginBottom: '8px' }}>
              ¿Archivar "{confirmDelete.name}"?
            </div>
            <div style={{ fontSize: '13px', color: 'var(--text2)', marginBottom: '24px' }}>
              El hábito se archivará y dejará de aparecer en tu dashboard.
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => deleteMutation.mutate(confirmDelete.id)}
                disabled={deleteMutation.isPending}
                style={{ ...btnPrimaryStyle, background: '#EF4444', color: '#fff' }}
              >
                {deleteMutation.isPending ? 'Archivando...' : 'Sí, archivar'}
              </button>
              <button onClick={() => setConfirmDelete(null)} style={btnGhostStyle}>
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function FormLabel({ children }) {
  return (
    <label style={{
      fontSize: '12px', color: 'var(--text2)', fontWeight: 500,
      textTransform: 'uppercase', letterSpacing: '0.5px',
      display: 'block', marginBottom: '6px',
    }}>
      {children}
    </label>
  )
}

const inputStyle = {
  width: '100%', padding: '10px 14px',
  background: 'var(--bg3)', border: '1px solid var(--border)',
  borderRadius: '10px', color: 'var(--text)',
  fontSize: '14px', fontFamily: 'DM Sans, sans-serif', outline: 'none',
}

const btnPrimaryStyle = {
  padding: '10px 20px', background: 'var(--brand)',
  border: 'none', borderRadius: '10px', color: '#0D1A14',
  fontSize: '13.5px', fontWeight: 600, cursor: 'pointer',
  fontFamily: 'DM Sans, sans-serif',
}

const btnGhostStyle = {
  padding: '10px 20px', background: 'var(--bg3)',
  border: '1px solid var(--border)', borderRadius: '10px', color: 'var(--text2)',
  fontSize: '13.5px', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif',
}

const btnIconStyle = {
  width: '32px', height: '32px', borderRadius: '8px',
  background: 'var(--bg3)', border: '1px solid var(--border)',
  cursor: 'pointer', fontSize: '14px',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
}