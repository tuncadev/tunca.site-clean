const { labels, display, type, groups, present } = require('../dashboard/enquiry-fields');

function enquiryEmail(store, id, env) {
  const row = store.db.prepare('SELECT created_at,payload FROM enquiries WHERE id=?').get(id);
  if (!row) throw new Error('Enquiry is unavailable.');
  const content = store.unseal(row.payload);
  const title = type(content);
  const sections = groups.map(([heading, keys]) => {
    const lines = keys.filter(key => present(content[key])).map(key => `${labels[key]}: ${display(key, content[key])}`);
    return lines.length ? heading + '\n' + lines.join('\n\n') : '';
  }).filter(Boolean);
  return {
    to: 'dev@tunca.site',
    replyTo: { address: content.email, name: content.name.replace(/[\r\n]/g, ' ') },
    subject: `[Tunca] ${title}: ${content.title || content.name}`.replace(/[\r\n]/g, ' '),
    text: title + '\nReceived: ' + new Date(row.created_at).toISOString() + '\n\n' + sections.join('\n\n———\n\n') +
      '\n\nOpen inbox: ' + env.SITE_ORIGIN + env.DASHBOARD_PATH + '/#submissions'
  };
}
module.exports = { enquiryEmail };
