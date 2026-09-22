// Shared display labels for the private inbox and notification emails.
(function (root) {
  const labels = { name: 'Name', email: 'Email', company: 'Company', website: 'Website', title: 'Project / role',
    message: 'Message / brief', projectType: 'Project type', employmentType: 'Employment type', stack: 'Preferred technologies',
    otherStack: 'Other technologies', currentState: 'Existing work', scope: 'Features and integrations', materials: 'Available resources',
    workMode: 'Working arrangement', location: 'Location / time zone', hiringProcess: 'Hiring process', currency: 'Currency',
    budget: 'Project budget', compensation: 'Compensation and period', timing: 'Timing', deadline: 'Target date', deadlineNote: 'Timing context',
    theme: 'Portfolio theme', locale: 'Language' };
  const values = { wordpress: 'WordPress', woocommerce: 'WooCommerce', shopify: 'Shopify', 'react-next': 'React / Next.js',
    node: 'Node.js', 'php-laravel': 'PHP / Laravel', python: 'Python', other: 'Other', unsure: 'Not sure / would like advice',
    unknown: 'Does not know about technologies', 'under-1000': 'Under 1,000', '1000-3000': '1,000–3,000', '3000-10000': '3,000–10,000',
    '10000-25000': '10,000–25,000', '25000-plus': '25,000+', flexible: 'Flexible', asap: 'As soon as possible',
    '1-3-months': 'Within 1–3 months', '3-6-months': 'Within 3–6 months', specific: 'Specific date',
    'full-time': 'Full-time', 'part-time': 'Part-time', contract: 'Contract', remote: 'Remote', hybrid: 'Hybrid', onsite: 'On site',
    website: 'Website', ecommerce: 'Online store', application: 'Web / business application', automation: 'AI or automation',
    maintenance: 'Maintenance / improvements', consultation: 'Consultation' };
  const choices = new Set(['projectType', 'employmentType', 'workMode', 'budget', 'timing']);
  const display = (key, value) => key === 'stack' ? value.map(entry => Object.hasOwn(values, entry) ? values[entry] : entry).join(', ')
    : choices.has(key) && Object.hasOwn(values, value) ? values[value] : value;
  const type = content => content.form === 'contact' ? 'Contact message' : content.kind === 'employment' ? 'Employment offer' : 'Project brief';
  const groups = [
    ['Contact details', ['name', 'email', 'company', 'website']],
    ['The brief', ['title', 'message', 'projectType', 'employmentType', 'currentState', 'scope', 'materials']],
    ['Technical needs', ['stack', 'otherStack']],
    ['Budget & timing', ['currency', 'budget', 'compensation', 'timing', 'deadline', 'deadlineNote']],
    ['Working together', ['workMode', 'location', 'hiringProcess']],
    ['Source', ['theme', 'locale']]
  ];
  const present = value => value !== undefined && value !== '' && (!Array.isArray(value) || value.length > 0);
  const fields = { labels, display, type, groups, present };
  if (typeof module === 'object' && module.exports) module.exports = fields;
  else root.EnquiryFields = fields;
})(globalThis);
