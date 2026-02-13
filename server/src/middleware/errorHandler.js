export default function errorHandler(error, req, res, _next) {
  const status = error.status || 500
  const message = error.message || 'Server error'
  console.error(error)
  res.status(status).json({ error: message })
}
