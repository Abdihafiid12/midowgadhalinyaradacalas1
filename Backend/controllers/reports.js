import { Member, Attendance } from '../models/index.js';

export async function summary(req, res) {
  const count = (filter) => Member.countDocuments(filter);
  const [total, male, female, active, inactive, recent, attendance, districts] = await Promise.all([
    count({}), count({ gender: 'Male' }), count({ gender: 'Female' }), count({ status: 'Active' }), count({ status: 'Inactive' }),
    Member.find().sort('-createdAt').limit(5).select('fullName memberId district'),
    Attendance.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Member.aggregate([{ $group: { _id: '$district', n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 8 }]),
  ]);
  res.json({ total, male, female, active, inactive, recent, attendance, districts });
}
