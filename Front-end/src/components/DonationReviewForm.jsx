import { Star } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import toast from "react-hot-toast";
import * as reuseService from "../services/reuseService.js";
import Modal from "./Modal.jsx";

export default function DonationReviewForm({ donation, onCancel, onCreated }) {
  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { rating: 0, comment: "" } });
  const rating = useWatch({ control, name: "rating" });

  const submitReview = async (values) => {
    try {
      const review = await reuseService.submitDonationReview(donation._id, {
        rating: Number(values.rating),
        comment: values.comment.trim(),
      });
      toast.success("Thanks for sharing your experience.");
      onCreated(review);
    } catch (error) {
      toast.error(error.message || "Could not submit your review.");
    }
  };

  return (
    <Modal
      title="Rate this handoff"
      description={`Your rating will be public on ${donation.beneficiary?.name || "this partner"}’s review page. You can submit one rating per completed donation.`}
      onClose={onCancel}
    >
      <form className="stacked-form" onSubmit={handleSubmit(submitReview)} noValidate>
        <fieldset className="rating-field">
          <legend>How was your donation experience?</legend>
          <input
            type="hidden"
            {...register("rating", {
              validate: (value) => (Number(value) >= 1 && Number(value) <= 5) || "Choose a rating.",
            })}
          />
          <div className="rating-field__stars" role="group" aria-label="Choose a rating from one to five stars">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                className="rating-star-button"
                type="button"
                aria-label={`${value} star${value === 1 ? "" : "s"}`}
                aria-pressed={Number(rating) === value}
                onClick={() => setValue("rating", value, { shouldValidate: true })}
              >
                <Star size={27} fill={Number(rating) >= value ? "currentColor" : "none"} />
              </button>
            ))}
          </div>
          {errors.rating && <span className="field-error">{errors.rating.message}</span>}
        </fieldset>
        <label className="form-field">
          <span>Public comment <small>Optional</small></span>
          <textarea
            rows="4"
            maxLength="1000"
            placeholder="Share what went well or what could be better."
            {...register("comment", {
              maxLength: { value: 1000, message: "Keep your comment to 1000 characters." },
            })}
          />
          {errors.comment && <span className="field-error">{errors.comment.message}</span>}
          <small>Your comment is visible to the community. Avoid including private contact details.</small>
        </label>
        <div className="modal-actions">
          <button className="button button--quiet" type="button" onClick={onCancel}>Cancel</button>
          <button className="button button--primary" disabled={isSubmitting}>
            {isSubmitting ? "Submitting…" : "Submit rating"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
