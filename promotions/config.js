(function (root) {
  const deadline = 'January 31, 2027';
  const offerImages = {
    spring: {src:'/images/interior/interior1.avif',mobileSrc:'/images/offers/spring-mobile.avif',alt:'Interior remodeling imagery from the Vito website',width:1138,height:862},
    basement: {src:'/images/offers/basement-desktop.webp',mobileSrc:'/images/offers/basement-mobile.webp',alt:'Finished basement with a sectional sofa, built-in cabinets and recessed lighting'},
    bathroom: {src:'/images/offers/bathroom-desktop.webp',mobileSrc:'/images/offers/bathroom-mobile.webp',alt:'Bathroom before and after remodeling, with a beige tub surround and wood vanity on the left and white subway tile and a dark vanity on the right.',width:1774,height:887,comparison:true},
    roofing: {src:'/images/offers/roofing-desktop.webp',mobileSrc:'/images/offers/roofing-mobile.webp',alt:'The same roof before and after repair, with missing shingles on the left and the repaired area on the right.',width:1774,height:887,comparison:true},
    chimney: {src:'/images/offers/chimney-desktop.webp',mobileSrc:'/images/offers/chimney-mobile.webp',alt:'Brick chimney before and after repair, with a cracked crown and damaged bricks on the left and a new crown and repaired brickwork on the right.',width:1774,height:887,comparison:true}
  };
  const roofingDiscounts = [
    {amount:1500, work:'a roof replacement'},
    {amount:500, work:'a roof repair'}
  ];
  const roofingSavings = roofingDiscounts.map(({amount,work}) => '$'+amount.toLocaleString('en-US')+' off '+work).join(' or ');
  const rows = [
    ['basement','basement','Basement Renovation',2000,'Turn Your Unused Basement Into Space You’ll Actually Use','Pittsburgh-area homeowners can save $2,000 on a qualifying complete basement renovation',['Create a comfortable family room.','Make space for a home office, gym, or hobbies.','Add usable living space without moving.'],'Is your basement unfinished, partially finished, or already finished?',[]],
    ['bathroom','bathroom','Bathroom Remodeling',1000,'Turn Your Outdated Bathroom Into a Space You Enjoy Every Day','Save $1,000 on a qualifying complete bathroom remodel',['Update worn or outdated finishes.','Improve storage and everyday functionality.','Create a bathroom that fits your style.'],'Are you planning a complete remodel or a partial update?',['Bathroom remodels']],
    ['roofing','roofing','Roofing',roofingDiscounts[0].amount,'Does Your Roof Need a Repair or Replacement?','Get '+roofingSavings,['Repair damaged areas or replace an aging roof.','Discuss materials that suit your home.','Refresh your home’s exterior appearance.'],'Are you considering a full replacement, a repair, or are you unsure?',['Roof replacements','Roof repairs','Flat roofs','Clay tile installation']],
    ['chimney','chimney','Chimney Repair',500,'Give Your Chimney the Repairs It Needs','Save $500 on qualifying chimney repair',['Address deteriorating mortar joints.','Discuss damaged brick or masonry.','Restore the appearance of your chimney.'],'What chimney concerns have you noticed?',['Chimney repairs','Chimney capping']],
    ['spring','spring-remodel','Spring 2027 Remodeling',1000,'Plan Your Spring 2027 Remodel With a $1,000 Project Credit','Discuss your Spring 2027 remodeling project now and receive a $1,000 credit toward qualifying work',['Start planning before spring.','Discuss your project’s scope, materials, and budget.','Apply a $1,000 credit toward qualifying work.'],'What type of remodeling project are you planning?',['Kitchen remodels','Bathroom remodels','Painting']]
  ];
  const offers = Object.fromEntries(rows.map(([id,slug,projectType,amount,headline,description,benefits,question,elements]) => [id, {
    id, path: '/offers/'+slug, projectType, amount, deadline, headline, description, benefits, question, elements,
    discounts: id === 'roofing' ? roofingDiscounts : undefined,
    savings: id === 'roofing' ? roofingSavings : id === 'spring' ? '$1,000 project credit' : 'Save $'+amount.toLocaleString('en-US'),
    formHeading: 'Request an Estimate for Your '+(id === 'spring' ? 'Spring 2027 Remodel' : projectType+' Project'),
    formDescription: description+'. Request an estimate by '+deadline+'.',
    // TODO: Approve eligible scope, minimums, exclusions, combinations, discount application and deadline action.
    terms: [], termsApproved: false,
    // Owner-supplied offer images. Company-policy FAQ answers still need approval.
    images: offerImages[id] ? [{width:1448,height:1086,...offerImages[id]}] : [],
    faqs: [['When should I request an estimate?', 'Request an estimate by '+deadline+'. Offer eligibility and scheduling are subject to confirmation.'],['What details can I share about my '+projectType.toLowerCase()+' project?', 'Describe your project, its ZIP code, and your preferred timeline. '+question], ...(id === 'spring' ? [['Does requesting an estimate secure a credit or start date?', 'Submitting an estimate request does not automatically secure the credit or a project date.']] : [])]
  }]));
  const config = {
    offers, deadline,
    // Email-only mode uses the same API contract as the homepage contact form.
    // Meta Lead records confirmed email API acceptance; storage is deferred.
    submissionMode: 'email',
    apiUrl: 'https://sxe7pylr44.execute-api.us-east-2.amazonaws.com/default/sendProjectEmail',
    privacyUrl: '', pixelId: '1688319202995541'
  };
  if (typeof module !== 'undefined') module.exports = config;
  else root.VitoPromotions = config;
})(typeof window !== 'undefined' ? window : globalThis);
