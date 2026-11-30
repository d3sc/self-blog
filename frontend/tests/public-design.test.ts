import { describe, it, expect } from "vitest";
import template from "../src/app.html?raw";
import {
  BLOG_THEME_KEY,
  PORTFOLIO_URL,
  formatPostDate,
  isPrivatePath,
} from "../src/lib/site";
import { renderMarkdown } from "../src/lib/markdown";

const prepaint = template.match(/<script>([\s\S]*?)<\/script>/)![1];
function initialTheme(saved: string | null, blocked = false) {
  const document = {
    documentElement: { dataset: {} as Record<string, string> },
  };
  new Function("document", "localStorage", prepaint)(document, {
    getItem(key: string) {
      expect(key).toBe(BLOG_THEME_KEY);
      if (blocked) throw new Error("Storage unavailable");
      return saved;
    },
  });
  return document.documentElement.dataset.blogTheme;
}

describe("public design contracts", () => {
  it("uses the exact portfolio URL and a blog-specific preference key", () => {
    expect(PORTFOLIO_URL).toBe("https://d3sc.my.id/");
    expect(BLOG_THEME_KEY).not.toBe("portfolio-theme");
  });
  it("recognizes private paths separately from public article slugs", () => {
    for (const path of [
      "/login",
      "/admin",
      "/admin/",
      "/admin/posts/new",
      "/admin/posts/123",
    ])
      expect(isPrivatePath(path)).toBe(true);
    for (const path of ["/", "/about", "/a-published-note", "/administrator"])
      expect(isPrivatePath(path)).toBe(false);
  });
  it("defaults dark before paint and restores light without depending on storage access", () => {
    expect(initialTheme(null)).toBe("dark");
    expect(initialTheme("invalid")).toBe("dark");
    expect(initialTheme("dark")).toBe("dark");
    expect(initialTheme("light")).toBe("light");
    expect(initialTheme(null, true)).toBe("dark");
  });
  it("formats dates consistently across server and browser timezones", () => {
    expect(formatPostDate("2026-11-29T23:30:00Z")).toBe("29 Nov 2026");
  });
  it("preserves rich Markdown and code whitespace while removing unsafe HTML", () => {
    const html = renderMarkdown(
      '# Heading\n\n## Subheading\n\n- Item\n\n1. First\n\n> Quote\n\n| A | B |\n| - | - |\n| 1 | 2 |\n\n```ts\nconst code = "' +
        "x".repeat(500) +
        '";\n```\n\n![Example](/example.png)\n\n<script>unsafe()</script>',
    );
    for (const tag of [
      "h1",
      "h2",
      "ul",
      "ol",
      "blockquote",
      "table",
      "pre",
      "code",
      "img",
    ])
      expect(html).toContain(`<${tag}`);
    expect(html).toContain("x".repeat(500));
    expect(html).not.toContain("<script");
  });
});
