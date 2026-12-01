import { useQuery } from "@tanstack/react-query";
import { CMS_QUERY, useCmsContent } from "@/hooks/useCmsContent";
import { navigationDefaults } from "@/lib/cmsLightDefaults";
import { layoutDefaults } from "@/lib/cmsLightDefaults";
import { blockVisible, pageVisibility } from "@/lib/pageVisibility";
import type { SiteNavigation, NavigationEntry } from "@shared/siteControls";
import { siteLink } from "@shared/siteControls";
import { fromSpanishRoute } from "@shared/publicRoutes";
import type { Chrome26Strings } from "./chrome26";
export function useSiteNavigation(code: string, chrome: Chrome26Strings) {
  const value = useCmsContent(
    "navigation",
    navigationDefaults,
  ) as unknown as SiteNavigation;
  const layout = useCmsContent("layout", layoutDefaults);
  const { data } = useQuery<Record<string, unknown>>({ queryKey: CMS_QUERY });
  const label = (item: NavigationEntry) =>
    item.labels[code] || item.labels.en || item.labels.es || "";
  const isPublicHref = (href: string) => {
    const page = pageKeyForHref(href);
    return pageVisibility(layout, page).enabled && (page !== "news" || blockVisible(layout, "home", "monitor"));
  };
  const localize = <T extends NavigationEntry>(items: T[]) =>
    items
      .filter((i) => {
        if (!i.visible || !siteLink.safeParse(i.href).success) return false;
        return isPublicHref(i.href);
      })
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((i) => ({ ...i, label: label(i) }));
  const items = data?.navigation
    ? value.items
    : value.items.map((item, i) => ({
        ...item,
        labels: { ...item.labels, [code]: chrome.nav[i]?.label || label(item) },
        visible: chrome.nav[i]?.visible !== false,
        // Las entradas sin par en chrome26 (Testimonios) conservan su propio orden
        order: chrome.nav[i]?.order ?? item.order,
      }));
  return {
    ...value,
    isPublicHref,
    labelFor: (href: string, fallback = "") => {
      const key = pageKeyForHref(href);
      const entry = [...items.flatMap(item => [item, ...item.children]), ...value.footerItems, ...value.legalItems]
        .find(item => pageKeyForHref(item.href) === key && key !== "");
      return entry ? label(entry) : fallback;
    },
    items: localize(items).map((i) => ({
      ...i,
      children: localize(i.children),
    })),
    footerItems: localize(value.footerItems),
    legalItems: localize(value.legalItems),
  };
}

function pageKeyForHref(href: string) {
  if (/^https?:/i.test(href)) return "";
  const path = fromSpanishRoute(href.split(/[?#]/, 1)[0].replace(/^\/(?:es|en|de|zh|ko|ja|ar|ru|fr|it)(?=\/|$)/, "")).replace(/\/+$/, "").toLowerCase();
  if (!path) return "home";
  const pages: Record<string, string> = {
    "/about": "about", "/practice-groups": "practices", "/industries": "industries", "/industry-groups": "industries",
    "/team": "team", "/news": "news", "/articles": "news", "/events": "news", "/careers/interns": "interns", "/interns": "interns",
    "/careers": "careers", "/newsletter": "newsletter", "/contact": "contact", "/testimonios": "testimonials", "/testimonials": "testimonials",
    "/offices": "offices", "/privacy-policy": "privacy", "/terms": "terms",
  };
  const prefix = Object.keys(pages).sort((a, b) => b.length - a.length).find(route => path === route || path.startsWith(`${route}/`));
  return prefix ? pages[prefix] : "";
}
