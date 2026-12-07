import { useCallback, useEffect, useState } from "react";
import { MessageSquareText, Star } from "lucide-react";
import toast from "react-hot-toast";
import * as reuseService from "../services/reuseService.js";
import { formatDate } from "../utils/formatters.js";

function RatingStars({ rating }) {
  return (
    <span className="partner-review-stars" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <Star key={value} size={14} fill={rating >= value ? "currentColor" : "none"} />
      ))}
    </span>
  );
}

export default function PartnerReviewsPanel({ beneficiary }) {
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const data = await reuseService.getBeneficiaryReviews(beneficiary._id);
      setReviews(data.reviews);
      setSummary(data.summary);
      setError("");
    } catch (requestError) {
      setError(requestError.message || "Could not load partner reviews.");
      toast.error(requestError.message || "Could not load partner reviews.");
    } finally {
      setLoading(false);
    }
  }, [beneficiary._id]);

  useEffect(() => {
    const timer = window.setTimeout(loadReviews, 0);
    return () => window.clearTimeout(timer);
  }, [loadReviews]);

  return (
    <section className="partner-reviews-panel" aria-label={`Reviews for ${beneficiary.name}`} aria-live="polite">
      <div className="partner-reviews-panel__heading">
        <div>
          <strong>Community feedback</strong>
          {summary && (
            <span>
              {summary.averageRating == null
                ? "No ratings yet"
                : `${summary.averageRating} / 5 · ${summary.ratingCount} rating${summary.ratingCount === 1 ? "" : "s"}`}
            </span>
          )}
        </div>
        {summary?.averageRating != null && <RatingStars rating={summary.averageRating} />}
      </div>
      {loading ? (
        <p className="partner-reviews-panel__message">Loading reviews…</p>
      ) : error ? (
        <p className="partner-reviews-panel__message">{error}</p>
      ) : reviews.length === 0 ? (
        <p className="partner-reviews-panel__message"><MessageSquareText size={15} /> Be the first to share feedback after a completed handoff.</p>
      ) : (
        <div className="partner-reviews-list">
          {reviews.map((review) => (
            <article className="partner-review" key={review._id}>
              <div className="partner-review__meta">
                <RatingStars rating={review.rating} />
                <time dateTime={review.createdAt}>{formatDate(review.createdAt)}</time>
              </div>
              {review.comment && <p>{review.comment}</p>}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
