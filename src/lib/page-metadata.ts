import type { Metadata } from "next";

export const SITE_NAME = "ShieldSpark";
const LOGO = { url: "/logo-shieldspark.png", width: 759, height: 668, alt: "ShieldSpark logo: an orange lightning bolt on a shield" };

/**
 * Title, description and the matching Open Graph and Twitter tags. A page that sets its own openGraph replaces the
 * layout's whole object, so every page builds its share tags here to keep the logo and site name.
 */
export function pageMetadata(title: string, description: string, shareTitle = `${title} | ${SITE_NAME}`): Metadata {
  return {
    title,
    description,
    openGraph: { type: "website", siteName: SITE_NAME, title: shareTitle, description, images: [LOGO] },
    twitter: { card: "summary", title: shareTitle, description, images: [LOGO.url] },
  };
}

/** Share tags for the home page and the default for any page that sets none. */
export const HOME_TITLE = `${SITE_NAME} | Student Cybersecurity Community`;
export const HOME_DESCRIPTION = "ShieldSpark is a student cybersecurity community. Find cyber security webinars, CTFs and workshops, and register.";
export const homeMetadata = (): Metadata => {
  const { openGraph, twitter } = pageMetadata(HOME_TITLE, HOME_DESCRIPTION, HOME_TITLE);
  return { openGraph, twitter };
};
