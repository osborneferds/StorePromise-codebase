export type PolicySourceType =
  | "shipping_policy"
  | "returns_policy"
  | "refund_policy"
  | "faq"
  | "product"
  | "page"
  | "other";

export interface ContentSource {
  id: string;
  type: PolicySourceType;
  title: string;
  url: string;
  text: string;
}

export type FindingCategory =
  | "shipping_threshold"
  | "delivery_window"
  | "return_window"
  | "refund_window";

export interface Evidence {
  sourceId: string;
  sourceTitle: string;
  sourceUrl: string;
  excerpt: string;
  normalizedValue: string;
}

export interface Finding {
  id: string;
  category: FindingCategory;
  severity: "warning" | "conflict";
  summary: string;
  evidence: Evidence[];
  confidence: "high" | "medium";
}

export interface ScanResult {
  scannedSources: number;
  findings: Finding[];
}
