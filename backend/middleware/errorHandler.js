export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.path}` });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error.name === 'ValidationError') {
    const errors = Object.values(error.errors).map(({ message }) => message);
    return res.status(400).json({ message: 'Please check the submitted information.', errors });
  }
  if (error.code === 11000) {
    return res.status(409).json({ message: 'An account with that email already exists.' });
  }
  if (error.name === 'CastError') {
    return res.status(400).json({ message: 'The requested record is invalid.' });
  }

  console.error(error);
  res.status(error.statusCode || 500).json({
    message: error.statusCode ? error.message : 'Something went wrong. Please try again.',
  });
}
