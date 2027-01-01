# Deterministic policy scanner

The scanner is an early v1 rules engine. It extracts selected numeric claims from text and compares claims across different content sources.

## Current categories

- Free-shipping thresholds
- Delivery windows
- Return windows
- Refund processing windows

## Important limitations

- It is a phrase-pattern scanner, not a natural-language understanding system.
- It does not yet infer store currency, locale, market, product eligibility, shipping zones, or conditional policy exceptions.
- It may miss paraphrases and can produce false positives when two statements apply to different products, markets, or customer segments.
- A numeric match is evidence for merchant review, not proof that the store policy is wrong.
- Source extraction, HTML sanitization, Shopify pagination, persistence, merchant review states, and UI are not implemented here yet.

## Release requirement

Do not present a finding as a confirmed policy error. Display both source excerpts and clearly label the result as a potential inconsistency. A merchant must decide whether the difference is intentional.
