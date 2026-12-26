import PolyHero from "./components/PolyHero";
import Section from "./components/Section";
import AboutPortrait from "./components/AboutPortrait";
import Experience from "./components/Experience";
import FeaturedProject from "./components/FeaturedProject";
import ProjectEvidence from "./components/ProjectEvidence";
import Education from "./components/Education";
import Contact from "./components/Contact";

export default function Home() {
  return (
    <>
      <PolyHero />

      <Section id="about" title="About me">
        <div className="intro">
          <div className="intro-copy">
            <p className="intro-lead">I’m Dong Li, a data scientist turned <span className="accent-text">software engineer.</span></p>
            <p>
              I work across full-stack data science, integration and web design. I enjoy turning data
              into insights and building clean, interactive web apps with tools like Python, JavaScript
              and React.
            </p>
            <p>
              Right now I’m at <a href="#experience">Phoebe Solutions</a>, building web tools for hospital staff.
            </p>
            <p className="intro-fields">
              <span>Mathematics</span>
              <span className="intro-times" role="img" aria-label="and">×</span>
              <span>Computer Science</span>
            </p>
          </div>
          <AboutPortrait />
        </div>
      </Section>

      <Section id="experience" title="Experience">
        <Experience />
      </Section>

      <Section id="projects" title="Projects">
        <div className="project-sequence">
          <FeaturedProject />
          <ProjectEvidence />
        </div>
      </Section>

      <Section id="education" title="Education">
        <Education />
      </Section>

      <Contact />
    </>
  );
}
