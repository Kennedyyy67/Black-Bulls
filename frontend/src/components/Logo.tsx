import { Link } from "react-router-dom";

/** The GovPath mark: the city hall with a route to its door and a pin on top. Transparent, so it sits on any background. */
export const LOGO_SRC = "/images/govpath-logo.webp";

export function LogoMark({ size = 36, className = "" }: { size?: number; className?: string }) {
  return <img className={`logo-mark ${className}`} src={LOGO_SRC} width={size} height={size} alt="" aria-hidden="true" decoding="async" />;
}

export function Logo({ size = 36, to = "/" }: { size?: number; to?: string }) {
  return (
    <Link to={to} className="logo" aria-label="GovPath home">
      <LogoMark size={size} />
      <span className="logo-word" style={{ fontSize: size >= 36 ? 20 : 18 }}>
        GovPath
      </span>
    </Link>
  );
}
