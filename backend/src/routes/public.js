import { Router } from 'express'
import { getSupabaseAdmin } from '../config/supabase.js'

const router = Router()

router.get('/stats', async (_req, res) => {
  try {
    const supabase = getSupabaseAdmin()
    const [candRes, centerRes, batchRes, trRes, plRes, eduRes] = await Promise.all([
      supabase.from('candidates').select('mobilization_date').is('deleted_at', null),
      supabase.from('centers').select('id', { count: 'exact', head: true }).eq('status', 'Active').is('deleted_at', null),
      supabase.from('batches').select('id', { count: 'exact', head: true }).eq('status', 'Running').is('deleted_at', null),
      supabase.from('trainings').select('status, certificate').is('deleted_at', null),
      supabase.from('placements').select('status').is('deleted_at', null),
      supabase.from('education_students').select('id', { count: 'exact', head: true }).is('deleted_at', null)
    ])

    for (const r of [candRes, centerRes, batchRes, trRes, plRes, eduRes]) {
      if (r.error) throw r.error
    }

    const candidatesList = candRes.data || []
    const trainings = trRes.data || []
    const placements = plRes.data || []

    const candidates = candidatesList.length
    const completed = trainings.filter(t => t.status === 'Completed').length
    const certificates = trainings.filter(t => t.certificate === 'Yes').length
    const placed = placements.filter(p => p.status === 'Placed').length
    const placementRate = completed ? Math.round((placed / completed) * 100) : 0
    const centers = centerRes.count || 0
    const activeBatches = batchRes.count || 0
    const educationStudents = eduRes.count || 0

    // Compute up to 7 recent monthly bar heights (normalized 15..100%)
    const monthCounts = {}
    for (const c of candidatesList) {
      const m = (c.mobilization_date || '').slice(0, 7)
      if (m) monthCounts[m] = (monthCounts[m] || 0) + 1
    }
    const keys = Object.keys(monthCounts).sort().slice(-7)
    const vals = keys.map(k => monthCounts[k])
    const maxVal = Math.max(1, ...vals)
    const monthlyBars = vals.length
      ? vals.map(v => Math.max(15, Math.round((v / maxVal) * 100)))
      : [0, 0, 0, 0, 0, 0, 0]

    res.json({
      data: {
        candidates,
        completed,
        placed,
        placementRate,
        centers,
        activeBatches,
        certificates,
        educationStudents,
        monthlyBars
      },
      error: null
    })
  } catch {
    res.status(503).json({ data: null, error: 'Service unavailable' })
  }
})

export default router
