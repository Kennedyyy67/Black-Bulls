import { Link } from "react-router-dom";

export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <span className="logo-mark" style={{ width: size, height: size, fontSize: Math.round(size * 0.41) }} aria-hidden="true">
      GP
    </span>
  );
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
