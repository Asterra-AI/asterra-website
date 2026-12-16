import Link from "next/link";
import type { ReactNode } from "react";
import { footerColumns } from "@/lib/nav";
import { site } from "@/lib/site";
import { Wordmark } from "./wordmark";

const quiet = "transition-colors duration-200 hover:text-white focus-visible:outline-white";

/**
 * The foot of every page. It stands on the same dark ground as the call to
 * action above it, with nothing drawn between the two. Four columns of links
 * spread across the full width, so the first starts where the header's logo
 * does and the last ends where its button does. Then one small row, and then
 * the name itself, very large, in a light from the right: the last thing the
 * page shows. The light's picture lies behind the whole footer, so it has no
 * edge to stop at.
 */
export function Footer() {
  return (
    <footer className="relative bg-ink text-white">
      {/* Above the lit picture, which lies behind the whole footer. */}
      <div className="container-site relative z-10">
        {/* Each column is as wide as its longest link, and the room left over goes between them. */}
        <nav
          aria-label="Footer"
          className="grid grid-cols-2 gap-x-8 gap-y-12 pb-14 pt-2 sm:flex sm:justify-between sm:gap-x-6 lg:pb-16"
        >
          {footerColumns.map((column) => (
            <div key={column.label}>
              <h2 className="text-[13.5px] font-medium text-white/40">{column.label}</h2>
              <ul className="mt-5 flex flex-col gap-3.5 text-[15px] text-white/80">
                {column.links.map((link) => (
                  <li key={link.label}>
                    {link.external ? (
                      <a href={link.href} target="_blank" rel="noopener noreferrer" className={quiet}>
                        {link.label}
                      </a>
                    ) : (
                      <Link href={link.href} className={quiet}>
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="flex flex-col-reverse gap-y-4 border-t border-white/10 pb-7 pt-5 text-[13.5px] text-white/45 sm:flex-row sm:items-center sm:justify-between sm:gap-x-8">
          <p>© 2026 {site.legalName} All rights reserved.</p>
          <div className="flex items-center justify-between gap-x-4">
            <a href={`mailto:${site.email}`} className={quiet}>
              {site.email}
            </a>
            {/* Pulled out by the icons' own padding, so the last drawing ends on the container's edge. */}
            <ul className="-mr-[9px] flex items-center gap-0.5">
              <Social solid href={site.social.linkedin} label="Asterra on LinkedIn">
                <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6Z" />
                <rect x="2" y="9" width="4" height="12" />
                <circle cx="4" cy="4" r="2" />
              </Social>
              <Social href={site.social.instagram} label="Asterra on Instagram">
                <rect x="2" y="2" width="20" height="20" rx="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37Z" />
                <path d="M17.5 6.5h.01" />
              </Social>
            </ul>
          </div>
        </div>
      </div>

      <Wordmark />
    </footer>
  );
}

/**
 * One social link, with a soft square behind it on hover. A line drawing in the weight of the
 * site's other icons, or `solid` for a mark that is a filled shape and reads badly as an outline.
 */
function Social({
  href,
  label,
  solid = false,
  children,
}: {
  href: string;
  label: string;
  solid?: boolean;
  children: ReactNode;
}) {
  return (
    <li>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={label}
        className="flex size-9 items-center justify-center rounded-[10px] text-white/55 transition-colors duration-200 hover:bg-white/[0.08] hover:text-white focus-visible:outline-white"
      >
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          className={solid ? "size-4" : "size-[18px]"}
          fill={solid ? "currentColor" : "none"}
          stroke={solid ? "none" : "currentColor"}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {children}
        </svg>
      </a>
    </li>
  );
}
