// Simple preventive keyword guard for severe abuse/harassment
const BLOCKED_TERMS = [
  'kill yourself',
  'kys',
  'go die',
  'neck yourself',
  'doxx'
];

const hasHarmfulContent = (text = '') => {
  const lower = String(text).toLowerCase();
  return BLOCKED_TERMS.some(term => lower.includes(term));
};

const isUserMuted = (user) => {
  return Boolean(user?.mutedUntil && new Date(user.mutedUntil) > new Date());
};

module.exports = { hasHarmfulContent, isUserMuted };
