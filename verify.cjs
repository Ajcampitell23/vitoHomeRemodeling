const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = fs.readFileSync('script.js', 'utf8');
const fn = source.slice(source.indexOf('function validationMessage'), source.indexOf('function validate('));
const context = { form: { elements: { service: { options: [{ value: '' }, { value: 'Interior remodeling' }] } } } };
vm.createContext(context);
vm.runInContext(fn, context);
const check = context.validationMessage;
for (const email of ['missing-at.com', 'missing@dot', 'a@@b.com', 'a b@c.com', 'a@.com', 'a@b..com', 'a@-b.com', 'a..b@example.com']) assert.ok(check('email', email), email);
for (const email of ['person@example.com', 'first.last+project@example.co.uk']) assert.equal(check('email', email), '');
assert.ok(check('firstName', ' '));
assert.equal(check('firstName', 'José O’Neill'), '');
assert.equal(check('message', 'short'), '');
assert.equal(check('message', ''), '');
assert.ok(check('message', 'a'.repeat(2001)));
assert.equal(check('message', 'Please help repair my leaking roof.'), '');
assert.ok(check('phone', '123'));
assert.ok(check('phone', 'abcdefghij'));
assert.equal(check('phone', '(412) 555-0123'), '');
assert.ok(check('phone', ''));
assert.equal(check('lastName', ''), '');
assert.equal(check('service', ''), '');
for (const id of ['firstName', 'phone', 'email']) assert.ok(check(id, ''));
assert.equal(check('lastName', 'Li'), '');
assert.ok(check('service', 'invalid'));
assert.equal(check('service', 'Interior remodeling'), '');
const html = fs.readFileSync('index.html', 'utf8');
assert.equal(html.match(/>Get my FREE estimate!</g).length, 2);
const required = ['firstName', 'phone', 'email'];
assert.deepEqual(Array.from(html.matchAll(/<(?:input|select|textarea) id="([^"]+)"[^>]*\srequired\b/g), m => m[1]), required);
assert.deepEqual(Array.from(html.matchAll(/<label for="([^"]+)">[^<]*<span aria-hidden="true">\*<\/span>/g), m => m[1]), required);
for (const match of html.matchAll(/(?:src|href)="(assets\/[^"?]+|styles\.css|script\.js)(?:\?[^"]*)?"/g)) assert.ok(fs.existsSync(match[1]), match[1]);
for (const match of html.matchAll(/href="#([^\"]+)"/g)) assert.ok(html.includes(`id="${match[1]}"`), match[1]);
console.log('Validation cases, local assets, and anchor links passed.');

async function verifyPhoneActions() {
  assert.match(html, /class="button hero-services" href="services.html">Explore Our Services/);
  assert.equal(html.match(/class="button contact-phone" href="tel:\+14128534627"/g).length, 2);
  const number = { textContent: html.match(/class="copy-phone"[^>]*>\s*<span>([^<]+)<\/span>/)[1], contains: node => node === number };
  const feedback = {};
  const selection = { isCollapsed: true, anchorNode: number };
  let click, reset;
  const button = {
    querySelector: () => number,
    parentElement: { querySelector: () => feedback },
    addEventListener: (event, fn) => { if (event === 'click') click = fn; }
  };
  const writes = [];
  const navigator = { clipboard: { writeText: async text => writes.push(text) } };
  vm.runInNewContext(source, {
    document: {
      querySelectorAll: selector => selector === '.copy-phone' ? [button] : [],
      querySelector: selector => ['.menu-toggle','#navigation'].includes(selector) ? { addEventListener() {} } : null,
      addEventListener() {}
    },
    window: { getSelection: () => selection }, navigator,
    setTimeout: fn => { reset = fn; }, clearTimeout() {}
  });
  await click();
  assert.deepEqual(writes, ['(412) 853-4627']);
  assert.equal(feedback.textContent, 'Copied!');
  reset();
  assert.equal(feedback.textContent, '');
  selection.isCollapsed = false;
  await click();
  assert.equal(writes.length, 1);
  selection.isCollapsed = true;
  navigator.clipboard.writeText = async () => { throw Error('Permission denied'); };
  await click();
  assert.match(feedback.textContent, /copy it manually/);
  console.log('Phone links, clipboard feedback, manual selection and blocked clipboard checks passed.');
}
verifyPhoneActions().catch(error => { console.error(error); process.exitCode = 1; });
