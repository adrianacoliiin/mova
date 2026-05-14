import { Router } from 'express'
import { authenticate } from '../middlewares/authenticate.js'
import { supabase } from '../db/supabase.js'

const router = Router()
router.use(authenticate)

// GET /api/gamification/profile — XP, nivel y racha del usuario
router.get('/profile', async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('xp, level, total_streak, longest_streak')
      .eq('id', req.user.id)
      .single()

    if (error) throw error

    const xpForCurrentLevel = (data.level - 1) * 300
    const xpForNextLevel    = data.level * 300
    const xpProgress        = data.xp - xpForCurrentLevel
    const xpNeeded          = xpForNextLevel - xpForCurrentLevel

    res.json({
      ...data,
      xp_progress:  xpProgress,
      xp_needed:    xpNeeded,
      xp_percent:   Math.round((xpProgress / xpNeeded) * 100),
    })
  } catch (err) { next(err) }
})

// GET /api/gamification/badges — badges ganados y disponibles
router.get('/badges', async (req, res, next) => {
  try {
    const [{ data: allBadges }, { data: earned }] = await Promise.all([
      supabase.from('badges').select('*').order('xp_reward'),
      supabase
        .from('user_badges')
        .select('badge_id, earned_at')
        .eq('user_id', req.user.id),
    ])

    const earnedIds = new Set(earned?.map(e => e.badge_id))
    const earnedMap = Object.fromEntries(earned?.map(e => [e.badge_id, e.earned_at]) || [])

    const badges = allBadges?.map(b => ({
      ...b,
      earned:    earnedIds.has(b.id),
      earned_at: earnedMap[b.id] || null,
    }))

    res.json({
      badges,
      total:  allBadges?.length || 0,
      earned: earned?.length || 0,
    })
  } catch (err) { next(err) }
})

// GET /api/gamification/challenges — retos disponibles y progreso
router.get('/challenges', async (req, res, next) => {
  try {
    const { data: challenges, error } = await supabase
      .from('challenges')
      .select(`
        *,
        user_challenges!left (progress, status, started_at, completed_at)
      `)
      .eq('is_active', true)
      .eq('user_challenges.user_id', req.user.id)

    if (error) throw error

    res.json({
      challenges: challenges?.map(c => ({
        ...c,
        user_progress: c.user_challenges?.[0] || null,
        user_challenges: undefined,
      })),
    })
  } catch (err) { next(err) }
})

// POST /api/gamification/challenges/:id/join — unirse a un reto
router.post('/challenges/:id/join', async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('user_challenges')
      .insert({
        user_id:      req.user.id,
        challenge_id: req.params.id,
      })
      .select()
      .single()

    if (error?.code === '23505') {
      return res.status(409).json({ error: 'Ya estás inscrito en este reto' })
    }
    if (error) throw error

    res.status(201).json({ challenge: data, message: '¡Reto aceptado! A darle 💪' })
  } catch (err) { next(err) }
})

export default router
