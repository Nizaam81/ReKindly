import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import Modal from "./Modal.jsx";
import * as reuseService from "../services/reuseService.js";
import { formatStatus } from "../utils/formatters.js";

const issueCategories = [
  ["collection", "Pickup or collection"],
  ["item_condition", "Item condition or description"],
  ["partner_conduct", "Partner conduct"],
  ["other", "Other concern"],
];

export default function IssueReportForm({ donation, onCancel, onCreated }) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { category: "collection" } });

  const submitReport = async (values) => {
    try {
      await reuseService.createComplaint({
        donationId: donation._id,
        ...values,
        description: values.description.trim(),
      });
      toast.success("Your issue report has been sent to the platform team.");
      onCreated();
    } catch (error) {
      toast.error(error.message || "Could not submit this issue report.");
    }
  };

  return (
    <Modal
      title="Report an issue"
      description="Tell us what happened. A platform admin will review your report and share updates here."
      onClose={onCancel}
    >
      <form className="stacked-form" onSubmit={handleSubmit(submitReport)} noValidate>
        <div className="complaint-donation-summary">
          <strong>{donation.items?.map((item) => item.itemType).join(", ") || "Donation"}</strong>
          <span>{donation.beneficiary?.name || "Community partner"} · {formatStatus(donation.status || "donation")}</span>
        </div>
        <label className="form-field">
          <span>What is this about?</span>
          <select {...register("category", { required: "Choose an issue category." })}>
            {issueCategories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          {errors.category && <span className="field-error">{errors.category.message}</span>}
        </label>
        <label className="form-field">
          <span>Describe the issue</span>
          <textarea
            rows="5"
            maxLength="2000"
            placeholder="Include any details that will help us review what happened."
            {...register("description", {
              required: "Describe what happened.",
              validate: (value) => value.trim().length >= 10 || "Add at least 10 characters.",
            })}
          />
          {errors.description && <span className="field-error">{errors.description.message}</span>}
        </label>
        <div className="modal-actions">
          <button className="button button--quiet" type="button" onClick={onCancel}>Cancel</button>
          <button className="button button--primary" disabled={isSubmitting}>
            {isSubmitting ? "Sending…" : "Submit report"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
