import { cmsText } from "@/components/editorial/CmsText";
import { forwardRef, type AnchorHTMLAttributes } from "react";
import { Link } from "wouter";
import { useLanguage } from "@/contexts/LanguageContext";
import { localizeHref } from "@/lib/localeRouting";
export const SiteLink = forwardRef<
  HTMLAnchorElement,
  AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }
>(({ href, children, ...props }, ref) => {
  const { language } = useLanguage();
  const localized = localizeHref(href, language);
  return /^https?:\/\//i.test(href) ? (
    <a
      {...props}
      ref={ref}
      href={href}
      target={props.target || "_blank"}
      rel="noopener noreferrer"
    >
      {cmsText(children, false)}
    </a>
  ) : (
    <Link {...props} ref={ref} href={localized}>
      {cmsText(children, false)}
    </Link>
  );
});
