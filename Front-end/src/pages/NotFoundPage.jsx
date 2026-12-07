import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import Brand from "../components/Brand.jsx";

export default function NotFoundPage() {
  return (
    <main className="not-found">
      <Brand />
      <span className="eyebrow">404 · Page not found</span>
      <h1>Looks like this one<br />has moved on.</h1>
      <p>The page you’re looking for isn’t here. Let’s get you back to the good stuff.</p>
      <Link to="/" className="button button--primary"><ArrowLeft size={17} /> Back home</Link>
    </main>
  );
}
