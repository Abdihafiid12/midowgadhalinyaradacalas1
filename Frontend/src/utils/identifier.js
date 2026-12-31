export function expandScientific(value) {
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

export function identifierText(value) {
  return typeof value === 'number' ? expandScientific(value) : String(value ?? '');
}

export function isIdentifierField(name) {
  return /(?:phone|memberid|studentid|registrationnumber|accountnumber|registrationno|accountno)/i.test(name.replace(/[^a-z]/gi, ''));
}
