/**
 * Is `href` the page we are on? Links with a query string ("/?type=pricing") are filters of the
 * home page, not pages of their own, so they are never marked as current.
 */
export function isActivePath(href: string, pathname: string | null): boolean {
  if (pathname === null || !href.startsWith("/") || href.includes("?") || href.includes("#")) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
