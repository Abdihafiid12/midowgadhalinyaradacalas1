const identifierFields = new Set(['phone', 'memberid', 'studentid', 'studentnumber', 'registrationnumber', 'registrationno', 'accountnumber', 'accountno']);

function identifierText(value) {
  const text = String(value);
  const match = text.match(/^([+-]?)(\d+)(?:\.(\d*))?[eE]([+-]?\d+)$/);
  if (!match) return text;
  const [, sign, whole, fraction = '', exponentText] = match;
  const digits = whole + fraction;
  const decimal = whole.length + Number(exponentText);
  if (decimal <= 0) return `${sign}0.${'0'.repeat(-decimal)}${digits}`;
  if (decimal >= digits.length) return `${sign}${digits}${'0'.repeat(decimal - digits.length)}`;
  return `${sign}${digits.slice(0, decimal)}.${digits.slice(decimal)}`;
}

export function body(req, res, next) {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body))
    return res.status(400).json({ message: 'A JSON body is required' });
  for (const key of ['_id', 'createdAt', 'updatedAt']) delete req.body[key];
  for (const key of Object.keys(req.body)) {
    if (identifierFields.has(key.replace(/[^a-z]/gi, '').toLowerCase()) && (typeof req.body[key] === 'number' || typeof req.body[key] === 'string'))
      req.body[key] = identifierText(req.body[key]);
  }
  next();
}
