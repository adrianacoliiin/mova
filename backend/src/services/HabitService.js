import { supabase } from '../db/supabase.js'

export const HabitService = {

  // ── Obtener todos los hábitos del usuario ─────────────────────
  async getAll(userId) {
    const { data, error } = await supabase
      .from('habits')
      .select(`
        *,
        habit_streaks (current_streak, longest_streak, last_completed)
      `)
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('created_at', { ascending: true })

    if (error) throw error
    return data
  },

  // ── Obtener hábitos de hoy + si ya están completados ─────────
  async getToday(userId) {
    const today = new Date().toISOString().split('T')[0]

    const { data: habits, error } = await supabase
      .from('habits')
      .select(`
        *,
        habit_streaks (current_streak, longest_streak, last_completed),
        habit_logs!left (completed_at)
      `)
      .eq('user_id', userId)
      .eq('is_active', true)
      .eq('habit_logs.completed_at', today)

    if (error) throw error

    return habits.map(h => ({
      ...h,
      completed_today: h.habit_logs.length > 0,
      habit_logs: undefined, // no exponer en la respuesta
    }))
  },

  // ── Crear hábito ──────────────────────────────────────────────
  async create(userId, data) {
    const { data: habit, error } = await supabase
      .from('habits')
      .insert({ ...data, user_id: userId })
      .select()
      .single()

    if (error) throw error

    // Inicializar streak
    await supabase.from('habit_streaks').insert({
      habit_id: habit.id,
      user_id: userId,
    })

    // Otorgar badge de primer hábito si aplica
    await this._checkFirstHabitBadge(userId)

    return habit
  },

  // ── Actualizar hábito ─────────────────────────────────────────
  async update(userId, habitId, data) {
    const { data: habit, error } = await supabase
      .from('habits')
      .update(data)
      .eq('id', habitId)
      .eq('user_id', userId)
      .select()
      .single()

    if (error) throw error
    if (!habit) throw Object.assign(new Error('Hábito no encontrado'), { status: 404 })
    return habit
  },

  // ── Eliminar hábito (soft delete) ─────────────────────────────
  async delete(userId, habitId) {
    const { error } = await supabase
      .from('habits')
      .update({ is_active: false })
      .eq('id', habitId)
      .eq('user_id', userId)

    if (error) throw error
  },

  // ── Check-in: marcar hábito como completado ──────────────────
  async checkIn(userId, habitId, note = null) {
    const today = new Date().toISOString().split('T')[0]

    // Verificar que el hábito pertenece al usuario
    const { data: habit } = await supabase
      .from('habits')
      .select('id, name')
      .eq('id', habitId)
      .eq('user_id', userId)
      .single()

    if (!habit) throw Object.assign(new Error('Hábito no encontrado'), { status: 404 })

    // Insertar log (puede fallar si ya existe por el unique constraint)
    const { error: logError } = await supabase
      .from('habit_logs')
      .insert({ habit_id: habitId, user_id: userId, completed_at: today, note })

    if (logError?.code === '23505') {
      return { already_done: true, message: 'Ya completaste este hábito hoy' }
    }
    if (logError) throw logError

    // Actualizar streak
    const streakResult = await this._updateStreak(userId, habitId, today)

    // Sumar XP al perfil (+20 base, +5 bonus si streak es múltiplo de 7)
    const xpGained = streakResult.current_streak % 7 === 0 ? 25 : 20
    await this._addXP(userId, xpGained)

    // Verificar badges desbloqueados
    const newBadges = await this._checkStreakBadges(userId, streakResult.current_streak)

    return {
      success: true,
      xp_gained: xpGained,
      current_streak: streakResult.current_streak,
      longest_streak: streakResult.longest_streak,
      new_badges: newBadges,
    }
  },

  // ── Helpers privados ──────────────────────────────────────────

  async _updateStreak(userId, habitId, today) {
    const { data: streak } = await supabase
      .from('habit_streaks')
      .select('*')
      .eq('habit_id', habitId)
      .single()

    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const yesterdayStr = yesterday.toISOString().split('T')[0]

    const isConsecutive = streak.last_completed === yesterdayStr
    const newCurrent = isConsecutive ? streak.current_streak + 1 : 1
    const newLongest = Math.max(newCurrent, streak.longest_streak)

    const { data: updated } = await supabase
      .from('habit_streaks')
      .update({
        current_streak: newCurrent,
        longest_streak: newLongest,
        last_completed: today,
      })
      .eq('habit_id', habitId)
      .select()
      .single()

    // Actualizar longest_streak del perfil si aplica
    if (newLongest > streak.longest_streak) {
      await supabase.rpc('update_longest_streak', {
        p_user_id: userId,
        p_streak: newLongest,
      })
    }

    return updated
  },

  async _addXP(userId, amount) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('xp, level')
      .eq('id', userId)
      .single()

    const newXP = profile.xp + amount
    // Cada 300 XP = 1 nivel
    const newLevel = Math.floor(newXP / 300) + 1

    await supabase
      .from('profiles')
      .update({ xp: newXP, level: newLevel })
      .eq('id', userId)
  },

  async _checkStreakBadges(userId, streak) {
    const milestones = { 7: 'streak_7', 21: 'streak_21', 30: 'streak_30', 60: 'streak_60' }
    const slug = milestones[streak]
    if (!slug) return []

    const { data: badge } = await supabase
      .from('badges')
      .select('id, name, icon, xp_reward')
      .eq('slug', slug)
      .single()

    if (!badge) return []

    const { error } = await supabase
      .from('user_badges')
      .insert({ user_id: userId, badge_id: badge.id })

    // Si ya tenía el badge, no hacer nada
    if (error?.code === '23505') return []
    if (error) return []

    // Bonus XP por badge
    await this._addXP(userId, badge.xp_reward)

    return [{ name: badge.name, icon: badge.icon }]
  },

  async _checkFirstHabitBadge(userId) {
    const { count } = await supabase
      .from('habits')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)

    if (count === 1) {
      const { data: badge } = await supabase
        .from('badges')
        .select('id, xp_reward')
        .eq('slug', 'first_habit')
        .single()

      if (badge) {
        await supabase
          .from('user_badges')
          .insert({ user_id: userId, badge_id: badge.id })
          .select()

        await this._addXP(userId, badge.xp_reward)
      }
    }
  },
}
