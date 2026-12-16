import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { runImport, undoImportBatch } from '../services/importService.js'

const MAX_IMPORT_BYTES = 2 * 1024 * 1024

const router = Router()
router.use(requireAuth)
router.use((req, res, next) => {
  const len = Number(req.headers['content-length'] || 0)
  if (len > MAX_IMPORT_BYTES) {
    return res.status(413).json({ data: null, error: 'Import payload exceeds 2 MB limit.' })
  }
  if (req.body && Buffer.byteLength(JSON.stringify(req.body), 'utf8') > MAX_IMPORT_BYTES) {
    return res.status(413).json({ data: null, error: 'Import payload exceeds 2 MB limit.' })
  }
  next()
})

router.post('/:id/undo', async (req, res, next) => {
  try {
    const result = await undoImportBatch({ batchId: req.params.id, user: req.user })
    if (result.error) return res.status(result.status || 400).json({ data: null, error: result.error })
    res.json({ data: result.data, error: null })
  } catch (err) {
    next(err)
  }
})

router.post('/:module', async (req, res, next) => {
  try {
    const { module } = req.params
    const { rows, mode = 'dry_run', options = {}, file_name = '' } = req.body || {}
    const result = await runImport({
      module,
      rows,
      mode: mode === 'commit' ? 'commit' : 'dry_run',
      options,
      file_name,
      user: req.user
    })
    if (result.error) return res.status(result.status || 400).json({ data: null, error: result.error })
    res.status(result.status || 200).json({ data: result.data, error: null })
  } catch (err) {
    next(err)
  }
})

export default router
