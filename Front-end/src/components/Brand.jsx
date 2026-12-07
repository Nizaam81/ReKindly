import { Recycle } from "lucide-react";
import { Link } from "react-router-dom";

export default function Brand({ light = false }) {
  return (
    <Link
      className={`brand${light ? " brand--light" : ""}`}
      to="/"
      aria-label="Rekindly home"
    >
      <span className="brand__mark">
        <Recycle size={21} strokeWidth={2.2} />
      </span>
      <span>Re<span className="brand__strong">kindly</span></span>
    </Link>
  );
}
