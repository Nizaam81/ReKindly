import { useCallback, useEffect, useState } from "react";
import { Building2, PackageCheck, Shirt } from "lucide-react";
import toast from "react-hot-toast";
import * as reuseService from "../services/reuseService.js";

const metrics = [
  {
    key: "verifiedPartnerCount",
    label: "Verified partners",
    detail: "Community organizations ready to help",
    icon: Building2,
  },
  {
    key: "completedDonationCount",
    label: "Completed handoffs",
    detail: "Donations received by a community partner",
    icon: PackageCheck,
  },
  {
    key: "itemsReused",
    label: "Items given a new life",
    detail: "Useful things kept in circulation",
    icon: Shirt,
  },
];

const formatCount = (value) => new Intl.NumberFormat().format(value);

export default function PublicImpactStats() {
  const [impact, setImpact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadImpact = useCallback(async () => {
    setLoading(true);
    try {
      setImpact(await reuseService.getPublicImpact());
      setError("");
    } catch (requestError) {
      setError(requestError.message || "Impact counts are temporarily unavailable.");
      toast.error(requestError.message || "Impact counts are temporarily unavailable.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(loadImpact, 0);
    return () => window.clearTimeout(timer);
  }, [loadImpact]);

  return (
    <section className="impact-section page-width" aria-labelledby="impact-title">
      <div className="impact-section__heading">
        <span className="eyebrow">Good in circulation</span>
        <h2 id="impact-title">A little more good, together.</h2>
        <p>These counts reflect completed handoffs and active, verified community partners.</p>
      </div>
      {loading ? (
        <p className="impact-section__message" role="status">Loading community impact…</p>
      ) : error ? (
        <div className="impact-section__message" role="status">
          <span>{error}</span>
          <button className="text-button" type="button" onClick={loadImpact}>Try again</button>
        </div>
      ) : (
        <div className="impact-stats">
          {metrics.map(({ key, label, detail, icon: Icon }) => (
            <article className="impact-stat" key={key}>
              <span className="impact-stat__icon"><Icon size={20} /></span>
              <div>
                <strong>{formatCount(impact[key])}</strong>
                <span>{label}</span>
                <small>{detail}</small>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
