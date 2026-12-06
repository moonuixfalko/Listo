"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/category", label: "Category" },
  { href: "/search", label: "Search" },
];

export default function TopNav({
  tone = "paper",
}: {
  tone?: "overImage" | "paper";
}) {
  const pathname = usePathname();
  const overImage = tone === "overImage";

  return (
    <nav
      aria-label="Navigasi utama"
      className={
        overImage
          ? "relative z-20 px-6 pt-8 md:px-14 md:pt-10"
          : "border-b rule-ink px-6 pb-5 pt-8 md:px-14 md:pt-10"
      }
    >
      <ul
        className={`mx-auto flex max-w-[1440px] items-center justify-center gap-9 md:gap-14 ${
          overImage ? "pb-5" : ""
        }`}
      >
        {LINKS.map((link) => {
          const active =
            link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);

          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`font-sans text-[15px] tracking-[0.01em] transition-colors duration-500 ease-[var(--ease-listo)] ${
                  overImage
                    ? active
                      ? "text-cream"
                      : "text-cream/65 hover:text-cream"
                    : active
                      ? "text-ink"
                      : "text-ink-soft hover:text-ink"
                }`}
              >
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>

      {overImage ? (
        <div className="mx-auto mt-1 max-w-[1440px] border-t rule-cream" />
      ) : null}
    </nav>
  );
}
