export const PORTFOLIO_URL = "https://d3sc.my.id/";
export const BLOG_THEME_KEY = "field-notes-blog-theme";

export function isPrivatePath(pathname: string): boolean {
  return pathname === "/login" || /^\/admin(?:\/|$)/.test(pathname);
}

export function formatPostDate(value: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}
