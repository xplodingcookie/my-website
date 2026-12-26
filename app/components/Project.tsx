import Image from "next/image";
import { ArrowUpRight } from "lucide-react";

const link = "https://github.com/xplodingcookie/my-website";

export default function Project() {
  return (
    <article className="work">
      <div className="work-copy">
        <p className="work-eyebrow">This website · GitHub</p>
        <h3 className="work-title">
          <a href={link} target="_blank" rel="noopener noreferrer">
            Github, Website Source Code & More<span className="work-stop" aria-hidden="true">.</span>
          </a>
        </h3>
        <p className="work-text">
          My github with uni projects, personal projects and unfinished dreams :P
        </p>
        <a href={link} target="_blank" rel="noopener noreferrer" className="work-link">
          Browse the code <ArrowUpRight size={18} aria-hidden="true" />
        </a>
      </div>
      <a
        href={link}
        target="_blank"
        rel="noopener noreferrer"
        className="source-art"
        tabIndex={-1}
        aria-hidden="true"
      >
        <Image
          src="/website_banner.svg"
          alt=""
          fill
          sizes="(min-width: 900px) 50vw, 100vw"
          unoptimized
        />
        <span className="source-open"><ArrowUpRight size={20} /></span>
        <span className="source-caption">ALWAYS A WORK IN PROGRESS :)</span>
      </a>
    </article>
  );
}
