import { LoaderCircle } from "lucide-react";

export default function PageLoader({ label = "Loading ReuseConnect" }) {
  return (
    <div className="page-loader" role="status">
      <LoaderCircle className="spinner" size={28} />
      <span>{label}</span>
    </div>
  );
}
