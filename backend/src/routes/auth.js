import { Router } from 'express'
import { z } from 'zod'
import { supabase } from '../db/supabase.js'
import jwt from 'jsonwebtoken'

const router = Router()

// ── Schemas de validación ─────────────────────────────────────
const registerSchema = z.object({
  email:    z.string().email('Email inválido'),
  password: z.string().min(8, 'Mínimo 8 caracteres'),
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/, 'Solo letras, números y _'),
  fullName: z.string().min(2).max(100).optional(),
})

const loginSchema = z.object({
  email:    z.string().email(),
  password: z.string().min(1),
})

// ── Helpers ───────────────────────────────────────────────────
function signToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  })
}

// ── POST /api/auth/register ───────────────────────────────────
router.post('/register', async (req, res, next) => {
  try {
    const { email, password, username, fullName } = registerSchema.parse(req.body)

    // Verificar username único antes de registrar
    const { data: existing } = await supabase
      .from('profiles')
      .select('id')
      .eq('username', username)
      .maybeSingle()

    if (existing) {
      return res.status(409).json({ error: 'El username ya está en uso' })
    }

    // Registrar en Supabase Auth (dispara el trigger que crea el perfil)
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { username, full_name: fullName },
    })

    if (error) throw error

    const token = signToken({
      id: data.user.id,
      email: data.user.email,
      username,
    })

    res.status(201).json({
      message: '¡Bienvenido a Mova!',
      token,
      user: { id: data.user.id, email, username },
    })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.errors[0].message })
    }
    next(err)
  }
})

// ── POST /api/auth/login ──────────────────────────────────────
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body)

    const { data, error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      return res.status(401).json({ error: 'Email o contraseña incorrectos' })
    }

    // Obtener perfil con datos de gamificación
    const { data: profile } = await supabase
      .from('profiles')
      .select('username, full_name, xp, level, total_streak, longest_streak')
      .eq('id', data.user.id)
      .single()

    const token = signToken({
      id: data.user.id,
      email: data.user.email,
      username: profile.username,
    })

    res.json({
      token,
      user: {
        id:       data.user.id,
        email:    data.user.email,
        ...profile,
      },
    })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.errors[0].message })
    }
    next(err)
  }
})

// ── GET /api/auth/me ──────────────────────────────────────────
import { authenticate } from '../middlewares/authenticate.js'

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', req.user.id)
      .single()

    if (error) throw error

    res.json({ user: profile })
  } catch (err) {
    next(err)
  }
})

export default router
