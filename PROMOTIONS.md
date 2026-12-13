# Winter promotion implementation and launch handoff

## Winter offers dropdown: hidden pending owner approval

The dropdown has been removed from the homepage until the owner approves the promotional pages. Generated offer and estimate headers reuse the homepage header, so rebuilding also removes the dropdown there. Exact offer URLs continue to work; noindex remains enabled.

To restore it, insert the following markup in `index.html` inside `#navigation`, immediately after the FAQs link and before the Get a free estimate button, then run `node build.cjs`:

```html
<details class="offers-dropdown"><summary>Winter offers</summary><div class="offers-dropdown-links"><a href="/offers/basement">Basement renovation</a><a href="/offers/bathroom">Bathroom remodeling</a><a href="/offers/roofing">Roof replacement</a><a href="/offers/chimney">Chimney repair</a><a href="/offers/spring-remodel">Spring remodeling credit</a><a href="/request-estimate">Request an estimate</a></div></details>
```

The supporting code is intentionally retained:

- `styles.css`: `.offers-dropdown`, `.offers-dropdown-links`, and the `offers-expand` animation. No arrow; a 300 ms downward reveal/fade; reduced-motion support; dropdown becomes inline within the mobile menu.
- `script.js`: mouse hover opens it; leaving waits 150 ms before closing unless focus is inside; Escape and outside click close it. Native details keeps click, touch and keyboard support.
- The six links cover all five offers and the shared estimate page. No extra library is needed.

Do not restore the dropdown automatically; wait for the user's instruction after owner approval. CSS and JavaScript do nothing when the markup is absent.

## Current email-only mode (December 12, 2026)

At the owner's request, inquiry storage is deferred. The estimate form now uses the homepage email API at `https://sxe7pylr44.execute-api.us-east-2.amazonaws.com/default/sendProjectEmail`. `promotions/config.js` selects `submissionMode: 'email'`. No AWS resources were created or changed.

The form uses the existing five-field contract (`firstName`, `lastName`, `email`, `phone`, `project`). The form is copied verbatim from the homepage: first name, last name, phone, email, service and project message. Its shared handler includes the selected service and message, plus valid incoming offer context, advertising query pairs and a timestamp labeled as browser time. ZIP, budget, timeline and offer-specific questions are no longer collected, as requested. The API must respond with HTTP success and `{ "message": "Project request received" }` before confirmation appears. This confirms API acceptance, not inbox delivery or durable inquiry storage. The external Lambda source is not in this repository; backend offer allowlist validation cannot be verified in the existing email endpoint. The frontend validates the offer before including it in the email.

Meta PageView remains active. At the user request, confirmed email API acceptance now triggers one Meta Lead on the estimate page. This does not claim database storage or inbox delivery. The earlier backend validation scaffold remains deferred. The frontend uses the shared homepage email handler and does not support saved-inquiry mode. The endpoint is configured in script.js; promotions/config.js retains the matching endpoint as reference.

The form now uses the exact homepage HTML, shared styles and submission handler, including the light form panel, identical labels/placeholders, Submit button and confirmation behavior. The surrounding estimate page remains charcoal. Header and footer reuse the homepage components.

`node verify-estimate-email.cjs` tests all offers, notification contents, attribution, duplicate prevention, invalid input, network/API errors and blocked tracking using mocks. No live email was sent. A live browser acceptance/email delivery check is still needed on an allowed origin (CORS must permit the preview or website origin).

The storage instructions below are a future integration plan, not a current launch requirement. Photo upload, content approval and privacy-policy requirements remain as documented.

## Files and architecture

New files: `promotions/config.js`, `promotions/generate.cjs`, `promotions/client.js`, `promotions/offers.css`, `backend/estimate-handler.cjs`, `verify-promotions.cjs`, `PROMOTIONS.md`.
Modified existing file: `build.cjs` (calls the shared page generator after packaging the existing site).
Generated pages live in ignored `dist/`; edit source and rebuild with `node build.cjs`.

