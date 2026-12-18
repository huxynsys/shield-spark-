import { describe, expect, it } from "vitest";
import { pageMetadata } from "./page-metadata";

describe("pageMetadata", () => {
  it("shares the page's own title and description, with the logo and site name", () => {
    const meta = pageMetadata("About Us", "About the community.");
    expect(meta).toMatchObject({
      title: "About Us",
      description: "About the community.",
      openGraph: { siteName: "ShieldSpark", title: "About Us | ShieldSpark", description: "About the community." },
      twitter: { card: "summary", title: "About Us | ShieldSpark" },
    });
    expect(meta.openGraph).toMatchObject({ images: [{ url: "/logo-shieldspark.png", width: 759, height: 668 }] });
  });
});
