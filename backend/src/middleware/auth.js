const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { errorResponse } = require('../utils/responseHelper');

// Protect routes - verify JWT token
const protect = async (req, res, next) => {
  let token;

  // Check for token in Authorization header
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  // Make sure token exists
  if (!token) {
    return errorResponse(res, 401, 'Not authorized to access this route');
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Get user from token (populate department for authority role-based filtering)
    req.user = await User.findById(decoded.id).populate('department', '_id name category');

    if (!req.user) {
      return errorResponse(res, 401, 'User not found');
    }

    if (req.user.isActive === false) {
      return errorResponse(res, 403, 'Account has been deactivated');
    }

    next();
  } catch (error) {
    return errorResponse(res, 401, 'Not authorized to access this route');
  }
};

module.exports = { protect };
