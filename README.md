# StorePromise

StorePromise is a Shopify embedded app that helps merchants detect contradictions in customer-facing store information.

## Product scope (v1)

- Scan published policy pages, FAQ content, product descriptions, and other explicitly selected customer-facing content.
- Detect conflicting shipping thresholds, delivery windows, return windows, and refund windows.
- Show both source locations and the exact evidence behind each finding.
- Let merchants mark findings as resolved, ignored, or still open.
- Never modify merchant content automatically.

## Architecture

The first release uses deterministic, explainable rules. AI inference is deliberately excluded from v1 so results are reproducible, costs remain predictable, and merchants can inspect why a conflict was detected.

Shopify integration will use Shopify's official React Router app template and Admin GraphQL API. The application will request only the scopes required for the content sources included in the release. Hosting will be finalized for Cloudflare compatibility after the Shopify authentication/session-storage requirements are validated.

## Repository status

This repository currently contains the product specification and the first independent scanner module. It is not yet a complete installable Shopify app. Shopify CLI scaffolding, OAuth/session persistence, GraphQL ingestion, embedded UI, billing, webhook handling, deployment, and App Store submission remain implementation milestones.

## Development

Requirements: Node.js 22 or 24 and npm.

```bash
npm install
npm test
```

## Commercial model under consideration

- Free: limited scans.
- Pro: USD 1.99/month, subject to Shopify App Store pricing and review requirements.

Pricing is a product decision, not a guarantee of approval or revenue.

## Security principles

- Never commit API secrets, access tokens, customer data, or production environment files.
- Request least-privilege Shopify scopes.
- Do not collect customer personal data for policy consistency checks.
- Validate and bound all fetched content.
- Make scan evidence visible to merchants.
- Do not perform automatic content edits or outbound actions.

## Current milestones

1. Product rules and deterministic scanner.
2. Official Shopify app scaffold and authentication.
3. Minimal-scope content ingestion and persistence.
4. Embedded dashboard and finding lifecycle.
5. Billing, privacy disclosures, and operational controls.
6. Dev-store testing, deployment, and App Store submission.
