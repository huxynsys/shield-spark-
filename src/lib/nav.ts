export type NavLink = { label: string; href: string };

/** The main navigation. The admin area is never listed here. */
export const NAV_LINKS: readonly NavLink[] = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  { label: "Our Team", href: "/team" },
  { label: "Events", href: "/events" },
  { label: "Collaborations", href: "/collaborations" },
  { label: "Contact Us", href: "/contact" },
];

export const SITE_NAME = "ShieldSpark";
export const SITE_TAGLINE = "Learn | Build | Secure | Innovate";
