const assert=require('node:assert/strict');
const fs=require('node:fs');
const {offers}=require('./promotions/config.js');
const {validate,createHandler}=require('./backend/estimate-handler.cjs');
(async()=>{
  for(const o of Object.values(offers)) {
    const html=fs.readFileSync('dist'+o.path+'/index.html','utf8');
    assert(html.includes('noindex, nofollow'));
    assert(html.includes(o.savings));assert(html.includes('January 31, 2027'));
    assert.equal((html.match(/class="campaign-offer"/g)||[]).length,1);
    assert(!html.includes('campaign-intro'));
    assert(!html.includes('on qualifying work'));
    assert.match(html, /<section class="campaign-hero">\s*<div class="container">\s*<h1>/);
    assert.match(html, /<\/h1>\s*<section class="campaign-offer">[\s\S]*?<\/section>\s*<a class="button offer-cta"[^>]*>[^<]*<\/a>\s*<figure class="campaign-photo">/);
    assert.equal((html.match(new RegExp('/request-estimate\\?offer='+o.id,'g'))||[]).length,2);
    assert(!html.includes('campaign-scope'));
    const final = html.match(/<section class="campaign-final"[^>]*>[\s\S]*?<\/section>/)[0];
    assert(final.includes(`data-offer="${o.id}"`));
    assert(final.includes('id="contact-form"'));
    assert(!final.includes('offer-cta'));
    assert.equal((html.match(/id="contact-form"/g)||[]).length,1);
    assert(!html.includes('undefined'));
  }
  assert(fs.readFileSync('dist/request-estimate/index.html','utf8').includes('id="contact-form"'));
  for(const page of ['services.html','faq.html']) assert(!/offers\/|request-estimate/.test(fs.readFileSync(page,'utf8')));
  const payload={requestId:'12345678-1234-4234-8234-123456789012',offer:'basement',name:'Test Person',email:'test@example.com',phone:'4125551234',zip:'15201',attribution:[['utm_source','test'],['custom','one'],['custom','two']]};
  for(const offer of Object.keys(offers)) assert.equal(validate({...payload,offer}).offer,offer);
  for(const offer of ['invalid','__proto__','constructor','']) assert.throws(()=>validate({...payload,offer}));
  for(const [key,value] of [['phone','123'],['email','invalid'],['zip','123'],['name',' '],['attribution',{}]]) assert.throws(()=>validate({...payload,[key]:value}));
  let saves=0;
  const handler=createHandler({allowedOrigin:'https://example.com',saveOnce:async record=>{assert.equal(record.projectType,offers.basement.projectType);assert(record.submittedAt);saves++;}});
  const event={httpMethod:'POST',body:JSON.stringify(payload)};
  const result=await handler(event);assert.equal(result.statusCode,200);assert.equal(JSON.parse(result.body).saved,true);assert.equal(saves,1);
  assert.equal((await handler({...event,body:JSON.stringify({...payload,offer:'bogus'})})).statusCode,400);assert.equal(saves,1);
  const failure=createHandler({allowedOrigin:'https://example.com',saveOnce:async()=>{throw Error('offline');}});
  const rejected=await failure(event);assert.equal(rejected.statusCode,503);assert(!JSON.parse(rejected.body).saved);
  console.log('Promotion routes, content, isolation and backend contract checks passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});


