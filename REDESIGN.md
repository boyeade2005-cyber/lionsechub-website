# LionSec Hub — Global Enterprise V2

## Implementation sequence
- Preserve existing nine service divisions, course catalogue, brand assets and legal pages.
- Refactor homepage into a concise corporate gateway with dedicated page navigation.
- Introduce shared visual components and progressive-enhancement 3D graphics.
- Split Academy catalogue, admissions and payment plans into dedicated routes.
- Centralize NGN tuition and regional pricing. France multiplier: 1.30; other markets default to 1.00 pending approved policy.
- Use country selection independently of currency; disclose regional adjustment, rate timestamp and estimated conversions. Validate billing country and final amount server-side before payment.
- Keep security headers restrictive; use same-origin pricing endpoint, no client secrets.
- Respect reduced motion, pause offscreen animations, provide static fallback and keyboard-accessible navigation.
- Review student document permissions, corporate claims, metadata, redirects and accessibility before production merge.

## Release gates
Test mobile and desktop, reduced motion, navigation, currency and installment calculations, forms, CSP and Vercel preview. Do not merge to main until reviewed.
