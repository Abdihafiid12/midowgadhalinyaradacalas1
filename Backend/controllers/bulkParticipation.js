export default function bulkParticipation(Model, Member, Activity) {
  const validId = (value) => typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
  return async (req, res) => {
    const { activity, members, status, absentMembers = [] } = req.body || {};
    const allowed = Model.schema.path('status').enumValues;
    const absentStatus = Model.modelName === 'Attendance' ? 'Absent' : 'Missed';
    if (!validId(activity) || !allowed.includes(status) || !Array.isArray(members) || !Array.isArray(absentMembers))
      return res.status(400).json({ message: 'Xogta xulashada sax ma aha.' });
    const selected = [...new Set(members)];
    const absent = [...new Set(absentMembers)];
    const all = [...selected, ...absent];
    if (!all.length || all.length > 1000 || !all.every(validId) || new Set(all).size !== all.length)
      return res.status(400).json({ message: 'Dooro ugu badnaan 1000 xubnood oo kala duwan.' });
    const [activityExists, memberCount] = await Promise.all([
      Activity.exists({ _id: activity }), Member.countDocuments({ _id: { $in: all } }),
    ]);
    if (!activityExists || memberCount !== all.length)
      return res.status(400).json({ message: 'Hawsha ama qaar ka mid ah xubnaha lama helin. Cusboonaysii liiska.' });
    const updates = [
      ...selected.map((member) => ({ member, status })),
      ...absent.map((member) => ({ member, status: absentStatus })),
    ];
    await Model.bulkWrite(updates.map((entry) => ({ updateOne: {
      filter: { activity, member: entry.member },
      update: { $set: { status: entry.status } },
      upsert: true,
    } })));
    res.json({ count: updates.length, message: 'Xogta waa la kaydiyey.' });
  };
}
