import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  ArrowDownLeft,
  ArrowRight,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock3,
  Download,
  Flag,
  Home,
  LogOut,
  MapPin,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Shirt,
  Sparkles,
  Star,
  TrendingUp,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import toast from "react-hot-toast";
import Brand from "../components/Brand.jsx";
import BeneficiaryProfileForm from "../components/BeneficiaryProfileForm.jsx";
import CategoryManager from "../components/CategoryManager.jsx";
import ComplaintHistory from "../components/ComplaintHistory.jsx";
import ComplaintQueue from "../components/ComplaintQueue.jsx";
import DonationReviewForm from "../components/DonationReviewForm.jsx";
import IssueReportForm from "../components/IssueReportForm.jsx";
import Modal from "../components/Modal.jsx";
import NotificationCenter from "../components/NotificationCenter.jsx";
import PageLoader from "../components/PageLoader.jsx";
import PartnerReviewsPanel from "../components/PartnerReviewsPanel.jsx";
import ProfileForm from "../components/ProfileForm.jsx";
import { signOut } from "../app/authSlice.js";
import * as reuseService from "../services/reuseService.js";
import { donationRules } from "../validations/authRules.js";
import { buildDonationReportCsv, downloadCsv } from "../utils/donationReport.js";
import { formatDate, formatStatus, getInitials } from "../utils/formatters.js";

const statusClass = (status = "") => `status-pill status-pill--${status}`;
const downloadDonationReport = async (donations, filenamePrefix) => {
  const collectionRequests = await reuseService.listCollectionRequests();
  const report = buildDonationReportCsv(donations, collectionRequests);
  const dateStamp = new Date().toISOString().slice(0, 10);
  downloadCsv(report, `${filenamePrefix}-${dateStamp}.csv`);
};
const donationStatuses = [
  "requested",
  "accepted",
  "scheduled",
  "collected",
  "received",
  "completed",
];
const donationStages = [
  { status: "requested", label: "Request submitted", dateField: "createdAt" },
  { status: "accepted", label: "Partner accepted", dateField: "acceptedAt" },
  { status: "scheduled", label: "Pickup scheduled", dateField: "scheduledDate" },
  { status: "collected", label: "Items collected", dateField: "collectedAt" },
  { status: "received", label: "Recipient confirmed", dateField: "receivedAt" },
  { status: "completed", label: "Handoff complete", dateField: "completedAt" },
];

const StatCard = memo(function StatCard({ icon: Icon, label, value, note, tone }) {
  return (
    <article className={`stat-card stat-card--${tone}`}>
      <div className="stat-card__top"><span className="stat-card__icon"><Icon size={19} /></span><span>{note}</span></div>
      <strong>{value}</strong>
      <span className="stat-card__label">{label}</span>
    </article>
  );
});

function DashboardShell({ user, children }) {
  const dispatch = useDispatch();
  const [editingProfile, setEditingProfile] = useState(false);

  const handleSignOut = async () => {
    try {
      await dispatch(signOut()).unwrap();
      toast.success("You’re signed out.");
    } catch (error) {
      toast.error(error || "You were signed out locally, but the server could not end the session.");
    }
  };

  return (
    <div className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <Brand />
        <div className="dashboard-sidebar__section-label">YOUR SPACE</div>
        <div className="dashboard-sidebar__link dashboard-sidebar__link--active">
          <Home size={18} /> Overview
        </div>
        <div className="dashboard-sidebar__link"><Package size={18} /> My donations</div>
        <div className="dashboard-sidebar__link"><MapPin size={18} /> Pickup addresses</div>
        <div className="dashboard-sidebar__bottom">
          <div className="sidebar-help">
            <Sparkles size={18} />
            <strong>Good things add up.</strong>
            <p>Every useful item kept in circulation is a little less waste.</p>
          </div>
          <button className="sidebar-signout" onClick={handleSignOut}>
            <LogOut size={17} /> Sign out
          </button>
        </div>
      </aside>
      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <Brand />
          <div className="dashboard-topbar__actions">
            <NotificationCenter />
            <div className="dashboard-topbar__user">
              <div className="user-avatar">{getInitials(user.fullName)}</div>
              <span>{user.fullName}</span>
              <button className="icon-button" aria-label="Edit profile" onClick={() => setEditingProfile(true)}><Pencil size={16} /></button>
              <button className="icon-button" aria-label="Sign out" onClick={handleSignOut}><LogOut size={17} /></button>
            </div>
          </div>
        </header>
        {children}
      </div>
      {editingProfile && <ProfileForm user={user} onCancel={() => setEditingProfile(false)} />}
    </div>
  );
}

function AddressForm({ onSaved, onCancel }) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  const onSubmit = async (values) => {
    try {
      await reuseService.createLocation(values);
      toast.success("Pickup address saved.");
      onSaved();
    } catch (error) {
      toast.error(error.message || "Could not save this address.");
    }
  };

  return (
    <Modal title="Add a pickup address" description="Choose where a community partner can collect your items." onClose={onCancel}>
      <form className="stacked-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <label className="form-field"><span>Address label</span><input maxLength="60" placeholder="Home, office…" {...register("label", requiredText("Add a short label"))} /><FieldError>{errors.label?.message}</FieldError></label>
        <label className="form-field"><span>Address line 1</span><input maxLength="200" autoComplete="address-line1" {...register("addressLine1", requiredText("Address is required"))} /><FieldError>{errors.addressLine1?.message}</FieldError></label>
        <label className="form-field"><span>Address line 2 <small>Optional</small></span><input maxLength="200" autoComplete="address-line2" {...register("addressLine2")} /></label>
        <div className="form-grid form-grid--three">
          <label className="form-field"><span>City</span><input maxLength="100" autoComplete="address-level2" {...register("city", requiredText("City is required"))} /><FieldError>{errors.city?.message}</FieldError></label>
          <label className="form-field"><span>State / region</span><input maxLength="100" autoComplete="address-level1" {...register("state", requiredText("State is required"))} /><FieldError>{errors.state?.message}</FieldError></label>
          <label className="form-field"><span>Postal code</span><input maxLength="20" autoComplete="postal-code" {...register("postalCode", requiredText("Postal code is required"))} /><FieldError>{errors.postalCode?.message}</FieldError></label>
        </div>
        <label className="form-field"><span>Country</span><input maxLength="100" autoComplete="country-name" {...register("country", requiredText("Country is required"))} /><FieldError>{errors.country?.message}</FieldError></label>
        <label className="checkbox-field"><input type="checkbox" {...register("isDefault")} /><span>Make this my default pickup address</span></label>
        <div className="modal-actions">
          <button className="button button--quiet" type="button" onClick={onCancel}>Cancel</button>
          <button className="button button--primary" disabled={isSubmitting}>{isSubmitting ? "Saving…" : "Save address"}</button>
        </div>
      </form>
    </Modal>
  );
}

function FieldError({ children }) {
  return children ? <span className="field-error">{children}</span> : null;
}

const requiredText = (message) => ({
  required: message,
  validate: (value) => Boolean(value.trim()) || message,
});

