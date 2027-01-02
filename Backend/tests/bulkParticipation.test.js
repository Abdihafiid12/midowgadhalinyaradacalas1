import test from 'node:test';
import assert from 'node:assert/strict';
import bulkParticipation from '../controllers/bulkParticipation.js';

const activity = 'a'.repeat(24);
const first = '1'.repeat(24);
const second = '2'.repeat(24);
function response() {
  return { code: 200, data: null, status(code) { this.code = code; return this; }, json(data) { this.data = data; return this; } };
}

test('saves selected and absent members as separate upserts', async () => {
  let operations;
  const model = { modelName: 'Attendance', schema: { path: () => ({ enumValues: ['Present', 'Absent', 'Excused'] }) },
    bulkWrite: async (ops) => { operations = ops; } };
  const handler = bulkParticipation(model, { countDocuments: async () => 2 }, { exists: async () => true });
  const res = response();
  await handler({ body: { activity, status: 'Present', members: [first, first], absentMembers: [second] } }, res);
  assert.equal(res.data.count, 2);
  assert.deepEqual(operations.map((op) => op.updateOne.update.$set.status), ['Present', 'Absent']);
  assert.ok(operations.every((op) => op.updateOne.upsert));
});

test('rejects members assigned both statuses', async () => {
  const model = { modelName: 'Attendance', schema: { path: () => ({ enumValues: ['Present', 'Absent'] }) } };
  const res = response();
  await bulkParticipation(model, {}, {})({ body: { activity, status: 'Present', members: [first], absentMembers: [first] } }, res);
  assert.equal(res.code, 400);
});
