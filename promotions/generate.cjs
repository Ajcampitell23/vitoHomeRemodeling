const fs = require('node:fs');
const path = require('node:path');
const config = require('./config.js');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cta = o => `<a class="button offer-cta" href="/request-estimate?offer=${o.id}">${esc(o.cta)}</a>`;
const privacy = config.privacyUrl ? `<a href="${esc(config.privacyUrl)}">Privacy policy</a>` : '';
function campaignHeader(offer) {
  // Reuse the actual homepage header so its navigation stays consistent.
  const home = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  const header = home.match(/<div class="site-header"[^>]*>[\s\S]*?<\/header><\/div>/);
  if (!header) throw new Error('Homepage header was not found');
  return header[0]
    .replace('href="#"', 'href="/index.html"')
    .replaceAll('src="images/', 'src="/images/')
    .replaceAll('href="index.html"', 'href="/index.html"')
    .replaceAll('href="services.html"', 'href="/services.html"')
    .replaceAll('href="faq.html"', 'href="/faq.html"')
    .replace(' aria-current="page"', '')
    .replace('href="#contact-form" class="button button-small"', offer ? `href="/request-estimate?offer=${offer.id}" class="button button-small offer-cta"` : 'href="#contact-form" class="button button-small"');
}
function campaignFooter() {
  const home = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  const footer = home.match(/<footer class="site-footer">[\s\S]*?<\/footer>/);
  if (!footer) throw new Error('Homepage footer was not found');
  return footer[0]
    .replace('href="#"', 'href="/index.html"')
    .replaceAll('src="images/', 'src="/images/')
    .replaceAll('href="faq.html"', 'href="/faq.html"');
}
function shell(title, content, offer) {
  return `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>${esc(title)} | Vito Home Remodeling</title>
<link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/promotions/offers.css?v=homepage-form">
<script src="/promotions/config.js" defer></script><script src="/promotions/client.js" defer></script>
<script src="/script.js" defer></script>${offer ? '<script src="/reviews.js" defer></script>' : ''}
</head><body class="${offer ? 'campaign-page' : 'estimate-page'}">
<noscript><img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=${config.pixelId}&ev=PageView&noscript=1" alt=""></noscript>
<a class="skip-link" href="#main">Skip to content</a>${campaignHeader(offer)}
<main id="main" class="${offer ? 'promo-page' : 'estimate-main'}">
${offer ? '<div class="campaign-deadline">WINTER REMODELING OFFER · ENDS JANUARY 31, 2027</div>' : ''}
${content}
<div class="campaign-contact container"><a href="tel:+14128534627">(412) 853-4627</a><a href="mailto:Vito@vitohomeremodeling.com">Vito@vitohomeremodeling.com</a>${privacy}<p>Offer eligibility and scheduling are subject to confirmation.</p></div>
</main>${campaignFooter()}</body></html>`;
}
function landing(o) { return shell(o.projectType, require('./landing.cjs')(o, cta), o); }
function field(name,label,type='text',extra='') { return `<div class="field"><label for="${name}">${label}</label><input id="${name}" name="${name}" type="${type}" ${extra}></div>`; }
function estimate() {
  const home = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  const form = home.match(/<form id="contact-form"[\s\S]*?<\/form>/);
  if (!form) throw new Error('Homepage contact form was not found');
  return shell('Request an Estimate', `<section class="container estimate-layout promo-section">
<div class="contact-copy"><p class="eyebrow">LET’S MAKE YOUR HOME BETTER</p><h1 id="estimate-heading">Request an Estimate</h1><p id="estimate-copy">Tell us about your project using the form.</p><p>Request an estimate by ${config.deadline}. Offer eligibility and scheduling are subject to confirmation.</p><div id="estimate-terms"></div><div class="contact-direct"><p>Prefer to talk about your project? Call or email Vito directly.</p><a class="contact-phone" href="tel:+14128534627">(412) 853-4627</a><a class="contact-email" href="mailto:Vito@vitohomeremodeling.com">Vito@vitohomeremodeling.com</a></div></div>
${form[0]}</section>`);
}
exports.generate = output => {
  fs.mkdirSync(path.join(output,'promotions'),{recursive:true});
  for(const file of ['config.js','client.js','offers.css']) fs.copyFileSync(path.join(__dirname,file),path.join(output,'promotions',file));
  for(const o of Object.values(config.offers)) { const dir=path.join(output,o.path); fs.mkdirSync(dir,{recursive:true}); fs.writeFileSync(path.join(dir,'index.html'),landing(o)); }
  fs.mkdirSync(path.join(output,'request-estimate'),{recursive:true}); fs.writeFileSync(path.join(output,'request-estimate/index.html'),estimate());
};







