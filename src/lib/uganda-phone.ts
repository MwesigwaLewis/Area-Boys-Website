export function normalizeUgandaPhoneNumber(value: string): string {
  let digits = value.replace(/\D/g, '');

  if (digits.startsWith('00256')) {
    digits = digits.slice(2);
  }

  if (digits.startsWith('256')) {
    return digits;
  }

  if (digits.startsWith('0')) {
    return `256${digits.slice(1)}`;
  }

  if (digits.length === 9) {
    return `256${digits}`;
  }

  return digits;
}

export function isValidUgandaPhoneNumber(value: string): boolean {
  return /^256\d{9}$/.test(value);
}
