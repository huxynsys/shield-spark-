import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";

export function WhoWeAre() {
  return (
    <Section id="who-we-are" title="Who We Are">
      <div className="max-w-3xl space-y-4 text-pretty text-base text-muted sm:text-lg">
        <p>
          ShieldSpark is a student-focused cybersecurity community. We help students and aspiring cyber security
          professionals grow through learning, practical experience, collaboration and innovation.
        </p>
        <p>
          Cyber security is not only about understanding threats. It is also about building the skills and the mindset
          to defend, protect and secure the digital world.
        </p>
      </div>
      <div className="mt-8">
        <Button href="/about" variant="secondary" className="w-full sm:w-auto">
          Learn more about us
        </Button>
      </div>
    </Section>
  );
}
