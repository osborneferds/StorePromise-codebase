import type {
  ContentSource,
  Evidence,
  Finding,
  FindingCategory,
  ScanResult,
} from "./types.js";

interface ExtractedValue {
  category: FindingCategory;
  value: number;
  unit: string;
  excerpt: string;
  source: ContentSource;
}

interface PatternDefinition {
  category: FindingCategory;
  regex: RegExp;
  valueGroup: number;
  unitGroup?: number;
  currencyGroup?: number;
}

const MAX_SOURCE_CHARS = 100_000;

const PATTERNS: PatternDefinition[] = [
  {
    category: "shipping_threshold",
    regex: /(?:free\s+shipping\s+(?:on|for|over|above)|free\s+delivery\s+(?:on|for|over|above)|orders?\s+over)\s*(USD|US\$|\$|EUR|€|GBP|£|PHP|₱|AED)?\s*(\d+(?:\.\d{1,2})?)\s*(USD|EUR|GBP|PHP|AED)?/gi,
    valueGroup: 2,
    currencyGroup: 1,
  },
  {
    category: "delivery_window",
    regex: /(?:delivery|delivered|arrives?)\s+(?:within|in|takes?)\s*(\d+)\s*(business\s+days?|working\s+days?|calendar\s+days?|days?|weeks?)/gi,
    valueGroup: 1,
    unitGroup: 2,
  },
  {
    category: "return_window",
    regex: /(?:returns?(?:\s+(?:are\s+)?(?:accepted|allowed|possible))?|return\s+items?|items?\s+(?:can\s+be\s+)?returned|send\s+back)\s+(?:within|up\s+to)\s*(\d+)\s*(calendar\s+days?|business\s+days?|working\s+days?|days?|weeks?)/gi,
    valueGroup: 1,
    unitGroup: 2,
  },
  {
    category: "refund_window",
    regex: /refunds?\s+(?:are\s+)?(?:processed|issued|completed)\s+(?:within|in)\s*(\d+)\s*(business\s+days?|working\s+days?|calendar\s+days?|days?|weeks?)/gi,
    valueGroup: 1,
    unitGroup: 2,
  },
];

function compact(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function normalizeUnit(raw: string): string {
  const unit = raw.toLowerCase();
  if (/week/.test(unit)) return "weeks";
  if (/business|working/.test(unit)) return "business days";
  if (/day/.test(unit)) return "calendar days";
  return "unspecified";
}

function normalizeCurrency(raw: string | undefined): string {
  if (!raw) return "unspecified currency";
  const value = raw.toUpperCase();
  if (value === "$" || value === "US$" || value === "USD") return "USD";
  if (value === "€" || value === "EUR") return "EUR";
  if (value === "£" || value === "GBP") return "GBP";
  if (value === "₱" || value === "PHP") return "PHP";
  if (value === "AED") return "AED";
  return value;
}

function extractValues(source: ContentSource): ExtractedValue[] {
  const text = compact(source.text.slice(0, MAX_SOURCE_CHARS));
  const extracted: ExtractedValue[] = [];

  for (const pattern of PATTERNS) {
    for (const match of text.matchAll(pattern.regex)) {
      const rawValue = Number(match[pattern.valueGroup]);
      if (!Number.isFinite(rawValue) || rawValue <= 0 || rawValue > 100_000) continue;

      const unit = pattern.category === "shipping_threshold"
        ? normalizeCurrency((pattern.currencyGroup ? match[pattern.currencyGroup] : undefined) || match[3])
        : normalizeUnit(pattern.unitGroup ? match[pattern.unitGroup] ?? "" : "");

      const start = Math.max(0, (match.index ?? 0) - 55);
      const end = Math.min(text.length, (match.index ?? 0) + match[0].length + 55);

      extracted.push({
        category: pattern.category,
        value: rawValue,
        unit,
        excerpt: text.slice(start, end),
        source,
      });
    }
  }
  return extracted;
}

function canonicalValue(item: ExtractedValue): string {
  if (item.category === "shipping_threshold") {
    return `${item.value.toFixed(2)}:${item.unit}`;
  }
  const days = item.unit === "weeks" ? item.value * 7 : item.value;
  return `${days}:${item.unit}`;
}

function makeEvidence(item: ExtractedValue): Evidence {
  return {
    sourceId: item.source.id,
    sourceTitle: item.source.title,
    sourceUrl: item.source.url,
    excerpt: item.excerpt,
    normalizedValue: `${item.value} ${item.unit}`,
  };
}

function findingId(category: FindingCategory, evidence: Evidence[]): string {
  const ids = evidence.map((item) => item.sourceId).sort().join("|");
  return `${category}:${ids}`;
}

function summaryFor(category: FindingCategory, items: ExtractedValue[]): string {
  const labels: Record<FindingCategory, string> = {
    shipping_threshold: "Free-shipping thresholds differ",
    delivery_window: "Delivery estimates differ",
    return_window: "Return windows differ",
    refund_window: "Refund processing times differ",
  };
  const values = items.map((item) => `${item.value} ${item.unit}`);
  return `${labels[category]} across store content: ${values.join(" vs ")}.`;
}

export function scanSources(sources: ContentSource[]): ScanResult {
  const groups = new Map<FindingCategory, ExtractedValue[]>();

  for (const source of sources) {
    for (const item of extractValues(source)) {
      const group = groups.get(item.category) ?? [];
      group.push(item);
      groups.set(item.category, group);
    }
  }

  const findings: Finding[] = [];
  for (const [category, items] of groups) {
    // Keep every distinct value per source. A single source may legitimately
    // describe different products or regions, so do not silently collapse it.
    const unique = new Map<string, ExtractedValue>();
    for (const item of items) {
      unique.set(`${item.source.id}:${canonicalValue(item)}`, item);
    }
    const distinct = [...unique.values()];
    const distinctValues = new Set(distinct.map(canonicalValue));
    const distinctSources = new Set(distinct.map((item) => item.source.id));

    // Require at least two sources and at least two values before flagging.
    if (distinctSources.size < 2 || distinctValues.size < 2) continue;

    const evidence = distinct.map(makeEvidence);
    findings.push({
      id: findingId(category, evidence),
      category,
      severity: "conflict",
      summary: summaryFor(category, distinct),
      evidence,
      confidence: distinctSources.size === 2 ? "high" : "medium",
    });
  }

  return { scannedSources: sources.length, findings };
}
