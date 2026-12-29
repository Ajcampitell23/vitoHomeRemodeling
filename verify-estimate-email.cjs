const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const config=require('./promotions/config.js');
const home=fs.readFileSync('index.html','utf8');
const estimate=fs.readFileSync('dist/request-estimate/index.html','utf8');
const getForm=html=>html.match(/<form id="contact-form"[\s\S]*?<\/form>/)[0];
assert.equal(getForm(estimate),getForm(home),'Estimate form must be the exact homepage markup');
const contactButtons = html => html.match(/<div class="contact-direct">[\s\S]*?(?=<form id="contact-form")/)[0];
assert.match(contactButtons(home), /class="button contact-phone" href="tel:\+14128534627"/);
assert.match(contactButtons(home), /class="button contact-email" href="mailto:Vito@vitohomeremodeling\.com"/);
async function run({offer='basement',embedded=false,minimal=false,ok=true,result={message:'Project request received'},fail=false,invalid=false,blockedPixel=false,missingPixel=false,honeypot=false}={}) {
  const make=value=>({value,textContent:'',attributes:{},addEventListener(){},setAttribute(k,v){this.attributes[k]=v;},getAttribute(k){return this.attributes[k];},removeAttribute(k){delete this.attributes[k];},focus(){this.focused=true;},append(){}});
  const values={firstName:' Jane ',lastName:' Doe ',phone:'4125551234',email:invalid?'invalid':'jane@example.com',service:'Interior remodeling',message:'Please help remodel our kitchen.',website:honeypot?'spam':''};
  const fields=Object.fromEntries(Object.entries(values).map(([k,v])=>[k,make(v)]));
  fields.service.options=['Roofing & leak repairs','Gutters & exterior repairs','Interior remodeling','Commercial repairs','Something else'].map(value=>({value}));
  const button=make(''),status=make(''),note=make('');let submit;
  const form={elements:fields,children:[...Object.values(fields),button,status],classList:{add(){}},querySelector:s=>s==='.form-note'?note:button,setAttribute(){},removeAttribute(){},addEventListener:(type,fn)=>{if(type==='submit')submit=fn;}};
  form.closest = selector => embedded && selector==='[data-offer]' ? {dataset:{offer}} : null;
  const nodes={};const document={
    querySelectorAll:()=>[],querySelector:s=>s==='#contact-form'?form:s==='#form-status'?status:(nodes[s]??=make('')),
    getElementById:id=>id==='contact-form'?form:(nodes[id]??=make('')),createElement:()=>make(''),head:{append(){}},addEventListener(){}
  };
  const events=[],calls=[];
  const window={VitoPromotions:config,fbq:(...args)=>{if(blockedPixel)throw Error('blocked');events.push(args);}};
  const queryOffer = embedded ? (offer==='roofing' ? 'bathroom' : 'roofing') : offer;
  const context=vm.createContext({window,document,location:{search:'?offer='+queryOffer+'&utm_source=facebook&custom=one&custom=two'},URL,URLSearchParams,AbortController,Date,setTimeout:()=>1,clearTimeout(){},fetch:async(url,options)=>{
    assert(!events.some(e=>e[1]==='Lead'),'No Lead before API acceptance');
    assert.equal(button.disabled,true);calls.push({url,payload:JSON.parse(options.body)});
    if(fail)throw Error('network');return {ok,status:ok?200:500,json:async()=>result};
  }});
  for(const source of ['promotions/client.js','script.js'])vm.runInContext(fs.readFileSync(source,'utf8'),context);
  if (minimal) {
    for (const key of ['lastName','service','message']) fields[key].value=values[key]='';
  }
  assert(!events.some(e=>e[1]==='Lead'),'Page load or refresh must not send Lead');
  if(missingPixel) delete window.fbq;
  await Promise.all([submit({preventDefault(){}}),submit({preventDefault(){}})]);
  const accepted=ok && !fail && result.message==='Project request received' && !invalid && !honeypot;
  const expectedLeads=accepted && !blockedPixel && !missingPixel ? 1 : 0;
  const leads=events.filter(e=>e[1]==='Lead');
  assert.equal(leads.length,expectedLeads);
  if(expectedLeads) assert.equal(JSON.stringify(leads[0]),JSON.stringify(['track','Lead',Object.hasOwn(config.offers,offer)?{offer_name:offer}:{}]),'Only approved offer identifiers go to Meta; no customer data');
  assert.equal(fields.message.value,values.message);
  if(invalid || honeypot){assert.equal(calls.length,0);return;}
  assert.equal(calls.length,1);
  assert.equal(calls[0].url,config.apiUrl);
  const payload=calls[0].payload;
  assert.deepEqual(Object.keys(payload).sort(),['email','firstName','lastName','phone','project']);
  assert.equal(payload.firstName,'Jane');assert.equal(payload.lastName,minimal?'left empty':'Doe');
  if (minimal) assert(payload.project.startsWith('Service: left empty\n\nleft empty\n\nEstimate request context'));
  for(const text of ['Service:',values.message,'utm_source','facebook','custom','one','two','Submitted at'])assert(payload.project.includes(text),text);
  if(Object.hasOwn(config.offers,offer))assert(payload.project.includes('Offer: "'+offer+'"'));
  else {assert(payload.project.includes('Offer: "Not specified"'));assert(!payload.project.includes(offer));}
  assert.equal(Boolean(button.disabled),accepted);
  if(accepted){assert.equal(status.textContent,'Email received, Thank you!');assert(status.focused);await submit({preventDefault(){}});assert.equal(calls.length,1);}
  else assert(!status.textContent.includes('Email received'));
  assert.equal(events.filter(e=>e[1]==='Lead').length,expectedLeads,'Repeated submits cannot send duplicate Lead');
  if(accepted) {window.VitoEstimateContext.onEmailAccepted();assert.equal(events.filter(e=>e[1]==='Lead').length,expectedLeads,'Conversion callback is idempotent');}
}
(async()=>{
  for(const offer of Object.keys(config.offers)) {
    const html=fs.readFileSync('dist'+config.offers[offer].path+'/index.html','utf8');
    assert.equal(getForm(html),getForm(home));
    await run({offer});
    await run({offer,embedded:true});
    await run({offer,embedded:true,minimal:true});
  }
  await run({minimal:true});
  await run({offer:'__proto__'});await run({invalid:true});await run({honeypot:true});
  await run({ok:false});await run({fail:true});await run({result:{message:'unexpected'}});await run({blockedPixel:true});await run({missingPixel:true});
  console.log('Exact homepage form, email payloads, attribution, validation, duplicate protection and acceptance-only Lead tracking passed. No live emails sent.');
})().catch(error=>{console.error(error);process.exitCode=1;});
