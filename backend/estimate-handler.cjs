'use strict';
// Deployment adapter must provide atomic durable storage; see PROMOTIONS.md.
const {offers} = require('../promotions/config.js');
function validate(body) {
  if(!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('Invalid request');
  const text=(key,max,required=false)=>{
    const value=body[key] === undefined ? '' : body[key];
    if(typeof value!=='string' || value.length>max || (required && !value.trim()) || /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(value)) throw new Error('Invalid '+key);
    return value.trim();
  };
  const offer=text('offer',20,true);
  if(!Object.hasOwn(offers,offer)) throw new Error('Invalid offer');
  const requestId=text('requestId',36,true);
  if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(requestId)) throw new Error('Invalid request ID');
  const name=text('name',160,true),phone=text('phone',25,true),email=text('email',254,true),zip=text('zip',10,true);
  if(!/\p{L}/u.test(name) || /[<>\r\n]/.test(name)) throw new Error('Invalid name');
  if(!/^[+\d\s().-]+$/.test(phone) || phone.replace(/\D/g,'').length<10 || phone.replace(/\D/g,'').length>15) throw new Error('Invalid phone');
  if(!/^[^\s<>@]+@[^\s<>@]+\.[a-z]{2,63}$/i.test(email)) throw new Error('Invalid email');
  if(!/^\d{5}(-\d{4})?$/.test(zip)) throw new Error('Invalid ZIP');
  const attribution=body.attribution ?? [];
  if(!Array.isArray(attribution) || attribution.length>100 || attribution.some(pair=>!Array.isArray(pair) || pair.length!==2 || pair.some(v=>typeof v!=='string' || v.length>2048))) throw new Error('Invalid attribution');
  return {requestId,offer,name,phone,email,zip,projectType:offers[offer].projectType,question:offers[offer].question,answer:text('answer',1000),timeline:text('timeline',200),budget:text('budget',100),description:text('description',2000),attribution};
}
// saveOnce(record) must atomically persist both inquiry and notification outbox,
// reject a reused requestId with a different payload, and return only after commit.
exports.createHandler = ({saveOnce,allowedOrigin}) => async event => {
  const headers={'Content-Type':'application/json','Access-Control-Allow-Origin':allowedOrigin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Vary':'Origin'};
  const response=(statusCode,body)=>({statusCode,headers,body:JSON.stringify(body)});
  const method=event.requestContext?.http?.method || event.httpMethod;
  if(method==='OPTIONS') return response(204,{});
  if(method!=='POST') return response(405,{message:'Method not allowed'});
  let record;
  try {
    const raw=event.isBase64Encoded ? Buffer.from(event.body || '', 'base64').toString('utf8') : event.body || '';
    if(Buffer.byteLength(raw)>32768) return response(413,{message:'Request too large'});
    record=validate(JSON.parse(raw));
  } catch {return response(400,{message:'Please check your details.'});}
  try {
    await saveOnce({...record,submittedAt:new Date().toISOString()});
    return response(200,{accepted:true,saved:true,requestId:record.requestId,offer:record.offer});
  } catch {return response(503,{message:'Unable to confirm storage. Retry with the same requestId.'});}
};
exports.validate=validate;
