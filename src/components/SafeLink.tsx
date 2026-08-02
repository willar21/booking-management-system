import type { AnchorHTMLAttributes, ReactNode } from "react";
import { isSafeHttpUrl } from "@/lib/safeUrl";

type SafeLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  fallbackHref?: string;
  children?: ReactNode;
};

function resolveHref(href: string, fallbackHref: string) {
  if (href.startsWith("/") || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
    return href;
  }
  return isSafeHttpUrl(href) ? href : fallbackHref;
}

/**
 * SEC-001 — blocks javascript:/data: URL injection in anchors.
 */
export function SafeLink({ href, fallbackHref = "#", children, ...rest }: SafeLinkProps) {
  const finalHref = resolveHref(href, fallbackHref);
  return (
    <a
      href={finalHref}
      rel={finalHref.startsWith("http") ? "noopener noreferrer" : undefined}
      {...rest}
    >
      {children}
    </a>
  );
}
