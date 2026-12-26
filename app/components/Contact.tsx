import { AiOutlineMail } from "react-icons/ai";
import { FaLinkedin, FaGithub } from "react-icons/fa";
import EmailButton from "./EmailButton";
import Section from "./Section";

const EMAIL = "lidc2504@gmail.com";

const LINKS = [
  { href: `mailto:${EMAIL}`, label: "Email", icon: AiOutlineMail, external: false },
  { href: "https://www.linkedin.com/in/dongchi-li", label: "LinkedIn", icon: FaLinkedin, external: true },
  { href: "https://github.com/xplodingcookie", label: "GitHub", icon: FaGithub, external: true },
];

export default function Contact() {
  return (
    <Section id="contact" title="Come say hi!">
      <p className="contact-line">
        Wanna grab milk tea, talk maths, or show me what you’re building? Reach&nbsp;out!&nbsp;✌️
      </p>
      <ul className="contact-links">
        {LINKS.map(({ href, label, icon: Icon, external }) => (
          <li key={label}>
            <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
              <Icon aria-hidden="true" />{label}<span className="contact-arrow" aria-hidden="true">↗</span>
            </a>
          </li>
        ))}
      </ul>
      <EmailButton email={EMAIL} />
    </Section>
  );
}
