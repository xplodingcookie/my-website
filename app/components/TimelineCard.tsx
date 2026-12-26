import Image from "next/image";

export interface TimelineCardProps {
  heading: string;
  company: string;
  place?: string;
  period: string;
  current?: boolean;
  areas?: string[];
  summary: string;
  points?: string[];
  logo: { src: string; alt: string; /** a line of text: set as wide as the tile allows */ wordmark?: boolean };
}

export default function TimelineCard({ heading, company, place, period, current, areas, summary, points, logo }: TimelineCardProps) {
  return (
    <li className={`career-entry ${current ? "is-current" : ""}`}>
      <div className="career-when">
        <p>{period}</p>
        {current && <span className="career-current">Current</span>}
      </div>
      <div className="career-role">
        <p className="career-company">{company}</p>
        <h3>{heading}</h3>
        {place && <p className="career-place">{place}</p>}
      </div>
      <div className="career-work">
        <p>{summary}</p>
        {points && <ul className="career-points">{points.map(point => <li key={point}>{point}</li>)}</ul>}
        {areas && <ul className="career-areas" aria-label="Areas of work">{areas.map(area => <li key={area}>{area}</li>)}</ul>}
      </div>
      <div className={`career-logo ${logo.wordmark ? "is-wordmark" : ""}`}>
        <Image src={logo.src} alt={logo.alt} width={112} height={112} />
      </div>
    </li>
  );
}
