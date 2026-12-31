import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

export async function protect(req, res, next) {
  try {
    const { id } = jwt.verify(req.headers.authorization?.split(' ')[1], process.env.JWT_SECRET);
    req.user = await User.findById(id);
  } catch { req.user = null; }
  if (!req.user) return res.status(401).json({ message: 'Please sign in' });
  next();
}
export const allow = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ message: 'You do not have permission' });

export function errorHandler(err, req, res, next) {
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0];
    const messages = {
      phone: 'Lambarkan telefoonka hore ayaa loo isticmaalay.',
      email: 'Iimaylkan hore ayaa loo isticmaalay.',
      memberId: 'Aqoonsigan xubinta hore ayaa loo isticmaalay.',
    };
    return res.status(409).json({ message: messages[field] || 'Xogtan hore ayay u jirtaa.' });
  }
  if (err.name === 'ValidationError' || err.name === 'CastError')
    return res.status(400).json({ message: err.message });
  console.error(err);
  res.status(err.status || 500).json({ message: err.status ? err.message : 'Server error' });
}
