import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import rateLimit from 'express-rate-limit'

import ideasRouter from './routes/ideas.js'
import guidanceRouter from './routes/guidance.js'
import profilesRouter from './routes/profiles.js'
import projectsRouter from './routes/projects.js'
import careerRouter from './routes/career.js'
import errorHandler from './middleware/errorHandler.js'

dotenv.config()

const app = express()
const port = process.env.PORT || 8080
const rateLimitPerMinute = Number.parseInt(process.env.RATE_LIMIT_PER_MINUTE || '60', 10)

app.use(cors())
app.use(express.json({ limit: '2mb' }))
app.use(
  '/api',
  rateLimit({
    windowMs: 60 * 1000,
    max: rateLimitPerMinute,
    standardHeaders: true,
    legacyHeaders: false,
  })
)

app.get('/api/health', (req, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() })
})

app.use('/api/profile', profilesRouter)
app.use('/api/ideas', ideasRouter)
app.use('/api/guidance', guidanceRouter)
app.use('/api/projects', projectsRouter)
app.use('/api/career', careerRouter)

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' })
})

app.use(errorHandler)

app.listen(port, () => {
  console.log(`Curiosity Engine API listening on :${port}`)
})
