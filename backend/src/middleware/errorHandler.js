import { randomUUID } from 'node:crypto'

export function attachRequestId(req, res, next) {
  const id = randomUUID()
  req.id = id
  res.setHeader('X-Request-Id', id)
  next()
}

export function notFoundHandler(req, res) {
  res.status(404).json({ data: null, error: 'Route not found.', requestId: req.id || null })
}

export function errorHandler(err, req, res, _next) {
  const requestId = req.id || randomUUID()
  const status = err.status || err.statusCode || 500
  console.error(`[API Error] [${requestId}] status=${status} ${err.message || 'Unknown error'}`)
  const message =
    status >= 500
      ? `Something went wrong. Reference: ${requestId}`
      : (err.message || 'Request failed.')
  res.status(status).json({ data: null, error: message, requestId })
}
