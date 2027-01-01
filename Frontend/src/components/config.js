import { identifierText } from '../utils/identifier.js';

// [key, label, type or options, optional]
const member = ['member', 'Member', { ref: '/members' }];
const activity = ['activity', 'Activity', { ref: '/activities' }];
const attendanceStatuses = [['Present', 'Jooga'], ['Absent', 'Maqan'], ['Excused', 'Cudur-daar']];
const participantStatuses = [['Registered', 'Diiwaangashan'], ['Participated', 'Ka qaybgalay'], ['Missed', 'Maqnaa']];
export default {
  Members: { path: '/members', filters: ['gender', 'status'], cols: ['memberId', 'fullName', 'phone', 'gender', 'district', 'status'], fields: [
    ['fullName', 'Full name'], ['gender', 'Gender', ['Male', 'Female']], ['dateOfBirth', 'Date of birth (optional)', 'date', true], ['phone', 'Phone', 'tel'],
    ['email', 'Email', 'email', true], ['address', 'Address'], ['district', 'District'], ['education', 'Education level (optional)', 'text', true],
    ['skills', 'Skills and interests (optional)', 'text', true], ['registrationDate', 'Registration date', 'date', true],
    ['status', 'Status', ['Active', 'Inactive']], ['photo', 'Profile photo (optional)', 'file', true]] },
  Groups: { path: '/groups', cols: ['name', 'description'], fields: [['name', 'Group name'], ['description', 'Description', 'text', true]] },
  'Group members': { path: '/group-members', filters: ['group', 'role'], cols: ['group', 'member', 'role'], fields: [['group', 'Group', { ref: '/groups' }], member, ['role', 'Role', ['Member', 'Leader']]] },
  Activities: { path: '/activities', filters: ['type'], cols: ['title', 'type', 'date', 'location'], fields: [['title', 'Title'], ['type', 'Type', ['Meeting', 'Event', 'Training']], ['date', 'Date and time', 'datetime-local'], ['location', 'Location'], ['description', 'Description', 'text', true]] },
  Participants: { path: '/participants', filters: ['activity', 'status'], cols: ['activity', 'member', 'status'], fields: [['activity', 'Hawsha', { ref: '/activities' }], ['member', 'Xubin', { ref: '/members' }], ['status', 'Xaaladda', participantStatuses]] },
  Attendance: { path: '/attendance', filters: ['activity', 'status'], cols: ['activity', 'member', 'status'], fields: [['activity', 'Hawsha', { ref: '/activities' }], ['member', 'Xubin', { ref: '/members' }], ['status', 'Xaaladda', attendanceStatuses]] },
  Users: { path: '/users', admin: true, cols: ['name', 'email', 'role'], fields: [['name', 'Name'], ['email', 'Email', 'email'], ['password', 'Password (8+ characters)', 'password'], ['role', 'Role', ['staff', 'admin']]] },
};
export const show = (v) => v?.fullName ? `${v.fullName} (${identifierText(v.memberId)})` : v?.name || v?.title || (/^\d{4}-\d\d-\d\dT/.test(v) ? new Date(v).toLocaleDateString() : typeof v === 'number' ? identifierText(v) : v ?? '');
const statusLabels = { Active: 'Firfircoon', Inactive: 'Aan firfircoonayn', Present: 'Jooga', Absent: 'Maqan', Excused: 'Cudur-daar', Registered: 'Diiwaangashan', Participated: 'Ka qaybgalay', Missed: 'Maqnaa' };
export const showField = (key, value) => key === 'status' ? statusLabels[value] || show(value) : show(value);
