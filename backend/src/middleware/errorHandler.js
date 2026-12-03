export function notFoundHandler(req, res) {
  res.status(404).json({ data: null, error: `Route not found: ${req.method} ${req.originalUrl}` })
}

export function errorHandler(err, req, res, _next) {
  console.error('[API Error]', err)
  const status = err.status || err.statusCode || 500
  const message = err.message || 'Internal server error'
  res.status(status).json({ data: null, error: message })
}
