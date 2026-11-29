function normalizePhone(value) {
  return String(value ?? '').replace(/\D/g, '');
}

function isValidPhone(value) {
  const normalized = normalizePhone(value);
  return normalized.length >= 10 && normalized.length <= 15;
}

module.exports = { normalizePhone, isValidPhone };
