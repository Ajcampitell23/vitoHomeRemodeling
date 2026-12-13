(function (root) {
  const deadline = 'January 31, 2027';
  const offerImages = {
    basement: {src:'/images/miscellaneous/basmentOffer.png',alt:'Finished basement with a sectional sofa, built-in cabinets and recessed lighting'},
    bathroom: {src:'/images/miscellaneous/bathroomOffer.png',alt:'Bathroom with a blue vanity, marble tile and a glass shower'},
    roofing: {src:'/images/miscellaneous/roofOffer.png',alt:'House with a dark shingle roof and white trim'},
    chimney: {src:'/images/miscellaneous/chimneyOffer.png',alt:'Red brick chimney with a concrete crown, metal cap and roof flashing',position:'center top'}
  };
  const rows = [
    ['basement','basement','Basement Renovation',2000,'Turn Your Unused Basement Into Space You’ll Actually Use','Pittsburgh-area homeowners can save $2,000 on a qualifying complete basement renovation','See If My Basement Project Qualifies',['Create a comfortable family room.','Make space for a home office, gym, or hobbies.','Add usable living space without moving.'],'Is your basement unfinished, partially finished, or already finished?',[]],
    ['bathroom','bathroom','Bathroom Remodeling',1000,'Turn Your Outdated Bathroom Into a Space You Enjoy Every Day','Save $1,000 on a qualifying complete bathroom remodel','See If My Bathroom Project Qualifies',['Update worn or outdated finishes.','Improve storage and everyday functionality.','Create a bathroom that fits your style.'],'Are you planning a complete remodel or a partial update?',['Bathroom remodels']],
    ['roofing','roofing','Roof Replacement',1500,'Planning a Roof Replacement? Save $1,500','Save $1,500 on a qualifying complete roof replacement','See If My Roof Replacement Qualifies',['Replace aging or damaged roofing.','Discuss materials that suit your home.','Refresh your home’s exterior appearance.'],'Are you considering a full replacement, a repair, or are you unsure?',['Roof replacements','Flat roofs','Clay tile installation']],
    ['chimney','chimney','Chimney Repair',500,'Give Your Chimney the Repairs It Needs','Save $500 on qualifying chimney repair','See If My Chimney Project Qualifies',['Address deteriorating mortar joints.','Discuss damaged brick or masonry.','Restore the appearance of your chimney.'],'What chimney concerns have you noticed?',['Chimney repairs','Chimney capping']],
    ['spring','spring-remodel','Spring 2027 Remodeling',1000,'Plan Your Spring 2027 Remodel With a $1,000 Project Credit','Discuss your Spring 2027 remodeling project now and receive a $1,000 credit toward qualifying work','See If My Spring Project Qualifies',['Start planning before spring.','Discuss your project’s scope, materials, and budget.','Apply a $1,000 credit toward qualifying work.'],'What type of remodeling project are you planning?',['Kitchen remodels','Bathroom remodels','Painting']]
  ];
  const offers = Object.fromEntries(rows.map(([id,slug,projectType,amount,headline,description,cta,benefits,question,elements]) => [id, {
    id, path: '/offers/'+slug, projectType, amount, deadline, headline, description, cta, benefits, question, elements,
    savings: id === 'spring' ? '$1,000 project credit' : 'Save $'+amount.toLocaleString('en-US'),
    formHeading: 'Request an Estimate for Your '+(id === 'spring' ? 'Spring 2027 Remodel' : projectType+' Project'),
    formDescription: description+'. Request an estimate by '+deadline+'.',
    // TODO: Approve eligible scope, minimums, exclusions, combinations, discount application and deadline action.
    terms: [], termsApproved: false,
    // Owner-supplied offer images. Company-policy FAQ answers still need approval.
    images: offerImages[id] ? [{...offerImages[id],width:1448,height:1086}] : [],
    faqs: [['When should I request an estimate?', 'Request an estimate by '+deadline+'. Offer eligibility and scheduling are subject to confirmation.'],['What details can I share about my '+projectType.toLowerCase()+' project?', 'Describe your project, its ZIP code, and your preferred timeline. '+question], ...(id === 'spring' ? [['Does requesting an estimate secure a credit or start date?', 'Submitting an estimate request does not automatically secure the credit or a project date.']] : [])]
  }]));
  const config = {
    offers, deadline,
    // Email-only mode uses the same API contract as the homepage contact form.
    // No storage confirmation or Meta Lead event is inferred from an email response.
    submissionMode: 'email',
    apiUrl: 'https://sxe7pylr44.execute-api.us-east-2.amazonaws.com/default/sendProjectEmail',
    privacyUrl: '', pixelId: '1688319202995541'
  };
  if (typeof module !== 'undefined') module.exports = config;
  else root.VitoPromotions = config;
})(typeof window !== 'undefined' ? window : globalThis);
