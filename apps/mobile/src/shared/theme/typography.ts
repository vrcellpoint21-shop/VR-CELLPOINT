import { TextStyle } from "react-native";

export const FONT_FAMILY = "Inter_400Regular";
export const FONT_FAMILY_MEDIUM = "Inter_500Medium";
export const FONT_FAMILY_SEMIBOLD = "Inter_600SemiBold";
export const FONT_FAMILY_BOLD = "Inter_700Bold";
export const FONT_FAMILY_EXTRABOLD = "Inter_800ExtraBold";

export const TYPOGRAPHY: Record<
  | "hero"
  | "pageTitle"
  | "sectionTitle"
  | "cardTitle"
  | "body"
  | "categoryLabel"
  | "price"
  | "meta"
  | "badge"
  | "button"
  | "navLabel"
  | "input",
  TextStyle
> = {
  hero: {
    fontFamily: FONT_FAMILY_EXTRABOLD,
    fontSize: 22,
    fontWeight: "800",
    lineHeight: 28,
    letterSpacing: -0.3,
  },
  pageTitle: {
    fontFamily: FONT_FAMILY_BOLD,
    fontSize: 18,
    fontWeight: "700",
    lineHeight: 24,
    letterSpacing: -0.2,
  },
  sectionTitle: {
    fontFamily: FONT_FAMILY_BOLD,
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 22,
    letterSpacing: -0.15,
  },
  cardTitle: {
    fontFamily: FONT_FAMILY_MEDIUM,
    fontSize: 13,
    fontWeight: "500",
    lineHeight: 18,
    letterSpacing: 0,
  },
  body: {
    fontFamily: FONT_FAMILY,
    fontSize: 14,
    fontWeight: "400",
    lineHeight: 20,
    letterSpacing: 0,
  },
  categoryLabel: {
    fontFamily: FONT_FAMILY_SEMIBOLD,
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 16,
    letterSpacing: 0.05,
  },
  price: {
    fontFamily: FONT_FAMILY_BOLD,
    fontSize: 15,
    fontWeight: "700",
    lineHeight: 20,
    letterSpacing: -0.2,
  },
  meta: {
    fontFamily: FONT_FAMILY,
    fontSize: 11.5,
    fontWeight: "400",
    lineHeight: 16,
    letterSpacing: 0.1,
  },
  badge: {
    fontFamily: FONT_FAMILY_BOLD,
    fontSize: 10,
    fontWeight: "700",
    lineHeight: 14,
    letterSpacing: 0.3,
  },
  button: {
    fontFamily: FONT_FAMILY_SEMIBOLD,
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 18,
    letterSpacing: 0.15,
  },
  navLabel: {
    fontFamily: FONT_FAMILY_SEMIBOLD,
    fontSize: 10.5,
    fontWeight: "600",
    lineHeight: 14,
    letterSpacing: 0.1,
  },
  input: {
    fontFamily: FONT_FAMILY,
    fontSize: 13.5,
    fontWeight: "400",
    lineHeight: 19,
    letterSpacing: 0,
  },
};

/**
 * Formats category, subcategory, and product names into clean Title Case
 * while preserving uppercase acronyms/model codes (e.g. OLED, 5G, A34) and
 * mixed-case brand tokens (e.g. iPhone, OnePlus).
 */
export function formatDisplayTitle(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .trim()
    .split(/\s+/)
    .map((word) => {
      if (!word || word === "&" || word === "/" || word === "-" || word === "·") {
        return word;
      }
      // Preserve intentional mixed-case or all-uppercase tokens (e.g., iPhone, OLED, 5G)
      const first = word.charAt(0);
      if (/[a-z]/.test(first)) {
        return first.toUpperCase() + word.slice(1);
      }
      return word;
    })
    .join(" ");
}
