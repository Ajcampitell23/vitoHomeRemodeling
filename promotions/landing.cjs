const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const presentation = {
  basement: {heading:'More room for the way you live', labels:['Family time','Work or hobbies','Space to grow'], closing:'Ready to explore your basement’s potential?', photo:'interior/interior2.avif'},
  bathroom: {heading:'A better start to every day', labels:['A fresh look','Everyday ease','Your own style'], closing:'Ready to reimagine your bathroom?', photo:'interior/interior3.avif'},
  roofing: {heading:'A fresh start for your roof', labels:['Renew your roof','Explore materials','Curb appeal'], closing:'Ready to discuss your roof repair or replacement?', photo:'roofing/roofing2.avif'},
  chimney: {heading:'Care for the details that matter', labels:['Mortar joints','Brick & masonry','A renewed look'], closing:'Ready to discuss your chimney project?', photo:'exterior/exterior_1.avif'},
  spring: {heading:'Give your spring plans a head start', labels:['Plan ahead','Shape your project','Project savings'], closing:'Ready to bring your spring plans to life?', photo:'interior/interior1.avif'}
};
const icons = [
  '<circle cx="24" cy="12" r="6"/><path d="M12 39v-7a12 12 0 0 1 24 0v7M8 18a5 5 0 1 0 0 10M3 39v-4a8 8 0 0 1 6-8M40 18a5 5 0 1 1 0 10M45 39v-4a8 8 0 0 0-6-8"/>',
  '<rect x="7" y="7" width="34" height="26" rx="2"/><path d="M3 39h42M19 33v6m10-6v6"/>',
  '<path d="m24 4 11 6v13l-11 6-11-6V10l11-6Zm-11 6 11 6 11-6M24 16v13M13 23 2 29v13l11 6 11-6V29m-22 0 11 6 11-6m-11 6v13M35 23l11 6v13l-11 6-11-6m0-13 11 6 11-6m-11 6v13"/>'
];
function offerHeading(o) {
  if (o.discounts) {
    const options = o.discounts.map(({amount, work}) =>
      `<span>$${amount.toLocaleString('en-US')} OFF <small>${esc(work)}</small></span>`);
    return `<h2 class="offer-options">${options.join(' <small>or</small> ')}</h2>`;
  }
  return `<h2>$${o.amount.toLocaleString('en-US')} ${o.id === 'spring' ? 'PROJECT CREDIT' : 'OFF'}</h2>`;
}
module.exports = function landing(o, cta, form) {
 const p=presentation[o.id];
 // Existing website imagery is illustrative until its project provenance is approved.
 const images=o.images.length ? o.images : [{src:'/images/'+p.photo,alt:o.id==='roofing' ? 'Roofing imagery from the Vito website' : o.id==='chimney' ? 'Exterior remodeling imagery from the Vito website' : 'Interior remodeling imagery from the Vito website'}];
 const photo=(im,i)=>`<figure class="campaign-photo">
   <picture>
     ${im.mobileSrc ? `<source media="(max-width:650px)" srcset="${esc(im.mobileSrc)}">` : ''}
     <img src="${esc(im.src)}" alt="${esc(im.alt)}" width="${im.width || 1000}" height="${im.height || 560}"${im.comparison ? ' class="comparison"' : ''}${im.position ? ` style="object-position:${esc(im.position)}"` : ''} ${i ? 'loading="lazy"' : 'fetchpriority="high"'}>
   </picture>
   ${im.caption ? `<figcaption>${esc(im.caption)}</figcaption>` : ''}
 </figure>`;
 return `<section class="campaign-hero">
  <div class="container">
    <h1>${esc(o.headline)}</h1>
    <section class="campaign-offer">
      <p class="eyebrow">WINTER ${esc(o.projectType)} OFFER</p>
      ${offerHeading(o)}
      ${o.terms.map(t=>`<p>${esc(t)}</p>`).join('')}
    </section>
    <div class="campaign-actions">
      ${cta(o)}
      <span>or</span>
      <a class="button" href="tel:+14128534627">Call Vito Now</a>
    </div>
    ${photo(images[0],0)}
  </div>
</section>
<section class="container campaign-benefits"><h2>${esc(p.heading)}</h2><div class="benefits">${o.benefits.map((b,i)=>`<article><svg viewBox="0 0 48 52" width="48" height="52" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true">${icons[i]}</svg><h3>${esc(p.labels[i])}</h3><p>${esc(b)}</p></article>`).join('')}</div></section>${images.length>1 ? `<section class="container campaign-gallery"><h2>Project inspiration</h2><div>${images.slice(1).map((im,i)=>photo(im,i+1)).join('')}</div></section>` : ''}<section class="container campaign-reviews"><h2>What our customers say</h2><section id="google-reviews" class="google-reviews" aria-label="Google reviews"><p id="reviews-status" role="status">Loading Google reviews...</p><div id="google-reviews-content" aria-busy="true"></div><button id="reviews-retry" class="button" hidden>Try again</button></section></section><section class="container campaign-faq"><h2>Your project questions, answered</h2>${o.faqs.map(([q,a])=>`<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>
<section class="campaign-final" data-offer="${esc(o.id)}" aria-labelledby="offer-form-title">
  <div class="container">
    <h2 id="offer-form-title">${esc(p.closing)}</h2>
    <p class="campaign-reminder">${esc(o.savings)} &middot; Request an estimate by ${o.deadline}.</p>
    ${form}
  </div>
</section>`;
};


