import { memo } from "react";
import { CalendarDays, Flag, RefreshCw } from "lucide-react";
import { formatDate, formatStatus } from "../utils/formatters.js";

const statusClass = (status = "") => `status-pill status-pill--${status}`;

const ComplaintHistoryRow = memo(function ComplaintHistoryRow({ complaint }) {
  const donationItems = complaint.donation?.items?.map((item) => item.itemType).join(", ");
  return (
    <article className="complaint-history-row">
      <span className="complaint-history-row__icon"><Flag size={17} /></span>
      <div className="complaint-history-row__content">
        <div className="complaint-history-row__heading">
          <strong>{formatStatus(complaint.category)}</strong>
          <span className={statusClass(complaint.status)}>{formatStatus(complaint.status)}</span>
        </div>
        <span className="complaint-history-row__donation">
          {donationItems || "Donation"}{complaint.donation?.beneficiary?.name ? ` · ${complaint.donation.beneficiary.name}` : ""}
        </span>
        <p>{complaint.description}</p>
        {complaint.adminNote && (
          <div className="complaint-history-row__note">
            <strong>Platform update</strong>
            <p>{complaint.adminNote}</p>
          </div>
        )}
      </div>
      <span className="complaint-history-row__date"><CalendarDays size={14} />{formatDate(complaint.updatedAt || complaint.createdAt)}</span>
    </article>
  );
});

export default function ComplaintHistory({ complaints, loading, onRefresh }) {
  return (
    <section className="panel complaint-history">
      <div className="panel-heading">
        <div><span className="eyebrow">Follow-up</span><h2>My issue reports</h2></div>
        <div className="complaint-history__actions">
          <span className="panel-heading__count">{complaints.length} recent</span>
          <button
            className="icon-button"
            type="button"
            aria-label="Refresh issue report status"
            onClick={onRefresh}
            disabled={loading}
          >
            <RefreshCw size={15} />
          </button>
        </div>
      </div>
      {loading && complaints.length === 0 ? (
        <p className="complaint-history__message">Loading issue reports…</p>
      ) : complaints.length === 0 ? (
        <div className="complaint-history__message">
          <Flag size={19} />
          <span>You have not reported an issue. Reports you submit will be tracked here.</span>
        </div>
      ) : (
        <div className="complaint-history__list">
          {complaints.map((complaint) => <ComplaintHistoryRow key={complaint._id} complaint={complaint} />)}
        </div>
      )}
    </section>
  );
}
