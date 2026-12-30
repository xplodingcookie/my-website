"use client";

import { useInView } from "framer-motion";
import { ReactNode, useRef } from "react";

interface SectionProps {
  id: string;
  title: string;
  children: ReactNode;
}

// A section is a hairline, its title, then its content. The title rises once
// out of a mask as it enters view; home.css only hides it when scripting and motion are on.
export default function Section({ id, title, children }: SectionProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const seen = useInView(heading, { once: true, margin: "0px 0px -8% 0px" });
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="section-wrap">
      <h2 ref={heading} id={`${id}-title`} className="section-title" data-seen={seen || undefined}>
        <span className="section-title-line">
          {title}
        </span>
      </h2>
      <div className="section-content">{children}</div>
    </section>
  );
}