One build-time HTML template creates five service pages. One configuration stores offer content, amounts, deadlines, questions, approved service elements, image slots and terms. The estimate page uses the same configuration. Static HTML provides landing-page content without JavaScript; the form requires JavaScript. No framework or dependencies were added. Existing public pages, styles, scripts and contact endpoint are unchanged.

## Exact URLs

- https://www.vitohomeremodeling.com/offers/basement
- https://www.vitohomeremodeling.com/offers/bathroom
- https://www.vitohomeremodeling.com/offers/roofing
- https://www.vitohomeremodeling.com/offers/chimney
- https://www.vitohomeremodeling.com/offers/spring-remodel
- https://www.vitohomeremodeling.com/request-estimate

These are intended production URLs, not deployed changes. The homepage dropdown is temporarily removed pending owner approval. No sitemap entries are added. All six pages carry `noindex, nofollow`. These routes remain reachable by their exact URLs; they do not require authentication. Each landing page links only to its own estimate offer, never to another promotion. Incoming query pairs are preserved, including duplicate values, with `offer` replaced by the correct identifier.

## Hosting

The existing Amplify build generates `offers/<slug>/index.html` and `request-estimate/index.html`. Before launch, configure exact HTTP 200 rewrites in Amplify Hosting's existing redirect rules, ahead of any catch-all:

| Source | Target | Status |
|---|---|---|
| /offers/basement | /offers/basement/index.html | 200 |
| /offers/bathroom | /offers/bathroom/index.html | 200 |
| /offers/roofing | /offers/roofing/index.html | 200 |
| /offers/chimney | /offers/chimney/index.html | 200 |
| /offers/spring-remodel | /offers/spring-remodel/index.html | 200 |
| /request-estimate | /request-estimate/index.html | 200 |

Retain existing rules. Do not rewrite these routes to the homepage. Verify direct visits, trailing slash behavior, query preservation, and refresh on a preview deployment. No hosting resources were changed here.

## Future saved-inquiry backend integration (deferred)

Only the existing contact API URL and its email-oriented response are present in this repository. Its Lambda source, IAM and storage are not available. Do not point the estimate form at that endpoint unchanged: its response does not confirm durable storage.

`backend/estimate-handler.cjs` supplies a separate Lambda-compatible handler factory and server-side validation. Deploy it with `promotions/config.js` at the same relative path. Connect a new POST route such as `/estimate-requests` on the existing API Gateway, preserving the original contact route. Set `promotions/config.js`'s `apiUrl` to the resulting full HTTPS URL.

The Lambda deployment entry must export `createHandler({saveOnce, allowedOrigin})`. Set `allowedOrigin` to the exact website origin, with separate configuration for a preview origin. `saveOnce` is an infrastructure adapter needed only for the deferred saved-inquiry mode; it is not implemented or deployed in this repository. It must:

1. Persist the complete validated record in a private encrypted DynamoDB table keyed by `requestId`, with `submittedAt` from the server. Do not use customer content as a key or log request bodies.
2. Atomically create a notification outbox entry in the same transaction. Use conditional creation to prevent duplicates. On a repeated ID, compare normalized customer payloads excluding `submittedAt`; return the original acceptance only for an identical payload. Reject changed payloads using the same ID. Use a strongly consistent read when resolving a duplicate.
3. Return only after the transaction commits; throw on storage errors. An SES send alone is not persistence.
4. Have a retryable outbox processor send a plain-text SES notification containing every saved field: name, phone, email, ZIP, offer, project type, timeline, budget, description, question, answer, all attribution pairs and server timestamp. Mark delivery state, monitor failures and configure a dead-letter queue. Use verified sender and recipient configuration from the existing SES setup. Never interpolate customer text into HTML or mail headers.

Grant the estimate Lambda only the required table reads and transactional writes; give SES permission only to the notification worker. Configure exact-origin CORS for POST/OPTIONS and Content-Type, endpoint throttling, and log retention. Storage retention/deletion policy and appropriate abuse protection require owner decisions. Do not expose any AWS credentials to the browser.

