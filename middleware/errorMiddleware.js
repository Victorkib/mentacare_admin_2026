const notFound = (req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`)
  res.status(404)
  next(error)
}

const errorHandler = (err, req, res, next) => {
  let statusCode = res.statusCode === 200 ? 500 : res.statusCode
  let message = err.message

  // Handle Firebase errors
  if (err.code === 'not-found' || err.code === 5) {
    statusCode = 404
    message = 'Resource not found'
  }

  if (err.code === 'permission-denied' || err.code === 7) {
    statusCode = 403
    message = 'Permission denied'
  }

  if (err.code === 'unauthenticated' || err.code === 16) {
    statusCode = 401
    message = 'Authentication required'
  }

  if (err.code === 'already-exists' || err.code === 6) {
    statusCode = 409
    message = 'Resource already exists'
  }

  if (err.code === 'invalid-argument' || err.code === 3) {
    statusCode = 400
    message = err.message || 'Invalid argument'
  }

  res.status(statusCode).json({
    success: false,
    message,
    stack: process.env.NODE_ENV === 'production' ? null : err.stack,
  })
}

export { notFound, errorHandler }