function DonationForm({ beneficiaries, locations, categories, categoriesLoading, onCreated, onCancel }) {
  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      category: categories[0]?.slug || "",
      condition: "good",
      quantity: 1,
      timeSlot: "morning",
    },
  });
  const selectedCategorySlug = useWatch({ control, name: "category" });
  const selectedBeneficiaryId = useWatch({ control, name: "beneficiaryId" });
  const selectedCategory = categories.find((category) => category.slug === selectedCategorySlug);
  const selectedBeneficiary = beneficiaries.find(
    (beneficiary) => beneficiary._id === selectedBeneficiaryId,
  );
  const [reviewPanelBeneficiaryId, setReviewPanelBeneficiaryId] = useState("");

  useEffect(() => {
    if (categories.length > 0 && !categories.some((category) => category.slug === selectedCategorySlug)) {
      setValue("category", categories[0].slug);
    }
  }, [categories, selectedCategorySlug, setValue]);

  useEffect(() => {
    setValue("itemType", "");
  }, [selectedCategorySlug, setValue]);

  const onSubmit = async (values) => {
    const { category, itemType, quantity, condition, itemDescription, ...donation } = values;
    try {
      await reuseService.createDonation({
        ...donation,
        items: [{
          category,
          itemType,
          quantity: Number(quantity),
          condition,
          description: itemDescription,
        }],
      });
      toast.success("Your donation request is on its way.");
      onCreated();
    } catch (error) {
      toast.error(error.message || "Could not create your donation.");
    }
  };

  return (
    <Modal
      title="List something to pass on"
      description="Tell your chosen partner what you have and when pickup works for you."
      onClose={onCancel}
    >
      {categoriesLoading ? (
        <div className="form-prerequisite"><ShieldCheck size={20} /><p>Loading donation options…</p></div>
      ) : categories.length === 0 || beneficiaries.length === 0 || locations.length === 0 ? (
        <div className="form-prerequisite">
          <ShieldCheck size={20} />
          <p>
            {categories.length === 0
              ? "There are no active donation categories yet. Please check back soon."
              : beneficiaries.length === 0
                ? "There are no verified community partners to select yet."
                : locations.length === 0
                  ? "Add a pickup address before scheduling a donation."
                  : "Donation options are unavailable right now."}
          </p>
        </div>
      ) : (
        <form className="stacked-form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <label className="form-field">
            <span>Send this donation to</span>
            <select {...register("beneficiaryId", { required: "Choose a community partner" })}>
              <option value="">Choose a verified partner</option>
              {beneficiaries.map((beneficiary) => (
                <option key={beneficiary._id} value={beneficiary._id}>{beneficiary.name} · {formatStatus(beneficiary.type)}</option>
              ))}
            </select>
            <FieldError>{errors.beneficiaryId?.message}</FieldError>
          </label>
          {selectedBeneficiary && (
            <div className="partner-review-access">
              <button
                className="text-button"
                type="button"
                aria-expanded={reviewPanelBeneficiaryId === selectedBeneficiary._id}
                onClick={() =>
                  setReviewPanelBeneficiaryId((currentId) =>
                    currentId === selectedBeneficiary._id ? "" : selectedBeneficiary._id,
                  )
                }
              >
                <Star size={14} /> {reviewPanelBeneficiaryId === selectedBeneficiary._id ? "Hide community feedback" : "Read community feedback"}
              </button>
              {reviewPanelBeneficiaryId === selectedBeneficiary._id && (
                <PartnerReviewsPanel key={selectedBeneficiary._id} beneficiary={selectedBeneficiary} />
              )}
            </div>
          )}
          <label className="form-field">
            <span>Pickup address</span>
            <select {...register("locationId", { required: "Choose a pickup address" })}>
              <option value="">Choose an address</option>
              {locations.map((location) => (
                <option key={location._id} value={location._id}>{location.label} · {location.city}</option>
              ))}
            </select>
            <FieldError>{errors.locationId?.message}</FieldError>
          </label>
          <div className="form-grid">
            <label className="form-field">
              <span>Category</span>
              <select {...register("category", { required: "Choose a category" })}>
                <option value="">Choose a category</option>
                {categories.map((category) => <option key={category._id} value={category.slug}>{category.name}</option>)}
              </select>
              <FieldError>{errors.category?.message}</FieldError>
            </label>
            <label className="form-field">
              <span>Item type</span>
              <select {...register("itemType", { required: "Choose an item type" })} disabled={!selectedCategory}>
                <option value="">Choose an item type</option>
                {selectedCategory?.itemTypes.map((itemType) => <option key={itemType} value={itemType}>{itemType}</option>)}
              </select>
              <FieldError>{errors.itemType?.message}</FieldError>
            </label>
          </div>
          <div className="form-grid">
            <label className="form-field"><span>Quantity</span><input type="number" min="1" max="10000" {...register("quantity", { required: "Add a quantity", min: { value: 1, message: "Quantity must be at least one" }, valueAsNumber: true })} /><FieldError>{errors.quantity?.message}</FieldError></label>
            <label className="form-field"><span>Condition</span><select {...register("condition", { required: true })}><option value="new">New</option><option value="gently_used">Gently used</option><option value="good">Good</option><option value="fair">Fair</option></select></label>
          </div>
          <label className="form-field"><span>Item notes <small>Optional</small></span><textarea rows="2" placeholder="Anything your recipient should know?" {...register("itemDescription")} /></label>
          <div className="form-grid">
            <label className="form-field"><span>Preferred pickup date</span><input type="date" {...register("preferredDate", donationRules.preferredDate)} /><FieldError>{errors.preferredDate?.message}</FieldError></label>
            <label className="form-field"><span>Time slot</span><select {...register("timeSlot", { required: true })}><option value="morning">Morning</option><option value="afternoon">Afternoon</option><option value="evening">Evening</option></select></label>
          </div>
          <label className="form-field"><span>Pickup note <small>Optional</small></span><textarea rows="2" placeholder="Gate code, access notes…" {...register("notes")} /></label>
          <div className="modal-actions">
            <button className="button button--quiet" type="button" onClick={onCancel}>Cancel</button>
            <button className="button button--primary" disabled={isSubmitting}>{isSubmitting ? "Sending…" : "Request pickup"}</button>
          </div>
        </form>
      )}
    </Modal>
  );
}

