const options = require('./enquiry-options.json');
class InvalidEnquiry extends Error {}
function validateEnquiry(data) {
  const result = {};
  const invalid = () => { throw new InvalidEnquiry('Check the required fields.'); };
  const text = (key, max, required = false) => {
    const value = data[key] ?? '';
    if (typeof value !== 'string' || value.length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) invalid();
    result[key] = value.trim();
    if (required && !result[key]) invalid();
    return result[key];
  };
  const choice = (key) => {
    if (!options[key].includes(data[key])) invalid();
    result[key] = data[key];
  };
  if (!['contact', 'brief'].includes(data.form) || !['en', 'uk', 'tr', 'uk-ru'].includes(data.locale) || !['simple', 'pardus'].includes(data.theme)) invalid();
  result.form = data.form; result.locale = data.locale; result.theme = data.theme;
  text('name', 120, true); text('email', 254, true); text('message', 4000, true);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result.email)) invalid();
  if (data.form === 'contact') return result;
  choice('kind'); text('title', 160, true); text('company', 160); text('website', 500);
  if (result.website) {
    try { if (!['https:', 'http:'].includes(new URL(result.website).protocol)) invalid(); }
    catch { invalid(); }
  }
  choice('currency'); choice('timing'); text('deadline', 10); text('deadlineNote', 400);
  if (result.timing === 'specific') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(result.deadline)) invalid();
    const date = new Date(result.deadline);
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== result.deadline || result.deadline < new Date().toISOString().slice(0, 10)) invalid();
  } else result.deadline = '';
  if (!Array.isArray(data.stack) || data.stack.length < 1 || data.stack.length > options.stack.length || data.stack.some(value => !options.stack.includes(value))) invalid();
  result.stack = [...new Set(data.stack)];
  if (result.stack.some(value => ['unsure', 'unknown'].includes(value)) && result.stack.length !== 1) invalid();
  text('otherStack', 160, result.stack.includes('other'));
  if (!result.stack.includes('other')) result.otherStack = '';
  if (result.kind === 'project') {
    choice('projectType'); choice('budget'); text('currentState', 1500); text('scope', 1500); text('materials', 1000);
  } else {
    choice('employmentType'); choice('workMode'); text('location', 250); text('compensation', 250); text('hiringProcess', 1000);
  }
  return result;
}
module.exports = { validateEnquiry, InvalidEnquiry };
