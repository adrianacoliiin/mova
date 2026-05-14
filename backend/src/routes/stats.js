import { Router } from 'express'
import { authenticate } from '../middlewares/authenticate.js'
import { supabase } from '../db/supabase.js'

const router = Router()
router.use(authenticate)

// GET /api/stats/weekly — tasa de completado de los últimos 7 días
router.get('/weekly', async (req, res, next) => {
  try {
    const userId = req.user.id
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date()
      d.setDate(d.getDate() - (6 - i))
      return d.toISOString().split('T')[0]
    })

    const from = days[0]
    const to   = days[6]

    const [{ data: logs }, { data: habits }] = await Promise.all([
      supabase
        .from('habit_logs')
        .select('habit_id, completed_at')
        .eq('user_id', userId)
        .gte('completed_at', from)
        .lte('completed_at', to),

      supabase
        .from('habits')
        .select('id')
        .eq('user_id', userId)
        .eq('is_active', true),
    ])

    const totalHabits = habits?.length || 0

    const weekly = days.map(day => {
      const completed = logs?.filter(l => l.completed_at === day).length || 0
      return {
        date: day,
        completed,
        total: totalHabits,
        rate: totalHabits > 0 ? Math.round((completed / totalHabits) * 100) : 0,
      }
    })

    const avgRate = Math.round(weekly.reduce((acc, d) => acc + d.rate, 0) / 7)

    res.json({ weekly, avgRate, totalHabits })
  } catch (err) { next(err) }
})

// GET /api/stats/heatmap?months=3 — datos para heatmap de actividad
router.get('/heatmap', async (req, res, next) => {
  try {
    const months = Math.min(parseInt(req.query.months) || 3, 12)
    const from = new Date()
    from.setMonth(from.getMonth() - months)

    const { data: logs, error } = await supabase
      .from('habit_logs')
      .select('completed_at')
      .eq('user_id', req.user.id)
      .gte('completed_at', from.toISOString().split('T')[0])

    if (error) throw error

    // Agrupar por fecha
    const counts = {}
    logs?.forEach(l => {
      counts[l.completed_at] = (counts[l.completed_at] || 0) + 1
    })

    res.json({ heatmap: counts })
  } catch (err) { next(err) }
})

// GET /api/stats/habits — estadísticas por hábito (último mes)
router.get('/habits', async (req, res, next) => {
  try {
    const userId = req.user.id
    const from = new Date()
    from.setDate(from.getDate() - 30)
    const fromStr = from.toISOString().split('T')[0]

    const { data: habits, error } = await supabase
      .from('habits')
      .select(`
        id, name, icon, color, category,
        habit_streaks (current_streak, longest_streak),
        habit_logs (completed_at)
      `)
      .eq('user_id', userId)
      .eq('is_active', true)
      .gte('habit_logs.completed_at', fromStr)

    if (error) throw error

    const result = habits?.map(h => ({
      id:             h.id,
      name:           h.name,
      icon:           h.icon,
      color:          h.color,
      category:       h.category,
      current_streak: h.habit_streaks?.[0]?.current_streak || 0,
      longest_streak: h.habit_streaks?.[0]?.longest_streak || 0,
      completions_30d: h.habit_logs?.length || 0,
      rate_30d:       Math.round(((h.habit_logs?.length || 0) / 30) * 100),
    }))

    res.json({ habits: result })
  } catch (err) { next(err) }
})

export default router
