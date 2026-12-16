"use client";

import { motion } from "motion/react";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { springs } from "@/lib/motion";
import { primaryCta, type MenuId } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { DesktopNav } from "./desktop-nav";
import { Logo } from "./logo";
import { MobileMenu } from "./mobile-menu";

const SCROLL_THRESHOLD = 24;
/** The bar never leaves this close to the top of the page. */
const ALWAYS = 200;
/** How far down, in one go, before it leaves: it stays for the first part of a scroll. */
const HIDE_AFTER = 160;
/** How far back up before it returns: almost at once, but not for a twitch. */
const SHOW_AFTER = 10;

/** Routes whose first screen is the painted sky, so the bar starts transparent with white content. */
function hasOverlayHero(pathname: string) {
  return pathname.startsWith("/for/");
}

export function Header() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [gone, setGone] = useState(false);
  const [keyed, setKeyed] = useState(false);
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const overlay = hasOverlayHero(pathname);
  // Opening a dropdown does not change the bar; only scrolling (or the mobile sheet) does.
  const solid = !overlay || scrolled || mobileOpen;
  // Out of the way while reading down the page, back the moment you turn round. It stays
  // while a menu is open, and while someone is tabbing through it.
  const away = gone && !openMenu && !mobileOpen && !keyed;

  useEffect(() => {
    let raf = 0;
    let last = Math.max(0, window.scrollY);
    // How far the page has gone the same way since it last turned: down is positive.
    let run = 0;
    const update = () => {
      raf = 0;
      const y = Math.max(0, window.scrollY);
      const step = y - last;
      last = y;
      setScrolled(y > SCROLL_THRESHOLD);
      if (y < ALWAYS) {
        run = 0;
        setGone(false);
        return;
      }
      if (!step) return;
      run = step > 0 === run > 0 ? run + step : step;
      if (run > HIDE_AFTER) setGone(true);
      else if (run < -SHOW_AFTER) setGone(false);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // Close everything on navigation (state adjusted during render, per React guidance).
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setOpenMenu(null);
    setMobileOpen(false);
    setGone(false);
  }

  const closeMobile = useCallback(() => setMobileOpen(false), []);

  return (
    <>
      <motion.header
        initial={false}
        animate={{ y: away ? "-100%" : "0%" }}
        transition={springs.bar}
        onFocus={(e) => setKeyed(e.target.matches(":focus-visible"))}
        onBlur={() => setKeyed(false)}
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,backdrop-filter] duration-300 ease-out-quart",
          solid && !mobileOpen && "glass-light",
          mobileOpen && "bg-paper",
        )}
      >
        <div
          ref={containerRef}
          className="container-site relative flex h-[4.5rem] items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr]"
        >
          <Logo solid={solid} />

          <DesktopNav
            solid={solid}
            openMenu={openMenu}
            onOpenChange={setOpenMenu}
            containerRef={containerRef}
          />

          <div className="flex items-center gap-2 lg:justify-self-end">
            <motion.div
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.98 }}
              transition={springs.hover}
              className="flex"
            >
              <Button
                href={primaryCta.href}
                size="sm"
                variant={solid ? "secondary" : "glass"}
                className="active:scale-100 lg:h-10 lg:rounded-[16px] lg:px-5 lg:text-[15px]"
              >
                {primaryCta.label}
              </Button>
            </motion.div>

            <button
              type="button"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
              onClick={() => setMobileOpen((v) => !v)}
              className={cn(
                "relative flex size-10 items-center justify-center rounded-[14px] outline-none transition-colors duration-200 lg:hidden",
                "focus-visible:ring-2 focus-visible:ring-current",
                solid ? "text-ink hover:bg-ink/[0.05]" : "text-white hover:bg-white/10",
              )}
            >
              <span className="relative block size-5">
                <Bar className={mobileOpen ? "translate-y-0 rotate-45" : "-translate-y-[6px]"} />
                <Bar className={mobileOpen ? "scale-x-0 opacity-0" : ""} />
                <Bar className={mobileOpen ? "translate-y-0 -rotate-45" : "translate-y-[6px]"} />
              </span>
            </button>
          </div>
        </div>
      </motion.header>

      <MobileMenu open={mobileOpen} onClose={closeMobile} />
    </>
  );
}

function Bar({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "absolute left-0 top-1/2 h-[1.5px] w-5 -translate-y-1/2 rounded-full bg-current transition-[transform,opacity] duration-250 ease-out-quart",
        className,
      )}
    />
  );
}
