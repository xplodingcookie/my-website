import Timeline from "./Timeline";
import TimelineCard from "./TimelineCard";

export default function Education() {
  return (
    <Timeline>
      <TimelineCard
        heading="Bachelor of Science, Data Science"
        company="University of Melbourne"
        period="2022 – 2024"
        summary="Machine learning, statistical analysis and data visualisation, with projects in predictive modelling, natural language processing and big data analytics."
        logo={{ src: "/UoMlogo.png", alt: "University of Melbourne logo" }}
      />
      <TimelineCard
        heading="Exchange, Applied Mathematics"
        company="University of British Columbia"
        period="2023"
        summary="Linear programming, applied linear algebra and statistical inference."
        logo={{ src: "/UBClogo.png", alt: "University of British Columbia logo" }}
      />
    </Timeline>
  );
}
