/** The shop and product pages use the white header; the rest of the site keeps the red one. */
export const usesLightHeader = (pathname: string) =>
  pathname === "/shop" || pathname === "/saved" || pathname.startsWith("/product/");
