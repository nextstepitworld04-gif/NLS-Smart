import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import morgan from 'morgan'
import { env } from './config/env.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import activityRouter from './routes/activity.js'
import authRouter from './routes/auth.js'
import batchesRouter from './routes/batches.js'
import candidatesRouter from './routes/candidates.js'
import deletedRouter from './routes/deleted.js'
import educationRouter from './routes/education.js'
import enrollmentsRouter from './routes/enrollments.js'
import healthRouter from './routes/health.js'
import mastersRouter from './routes/masters.js'
import placementsRouter from './routes/placements.js'
import publicRouter from './routes/public.js'
import trainingsRouter from './routes/trainings.js'
import usersRouter from './routes/users.js'

const app = express()

app.use(helmet())
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.corsOrigin.includes('*') || env.corsOrigin.includes(origin)) {
        return callback(null, true)
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`))
    },
    credentials: true
  })
)
app.use(morgan('dev'))
// Allow larger JSON payloads for base64 passport photos in education_student_photos
app.use(express.json({ limit: '5mb' }))

app.get('/api', (_req, res) => {
  res.json({ status: 'ok', service: 'navjeevan-smart-api' })
})
app.use('/api/health', healthRouter)
app.use('/api/public', publicRouter)
app.use('/api/auth', authRouter)
app.use('/api/candidates', candidatesRouter)
app.use('/api/enrollments', enrollmentsRouter)
app.use('/api/trainings', trainingsRouter)
app.use('/api/placements', placementsRouter)
app.use('/api/batches', batchesRouter)
app.use('/api/masters', mastersRouter)
app.use('/api/users', usersRouter)
app.use('/api/activity', activityRouter)
app.use('/api/deleted', deletedRouter)
app.use('/api/education', educationRouter)

app.use(notFoundHandler)
app.use(errorHandler)

export default app
