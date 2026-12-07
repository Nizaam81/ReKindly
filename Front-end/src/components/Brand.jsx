import { Recycle } from "lucide-react";
import { Link } from "react-router-dom";

export default function Brand({ light = false }) {
  return (
    <Link
      className={`brand${light ? " brand--light" : ""}`}
      to="/"
      aria-label="ReuseConnect home"
    >
      <span className="brand__mark">
        <Recycle size={21} strokeWidth={2.2} />
      </span>
      <span>reuse<span className="brand__strong">connect</span></span>
    </Link>
  );
}
