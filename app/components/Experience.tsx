import Timeline from "./Timeline";
import TimelineCard from "./TimelineCard";

export default function Experience() {
  return (
    <Timeline>
      <TimelineCard
        current
        heading="Software Engineer&nbsp;/ Data Scientist"
        company="Phoebe Solutions"
        place="Melbourne, Australia"
        period="2025 – now"
        areas={["Full-stack web apps", "API development", "Machine learning"]}
        summary="I build and deploy Phoebe’s integrations, applications and products. Thousands of hospital staff use them."
        points={[
          "Developed and deployed the new webPAS add-\u2060in independently.",
          "Built new tools and workflows for the Phoebe optimisation engine, front end and back end.",
          "Built a RESTful API that extracts and processes internal database data for client-side analytics.",
        ]}
        logo={{ src: "/phoebe_logo.png", alt: "Phoebe Solutions logo", wordmark: true }}
      />
      <TimelineCard
        heading="Integration Consultant"
        company="Interweave Integrations"
        place="Melbourne, Australia"
        period="2024"
        areas={["Integration", "Data analytics", "Visualisation"]}
        summary="I helped connect legacy healthcare systems with modern infrastructure."
        points={[
          "Contributed to the Microsoft infrastructure setup and early DevOps processes.",
          "Assisted with code review for the webPAS integration.",
        ]}
        logo={{ src: "/interweave_integration_logo.png", alt: "Interweave Integrations logo" }}
      />
    </Timeline>
  );
}
