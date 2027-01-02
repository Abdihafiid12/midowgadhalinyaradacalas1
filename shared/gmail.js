export const gmailPattern = String.raw`(?!.*\.\.)[A-Za-z0-9][A-Za-z0-9.]{4,28}[A-Za-z0-9]@[gG][mM][aA][iI][lL]\.[cC][oO][mM]`;
export const isGmailAddress = (value) => new RegExp(`^${gmailPattern}$`).test(value || '');
