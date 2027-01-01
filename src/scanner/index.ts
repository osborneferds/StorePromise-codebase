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

const MAX_SOURCE_CHARS = 100_000;

function compact(value: string): string {
  return value.replace(/\s+/g, " ").trim();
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

function extractValues(source: ContentSource): ExtractedValue[] {
  const text = compact(source.text.slice(0, MAX_SOURCE_CHARS));
  const patterns: Array<{
    category: FindingCategory;
    regex: RegExp;
    unit: string;
  }> = [
    {
      category: "shipping_threshold",
      regex: /(?:free\s+shipping\s+(?:on|for|over|above|orders?\s+over)|orders?\s+over)\s*[$£€]?\s*(\d+(?:\.\d{1,2})?)/gi,
      unit: "currency units",
    },
    {
      category: "delivery_window",
      regex: /(?:delivery|delivered|arrives?)\s+(?:within|in|takes?)\s*(\d+)\s*(business\s+days?|working\s+days?|days?|weeks?)/gi,
      unit: "time",
    },
    {
      category: "return_window",
      regex: /(?:returns?|send\s+back)\s+(?:within|up\s+to)\s*(\d+)\s*(calendar\s+days?|business\s+days?|days?|weeks?)/gi,
      unit: "time",
    },
    {
      category: "refund_window",
      regex: /refunds?\s+(?:are\s+)?(?:processed|issued|completed)\s+(?:within|in)\s*(\d+)\s*(business\s+days?|working\s+days?|days?|weeks?)/gi,
      unit: "time",
    },
  ];

  const extracted: ExtractedValue[] = [];
  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern.regex)) {
      const raw = Number(match[1]);
      if (!Number.isFinite(raw) || raw <= 0 || raw > 3650) continue;
      const unitText = (match[2] ?? pattern.unit).toLowerCase();
      const unit = /week/.test(unitText)
        ? "weeks"
        : /business|working/.test(unitText)
          ? "business days"
          : /day/.test(unitText)
            ? "days"
            : pattern.unit;
      const start = Math.max(0, (match.index ?? 0) - 45);
      const end = Math.min(text.length, (match.index ?? 0) + match[0].length + 45);
      extracted.push({
        category: pattern.category,
        value: raw,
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
    return `${item.value.toFixed(2)}:${item.source.url.match(/[?]/) ? "query" : "amount"}`;
  }
  const days = item.unit === "weeks" ? item.value * 7 : item.value;
  return `${days}:${item.unit === "business days" ? "business" : "calendar"}`;
}

function findingId(category: FindingCategory, evidence: Evidence[]): string {
  const ids = evidence.map((item) => item.sourceId).sort().join("|");
  return `${category}:${ids}`;
}

export function scanSources(sources: ContentSource[]): ScanResult {
  const values = sources.flatMap(extractValues);
  const groups = new Map<FindingCategory, ExtractedValue[]>();

  for (const item of values) {
    const group = groups.get(item.category) ?? [];
    group.push(item);
    groups.set(item.category, group);
  }

  const findings: Finding[] = [];
  for (const [category, items] of groups) {
    // Compare different source documents; repeated wording within one source is not
    // enough evidence to declare a store-wide contradiction.
    const bySource = new Map<string, ExtractedValue>();
    for (const item of items) {
      const previous = bySource.get(item.source.id);
      if (!previous || item.excerpt.length > previous.excerpt.length) {
        bySource.set(item.source.id, item);
      }
    }
    const distinct = [...bySource.values()];
    if (distinct.length < 2) continue;

    const valuesFound = new Set(distinct.map(canonicalValue));
    if (valuesFound.size < 2) continue;

    const evidence = distinct.map(makeEvidence);
    findings.push({
      id: findingId(category, evidence),
      category,
      severity: "conflict",
      summary: summaryFor(category, distinct),
      evidence,
      confidence: distinct.length === 2 ? "high" : "medium",
    });
  }

  return { scannedSources: sources.length, findings };
}

function summaryFor(category: FindingCategory, items: ExtractedValue[]): string {
  const label: Record<FindingCategory, string> = {
    shipping_threshold: "Free-shipping thresholds differ",
    delivery_window: "Delivery estimates differ",
    return_window: "Return windows differ",
    refund_window: "Refund processing times differ",
  };
  const values = items.map((item) => `${item.value} ${item.unit}`);
  return `${label[category]} across store content: ${values.join(" vs ")}.`;
}
