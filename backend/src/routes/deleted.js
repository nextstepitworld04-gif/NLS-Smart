import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import {
  listDeletedRecords,
  purgeDeletedRecord,
  restoreDeletedRecord
} from '../services/deletedService.js'

const router = Router()
router.use(requireAuth)

router.get('/', async (req, res, next) => {
  try {
    const result = await listDeletedRecords(req.user)
    if (result.error) return res.status(result.status || 403).json({ data: [], error: result.error })
    res.json({ data: result.data, error: null })
  } catch (err) {
    next(err)
  }
})

router.post('/:recordType/:id/restore', async (req, res, next) => {
  try {
    const result = await restoreDeletedRecord(req.params.recordType, req.params.id, req.user)
    if (result.error) return res.status(result.status || 400).json({ data: null, error: result.error })
    res.json({ data: result.data, error: null })
  } catch (err) {
    next(err)
  }
})

router.delete('/:recordType/:id', async (req, res, next) => {
  try {
    const result = await purgeDeletedRecord(req.params.recordType, req.params.id, req.user)
    if (result.error) return res.status(result.status || 400).json({ data: null, error: result.error })
    res.json({ data: result.data, error: null })
  } catch (err) {
    next(err)
  }
})

export default router