function DonationTimeline({ donation, request }) {
  if (!request) {
    return <p className="donation-tracking__unavailable">Collection tracking is not available for this donation.</p>;
  }

  const isCancelled = request.status === "cancelled";
  const isDeclined = request.status === "declined";
  const isTerminal = isCancelled || isDeclined;
  const progressStatus = isDeclined
    ? "requested"
    : isCancelled
    ? request.scheduledDate
      ? "scheduled"
      : request.acceptedAt
        ? "accepted"
        : "requested"
    : request.status;
  const progressIndex = donationStatuses.indexOf(progressStatus);
  const currentIndex = progressIndex < 0 ? 0 : progressIndex;

  return (
    <div className="donation-row__tracking">
      {isTerminal && (
        <div className={`donation-tracking__cancelled${isDeclined ? " donation-tracking__declined" : ""}`}>
          <strong>{isDeclined ? "Request declined" : "Collection cancelled"}</strong>
          {(isDeclined ? request.declinedAt : request.cancelledAt) && (
            <span>{formatDate(isDeclined ? request.declinedAt : request.cancelledAt)}</span>
          )}
          {request.statusNote && <p>{request.statusNote}</p>}
        </div>
      )}
      <ol className="donation-timeline" aria-label="Collection progress">
        {donationStages.map((stage, index) => {
          const reached = index <= currentIndex;
          const isCurrent = !isTerminal && index === currentIndex;
          const isComplete = index < currentIndex || (isTerminal && reached) || request.status === "completed";
          const stepDate = stage.status === "requested"
            ? request.createdAt || donation.createdAt
            : request[stage.dateField];
          const stepDescription = stage.status === "scheduled" && stepDate
            ? `${formatDate(stepDate)} pickup · ${formatStatus(request.timeSlot)}`
            : stepDate
              ? formatDate(stepDate)
              : "";

          return (
            <li
              className={`donation-timeline__step${isComplete ? " donation-timeline__step--complete" : ""}${isCurrent ? " donation-timeline__step--current" : ""}`}
              key={stage.status}
              aria-current={isCurrent ? "step" : undefined}
            >
              <span className="donation-timeline__marker" aria-hidden="true">
                {isComplete ? <Check size={13} /> : isCurrent ? <Clock3 size={13} /> : <Circle size={11} />}
              </span>
              <span className="donation-timeline__label">{stage.label}</span>
              {stepDescription && <span className="donation-timeline__date">{stepDescription}</span>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

const DonationRow = memo(function DonationRow({
  donation,
  request,
  onReport,
  onRate,
  onCancel,
  cancellingRequestId,
}) {
  const [trackingExpanded, setTrackingExpanded] = useState(false);
  const itemCount = donation.items?.reduce((total, item) => total + item.quantity, 0) || 0;
  const canCancel = ["requested", "accepted", "scheduled"].includes(request?.status);
  return (
    <article className="donation-row">
      <span className="donation-row__icon"><Shirt size={19} /></span>
      <div className="donation-row__main">
        <strong>{donation.items?.map((item) => item.itemType).join(", ") || "Donation request"}</strong>
        <span>{donation.beneficiary?.name || "Community partner"} · {itemCount} item{itemCount === 1 ? "" : "s"}</span>
        <div className="donation-row__actions">
          <button
            className="text-button donation-row__track"
            type="button"
            aria-expanded={trackingExpanded}
            onClick={() => setTrackingExpanded((expanded) => !expanded)}
          >
            <Clock3 size={13} />
            {trackingExpanded ? "Hide tracking" : "Track collection"}
            {trackingExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
          <button className="text-button donation-row__report" type="button" onClick={() => onReport(donation)}>
            <Flag size={13} /> Report an issue
          </button>
          {canCancel && (
            <button
              className="text-button donation-row__cancel"
              type="button"
              onClick={() => onCancel(donation, request)}
              disabled={cancellingRequestId === request._id}
            >
              <XCircle size={13} /> Cancel pickup
            </button>
          )}
          {donation.status === "completed" && (
            donation.review?.rating ? (
              <span className="donation-row__reviewed">
                <Star size={13} fill="currentColor" /> Rated {donation.review.rating}/5
              </span>
            ) : (
              <button className="text-button donation-row__rate" type="button" onClick={() => onRate(donation)}>
                <Star size={13} /> Rate handoff
              </button>
            )
          )}
        </div>
      </div>
      <div className="donation-row__date"><CalendarDays size={15} />{formatDate(request?.scheduledDate || request?.preferredDate || donation.createdAt)}</div>
      <span className={statusClass(donation.status)}>{formatStatus(donation.status)}</span>
      {trackingExpanded && <DonationTimeline donation={donation} request={request} />}
    </article>
  );
});

function DonorDashboard({ user }) {
  const [donations, setDonations] = useState([]);
  const [requests, setRequests] = useState([]);
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [locations, setLocations] = useState([]);
  const [categories, setCategories] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showDonationForm, setShowDonationForm] = useState(false);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [locationToDelete, setLocationToDelete] = useState(null);
  const [workingLocationId, setWorkingLocationId] = useState("");
  const [complaintTarget, setComplaintTarget] = useState(null);
  const [ratingTarget, setRatingTarget] = useState(null);
  const [cancellationTarget, setCancellationTarget] = useState(null);
  const [cancellingRequestId, setCancellingRequestId] = useState("");
  const [exportingHistory, setExportingHistory] = useState(false);
  const [donationSearch, setDonationSearch] = useState("");
  const [donationStatusFilter, setDonationStatusFilter] = useState("all");

  const loadData = useCallback(async () => {
    try {
      const [nextDonations, nextRequests, nextBeneficiaries, nextLocations, nextCategories, nextComplaints] = await Promise.all([
        reuseService.listDonations(),
        reuseService.listCollectionRequests(),
        reuseService.listBeneficiaries(),
        reuseService.listLocations(),
        reuseService.listCategories(),
        reuseService.listComplaints(),
      ]);
      setDonations(nextDonations);
      setRequests(nextRequests);
      setBeneficiaries(nextBeneficiaries);
      setLocations(nextLocations);
      setCategories(nextCategories);
      setComplaints(nextComplaints);
      setError("");
    } catch (requestError) {
      setError(requestError.message || "We couldn’t load your dashboard.");
      toast.error(requestError.message || "We couldn’t load your dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshData = useCallback(() => {
    setLoading(true);
    setError("");
    return loadData();
  }, [loadData]);

  useEffect(() => {
    const timer = window.setTimeout(loadData, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const requestByDonationId = useMemo(
    () => new Map(requests.map((request) => [request.donation?._id, request])),
    [requests],
  );
  const visibleDonations = useMemo(() => {
    const search = donationSearch.trim().toLowerCase();
    return donations.filter((donation) => {
      const matchesStatus = donationStatusFilter === "all" ||
        (donationStatusFilter === "active"
          ? !["completed", "cancelled", "declined"].includes(donation.status)
          : donation.status === donationStatusFilter);
      const searchableText = [
        donation.beneficiary?.name,
        donation.status,
        ...(donation.items || []).map((item) => item.itemType),
      ].filter(Boolean).join(" ").toLowerCase();
      const matchesSearch = !search || searchableText.includes(search);
      return matchesStatus && matchesSearch;
    });
  }, [donationSearch, donationStatusFilter, donations]);
  const openComplaintForm = useCallback((donation) => setComplaintTarget(donation), []);
  const openRatingForm = useCallback((donation) => setRatingTarget(donation), []);
  const exportDonationHistory = useCallback(async () => {
    setExportingHistory(true);
    try {
      await downloadDonationReport(donations, "reuseconnect-my-donations");
      toast.success(`Downloaded ${donations.length} donation${donations.length === 1 ? "" : "s"}.`);
    } catch (requestError) {
      toast.error(requestError.message || "Could not download your donation history.");
    } finally {
      setExportingHistory(false);
    }
  }, [donations]);
  const openCancellationConfirmation = useCallback((donation, request) => {
    setCancellationTarget({ donation, request });
  }, []);
  const cancelPickup = useCallback(async () => {
    if (!cancellationTarget) return;
    const { donation, request } = cancellationTarget;
    setCancellingRequestId(request._id);
    try {
      const updatedRequest = await reuseService.updateCollectionStatus(request._id, {
        status: "cancelled",
      });
      if (updatedRequest?.status !== "cancelled") {
        throw new Error("The server did not confirm the pickup cancellation.");
      }
      setRequests((current) =>
        current.map((entry) =>
          entry._id === updatedRequest._id
            ? {
                ...entry,
                ...updatedRequest,
                donation: entry.donation,
                donor: entry.donor,
                beneficiary: entry.beneficiary,
              }
            : entry,
        ),
      );
      setDonations((current) =>
        current.map((entry) =>
          entry._id === donation._id ? { ...entry, status: "cancelled" } : entry,
        ),
      );
      setCancellationTarget(null);
      toast.success("Pickup cancelled. Your partner has been notified.");
    } catch (requestError) {
      toast.error(requestError.message || "Could not cancel this pickup.");
    } finally {
      setCancellingRequestId("");
    }
  }, [cancellationTarget]);
  const makeDefaultAddress = useCallback(async (location) => {
    setWorkingLocationId(location._id);
    try {
      const savedLocation = await reuseService.setDefaultLocation(location._id);
      if (!savedLocation?.isDefault) {
        throw new Error("The server did not confirm the default address change.");
      }
      toast.success(`${location.label} is now your default pickup address.`);
      await refreshData();
    } catch (requestError) {
      toast.error(requestError.message || "Could not update your default address.");
    } finally {
      setWorkingLocationId("");
    }
  }, [refreshData]);

  const deleteSelectedAddress = useCallback(async () => {
    if (!locationToDelete) return;
    setWorkingLocationId(locationToDelete._id);
    try {
      await reuseService.deleteLocation(locationToDelete._id);
      toast.success("Pickup address deleted.");
      setLocationToDelete(null);
      await refreshData();
    } catch (requestError) {
      toast.error(requestError.message || "Could not delete this address.");
    } finally {
      setWorkingLocationId("");
    }
  }, [locationToDelete, refreshData]);
  const stats = useMemo(() => {
    const itemCount = donations.reduce(
      (total, donation) => total + (donation.items || []).reduce((sum, item) => sum + item.quantity, 0),
      0,
    );
    const activeCount = donations.filter(
      (donation) => !["completed", "cancelled", "declined"].includes(donation.status),
    ).length;
    return { donationCount: donations.length, itemCount, activeCount };
  }, [donations]);

  return (
    <DashboardShell user={user}>
      <main className="dashboard-content">
        <div className="dashboard-heading">
          <div>
            <span className="eyebrow">Your donor space</span>
            <h1>Good to see you, {user.fullName.split(" ")[0]}.</h1>
            <p>Small things shared can make a meaningful difference.</p>
          </div>
          <button className="button button--primary" onClick={() => setShowDonationForm(true)}>
            <Plus size={18} /> Start a donation
          </button>
        </div>

        <section className="stats-grid" aria-label="Donation summary">
          <StatCard icon={Package} label="Donations started" value={stats.donationCount} note="Your history" tone="sage" />
          <StatCard icon={Shirt} label="Useful items shared" value={stats.itemCount} note="Across all donations" tone="peach" />
          <StatCard icon={Clock3} label="Pickups in progress" value={stats.activeCount} note="We’ll keep you posted" tone="blue" />
        </section>

        <div className="dashboard-columns">
          <section className="panel donation-panel">
            <div className="panel-heading">
              <div><span className="eyebrow">Your activity</span><h2>Donation history</h2></div>
              <div className="donation-history-heading-actions">
                <span className="panel-heading__count">{visibleDonations.length} of {donations.length}</span>
                <button
                  className="button button--small button--outline"
                  type="button"
                  onClick={exportDonationHistory}
                  disabled={loading || exportingHistory || donations.length === 0}
                  title="Download your complete donation history, regardless of current filters."
                >
                  <Download size={14} /> {exportingHistory ? "Preparing…" : "Export all CSV"}
                </button>
              </div>
            </div>
            <div className="donation-history-toolbar">
              <label className="donation-history-search">
                <span className="sr-only">Search donation history</span>
                <Search size={16} aria-hidden="true" />
                <input
                  type="search"
                  value={donationSearch}
                  onChange={(event) => setDonationSearch(event.target.value)}
                  placeholder="Search items or partners"
                />
              </label>
              <label className="donation-history-filter">
                <span className="sr-only">Filter donation history by status</span>
                <select value={donationStatusFilter} onChange={(event) => setDonationStatusFilter(event.target.value)}>
                  <option value="all">All statuses</option>
                  <option value="active">In progress</option>
                  {donationStatuses.map((status) => (
                    <option key={status} value={status}>{formatStatus(status)}</option>
                  ))}
                  <option value="cancelled">Cancelled</option>
                  <option value="declined">Declined</option>
                </select>
              </label>
            </div>
            {loading ? <PageLoader label="Loading your donations" /> : error ? (
              <div className="inline-error"><p>{error}</p><button className="text-button" onClick={refreshData}>Try again</button></div>
            ) : donations.length === 0 ? (
              <div className="empty-state">
                <span className="empty-state__icon"><ArrowDownLeft size={22} /></span>
                <h3>Your next good thing starts here.</h3>
                <p>List useful items and choose a verified community partner for pickup.</p>
                <button className="text-button" onClick={() => setShowDonationForm(true)}>Create a donation <ArrowRight size={15} /></button>
              </div>
            ) : visibleDonations.length === 0 ? (
              <div className="donation-history-empty">
                <p>No donations match these filters.</p>
                <button className="text-button" onClick={() => {
                  setDonationSearch("");
                  setDonationStatusFilter("all");
                }}>Clear filters</button>
              </div>
            ) : (
              <div className="donation-list">
                {visibleDonations.map((donation) => (
                  <DonationRow
                    key={donation._id}
                    donation={donation}
                    request={requestByDonationId.get(donation._id)}
                    onReport={openComplaintForm}
                    onRate={openRatingForm}
                    onCancel={openCancellationConfirmation}
                    cancellingRequestId={cancellingRequestId}
                  />
                ))}
              </div>
            )}
          </section>

          <aside className="dashboard-side">
            <section className="partner-card">
              <span className="partner-card__icon"><ShieldCheck size={21} /></span>
              <span className="eyebrow">Thoughtful by design</span>
              <h2>Good hands, clear updates.</h2>
              <p>Your donation goes to a verified partner, and every pickup has a status you can follow.</p>
              <span className="partner-card__foot"><Check size={15} /> Transparent from doorstep onward</span>
            </section>
            <section className="panel address-panel">
              <div className="panel-heading panel-heading--compact">
                <div><span className="eyebrow">Collection details</span><h2>Pickup addresses</h2></div>
                <button className="icon-button icon-button--green" onClick={() => setShowAddressForm(true)} aria-label="Add pickup address"><Plus size={17} /></button>
              </div>
              {locations.length === 0 ? (
                <p className="address-empty">Add an address to make doorstep pickup easy to schedule.</p>
              ) : locations.map((location) => (
                <div className="address-item" key={location._id}>
                  <MapPin size={16} />
                  <div className="address-item__details"><strong>{location.label}</strong><span>{location.addressLine1}, {location.city}, {location.state}</span></div>
                  <div className="address-item__actions">
                    {location.isDefault ? (
                      <span className="address-default">Default</span>
                    ) : (
                      <button
                        className="text-button address-action"
                        onClick={() => makeDefaultAddress(location)}
                        disabled={workingLocationId === location._id}
                      >
                        Make default
                      </button>
                    )}
                    <button
                      className="icon-button address-delete"
                      aria-label={`Delete ${location.label} address`}
                      title="Delete address"
                      onClick={() => setLocationToDelete(location)}
                      disabled={workingLocationId === location._id}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
              <button className="text-button address-add" onClick={() => setShowAddressForm(true)}>
                Add a pickup address <ArrowRight size={15} />
              </button>
            </section>
          </aside>
        </div>
        <ComplaintHistory complaints={complaints} loading={loading} onRefresh={refreshData} />
      </main>
      {showDonationForm && (
        <DonationForm
          beneficiaries={beneficiaries}
          locations={locations}
          categories={categories}
          categoriesLoading={loading}
          onCancel={() => setShowDonationForm(false)}
          onCreated={() => {
            setShowDonationForm(false);
            refreshData();
          }}
        />
      )}
      {showAddressForm && (
        <AddressForm
          onCancel={() => setShowAddressForm(false)}
          onSaved={() => {
            setShowAddressForm(false);
            refreshData();
          }}
        />
      )}
      {locationToDelete && (
        <Modal
          title="Delete this pickup address?"
          description="Addresses referenced by donation history cannot be deleted. This action cannot be undone."
          onClose={() => setLocationToDelete(null)}
        >
          <div className="modal-actions">
            <button className="button button--quiet" onClick={() => setLocationToDelete(null)} disabled={workingLocationId === locationToDelete._id}>Keep address</button>
            <button className="button button--primary" onClick={deleteSelectedAddress} disabled={workingLocationId === locationToDelete._id}>
              {workingLocationId === locationToDelete._id ? "Deleting…" : "Delete address"}
            </button>
          </div>
        </Modal>
      )}
      {complaintTarget && (
        <IssueReportForm
          donation={complaintTarget}
          onCancel={() => setComplaintTarget(null)}
          onCreated={() => {
            setComplaintTarget(null);
            refreshData();
          }}
        />
      )}
      {ratingTarget && (
        <DonationReviewForm
          donation={ratingTarget}
          onCancel={() => setRatingTarget(null)}
          onCreated={(review) => {
            setDonations((current) =>
              current.map((donation) =>
                donation._id === ratingTarget._id
                  ? { ...donation, review }
                  : donation,
              ),
            );
            setRatingTarget(null);
          }}
        />
      )}
      {cancellationTarget && (
        <Modal
          title="Cancel this pickup?"
          description={`This will cancel the collection request with ${cancellationTarget.donation.beneficiary?.name || "your community partner"} and send them an update. This cannot be undone.`}
          onClose={() => {
            if (!cancellingRequestId) setCancellationTarget(null);
          }}
        >
          <div className="modal-actions">
            <button
              className="button button--quiet"
              type="button"
              onClick={() => setCancellationTarget(null)}
              disabled={Boolean(cancellingRequestId)}
            >
              Keep pickup
            </button>
            <button
              className="button button--primary"
              type="button"
              onClick={cancelPickup}
              disabled={Boolean(cancellingRequestId)}
            >
              {cancellingRequestId ? "Cancelling…" : "Confirm cancellation"}
            </button>
          </div>
        </Modal>
      )}
    </DashboardShell>
  );
}

function BeneficiaryOnboarding({ onCreated }) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  const onSubmit = async (values) => {
    try {
      await reuseService.onboardBeneficiary(values);
      toast.success("Your profile is submitted for verification.");
      onCreated();
    } catch (error) {
      toast.error(error.message || "We couldn’t submit your profile.");
    }
  };

  return (
    <section className="panel onboarding-panel">
      <span className="onboarding-panel__icon"><Users size={22} /></span>
      <span className="eyebrow">Community partner onboarding</span>
      <h2>Tell us about your organization.</h2>
      <p>Share your details to begin verification. You’ll be able to receive donation requests once approved.</p>
      <form className="onboarding-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <label className="form-field"><span>Organization or beneficiary name</span><input maxLength="150" {...register("name", requiredText("Enter a name"))} /><FieldError>{errors.name?.message}</FieldError></label>
        <div className="form-grid">
          <label className="form-field"><span>Organization type</span><select {...register("type", { required: true })}><option value="ngo">NGO</option><option value="orphanage">Orphanage</option><option value="individual">Individual beneficiary</option></select></label>
          <label className="form-field"><span>Registration number <small>Optional</small></span><input maxLength="100" {...register("registrationNumber")} /></label>
        </div>
        <div className="form-grid">
          <label className="form-field"><span>Contact person</span><input maxLength="100" {...register("contactName", requiredText("Enter a contact name"))} /><FieldError>{errors.contactName?.message}</FieldError></label>
          <label className="form-field"><span>Contact phone</span><input maxLength="30" {...register("phone", requiredText("Enter a contact phone"))} /><FieldError>{errors.phone?.message}</FieldError></label>
        </div>
        <label className="form-field"><span>Organization email</span><input type="email" maxLength="254" {...register("email", { required: "Enter an email", pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Enter a valid email" } })} /><FieldError>{errors.email?.message}</FieldError></label>
        <label className="form-field"><span>About your work <small>Optional</small></span><textarea rows="3" maxLength="2000" {...register("description")} /></label>
        <button className="button button--primary" disabled={isSubmitting}>{isSubmitting ? "Submitting…" : "Submit for verification"}</button>
      </form>
    </section>
  );
}

function SchedulePickupForm({ request, isWorking, onSchedule, isRescheduling = false }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      scheduledDate: (isRescheduling ? request.scheduledDate : request.preferredDate)?.slice(0, 10) || "",
      timeSlot: request.timeSlot,
    },
  });

  return (
    <form className="request-schedule-form" onSubmit={handleSubmit(onSchedule)} noValidate>
      <label className="request-schedule-form__date">
        <span className="sr-only">Scheduled pickup date</span>
        <input
          type="date"
          {...register("scheduledDate", {
            required: "Choose a pickup date",
            validate: (value) =>
              new Date(`${value}T23:59:59`) > new Date() || "Choose a future date",
          })}
        />
      </label>
      <label className="request-schedule-form__slot">
        <span className="sr-only">Pickup time slot</span>
        <select {...register("timeSlot", { required: true })}>
          <option value="morning">Morning</option>
          <option value="afternoon">Afternoon</option>
          <option value="evening">Evening</option>
        </select>
      </label>
      {errors.scheduledDate && <FieldError>{errors.scheduledDate.message}</FieldError>}
      <button className="button button--small button--outline" disabled={isWorking}>
        {isWorking ? "Saving…" : isRescheduling ? "Reschedule pickup" : "Schedule pickup"} <ArrowRight size={15} />
      </button>
    </form>
  );
}

function DeclineRequestForm({ request, isWorking, onCancel, onDecline }) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  return (
    <Modal
      title="Decline donation request"
      description={`Tell ${request.donor?.fullName || "the donor"} why ${request.beneficiary?.name || "your organization"} cannot accept this request. This reason will be shared with the donor.`}
      onClose={onCancel}
    >
      <form
        className="stacked-form"
        onSubmit={handleSubmit(({ statusNote }) => onDecline(request, statusNote.trim()))}
        noValidate
      >
        <label className="form-field">
          <span>Reason for declining</span>
          <textarea
            rows="4"
            maxLength="1000"
            {...register("statusNote", {
              required: "Explain why you cannot accept this request.",
              validate: (value) => Boolean(value.trim()) || "Enter a useful reason for the donor.",
              maxLength: { value: 1000, message: "Keep the reason to 1000 characters." },
            })}
          />
          <FieldError>{errors.statusNote?.message}</FieldError>
        </label>
        <div className="modal-actions">
          <button className="button button--quiet" type="button" onClick={onCancel} disabled={isWorking || isSubmitting}>
            Keep request
          </button>
          <button className="button button--primary" disabled={isWorking || isSubmitting}>
            {isWorking || isSubmitting ? "Declining…" : "Decline request"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function RecipientDashboard({ user }) {
  const [beneficiary, setBeneficiary] = useState(undefined);
  const [requests, setRequests] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState(null);
  const [error, setError] = useState("");
  const [complaintTarget, setComplaintTarget] = useState(null);
  const [declineTarget, setDeclineTarget] = useState(null);
  const [editingBeneficiary, setEditingBeneficiary] = useState(false);
  const [requestSearch, setRequestSearch] = useState("");
  const [requestStatusFilter, setRequestStatusFilter] = useState("all");

  const loadData = useCallback(async () => {
    try {
      const [profile, collectionRequests, issueReports] = await Promise.all([
        reuseService.getMyBeneficiary().catch((requestError) => {
          if (requestError.status === 404) return null;
          throw requestError;
        }),
        reuseService.listCollectionRequests(),
        reuseService.listComplaints(),
      ]);
      setBeneficiary(profile);
      setRequests(collectionRequests);
      setComplaints(issueReports);
      setError("");
    } catch (requestError) {
      setError(requestError.message || "We couldn’t load your partner space.");
      toast.error(requestError.message || "We couldn’t load your partner space.");
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshData = useCallback(() => {
    setLoading(true);
    setError("");
    return loadData();
  }, [loadData]);

  useEffect(() => {
    const timer = window.setTimeout(loadData, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const visibleRequests = useMemo(() => {
    const search = requestSearch.trim().toLowerCase();
    return requests.filter((request) => {
      const status = request.status;
      const matchesStatus =
        requestStatusFilter === "all" ||
        (requestStatusFilter === "needs_response" && status === "requested") ||
        (requestStatusFilter === "in_progress" &&
          ["accepted", "scheduled", "collected", "received"].includes(status)) ||
        status === requestStatusFilter;
      const searchableText = [
        request.donor?.fullName,
        status,
        ...(request.donation?.items || []).map((item) => item.itemType),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return matchesStatus && (!search || searchableText.includes(search));
    });
  }, [requestSearch, requestStatusFilter, requests]);

  const advanceRequest = async (request, status, schedule = {}) => {
    const isRescheduling = status === "scheduled" && request.status === "scheduled";
    setWorkingId(request._id);
    try {
      const values = { status, ...schedule };
      await reuseService.updateCollectionStatus(request._id, values);
      toast.success(
        isRescheduling
          ? "Pickup rescheduled. The donor has been notified."
          : `Collection marked ${formatStatus(status).toLowerCase()}.`,
      );
      await refreshData();
    } catch (requestError) {
      toast.error(requestError.message || "Could not update this collection.");
    } finally {
      setWorkingId(null);
    }
  };
  const declineRequest = async (request, statusNote) => {
    setWorkingId(request._id);
    try {
      const updatedRequest = await reuseService.updateCollectionStatus(request._id, {
        status: "declined",
        statusNote,
      });
      if (updatedRequest?.status !== "declined") {
        throw new Error("The server did not confirm the request was declined.");
      }
      setRequests((current) =>
        current.map((entry) =>
          entry._id === updatedRequest._id
            ? {
                ...entry,
                ...updatedRequest,
                donation: entry.donation
                  ? { ...entry.donation, status: "declined" }
                  : entry.donation,
                donor: entry.donor,
                beneficiary: entry.beneficiary,
              }
            : entry,
        ),
      );
      setDeclineTarget(null);
      toast.success("Request declined. The donor has been notified.");
    } catch (requestError) {
      toast.error(requestError.message || "Could not decline this request.");
    } finally {
      setWorkingId(null);
    }
  };
  const openComplaintForm = useCallback((donation) => setComplaintTarget(donation), []);

  if (loading) {
    return <DashboardShell user={user}><PageLoader label="Loading your partner space" /></DashboardShell>;
  }

  return (
    <DashboardShell user={user}>
      <main className="dashboard-content">
        <div className="dashboard-heading">
          <div><span className="eyebrow">Your partner space</span><h1>Welcome, {user.fullName.split(" ")[0]}.</h1><p>Keep donation handoffs clear and community-centered.</p></div>
          {beneficiary && (
            <button className="button button--outline" onClick={() => setEditingBeneficiary(true)}>
              <Pencil size={16} /> Edit partner profile
            </button>
          )}
        </div>
        {error && <div className="inline-error"><p>{error}</p><button className="text-button" onClick={refreshData}>Try again</button></div>}
        {!error && !beneficiary && <BeneficiaryOnboarding onCreated={refreshData} />}
        {beneficiary && (
          <>
            <section className="verification-banner">
              <span className={statusClass(beneficiary.verificationStatus)}>{formatStatus(beneficiary.verificationStatus)}</span>
              <div><strong>{beneficiary.name}</strong><p>{beneficiary.verificationStatus === "verified"
                ? "Your profile is verified. You can receive and manage donation requests."
                : beneficiary.verificationStatus === "rejected"
                  ? beneficiary.verificationNote || "Your profile needs updates before it can receive requests."
                  : "Your profile is awaiting review. We’ll update your dashboard when it’s verified."}</p></div>
              <ShieldCheck size={21} />
            </section>
            <section className="panel requests-panel">
              <div className="panel-heading"><div><span className="eyebrow">Doorstep handoffs</span><h2>Collection requests</h2></div><span className="panel-heading__count">{visibleRequests.length} of {requests.length} shown</span></div>
              {requests.length === 0 ? (
                <div className="empty-state"><span className="empty-state__icon"><Package size={22} /></span><h3>No requests just yet.</h3><p>Verified partner profiles can receive new donations from nearby donors.</p></div>
              ) : (
                <>
                  <div className="request-history-toolbar">
                    <label className="request-history-search">
                      <span className="sr-only">Search requests by donor or item</span>
                      <Search size={16} aria-hidden="true" />
                      <input
                        type="search"
                        value={requestSearch}
                        onChange={(event) => setRequestSearch(event.target.value)}
                        placeholder="Search donors or items"
                      />
                    </label>
                    <label className="request-history-filter">
                      <span className="sr-only">Filter requests by status</span>
                      <select
                        value={requestStatusFilter}
                        onChange={(event) => setRequestStatusFilter(event.target.value)}
                      >
                        <option value="all">All requests</option>
                        <option value="needs_response">Needs response</option>
                        <option value="in_progress">In progress</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                        <option value="declined">Declined</option>
                      </select>
                    </label>
                  </div>
                  {visibleRequests.length === 0 ? (
                    <div className="donation-history-empty">
                      <p>No requests match these filters.</p>
                      <button
                        className="text-button"
                        type="button"
                        onClick={() => {
                          setRequestSearch("");
                          setRequestStatusFilter("all");
                        }}
                      >
                        Clear filters
                      </button>
                    </div>
                  ) : (
                    <div className="request-list">
                  {visibleRequests.map((request) => {
                    const nextStatus = {
                      requested: "accepted",
                      accepted: "scheduled",
                      scheduled: "collected",
                      collected: "received",
                      received: "completed",
                    }[request.status];
                    const nextLabel = {
                      accepted: "Accept request",
                      scheduled: "Schedule pickup",
                      collected: "Mark collected",
                      received: "Confirm received",
                      completed: "Complete handoff",
                    }[nextStatus];
                    return (
                      <article className="request-card" key={request._id}>
                        <div className="request-card__content">
                          <div className="request-card__title"><span className="donation-row__icon"><Package size={19} /></span><div><strong>{request.donation?.items?.map((item) => item.itemType).join(", ") || "Donation request"}</strong><span>From {request.donor?.fullName || "a community donor"}</span></div></div>
                          <div className="request-card__meta"><span><CalendarDays size={15} />{formatDate(request.scheduledDate || request.preferredDate)}</span><span><Clock3 size={15} />{formatStatus(request.timeSlot)}</span><span className={statusClass(request.status)}>{formatStatus(request.status)}</span></div>
                          {request.donation?._id && (
                            <button className="text-button request-card__report" onClick={() => openComplaintForm(request.donation)}>
                              <Flag size={13} /> Report an issue
                            </button>
                          )}
                        </div>
                        {(nextStatus === "scheduled" || request.status === "scheduled") && beneficiary.verificationStatus === "verified" && (
                          <SchedulePickupForm
                            request={request}
                            isWorking={workingId === request._id}
                            isRescheduling={request.status === "scheduled"}
                            onSchedule={(schedule) => advanceRequest(request, "scheduled", schedule)}
                          />
                        )}
                        {nextStatus && nextStatus !== "scheduled" && beneficiary.verificationStatus === "verified" && (
                          <div className="request-card__actions">
                            {request.status === "requested" && (
                              <button
                                className="button button--small button--quiet"
                                type="button"
                                onClick={() => setDeclineTarget(request)}
                                disabled={workingId === request._id}
                              >
                                <XCircle size={14} /> Decline request
                              </button>
                            )}
                            <button
                              className="button button--small button--outline"
                              onClick={() => advanceRequest(request, nextStatus)}
                              disabled={workingId === request._id}
                            >
                              {workingId === request._id ? "Updating…" : nextLabel} <ArrowRight size={15} />
                            </button>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
                  )}
                </>
              )}
            </section>
            <ComplaintHistory complaints={complaints} loading={loading} onRefresh={refreshData} />
          </>
        )}
      </main>
      {complaintTarget && (
        <IssueReportForm
          donation={complaintTarget}
          onCancel={() => setComplaintTarget(null)}
          onCreated={() => {
            setComplaintTarget(null);
            refreshData();
          }}
        />
      )}
      {declineTarget && (
        <DeclineRequestForm
          request={declineTarget}
          isWorking={workingId === declineTarget._id}
          onCancel={() => {
            if (workingId !== declineTarget._id) setDeclineTarget(null);
          }}
          onDecline={declineRequest}
        />
      )}
      {editingBeneficiary && beneficiary && (
        <BeneficiaryProfileForm
          beneficiary={beneficiary}
          onCancel={() => setEditingBeneficiary(false)}
          onSaved={(updatedBeneficiary) => {
            setBeneficiary(updatedBeneficiary);
            setEditingBeneficiary(false);
          }}
        />
      )}
    </DashboardShell>
  );
}

function AdminDashboard({ user }) {
  const [summary, setSummary] = useState(null);
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [donations, setDonations] = useState([]);
  const [categories, setCategories] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [workingId, setWorkingId] = useState("");
  const [reviewTarget, setReviewTarget] = useState(null);
  const [exportingReport, setExportingReport] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm();

  const loadData = useCallback(async () => {
    try {
      const [nextSummary, nextBeneficiaries, nextDonations, nextCategories, nextComplaints] = await Promise.all([
        reuseService.getAdminDashboard(),
        reuseService.listAdminBeneficiaries(),
        reuseService.listDonations(),
        reuseService.listAdminCategories(),
        reuseService.listAdminComplaints(),
      ]);
      setSummary(nextSummary);
      setBeneficiaries(nextBeneficiaries);
      setDonations(nextDonations);
      setCategories(nextCategories);
      setComplaints(nextComplaints);
    } catch (requestError) {
      setError(requestError.message || "We couldn’t load the admin workspace.");
      toast.error(requestError.message || "We couldn’t load the admin workspace.");
    } finally {
      setLoading(false);
    }
  }, []);
  const refreshData = useCallback(() => {
    setLoading(true);
    setError("");
    loadData();
  }, [loadData]);

  useEffect(() => {
    const timer = window.setTimeout(loadData, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const pendingBeneficiaries = useMemo(
    () => beneficiaries.filter((beneficiary) => beneficiary.verificationStatus === "pending"),
    [beneficiaries],
  );
  const saveCategoryInList = useCallback((savedCategory) => {
    setCategories((current) => {
      const exists = current.some((category) => category._id === savedCategory._id);
      return exists
        ? current.map((category) => category._id === savedCategory._id ? savedCategory : category)
        : [...current, savedCategory];
    });
  }, []);
  const saveComplaintInList = useCallback((savedComplaint) => {
    setComplaints((current) =>
      current.map((complaint) =>
        complaint._id === savedComplaint._id ? savedComplaint : complaint,
      ),
    );
  }, []);
  const openRejectionForm = useCallback((beneficiary) => {
    reset();
    setReviewTarget(beneficiary);
  }, [reset]);
  const applyReview = useCallback(async (beneficiary, status, note) => {
    setWorkingId(beneficiary._id);
    try {
      const details = status === "rejected" ? { status, note } : { status };
      const reviewedBeneficiary = await reuseService.reviewBeneficiary(beneficiary._id, details);
      if (!reviewedBeneficiary?._id) {
        throw new Error("The server returned an invalid partner review response.");
      }
      setBeneficiaries((current) =>
        current.map((entry) => entry._id === reviewedBeneficiary._id ? reviewedBeneficiary : entry),
      );
      setReviewTarget(null);
      toast.success(`${beneficiary.name} ${status === "verified" ? "verified" : "rejected"}.`);
    } catch (requestError) {
      toast.error(requestError.message || "Could not save this partner review.");
      setWorkingId("");
      return;
    }

    try {
      setSummary(await reuseService.getAdminDashboard());
      setError("");
    } catch (requestError) {
      setError(requestError.message || "The review was saved, but the report could not refresh.");
      toast.error("The review was saved, but the dashboard could not refresh.");
    } finally {
      setWorkingId("");
    }
  }, []);

  const rejectBeneficiary = async ({ note }) => {
    if (reviewTarget) {
      await applyReview(reviewTarget, "rejected", note.trim());
    }
  };
  const exportDonationReport = useCallback(async () => {
    setExportingReport(true);
    try {
      await downloadDonationReport(donations, "reuseconnect-donations");
      toast.success(`Exported ${donations.length} donation${donations.length === 1 ? "" : "s"}.`);
    } catch (requestError) {
      toast.error(requestError.message || "Could not export the donation report.");
    } finally {
      setExportingReport(false);
    }
  }, [donations]);

  return (
    <DashboardShell user={user}>
      <main className="dashboard-content">
        <div className="dashboard-heading">
          <div>
            <span className="eyebrow">Platform oversight</span>
            <h1>Admin workspace</h1>
            <p>Review community partners and keep every handoff transparent.</p>
          </div>
          <button className="button button--outline" onClick={refreshData} disabled={loading}>
            <RefreshCw size={16} /> {loading ? "Refreshing…" : "Refresh"}
          </button>
        </div>
        {loading && !summary ? (
          <div className="panel page-loader"><span className="spinner"><RefreshCw size={18} /></span>Loading platform reports…</div>
        ) : error && !summary ? (
          <section className="panel admin-placeholder">
            <h2>Admin data is unavailable.</h2>
            <p>{error}</p>
            <button className="button button--primary" onClick={refreshData}>Try again</button>
          </section>
        ) : summary && (
          <>
            {error && <div className="inline-error" role="status">{error}</div>}
            <section className="admin-stats-grid" aria-label="Platform totals">
              <StatCard icon={Users} label="Registered donors" value={summary.donorCount} note="Active accounts" tone="blue" />
              <StatCard icon={Building2} label="Community partners" value={summary.partnerCount} note="Active profiles" tone="sage" />
              <StatCard icon={ShieldCheck} label="Awaiting verification" value={summary.pendingPartnerCount} note="Needs review" tone="peach" />
              <StatCard icon={Package} label="Donations distributed" value={summary.distributedDonationCount} note={`of ${summary.donationCount} total`} tone="sage" />
            </section>
            <section className="admin-report-grid" aria-label="Impact indicators">
              <article className="admin-report-card panel">
                <span className="admin-report-card__icon"><TrendingUp size={18} /></span>
                <div><span className="eyebrow">Repeat donors</span><strong>{Number(summary.repeatDonorRate).toFixed(1)}%</strong><p>Of donors with at least one non-cancelled donation</p></div>
              </article>
              <article className="admin-report-card panel">
                <span className="admin-report-card__icon"><Clock3 size={18} /></span>
                <div><span className="eyebrow">Average collection time</span><strong>{summary.averageCollectionTimeHours == null ? "—" : `${summary.averageCollectionTimeHours}h`}</strong><p>From request creation to doorstep collection</p></div>
              </article>
              <article className="admin-report-card panel">
                <span className="admin-report-card__icon"><Star size={18} /></span>
                <div>
                  <span className="eyebrow">User satisfaction</span>
                  <strong>{summary.averageSatisfactionRating == null ? "—" : `${summary.averageSatisfactionRating} / 5`}</strong>
                  <p>{summary.satisfactionResponseCount} completed handoff rating{summary.satisfactionResponseCount === 1 ? "" : "s"}</p>
                </div>
              </article>
            </section>
            <div className="admin-panels-grid">
              <section className="panel admin-section">
                <div className="panel-heading">
                  <div><span className="eyebrow">Partner onboarding</span><h2>Verification queue</h2></div>
                  <span className="panel-heading__count">{pendingBeneficiaries.length} pending</span>
                </div>
                {pendingBeneficiaries.length === 0 ? (
                  <div className="empty-state">
                    <span className="empty-state__icon"><ShieldCheck size={22} /></span>
                    <h3>All caught up.</h3>
                    <p>New partner applications will appear here for review.</p>
                  </div>
                ) : (
                  <div className="admin-review-list">
                    {pendingBeneficiaries.map((beneficiary) => (
                      <article className="admin-review-card" key={beneficiary._id}>
                        <div className="admin-review-card__header">
                          <span className="donation-row__icon"><Building2 size={18} /></span>
                          <div><strong>{beneficiary.name}</strong><span>{formatStatus(beneficiary.type)} · Applied {formatDate(beneficiary.createdAt)}</span></div>
                          <span className={statusClass(beneficiary.verificationStatus)}>{formatStatus(beneficiary.verificationStatus)}</span>
                        </div>
                        <p>{beneficiary.description || "No organization description provided."}</p>
                        <div className="admin-review-card__contact">
                          <span>{beneficiary.contactName}</span>
                          <span>{beneficiary.email}</span>
                          {beneficiary.registrationNumber && <span>Registration {beneficiary.registrationNumber}</span>}
                        </div>
                        <div className="admin-review-card__actions">
                          <button
                            className="button button--small button--outline"
                            onClick={() => openRejectionForm(beneficiary)}
                            disabled={workingId === beneficiary._id}
                          >
                            Reject
                          </button>
                          <button
                            className="button button--small button--primary"
                            onClick={() => applyReview(beneficiary, "verified")}
                            disabled={workingId === beneficiary._id}
                          >
                            <Check size={15} /> {workingId === beneficiary._id ? "Saving…" : "Verify partner"}
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
              <section className="panel admin-section">
                <div className="panel-heading">
                  <div><span className="eyebrow">Latest activity</span><h2>Recent donations</h2></div>
                  <div className="admin-donations__toolbar">
                    <span className="panel-heading__count">{summary.collectedDonationCount} collected</span>
                    <button
                      className="button button--small button--outline"
                      onClick={exportDonationReport}
                      disabled={loading || exportingReport || donations.length === 0}
                    >
                      <Download size={15} /> {exportingReport ? "Preparing…" : "Export report"}
                    </button>
                  </div>
                </div>
                {donations.length === 0 ? (
                  <div className="empty-state">
                    <span className="empty-state__icon"><Package size={22} /></span>
                    <h3>No donations yet.</h3>
                    <p>New donation activity will appear here.</p>
                  </div>
                ) : (
                  <div className="admin-donation-list">
                    {donations.slice(0, 6).map((donation) => (
                      <article className="admin-donation-row" key={donation._id}>
                        <div className="admin-donation-row__main">
                          <strong>{donation.items?.map((item) => item.itemType).join(", ") || "Donation"}</strong>
                          <span>{donation.donor?.fullName || "Donor"} → {donation.beneficiary?.name || "Community partner"}</span>
                          <small><CalendarDays size={13} /> {formatDate(donation.createdAt)}</small>
                        </div>
                        <span className={statusClass(donation.status)}>{formatStatus(donation.status)}</span>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </div>
            <CategoryManager categories={categories} onSaved={saveCategoryInList} />
            <ComplaintQueue
              complaints={complaints}
              loading={loading}
              onSaved={saveComplaintInList}
            />
          </>
        )}
      </main>
      {reviewTarget && (
        <Modal
          title="Reject partner application"
          description={`Share a clear reason with ${reviewTarget.name} so they know what to update.`}
          onClose={() => setReviewTarget(null)}
        >
          <form className="stacked-form" onSubmit={handleSubmit(rejectBeneficiary)} noValidate>
            <label className="form-field">
              <span>Reason for rejection</span>
              <textarea
                rows="4"
                maxLength="1000"
                {...register("note", {
                  required: "Add a reason before rejecting this application.",
                  validate: (value) => Boolean(value.trim()) || "Add a reason before rejecting this application.",
                })}
              />
              <FieldError>{errors.note?.message}</FieldError>
            </label>
            <div className="modal-actions">
              <button className="button button--quiet" type="button" onClick={() => setReviewTarget(null)}>Cancel</button>
              <button className="button button--primary" disabled={isSubmitting || workingId === reviewTarget._id}>
                {isSubmitting || workingId === reviewTarget._id ? "Saving…" : "Reject application"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </DashboardShell>
  );
}

export default function DashboardPage() {
  const user = useSelector((state) => state.auth.user);

  if (!user) {
    return <PageLoader />;
  }
  if (user.role === "recipient") {
    return <RecipientDashboard user={user} />;
  }
  if (user.role === "admin") {
    return <AdminDashboard user={user} />;
  }
  return <DonorDashboard user={user} />;
}
