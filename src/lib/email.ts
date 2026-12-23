export function normalizeEmail(input: string) {
  return input.trim().toLowerCase();
}

export function isValidEmail(input: string) {
  const email = normalizeEmail(input);
  if (!email || email.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
