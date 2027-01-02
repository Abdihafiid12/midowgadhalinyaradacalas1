import mongoose from 'mongoose/lib/index.js';
import bcrypt from 'bcryptjs';
import { AsyncLocalStorage } from 'node:async_hooks';
import { isGmailAddress } from '../../shared/gmail.js';
export const databaseScope = new AsyncLocalStorage();
const scopedModel = (base) => new Proxy(base, {
  get(target, key, receiver) {
    const connection = databaseScope.getStore();
    const current = connection ? connection.models[target.modelName] || connection.model(target.modelName, target.schema) : target;
    const value = Reflect.get(current, key, current);
    return typeof value === 'function' ? value.bind(current) : value;
  },
});
const { Schema, model, Types } = mongoose;
const str = { type: String, trim: true, maxlength: 500 };
const req = { ...str, required: true };
const ref = (r) => ({ type: Schema.Types.ObjectId, ref: r, required: true });
const pick = (values, d) => ({ type: String, enum: values, default: d, required: true });
const make = (name, def, index, indexes = []) => {
  const s = new Schema(def, { timestamps: true });
  if (index) s.index(index, { unique: true });
  for (const [keys, options] of indexes) s.index(keys, options);
  return scopedModel(model(name, s));
};

const user = new Schema({
  name: req,
  email: { ...req, unique: true, lowercase: true, validate: {
    validator(value) { return !this.isModified('email') || isGmailAddress(value); },
    message: 'Geli Gmail sax ah oo ku dhammaada @gmail.com.',
  } },
  password: { type: String, required: true, minlength: 8, select: false },
  role: pick(['admin', 'staff'], 'staff'),
}, { timestamps: true });
user.pre('save', async function () {
  if (this.isModified('password')) this.password = await bcrypt.hash(this.password, 12);
});
export const User = scopedModel(model('User', user));

export const Member = make('Member', {
  memberId: { type: String, unique: true, immutable: true, default: () => 'YM-' + new Types.ObjectId().toString().slice(-6).toUpperCase() },
  fullName: req,
  gender: { ...req, enum: ['Male', 'Female'] },
  dateOfBirth: { type: Date, validate: [(v) => !v || v < new Date(), 'Date of birth must be in the past'] },
  phone: { ...req, unique: true, match: [/^\+?[\d\s-]{7,20}$/, 'Invalid phone number'] },
  email: { ...str, lowercase: true, match: [/^$|^\S+@\S+\.\S+$/, 'Invalid email'] },
  address: req, district: req, education: str, skills: str,
  registrationDate: { type: Date, default: Date.now },
  photo: { type: String, maxlength: 2_000_000, match: [/^$|^data:image\/(png|jpeg|webp);base64,/, 'Photo must be PNG, JPG or WebP'] },
  status: pick(['Active', 'Inactive'], 'Active'),
}, undefined, [
  [{ fullName: 1 }, { name: 'fullName_unique_ci', unique: true, collation: { locale: 'en', strength: 2 } }],
  [{ email: 1 }, { name: 'email_unique_ci', unique: true, collation: { locale: 'en', strength: 2 }, partialFilterExpression: { email: { $type: 'string', $gt: '' } } }],
]);
export const Group = make('Group', { name: { ...req, unique: true }, description: str });
export const GroupMember = make('GroupMember', { group: ref('Group'), member: ref('Member'), role: pick(['Member', 'Leader'], 'Member') }, { group: 1, member: 1 });
export const Activity = make('Activity', { title: req, type: pick(['Meeting', 'Event', 'Training'], 'Meeting'), date: { type: Date, required: true }, location: req, description: str });
export const Attendance = make('Attendance', { member: ref('Member'), activity: ref('Activity'), status: pick(['Present', 'Absent', 'Excused'], 'Present') }, { member: 1, activity: 1 });
export const ActivityParticipant = make('ActivityParticipant', { activity: ref('Activity'), member: ref('Member'), status: pick(['Registered', 'Participated', 'Missed'], 'Registered') }, { activity: 1, member: 1 });

export function registerModels(connection) {
  for (const name of ['User', 'Member', 'Group', 'GroupMember', 'Activity', 'Attendance', 'ActivityParticipant']) {
    const base = mongoose.model(name);
    connection.model(name, base.schema);
  }
}
