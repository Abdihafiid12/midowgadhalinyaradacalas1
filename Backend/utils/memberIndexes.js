import mongoose from 'mongoose/lib/index.js';

if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required');
await mongoose.connect(process.env.MONGO_URI, { autoIndex: false });
try {
  const members = mongoose.connection.collection('members');
  for (const field of ['fullName', 'phone', 'email']) {
    const duplicates = await members.aggregate([
      { $match: { [field]: { $type: 'string', $ne: '' } } },
      { $group: { _id: { $toLower: { $trim: { input: `$${field}` } } }, count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } },
      { $count: 'groups' },
    ]).toArray();
    const count = duplicates[0]?.groups || 0;
    console.log(`${field}: ${count} existing duplicate groups`);
    if (field === 'phone' && process.argv.includes('--apply') && count === 0) {
      await members.createIndex({ phone: 1 }, { unique: true });
      console.log('Phone uniqueness index is ready.');
    }
    if (field !== 'phone' && process.argv.includes('--apply') && count === 0) {
      const options = { name: `${field}_unique_ci`, unique: true, collation: { locale: 'en', strength: 2 } };
      if (field === 'email') options.partialFilterExpression = { email: { $type: 'string', $gt: '' } };
      await members.createIndex({ [field]: 1 }, options);
      console.log(`${field} uniqueness index is ready.`);
    }
  }
} finally {
  await mongoose.disconnect();
}