Success contract: HTTP 200 JSON `{ "accepted": true, "saved": true, "requestId": "<same UUID>", "offer": "<validated identifier>" }`. Validation returns 400; storage failure returns 503. This is a future contract: the current email frontend does not use it. Restoring storage would require a corresponding frontend integration and a request UUID reused across retries for unchanged input. Input is retained on failure; simultaneous submissions and repeated submits after success are prevented. A refresh creates a fresh form and fires no Lead.

## Photos and uploads

The repository README explicitly says existing photos are not verified portfolio projects. No service photo is therefore presented as a completed Vito project. The current hero uses branded typography until approved photos are supplied in each offer's `images` array (`src`, `alt`, optional `caption`). The first image is the hero; subsequent images are gallery images. Use real basement, bathroom, roof and chimney photos and an eligible spring project. Before/after relationships must be confirmed. Clearly caption inspiration images if used. Existing live Google reviews are reused with their existing attribution and failure handling.

Photo upload controls are intentionally absent until secure storage exists. Required implementation: a private S3 bucket with Block Public Access and encryption, short-lived restricted presigned uploads tied to a request ID, random server-owned object keys, explicit JPEG/PNG/WebP allowlist and size cap (suggested 10 MB), server-side signature/type/size verification, quarantine scanning and lifecycle cleanup of abandoned uploads. Save only validated object references in inquiries, email staff authenticated references, and never send photos to Meta. Add the upload control only after this integration is tested; optional uploads are currently unavailable.

## Meta tracking

No existing Meta Pixel or consent manager was found. The promotion-only client initializes pixel `1688319202995541` once per document and sends one PageView. The shared HTML has the requested noscript fallback. This is a multipage site, so no virtual navigation events are needed. A single Lead is sent only after an HTTP success response containing `message: "Project request received"`. Valid offer URLs attach only `offer_name` (basement, bathroom, roofing, chimney or spring). Requests without a valid offer send a generic Lead without offer parameters. Customer details never enter the event. A callback guard and the shared form submission guard prevent duplicate events. Page loads, refreshes, invalid forms and failed responses do not send Lead; tracking exceptions or blocked scripts do not interrupt submissions. CTA clicks and failures send no Lead. If a global pixel or consent manager is added, consolidate initialization and route both JavaScript and the noscript fallback through its controls before launch.

## Approval and remaining launch requirements

Do not deploy automatically. All `termsApproved` flags remain false for review; this flag records approval status and is not an access gate. Approve and populate `terms` for each offer before deployment: eligible project scope, minimum values, exclusions, combinations, deadline action, application of discounts, and how spring credit is earned/applied. Terms are rendered near the offer and form.

Confirm basement service scope, chimney repointing/rebuilding and company-policy FAQ answers. Repointing/rebuilding are excluded from advertised services pending confirmation. Roof inspection, tub-to-shower conversion, contractor registrations, guarantees and unverified credentials are omitted. Existing service listings support the limited project elements shown. FAQ answers are limited to supplied deadline and form guidance; requested company-policy answers remain a content task.

No existing privacy-policy URL was found. Set `privacyUrl` to an approved policy before launch; no broken or invented link is displayed. Policy must cover inquiry handling and Meta tracking. The page already states inquiry use. Supply verified contractor registration if applicable. Approve all imagery and final copy.

## Verification

Run `node build.cjs`, `node verify-promotions.cjs`, `node verify.cjs`, `node verify-submission.cjs`, and `node verify-reviews.cjs`. Promotion checks cover all generated routes, unlisted/noindex status, offer values, backend validation, durable-save failure handling and idempotency contract boundary. Existing tests exercise the unchanged site behavior. No live customer inquiries are sent.

Browser layout, actual Meta network delivery, real storage/SES delivery, secure uploads, and Amplify rewrite/refresh behavior require preview integration verification before launch. Automated source checks are not substitutes for those checks.

## Reference-inspired visual update
The five offer pages now use promotions/landing.cjs for a centered campaign layout with a deadline strip, slate-blue hero, overlapping image, savings panel, icon benefits, service chips, FAQs and closing CTA. Existing website photos are explicitly captioned as inspiration pending verification; replace them with approved service-specific images through each offer's images configuration. The estimate form and existing website pages remain unchanged.





