import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import morgan from 'morgan'
import { env } from './config/env.js'
import { attachRequestId, errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import { createRateLimiter } from './middleware/rateLimit.js'
import activityRouter from './routes/activity.js'
import authRouter from './routes/auth.js'
import batchesRouter from './routes/batches.js'
import candidatesRouter from './routes/candidates.js'
import deletedRouter from './routes/deleted.js'
import educationRouter from './routes/education.js'
import enrollmentsRouter from './routes/enrollments.js'
import healthRouter from './routes/health.js'
import importsRouter from './routes/imports.js'
import mastersRouter from './routes/masters.js'
import meRouter from './routes/me.js'
import placementsRouter from './routes/placements.js'
import publicRouter from './routes/public.js'
import trainingsRouter from './routes/trainings.js'
import usersRouter from './routes/users.js'

const app = express()

app.set('trust proxy', 1)
app.use(attachRequestId)
app.use(helmet())
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.corsOrigin.includes(origin)) {
        return callback(null, true)
      }
      return callback(new Error('Origin not allowed by CORS'))
    },
    credentials: true
  })
)
morgan.token('path', req => req.path)
app.use(morgan(':method :path :status :response-time ms'))

const apiLimiter = createRateLimiter({ windowMs: 60_000, max: 120, prefix: 'rl:api' })
const authLimiter = createRateLimiter({ windowMs: 60_000, max: 20, prefix: 'rl:auth', message: 'Too many sign-in checks. Please wait a minute.' })
const importLimiter = createRateLimiter({ windowMs: 10 * 60_000, max: 20, prefix: 'rl:import', message: 'Import rate limit exceeded. Please wait before trying again.' })
const probeLimiter = createRateLimiter({ windowMs: 60_000, max: 30, prefix: 'rl:probe', message: 'Too many requests. Please slow down.' })

app.use('/api', apiLimiter)
app.use('/api/auth', authLimiter)
app.use('/api/public', probeLimiter)
app.use('/api/candidates/duplicate', probeLimiter)
app.use('/api/enrollments/duplicate', probeLimiter)
app.use('/api/education/duplicates', probeLimiter)

// Scoped larger JSON limits only for imports (2 MB) and education student photos (5 MB)
app.use('/api/imports', importLimiter, express.json({ limit: '2mb' }), importsRouter)
app.use('/api/education', express.json({ limit: '5mb' }), educationRouter)
app.use(express.json({ limit: '100kb' }))

app.get('/api', (_req, res) => {
  res.json({ status: 'ok', service: 'navjeevan-smart-api' })
})
app.use('/api/health', healthRouter)
app.use('/api/public', publicRouter)
app.use('/api/auth', authRouter)
app.use('/api/me', meRouter)
app.use('/api/candidates', candidatesRouter)
app.use('/api/enrollments', enrollmentsRouter)
app.use('/api/trainings', trainingsRouter)
app.use('/api/placements', placementsRouter)
app.use('/api/batches', batchesRouter)
app.use('/api/masters', mastersRouter)
app.use('/api/users', usersRouter)
app.use('/api/activity', activityRouter)
app.use('/api/deleted', deletedRouter)

app.use(notFoundHandler)
app.use(errorHandler)

export default app
