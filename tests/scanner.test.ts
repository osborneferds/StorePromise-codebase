import { describe, expect, it } from "vitest";
import { scanSources } from "../src/scanner/index.js";
import type { ContentSource } from "../src/scanner/types.js";

const source = (
  id: string,
  type: ContentSource["type"],
  title: string,
  text: string,
): ContentSource => ({
  id,
  type,
  title,
  url: `https://example.com/${id}`,
  text,
});

describe("scanSources", () => {
  it("detects different return windows using common FAQ wording", () => {
    const result = scanSources([
      source("policy", "returns_policy", "Returns policy", "Customers may return items within 30 days."),
      source("faq", "faq", "FAQ", "Returns are accepted within 14 days."),
    ]);
    expect(result.findings).toHaveLength(1);
    expect(result.findings[0]?.category).toBe("return_window");
    expect(result.findings[0]?.evidence).toHaveLength(2);
  });

  it("detects delivery estimate conflicts", () => {
    const result = scanSources([
      source("shipping", "shipping_policy", "Shipping", "Delivery within 3 business days."),
      source("faq", "faq", "FAQ", "Delivery within 5 business days."),
    ]);
    expect(result.findings[0]?.category).toBe("delivery_window");
  });

  it("does not flag matching delivery estimates", () => {
    const result = scanSources([
      source("shipping", "shipping_policy", "Shipping", "Delivery within 3 business days."),
      source("faq", "faq", "FAQ", "Delivery within 3 business days."),
    ]);
    expect(result.findings).toHaveLength(0);
  });

  it("does not report a contradiction from one source alone", () => {
    const result = scanSources([
      source("policy", "returns_policy", "Returns", "Returns within 30 days. Returns within 14 days."),
    ]);
    expect(result.findings).toHaveLength(0);
  });

  it("detects free shipping threshold differences", () => {
    const result = scanSources([
      source("shipping", "shipping_policy", "Shipping", "Free shipping on orders over $50."),
      source("faq", "faq", "FAQ", "Free shipping on orders over $75."),
    ]);
    expect(result.findings[0]?.category).toBe("shipping_threshold");
  });

  it("does not treat the same numeric threshold in different currencies as equal", () => {
    const result = scanSources([
      source("shipping", "shipping_policy", "Shipping", "Free shipping on orders over $50 USD."),
      source("faq", "faq", "FAQ", "Free shipping on orders over €50."),
    ]);
    expect(result.findings[0]?.category).toBe("shipping_threshold");
  });

  it("does not report equivalent week and day return periods as different", () => {
    const result = scanSources([
      source("policy", "returns_policy", "Returns", "Returns accepted within 2 weeks."),
      source("faq", "faq", "FAQ", "Returns accepted within 14 days."),
    ]);
    expect(result.findings).toHaveLength(0);
  });

  it("returns no findings for unrelated content", () => {
    const result = scanSources([
      source("about", "page", "About", "We make quality products for everyday use."),
    ]);
    expect(result.findings).toHaveLength(0);
  });
});
