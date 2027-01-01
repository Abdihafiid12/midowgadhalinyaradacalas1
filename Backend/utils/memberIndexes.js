import mongoose from 'mongoose/lib/index.js';

if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required');
await mongoose.connect(process.env.MONGO_URI, { autoIndex: false });
try {
  const members = mongoose.connection.collection('members');
  const indexes = await members.indexes();
  const duplicatesAllowed = indexes.filter((index) => {
    const keys = Object.keys(index.key);
    return index.unique && keys.length === 1 && ['phone', 'email'].includes(keys[0]);
  });
  for (const index of duplicatesAllowed) {
    if (process.argv.includes('--apply')) {
      await members.dropIndex(index.name);
      console.log(`Removed member uniqueness index: ${index.name}`);
    } else {
      console.log(`Member uniqueness index: ${index.name}`);
    }
  }
  if (!duplicatesAllowed.length) console.log('No member phone or email uniqueness indexes found.');
} finally {
  await mongoose.disconnect();
}
