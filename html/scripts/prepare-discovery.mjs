import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const output = resolve(root, 'dist');
const origin = 'https://www.tunca.site';
const languages = { en: 'en', uk: 'uk', tr: 'tr', 'uk-ru': 'ru' };
const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const json = file => readFile(resolve(root, file), 'utf8').then(JSON.parse);
const profile = await json('simple/src/data/about.json');
const cases = (await Promise.all((await readdir(resolve(root, '../cases'), { withFileTypes: true }))
  .filter(entry => entry.isDirectory()).map(entry => json(`../cases/${entry.name}/case.json`))))
  .filter(entry => entry.published && !entry.archived).sort((a, b) => a.order - b.order);
const person = { '@context': 'https://schema.org', '@type': 'Person', '@id': origin + '/#person',
  name: 'Ozgur Murat Tunca', alternateName: 'Özgür Murat Tunca', url: origin + '/simple/about/',
  jobTitle: 'Senior Full-stack Developer / Technical Lead', homeLocation: { '@type': 'Place', name: 'Odesa, Ukraine' },
  sameAs: ['https://github.com/tuncadev', 'https://www.instagram.com/strangedenial', 'https://www.facebook.com/strangedenial'] };
const pages = [{ path: '/', title: 'Ozgur Murat Tunca — Developer & Technical Lead', description: 'Explore the work and experience of Ozgur Murat Tunca. Choose a simple portfolio or an interactive desktop-style experience.' }];
for (const path of ['', 'about/', 'work/', 'contact/', 'discuss-project/']) pages.push({ path: '/simple/' + path });
for (const entry of cases) pages.push({ path: `/simple/work/${entry.slug}/` });
const workspacePages = (await Promise.all((await readdir(resolve(root, 'pardus/src/content/pages')))
  .filter(name => name.endsWith('.json')).map(name => json('pardus/src/content/pages/' + name)))).filter(page => page.id !== 'insights');
for (const page of workspacePages) for (const [locale, language] of Object.entries(languages)) {
  const suffix = page.route === '/' ? '/' : page.route + '/';
  pages.push({ path: `/pardus/${locale}${suffix}`, language, alternates: Object.fromEntries([
    ...Object.entries(languages).map(([code, tag]) => [tag, `${origin}/pardus/${code}${suffix}`]),
    ['x-default', `${origin}/pardus/en${suffix}`],
  ]) });
}
const urls = [];
for (const page of pages) {
  const file = resolve(output, '.' + page.path, 'index.html');
  let html = await readFile(file, 'utf8');
  const title = page.title || html.match(/<title>(.*?)<\/title>/s)?.[1] || 'Ozgur Murat Tunca';
  const description = page.description || html.match(/<meta name="description" content="([^"]*)"\s*\/?\s*>/)?.[1] || profile.profile.intro[0];
  const canonical = origin + page.path;
  // Replace only metadata owned by this build step; preserve Next's page data and scripts.
  html = html.replace(/<meta\s+(?:name="(?:robots|description|twitter:[^"]*)"|property="og:[^"]*")[^>]*>/g, '')
    .replace(/<link\s+rel="(?:canonical|alternate|describedby)"[^>]*>/g, '');
  const meta = [
    `<meta name="robots" content="index, follow, max-image-preview:large">`,
    `<meta name="description" content="${description}">`,
    `<link rel="canonical" href="${canonical}">`,
    `<link rel="describedby" href="${origin}/llms.txt">`,
    `<meta property="og:type" content="website"><meta property="og:site_name" content="Ozgur Murat Tunca">`,
    `<meta property="og:title" content="${escape(title.replace(/&amp;/g, '&'))}"><meta property="og:description" content="${description}">`,
    `<meta property="og:url" content="${canonical}"><meta property="og:locale" content="${({en:'en_US',uk:'uk_UA',tr:'tr_TR',ru:'ru_UA'})[page.language || 'en']}">`,
    `<meta name="twitter:card" content="summary"><meta name="twitter:title" content="${escape(title.replace(/&amp;/g, '&'))}"><meta name="twitter:description" content="${description}">`,
    ...Object.entries(page.alternates || {}).map(([lang, href]) => `<link rel="alternate" hreflang="${lang}" href="${href}">`),
  ].join('');
  if (page.title) html = html.replace(/<title>.*?<\/title>/s, `<title>${escape(page.title)}</title>`);
  const structured = page.path.endsWith('/about/') || page.path === '/'
    ? { '@context': 'https://schema.org', '@type': 'ProfilePage', url: canonical, mainEntity: person }
    : { '@context': 'https://schema.org', '@type': 'WebPage', url: canonical, name: title, inLanguage: page.language || 'en', about: { '@id': person['@id'] } };
  html = html.replace('</head>', meta + '<script type="application/ld+json">' + JSON.stringify(structured).replace(/</g, '\\u003c') + '</script></head>');
  await writeFile(file, html);
  urls.push(`<url><loc>${escape(canonical)}</loc>${Object.entries(page.alternates || {}).map(([lang, href]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${escape(href)}"/>`).join('')}</url>`);
}
await writeFile(resolve(output, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + urls.join('\n') + '\n</urlset>\n');
await writeFile(resolve(output, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /dashboard\nDisallow: /admin.html\nDisallow: /pages.html\nDisallow: /tracking-manifest.json\n\nSitemap: ${origin}/sitemap.xml\n`);
// A generated developer page index and alternate selector mockups are not search landing pages.
for (const name of ['pages.html', 'afterglow.html', 'horizon.html']) {
  const file = resolve(output, name);
  let html = await readFile(file, 'utf8');
  html = html.replace(/<meta name="robots"[^>]*>/g, '').replace('</head>', '<meta name="robots" content="noindex, follow"></head>');
  await writeFile(file, html);
}
const full = ['# Ozgur Murat Tunca', ...profile.profile.intro, '## Languages', ...profile.languages.map(item => `- ${item.label}: ${item.value}`),
  '## Capabilities', ...profile.capabilities.map(area => `### ${area.title}\n${area.description}\n${area.highlights.map(text => '- ' + text).join('\n')}`),
  '## Projects', 'Descriptions introduce the company or product. Roles describe my involvement; they do not imply that I built the company’s core product or disclose its technology stack.',
  ...cases.map(entry => `### ${entry.locales.en.title}\n${entry.locales.en.summary}\nRole: ${entry.locales.en.facts.primary.value}\n${origin}/simple/work/${entry.slug}/`),
  '## Contact', `Contact form: ${origin}/simple/contact/\nProject and employment enquiries: ${origin}/simple/discuss-project/`].join('\n\n');
