import { Router } from 'express';
import { allow } from '../middleware/index.js';
import { body } from '../validators/index.js';

export default function crud(Model, { populate = '', cascade = [] } = {}) {
  const r = Router();
  const uniqueFields = Object.entries(Model.schema.paths)
    .filter(([, path]) => path.options.unique)
    .map(([field]) => field);
  if (Model.modelName === 'Member') uniqueFields.push('fullName', 'email');
  const assertUnique = async (values, current) => {
    for (const field of uniqueFields) {
      const value = values[field];
      if (typeof value !== 'string' || value.trim() === '') continue;
      const ignoreCase = field === 'email' || field === 'fullName';
      const normalized = ignoreCase ? value.trim().toLowerCase() : value.trim();
      const currentValue = current?.get(field);
      if (currentValue != null) {
        const currentNormalized = ignoreCase ? String(currentValue).trim().toLowerCase() : String(currentValue).trim();
        if (normalized === currentNormalized) continue;
      }
      const query = ignoreCase
        ? { [field]: new RegExp(`^${value.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }
        : { [field]: normalized };
      if (current) query._id = { $ne: current._id };
      if (await Model.exists(query)) {
        const messages = {
          phone: 'Lambarkan telefoonka hore ayaa loo isticmaalay.',
          email: 'Iimaylkan hore ayaa loo isticmaalay.',
          memberId: 'Aqoonsigan xubinta hore ayaa loo isticmaalay.',
          fullName: 'Magacan hore ayaa loo diiwaangeliyey.',
        };
        throw Object.assign(new Error(messages[field] || 'Xogtan hore ayay u jirtaa.'), { status: 409 });
      }
    }
  };
  const find = async (id) => {
    const doc = await Model.findById(id);
    if (!doc) throw Object.assign(new Error('Record not found'), { status: 404 });
    return doc;
  };
  r.get('/', async (req, res) => {
    const query = Model.find();
    if (populate) query.populate(populate, 'fullName memberId phone name title date location type');
    res.json(await query.sort('-createdAt'));
  });
  r.get('/:id', async (req, res) => res.json(await find(req.params.id)));
  r.post('/', body, async (req, res) => {
    await assertUnique(req.body);
    res.status(201).json(await Model.create(req.body));
  });
  r.put('/:id', body, async (req, res) => {
    const doc = await find(req.params.id);
    if (req.body.password === '') delete req.body.password;
    await assertUnique(req.body, doc);
    res.json(await doc.set(req.body).save());
  });
  r.delete('/:id', allow('admin'), async (req, res) => {
    const doc = await find(req.params.id);
    if (doc.id === req.user.id) return res.status(400).json({ message: 'You cannot delete your own account' });
    for (const [Child, field] of cascade) await Child.deleteMany({ [field]: doc._id });
    await doc.deleteOne();
    res.json({ message: 'Deleted' });
  });
  return r;
}
