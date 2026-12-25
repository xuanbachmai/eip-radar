"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "This week" },
  { href: "/upgrades", label: "Upgrades" },
  { href: "/tracks", label: "Roadmap" },
  { href: "/beyond", label: "Beyond EIPs" },
  { href: "/eips", label: "All EIPs" },
  { href: "/about", label: "About" },
];

export function NavLinks() {
  const path = usePathname();
  return (
    <nav aria-label="Primary" className="order-last w-full sm:order-none sm:w-auto">
      <ul className="-mx-2 flex overflow-x-auto text-[16px] sm:text-[17px]">
        {LINKS.map((l) => {
          const active = l.href === "/" ? path === "/" || path.startsWith("/week") : path.startsWith(l.href);
          return (
            <li key={l.href} className="shrink-0">
              <Link
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`block px-[7px] py-2 sm:px-2 no-underline ${active ? "font-semibold shadow-[inset_0_-4px_0_var(--sheet)]" : "text-muted hover:text-fg"}`}
              >
                {l.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
