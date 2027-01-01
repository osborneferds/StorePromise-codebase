# StorePromise engineering instructions

- Build StorePromise as a Shopify embedded public app using Shopify's currently recommended React Router app template.
- Use TypeScript and strict type checking.
- Prefer deterministic rules for v1. Do not add an LLM or third-party inference API.
- Every finding must include source references and evidence excerpts sufficient for a merchant to verify it.
- Never silently edit merchant content. No write scopes are permitted unless a later, separately approved feature requires them.
- Use least-privilege Shopify Admin API scopes. Do not request order, payment, customer, or checkout data for policy scanning.
- Keep secrets in environment variables or managed secrets. Never commit .env files or credentials.
- Treat store content as untrusted input; impose content-size limits and safe parsing.
- Add tests for every detection rule, including false-positive boundaries.
- Avoid claiming the app is complete, deployed, approved, or published until those states are independently verified.
- Before changing production infrastructure, billing, distribution, or live Shopify settings, explain the exact change and obtain explicit approval.
