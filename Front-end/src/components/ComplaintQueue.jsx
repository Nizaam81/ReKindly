import { memo, useMemo, useState } from "react";
import { ClipboardList, Flag } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import toast from "react-hot-toast";
import Modal from "./Modal.jsx";
import * as reuseService from "../services/reuseService.js";
import { formatDate, formatStatus } from "../utils/formatters.js";

const statusClass = (status = "") => `status-pill status-pill--${status}`;
const reviewStatuses = ["in_review", "resolved", "dismissed"];

const ComplaintReport = memo(function ComplaintReport({ complaint, onReview }) {
  const donation = complaint.donation;
  const items = donation?.items?.map((item) => item.itemType).join(", ");
  return (
    <article className="complaint-report">
      <div className="complaint-report__heading">
        <span className="complaint-report__icon"><Flag size={17} /></span>
        <div>
          <strong>{formatStatus(complaint.category)} · {items || "Donation"}</strong>
          <span>{complaint.reporter?.fullName || "Platform user"} · {formatDate(complaint.createdAt)}</span>
        </div>
        <span className={statusClass(complaint.status)}>{formatStatus(complaint.status)}</span>
      </div>
      <p>{complaint.description}</p>
      <div className="complaint-report__meta">
        <span>{complaint.reporterRole === "donor" ? "Donor report" : "Partner report"}</span>
        {donation?.donor?.fullName && <span>Donor: {donation.donor.fullName}</span>}
        {donation?.beneficiary?.name && <span>Partner: {donation.beneficiary.name}</span>}
      </div>
      {complaint.adminNote && (
        <div className="complaint-report__note">
          <strong>Latest note to reporter</strong>
          <span>{complaint.adminNote}</span>
        </div>
      )}
      <div className="complaint-report__actions">
        <button className="button button--small button--outline" onClick={() => onReview(complaint)}>
          Review report
        </button>
      </div>
    </article>
  );
});

export default function ComplaintQueue({ complaints, loading, onSaved }) {
  const [filter, setFilter] = useState("all");
  const [reviewTarget, setReviewTarget] = useState(null);
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm();
  const selectedStatus = useWatch({ control, name: "status" });
  const visibleComplaints = useMemo(
    () => filter === "all"
      ? complaints
      : complaints.filter((complaint) => complaint.status === filter),
    [complaints, filter],
  );

  const openReview = (complaint) => {
    setReviewTarget(complaint);
    reset({
      status: complaint.status === "open" ? "in_review" : complaint.status,
      adminNote: complaint.adminNote || "",
    });
  };
  const closeReview = () => setReviewTarget(null);

  const saveReview = async (values) => {
    try {
      const complaint = await reuseService.reviewComplaint(reviewTarget._id, {
        status: values.status,
        adminNote: values.adminNote.trim(),
      });
      onSaved(complaint);
      toast.success("Issue report updated.");
      closeReview();
    } catch (error) {
      toast.error(error.message || "Could not update this issue report.");
    }
  };

  return (
    <>
      <section className="panel admin-section complaint-queue" id="admin-issues">
        <div className="panel-heading">
          <div><span className="eyebrow">Platform oversight</span><h2>Issue reports</h2></div>
          <label className="complaint-queue__filter">
            <span className="sr-only">Filter issue reports</span>
            <select value={filter} onChange={(event) => setFilter(event.target.value)}>
              <option value="all">All statuses</option>
              <option value="open">Open</option>
              <option value="in_review">In review</option>
              <option value="resolved">Resolved</option>
              <option value="dismissed">Dismissed</option>
            </select>
          </label>
        </div>
        {loading && complaints.length === 0 ? (
          <p className="complaint-queue__message">Loading issue reports…</p>
        ) : visibleComplaints.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state__icon"><ClipboardList size={22} /></span>
            <h3>No matching issue reports.</h3>
            <p>New donor and partner reports will appear here for review.</p>
          </div>
        ) : (
          <div className="complaint-queue__list">
            {visibleComplaints.map((complaint) => (
              <ComplaintReport key={complaint._id} complaint={complaint} onReview={openReview} />
            ))}
          </div>
        )}
      </section>
      {reviewTarget && (
        <Modal
          title="Review issue report"
          description="Update the report status and share a note with the person who submitted it."
          onClose={closeReview}
        >
          <div className="complaint-review-summary">
            <strong>{formatStatus(reviewTarget.category)} · {reviewTarget.reporter?.fullName || "Platform user"}</strong>
            <p>{reviewTarget.description}</p>
          </div>
          <form className="stacked-form" onSubmit={handleSubmit(saveReview)} noValidate>
            <label className="form-field">
              <span>Review status</span>
              <select {...register("status", { required: "Choose a review status." })}>
                {reviewStatuses.map((status) => <option key={status} value={status}>{formatStatus(status)}</option>)}
              </select>
              {errors.status && <span className="field-error">{errors.status.message}</span>}
            </label>
            <label className="form-field">
              <span>Note to reporter{["resolved", "dismissed"].includes(selectedStatus) ? "" : " (optional)"}</span>
              <textarea
                rows="4"
                maxLength="1000"
                {...register("adminNote", {
                  validate: (value) =>
                    !["resolved", "dismissed"].includes(selectedStatus) ||
                    Boolean(value.trim()) ||
                    "Add a note when closing a report.",
                })}
              />
              {errors.adminNote && <span className="field-error">{errors.adminNote.message}</span>}
            </label>
            <div className="modal-actions">
              <button className="button button--quiet" type="button" onClick={closeReview}>Cancel</button>
              <button className="button button--primary" disabled={isSubmitting}>
                {isSubmitting ? "Saving…" : "Save review"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