await writeFile(resolve(output, 'llms-full.txt'), full + '\n');
await writeFile(resolve(output, 'llms.txt'), `# Ozgur Murat Tunca\n\n> Personal portfolio of a senior full-stack developer and technical lead based in Odesa, Ukraine.\n\nSimple is the English interface with translated project content. Pardus provides English, Ukrainian, Turkish, and Russian pages. Project descriptions and roles are separate; no client technology stack is asserted.\n\n## Portfolio\n- [Public profile and project summaries](${origin}/llms-full.txt): Plain-text information from the published portfolio.\n- [About](${origin}/simple/about/): Experience, skills, and working languages.\n- [Projects](${origin}/simple/work/): Published project collection.\n- [Contact](${origin}/simple/contact/): Questions and introductions.\n- [Project or employment enquiry](${origin}/simple/discuss-project/): Detailed enquiry form.\n\n## Languages\n${Object.entries(languages).map(([locale, language]) => `- [${language}](${origin}/pardus/${locale}/): Localized portfolio.`).join('\n')}\n`);
const template = await readFile(resolve(root, 'shared/not-found.html'), 'utf8');
const copies = {
 en: ['Page not found', 'DEVELOPMENT / SYSTEMS / PEOPLE', '404 / Unmapped territory', 'A small detour.', 'This page has moved, or the address is not quite right. The work is still here — let’s find your way back.', 'Continue exploring', 'Explore projects', 'Choose an experience', 'Get in touch', 'A different route. The same curious mind.'],
 uk: ['Сторінку не знайдено', 'РОЗРОБКА / СИСТЕМИ / ЛЮДИ', '404 / Невідомий маршрут', 'Невеликий обхід.', 'Сторінку переміщено або в адресі є помилка. Проєкти на місці — повернімося до них.', 'Продовжити перегляд', 'Переглянути проєкти', 'Обрати вигляд', 'Зв’язатися', 'Інший маршрут. Та сама цікавість.'],
 tr: ['Sayfa bulunamadı', 'GELİŞTİRME / SİSTEMLER / İNSANLAR', '404 / Bilinmeyen yol', 'Küçük bir sapak.', 'Sayfa taşınmış veya adres hatalı olabilir. Projeler hâlâ burada; doğru yolu birlikte bulalım.', 'Keşfetmeye devam edin', 'Projeleri inceleyin', 'Bir görünüm seçin', 'İletişime geçin', 'Farklı bir yol. Aynı merak.'],
 'uk-ru': ['Страница не найдена', 'РАЗРАБОТКА / СИСТЕМЫ / ЛЮДИ', '404 / Неизвестный маршрут', 'Небольшой обход.', 'Страница перемещена или в адресе есть ошибка. Проекты на месте — вернёмся к ним.', 'Продолжить просмотр', 'Посмотреть проекты', 'Выбрать вид', 'Связаться', 'Другой маршрут. То же любопытство.'],
};
for (const [locale, copy] of Object.entries(copies)) {
  const values = Object.fromEntries(['title','header','label','heading','description','navigation','work','home','contact','footer'].map((key, i) => [key, copy[i]]));
  values.lang = languages[locale]; values.workUrl = `/pardus/${locale}/work/`; values.contactUrl = `/pardus/${locale}/contact/`;
  const render = data => template.replace(/\{\{(\w+)\}\}/g, (_, key) => escape(data[key]));
  const directory = resolve(output, 'pardus', locale); await mkdir(directory, { recursive: true });
  await writeFile(resolve(directory, '404.html'), render(values));
  if (locale === 'en') {
    values.workUrl = '/simple/work/'; values.contactUrl = '/simple/contact/';
    await writeFile(resolve(output, '404.html'), render(values));
    await writeFile(resolve(output, 'simple/404.html'), render(values));
  }
}
console.log(`Prepared metadata for ${pages.length} public URLs, sitemap, robots, LLM files, and localized 404 pages.`);
