"use client";

import { useInView } from "framer-motion";
import { ReactNode, useRef } from "react";

const KICKERS = {
  about: ["01", "Maths, data & software"],
  experience: ["02", "Where I’ve worked"],
  projects: ["03", "Things I’ve built"],
  education: ["04", "Where I studied"],
  contact: ["05", "Say hello"],
} as const;

interface SectionProps {
  id: keyof typeof KICKERS;
  title: string;
  children: ReactNode;
}

// A section is a labelled hairline, its title, then its content. The title rises once
// out of a mask as it enters view; home.css only hides it when scripting and motion are on.
export default function Section({ id, title, children }: SectionProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const seen = useInView(heading, { once: true, margin: "0px 0px -8% 0px" });
  const [index, caption] = KICKERS[id];
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="section-wrap">
      <p className="section-kicker">{index} / {caption}</p>
      <h2 ref={heading} id={`${id}-title`} className="section-title" data-seen={seen || undefined}>
        <span className="section-title-line">
          {title}{!/[!?]$/.test(title) && <span className="accent-text">.</span>}
        </span>
      </h2>
      <div className="section-content">{children}</div>
    </section>
  );
}
