import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, Building2, Search, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import Brand from "../components/Brand.jsx";
import PageLoader from "../components/PageLoader.jsx";
import PartnerReviewsPanel from "../components/PartnerReviewsPanel.jsx";
import * as reuseService from "../services/reuseService.js";
import { formatStatus } from "../utils/formatters.js";

const partnerTypes = ["all", "ngo", "orphanage", "individual"];

export default function PartnerDirectoryPage() {
  const [partners, setPartners] = useState([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [expandedPartnerId, setExpandedPartnerId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPartners = useCallback(async () => {
    setLoading(true);
    try {
      setPartners(await reuseService.listBeneficiaries());
      setError("");
    } catch (requestError) {
      setError(requestError.message || "Could not load verified partners.");
      toast.error(requestError.message || "Could not load verified partners.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(loadPartners, 0);
    return () => window.clearTimeout(timer);
  }, [loadPartners]);

  const visiblePartners = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return partners.filter((partner) => {
      const matchesType = typeFilter === "all" || partner.type === typeFilter;
      const searchableText = [partner.name, partner.description, partner.type]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return matchesType && (!normalizedSearch || searchableText.includes(normalizedSearch));
    });
  }, [partners, search, typeFilter]);

  return (
    <div className="partner-directory">
      <header className="site-header">
        <div className="site-header__inner">
          <Brand />
          <nav className="site-nav" aria-label="Main navigation">
            <Link to="/#how-it-works">How it works</Link>
            <Link to="/partners" aria-current="page">Community partners</Link>
          </nav>
          <div className="site-header__actions">
            <Link className="button button--quiet" to="/auth?mode=login">Sign in</Link>
            <Link className="button button--primary button--header" to="/auth?mode=register">
              Start donating <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </header>

      <main className="partner-directory__main page-width">
        <section className="partner-directory__intro">
          <span className="eyebrow"><span className="eyebrow__dot" />Trusted community partners</span>
          <h1>Meet the people who make every handoff matter.</h1>
          <p>Explore verified NGOs and community beneficiaries before choosing who receives your donation.</p>
        </section>

        <section className="partner-directory__controls" aria-label="Search and filter partners">
          <label className="partner-directory__search">
            <span className="sr-only">Search partners</span>
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search partners or their work"
            />
          </label>
          <label className="partner-directory__filter">
            <span className="sr-only">Filter partners by type</span>
            <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
              {partnerTypes.map((type) => (
                <option key={type} value={type}>
                  {type === "all" ? "All partner types" : formatStatus(type)}
                </option>
              ))}
            </select>
          </label>
        </section>

        <div className="partner-directory__count" aria-live="polite">
          {loading ? "Finding verified partners…" : `${visiblePartners.length} verified partner${visiblePartners.length === 1 ? "" : "s"}`}
        </div>

        {loading ? (
          <PageLoader label="Loading verified partners" />
        ) : error ? (
          <section className="panel partner-directory__message" role="alert">
            <h2>Partners are temporarily unavailable.</h2>
            <p>{error}</p>
            <button className="button button--primary" type="button" onClick={loadPartners}>Try again</button>
          </section>
        ) : visiblePartners.length === 0 ? (
          <section className="panel partner-directory__message">
            <span className="partner-directory__message-icon"><Building2 size={22} /></span>
            <h2>{partners.length === 0 ? "No verified partners yet." : "No partners match your search."}</h2>
            <p>
              {partners.length === 0
                ? "Verified community partners will appear here as they join ReuseConnect."
                : "Try another name, area of work, or partner type."}
            </p>
            {partners.length > 0 && (
              <button
                className="text-button"
                type="button"
                onClick={() => {
                  setSearch("");
                  setTypeFilter("all");
                }}
              >
                Clear filters
              </button>
            )}
          </section>
        ) : (
          <section className="partner-directory__grid" aria-label="Verified community partners">
            {visiblePartners.map((partner) => {
              const isExpanded = expandedPartnerId === partner._id;
              return (
                <article className="panel partner-directory-card" key={partner._id}>
                  <div className="partner-directory-card__heading">
                    <span className="partner-directory-card__icon"><Building2 size={20} /></span>
                    <div>
                      <h2>{partner.name}</h2>
                      <span>{formatStatus(partner.type)}</span>
                    </div>
                    <span className="partner-directory-card__verified" aria-label="Verified partner">
                      <ShieldCheck size={17} />
                    </span>
                  </div>
                  <p className="partner-directory-card__description">
                    {partner.description || "A verified community partner ready to receive useful donations."}
                  </p>
                  <div className="partner-directory-card__actions">
                    <button
                      className="text-button"
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => setExpandedPartnerId(isExpanded ? "" : partner._id)}
                    >
                      {isExpanded ? "Hide community feedback" : "Read community feedback"}
                    </button>
                    <Link className="text-button" to="/auth?mode=register">
                      Join to donate <ArrowRight size={14} />
                    </Link>
                  </div>
                  {isExpanded && (
                    <PartnerReviewsPanel key={partner._id} beneficiary={partner} />
                  )}
                </article>
              );
            })}
          </section>
        )}
      </main>

      <footer className="site-footer page-width">
        <Brand />
        <p>Less waste. More good in circulation.</p>
        <span>© ReuseConnect</span>
      </footer>
    </div>
  );
}
