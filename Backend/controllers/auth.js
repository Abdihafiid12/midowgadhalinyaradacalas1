import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

export async function login(req, res) {
  const user = await User.findOne({ email: String(req.body?.email || '').toLowerCase() }).select('+password');
  if (!user || !(await bcrypt.compare(String(req.body.password || ''), user.password)))
    return res.status(401).json({ message: 'Wrong email or password' });
  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '8h' });
  res.json({ token, user: { name: user.name, role: user.role } });
}
