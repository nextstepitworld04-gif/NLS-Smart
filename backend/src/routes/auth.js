import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.get('/me', requireAuth, (req, res) => {
  res.json({
    data: {
      user: req.user,
      auth: {
        id: req.authUser.id,
        email: req.authUser.email,
        avatar_url: req.authUser.user_metadata?.avatar_url || null
      }
    },
    error: null
  })
})

export default router
