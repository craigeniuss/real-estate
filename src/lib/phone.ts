export function digitsOnly(input: string) {
  return input.replace(/\D/g, "");
}

export function formatPhoneInput(input: string) {
  const trimmed = input.trimStart();
  if (trimmed.startsWith("+")) {
    const digits = digitsOnly(trimmed).slice(0, 15);
    return digits ? `+${digits}` : "+";
  }

  const digits = digitsOnly(trimmed).slice(0, 11);
  const national = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;

  if (national.length === 0) return "";
  if (national.length < 4) return `(${national}`;
  if (national.length < 7) return `(${national.slice(0, 3)}) ${national.slice(3)}`;
  return `(${national.slice(0, 3)}) ${national.slice(3, 6)}-${national.slice(6, 10)}`;
}

export function normalizePhone(input: string) {
  const trimmed = input.trim();
  if (trimmed.startsWith("+")) {
    const digits = digitsOnly(trimmed);
    return digits ? `+${digits}` : "";
  }

  const digits = digitsOnly(trimmed);
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return "";
}

export function isValidPhone(input: string) {
  const normalized = normalizePhone(input);
  const digits = digitsOnly(normalized);
  if (normalized.startsWith("+1")) return digits.length === 11;
  return normalized.startsWith("+") && digits.length >= 8 && digits.length <= 15;
}

export function displayPhone(e164: string) {
  if (e164.startsWith("+1") && digitsOnly(e164).length === 11) {
    const national = digitsOnly(e164).slice(1);
    return `+1 (${national.slice(0, 3)}) ${national.slice(3, 6)}-${national.slice(6)}`;
  }
  return e164;
}
