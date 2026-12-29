(() => {
  'use strict';
  const config = window.VitoPromotions;
  const validOffer = id => Object.prototype.hasOwnProperty.call(config.offers,id);
  const incoming = new URLSearchParams(location.search);
  document.querySelectorAll('.offer-cta').forEach(link => {
    const target = new URL(link.href);
    const id = target.searchParams.get('offer');
    target.search = incoming.toString();
    target.searchParams.set('offer',id);
    link.href = target.pathname + target.search;
  });
  // No existing consent manager or Meta integration is present in this repository.
  // If one is added, route BOTH this loader and the noscript fallback through consent.
  try {
    if (!window.__vitoPromoPixel) {
      window.__vitoPromoPixel = true;
      if (!window.fbq) {
        const n = window.fbq = function(){ n.callMethod ? n.callMethod.apply(n,arguments) : n.queue.push(arguments); };
        if (!window._fbq) window._fbq=n;
        n.push=n; n.loaded=true; n.version='2.0'; n.queue=[];
        const script=document.createElement('script'); script.async=true;
        script.src='https://connect.facebook.net/en_US/fbevents.js'; document.head.append(script);
      }
      window.fbq('init',config.pixelId);
      window.fbq('track','PageView');
    }
  } catch { /* Tracking must never interrupt an inquiry. */ }
  const form = document.getElementById('contact-form');
  if (!form) return;
  // An embedded form belongs to its page, even if a different offer is in the URL.
  const campaign = form.closest('[data-offer]');
  const id = campaign ? campaign.dataset.offer : incoming.get('offer');
  const offer=validOffer(id) ? config.offers[id] : null;
  let leadTracked=false;
  // The shared homepage handler sends the email. This context adds attribution
  // without adding any visible fields or a second submission listener.
  window.VitoEstimateContext={
    offer:offer ? {id:offer.id,projectType:offer.projectType,savings:offer.savings} : null,
    attribution:Array.from(incoming.entries()).filter(([key])=>key!=='offer'),
    onEmailAccepted() {
      if(leadTracked) return;
      leadTracked=true;
      if(typeof window.fbq==='function') {
        window.fbq('track','Lead',offer ? {offer_name:offer.id} : {});
      }
    }
  };
  if(offer) {
    const services={basement:'Interior remodeling',bathroom:'Interior remodeling',roofing:'Roofing & leak repairs',chimney:'Gutters & exterior repairs',spring:'Interior remodeling'};
    form.elements.service.value=services[offer.id];
    if (campaign) return;
    document.getElementById('estimate-heading').textContent=offer.formHeading;
    document.getElementById('estimate-copy').textContent=offer.formDescription;
    for(const text of offer.terms) {
      const p=document.createElement('p');p.textContent=text;
      document.getElementById('estimate-terms').append(p);
    }
  }
  // Email-only mode: Lead means confirmed API acceptance, not stored inquiry or inbox delivery.
})();
