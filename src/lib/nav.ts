export type NavLink = { label: string; href: string };

export const NAV_LINKS: readonly NavLink[] = [
  { label: "Home", href: "/" },
  { label: "Events", href: "/events" },
];

export const LOGIN_LINK: NavLink = { label: "Log in", href: "/admin/login" };

export const SITE_NAME = "ShieldSpark";
export const SITE_TAGLINE = "Learn | Build | Secure | Innovate";
