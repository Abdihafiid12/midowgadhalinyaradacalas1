import mongoose from 'mongoose';
import connect from '../config/db.js';
import { User } from '../models/index.js';
await connect();
const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
if (!email || !password || password.length < 8) {
  throw new Error('ADMIN_EMAIL and an ADMIN_PASSWORD with at least 8 characters are required');
}
const normalizedEmail = email.toLowerCase();
const admin = await User.findOne({ email: normalizedEmail }).select('+password');
if (admin) {
  admin.name = 'Administrator';
  admin.email = normalizedEmail;
  admin.password = password;
  admin.role = 'admin';
  await admin.save();
  console.log('Admin password reset');
} else {
  await User.create({ name: 'Administrator', email: normalizedEmail, password, role: 'admin' });
  console.log('Admin created');
}
await mongoose.disconnect();
