const jwt = require('jsonwebtoken');
const { AppError } = require('../utils/errorHandler');

/**
 * JWT Authentication middleware for admin routes
 */
const protect = (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next(new AppError('Not authorized to access this route. Send a valid JWT in the Authorization header: Bearer <token>. Login via POST /api/auth/login first.', 401));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new AppError('Token expired. Please login again.', 401));
    }
    return next(new AppError('Invalid token. Please login again.', 401));
  }
};

module.exports = { protect };
