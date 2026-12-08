import { Router } from 'express'
import { getMongoState } from '../db/mongo'

export const healthRouter = Router()

healthRouter.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    uptime: Math.round(process.uptime()),
    db: getMongoState(),
    timestamp: new Date().toISOString(),
  })
})
