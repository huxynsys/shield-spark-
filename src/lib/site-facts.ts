import { NAV_LINKS, SITE_NAME, SITE_TAGLINE } from "./nav";
/** Short, fixed facts about the site for the chatbot. Keep in step with the About and Home pages. */
export const SITE_FACTS: readonly string[] = [
  `${SITE_NAME} is a student cybersecurity community. Tagline: ${SITE_TAGLINE}.`,
  "Vision: a knowledgeable, skilled and collaborative generation of cybersecurity professionals who help build a safer digital world.",
  "Mission: give students an inclusive, collaborative platform to learn cybersecurity, gain hands-on experience, build technical skills and meet like-minded people and industry professionals.",
  "Values: Learning, Practicality, Collaboration, Innovation, Security, Integrity.",
  "Activities: webinars, workshops, CTF (Capture The Flag) competitions, and practical knowledge-sharing and community projects.",
  "CTF events are listed on the Events page and you register there. The contest itself runs on an external platform.",
  "To join an event: open the Events page, choose an event, and press Register. Registration closes at the event's deadline or when it is full.",
  "Events can be filtered by category (Webinar, CTF, Workshop) and added to a calendar from the event page.",
  "Other communities can propose joint events on the Collaborations page. Anyone can send a message on the Contact page.",
  `Pages: ${NAV_LINKS.map(({ label, href }) => `${label} (${href})`).join(", ")}.`,
];
