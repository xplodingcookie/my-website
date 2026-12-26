import { ArrowUp } from "lucide-react";
import FooterFrog from "./FooterFrog";

export default function Footer() {
  return (
    <footer className="colophon">
      <FooterFrog />
      <div className="colophon-row">
        <p>© {new Date().getFullYear()} Dong Li</p>
        {/* A bare hash, so it means the top of whichever page this is. */}
        <a href="#top"><span>Back to top</span><ArrowUp size={16} strokeWidth={1.75} aria-hidden="true" /></a>
      </div>
    </footer>
  );
}
