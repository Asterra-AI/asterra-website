import Link from "next/link";
import { footerColumns } from "@/lib/nav";
import { site } from "@/lib/site";
import { Wordmark } from "./wordmark";

const quiet = "transition-colors duration-200 hover:text-white focus-visible:outline-white";

/**
 * The foot of every page. It stands on the same dark ground as the call to
 * action above it, with nothing drawn between the two. Four columns of links
 * across the full width, one small row, and then the name itself, very
 * large, in a light from the right: the last thing the page shows. The
 * light's picture lies behind the whole footer, so it has no edge to stop at.
 */
export function Footer() {
  return (
    <footer className="relative bg-ink text-white">
      {/* Above the lit picture, which lies behind the whole footer. */}
      <div className="container-site relative z-10">
        <nav
          aria-label="Footer"
          className="grid grid-cols-2 gap-x-8 gap-y-12 pb-16 pt-2 sm:grid-cols-4 lg:pb-20"
        >
          {footerColumns.map((column) => (
            <div key={column.label}>
              <h2 className="text-[13.5px] font-medium text-white/45">{column.label}</h2>
              <ul className="mt-4 flex flex-col gap-3 text-[15px] text-white/75">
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

        <div className="flex flex-col gap-x-8 gap-y-3 border-t border-white/10 py-7 text-[13.5px] text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © 2026 {site.legalName} · {site.region}
          </p>
          <ul className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <li>
              <a href={`mailto:${site.email}`} className={quiet}>
                {site.email}
              </a>
            </li>
            <li>
              <a href={site.social.linkedin} target="_blank" rel="noopener noreferrer" className={quiet}>
                LinkedIn
              </a>
            </li>
            <li>
              <a href={site.social.instagram} target="_blank" rel="noopener noreferrer" className={quiet}>
                Instagram
              </a>
            </li>
          </ul>
        </div>
      </div>

      <Wordmark />
    </footer>
  );
}
