import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const authenticate = asyncHandler(async (req, res, next) => {
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Please sign in to continue.' });
  }

  let payload;
  try {
    payload = jwt.verify(authorization.slice(7), process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: 'Your session is invalid or has expired.' });
  }

  if (!payload || typeof payload !== 'object') {
    return res.status(401).json({ message: 'Your session is invalid or has expired.' });
  }

  const userId = payload.id || payload.sub;
  if (!userId) {
    return res.status(401).json({ message: 'Your session is invalid or has expired.' });
  }

  const user = await User.findById(userId).select('_id name email role active');
  if (!user || !user.active) {
    return res.status(401).json({ message: 'This account is unavailable.' });
  }

  req.user = {
    ...payload,
    id: user.id,
    _id: user._id,
    role: user.role,
    name: user.name,
    email: user.email,
  };
  next();
});

export function allowRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'You do not have permission to do that.' });
    }
    next();
  };
}
