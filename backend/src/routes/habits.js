import { Router } from 'express'
import { z } from 'zod'
import { authenticate } from '../middlewares/authenticate.js'
import { HabitService } from '../services/HabitService.js'

const router = Router()
router.use(authenticate)

// ── Schema de validación ──────────────────────────────────────
const habitSchema = z.object({
  name:           z.string().min(1).max(100),
  description:    z.string().max(300).optional(),
  icon:           z.string().optional(),
  color:          z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  category:       z.enum(['Salud','Mente','Fitness','Trabajo','Social','General']).optional(),
  frequency:      z.enum(['daily','weekdays','weekends','custom']).optional(),
  frequency_days: z.array(z.number().min(0).max(6)).optional(),
  reminder_time:  z.string().regex(/^\d{2}:\d{2}$/).optional(),
})

// GET /api/habits — todos los hábitos del usuario
router.get('/', async (req, res, next) => {
  try {
    const habits = await HabitService.getAll(req.user.id)
    res.json({ habits })
  } catch (err) { next(err) }
})

// GET /api/habits/today — hábitos del día con estado completado
router.get('/today', async (req, res, next) => {
  try {
    const habits = await HabitService.getToday(req.user.id)
    res.json({ habits, date: new Date().toISOString().split('T')[0] })
  } catch (err) { next(err) }
})

// POST /api/habits — crear hábito
router.post('/', async (req, res, next) => {
  try {
    const data = habitSchema.parse(req.body)
    const habit = await HabitService.create(req.user.id, data)
    res.status(201).json({ habit })
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors[0].message })
    next(err)
  }
})

// PATCH /api/habits/:id — actualizar hábito
router.patch('/:id', async (req, res, next) => {
  try {
    const data = habitSchema.partial().parse(req.body)
    const habit = await HabitService.update(req.user.id, req.params.id, data)
    res.json({ habit })
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors[0].message })
    next(err)
  }
})

// DELETE /api/habits/:id — archivar hábito
router.delete('/:id', async (req, res, next) => {
  try {
    await HabitService.delete(req.user.id, req.params.id)
    res.json({ message: 'Hábito archivado' })
  } catch (err) { next(err) }
})

// POST /api/habits/:id/checkin — marcar como completado hoy
router.post('/:id/checkin', async (req, res, next) => {
  try {
    const { note } = z.object({ note: z.string().max(500).optional() }).parse(req.body)
    const result = await HabitService.checkIn(req.user.id, req.params.id, note)
    res.json(result)
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors[0].message })
    next(err)
  }
})

export default router
