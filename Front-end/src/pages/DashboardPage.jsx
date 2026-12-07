import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  ArrowDownLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Clock3,
  Home,
  LogOut,
  MapPin,
  Package,
  Plus,
  ShieldCheck,
  Shirt,
  Sparkles,
  Users,
} from "lucide-react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import Brand from "../components/Brand.jsx";
import PageLoader from "../components/PageLoader.jsx";
import { signOut } from "../app/authSlice.js";
import * as reuseService from "../services/reuseService.js";
import { donationRules } from "../validations/authRules.js";
import { formatDate, formatStatus, getInitials } from "../utils/formatters.js";

const statusClass = (status = "") => `status-pill status-pill--${status}`;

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
          <div className="dashboard-topbar__user">
            <div className="user-avatar">{getInitials(user.fullName)}</div>
            <span>{user.fullName}</span>
            <button className="icon-button" aria-label="Sign out" onClick={handleSignOut}><LogOut size={17} /></button>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}

function Modal({ title, description, onClose, children }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-label={title}>
        <button className="modal-close icon-button" onClick={onClose} aria-label="Close dialog">×</button>
        <span className="eyebrow">ReuseConnect</span>
        <h2>{title}</h2>
        <p className="modal-card__description">{description}</p>
        {children}
      </section>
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
        <label className="form-field"><span>Address label</span><input placeholder="Home, office…" {...register("label", { required: "Add a short label" })} /><FieldError>{errors.label?.message}</FieldError></label>
        <label className="form-field"><span>Address line 1</span><input autoComplete="address-line1" {...register("addressLine1", { required: "Address is required" })} /><FieldError>{errors.addressLine1?.message}</FieldError></label>
        <label className="form-field"><span>Address line 2 <small>Optional</small></span><input autoComplete="address-line2" {...register("addressLine2")} /></label>
        <div className="form-grid form-grid--three">
          <label className="form-field"><span>City</span><input autoComplete="address-level2" {...register("city", { required: "City is required" })} /><FieldError>{errors.city?.message}</FieldError></label>
          <label className="form-field"><span>State / region</span><input autoComplete="address-level1" {...register("state", { required: "State is required" })} /><FieldError>{errors.state?.message}</FieldError></label>
          <label className="form-field"><span>Postal code</span><input autoComplete="postal-code" {...register("postalCode", { required: "Postal code is required" })} /><FieldError>{errors.postalCode?.message}</FieldError></label>
        </div>
        <label className="form-field"><span>Country</span><input autoComplete="country-name" {...register("country", { required: "Country is required" })} /><FieldError>{errors.country?.message}</FieldError></label>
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

function DonationForm({ beneficiaries, locations, onCreated, onCancel }) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { category: "clothes", condition: "good", quantity: 1, timeSlot: "morning" } });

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
      {beneficiaries.length === 0 || locations.length === 0 ? (
        <div className="form-prerequisite">
          <ShieldCheck size={20} />
          <p>
            {beneficiaries.length === 0
              ? "There are no verified community partners to select yet."
              : "Add a pickup address before scheduling a donation."}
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
            <label className="form-field"><span>Category</span><select {...register("category", { required: true })}><option value="clothes">Clothing</option><option value="household">Household</option></select></label>
            <label className="form-field"><span>Item type</span><input placeholder="e.g. Winter coats" {...register("itemType", { required: "Describe the item type" })} /><FieldError>{errors.itemType?.message}</FieldError></label>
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

const DonationRow = memo(function DonationRow({ donation, request }) {
  const itemCount = donation.items?.reduce((total, item) => total + item.quantity, 0) || 0;
  return (
    <article className="donation-row">
      <span className="donation-row__icon"><Shirt size={19} /></span>
      <div className="donation-row__main">
        <strong>{donation.items?.map((item) => item.itemType).join(", ") || "Donation request"}</strong>
        <span>{donation.beneficiary?.name || "Community partner"} · {itemCount} item{itemCount === 1 ? "" : "s"}</span>
      </div>
      <div className="donation-row__date"><CalendarDays size={15} />{formatDate(request?.preferredDate || donation.createdAt)}</div>
      <span className={statusClass(donation.status)}>{formatStatus(donation.status)}</span>
    </article>
  );
});

function DonorDashboard({ user }) {
  const [donations, setDonations] = useState([]);
  const [requests, setRequests] = useState([]);
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showDonationForm, setShowDonationForm] = useState(false);
  const [showAddressForm, setShowAddressForm] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [nextDonations, nextRequests, nextBeneficiaries, nextLocations] = await Promise.all([
        reuseService.listDonations(),
        reuseService.listCollectionRequests(),
        reuseService.listBeneficiaries(),
        reuseService.listLocations(),
      ]);
      setDonations(nextDonations);
      setRequests(nextRequests);
      setBeneficiaries(nextBeneficiaries);
      setLocations(nextLocations);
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
  const stats = useMemo(() => {
    const itemCount = donations.reduce(
      (total, donation) => total + (donation.items || []).reduce((sum, item) => sum + item.quantity, 0),
      0,
    );
    const activeCount = donations.filter((donation) => !["completed", "cancelled"].includes(donation.status)).length;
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
              <div><span className="eyebrow">Your activity</span><h2>Recent donations</h2></div>
              <span className="panel-heading__count">{donations.length} total</span>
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
            ) : (
              <div className="donation-list">
                {donations.slice(0, 5).map((donation) => (
                  <DonationRow
                    key={donation._id}
                    donation={donation}
                    request={requestByDonationId.get(donation._id)}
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
              ) : locations.slice(0, 2).map((location) => (
                <div className="address-item" key={location._id}>
                  <MapPin size={16} />
                  <div><strong>{location.label}</strong><span>{location.city}, {location.state}</span></div>
                  {location.isDefault && <span className="address-default">Default</span>}
                </div>
              ))}
              <button className="text-button address-add" onClick={() => setShowAddressForm(true)}>
                Add a pickup address <ArrowRight size={15} />
              </button>
            </section>
          </aside>
        </div>
      </main>
      {showDonationForm && (
        <DonationForm
          beneficiaries={beneficiaries}
          locations={locations}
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
        <label className="form-field"><span>Organization or beneficiary name</span><input {...register("name", { required: "Enter a name" })} /><FieldError>{errors.name?.message}</FieldError></label>
        <div className="form-grid">
          <label className="form-field"><span>Organization type</span><select {...register("type", { required: true })}><option value="ngo">NGO</option><option value="orphanage">Orphanage</option><option value="individual">Individual beneficiary</option></select></label>
          <label className="form-field"><span>Registration number <small>Optional</small></span><input {...register("registrationNumber")} /></label>
        </div>
        <div className="form-grid">
          <label className="form-field"><span>Contact person</span><input {...register("contactName", { required: "Enter a contact name" })} /><FieldError>{errors.contactName?.message}</FieldError></label>
          <label className="form-field"><span>Contact phone</span><input {...register("phone", { required: "Enter a contact phone" })} /><FieldError>{errors.phone?.message}</FieldError></label>
        </div>
        <label className="form-field"><span>Organization email</span><input type="email" {...register("email", { required: "Enter an email", pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Enter a valid email" } })} /><FieldError>{errors.email?.message}</FieldError></label>
        <label className="form-field"><span>About your work <small>Optional</small></span><textarea rows="3" {...register("description")} /></label>
        <button className="button button--primary" disabled={isSubmitting}>{isSubmitting ? "Submitting…" : "Submit for verification"}</button>
      </form>
    </section>
  );
}

function SchedulePickupForm({ request, isWorking, onSchedule }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      scheduledDate: request.preferredDate?.slice(0, 10) || "",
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
        {isWorking ? "Saving…" : "Schedule pickup"} <ArrowRight size={15} />
      </button>
    </form>
  );
}

function RecipientDashboard({ user }) {
  const [beneficiary, setBeneficiary] = useState(undefined);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState(null);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    try {
      const [profile, collectionRequests] = await Promise.all([
        reuseService.getMyBeneficiary().catch((requestError) => {
          if (requestError.status === 404) return null;
          throw requestError;
        }),
        reuseService.listCollectionRequests(),
      ]);
      setBeneficiary(profile);
      setRequests(collectionRequests);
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

  const advanceRequest = async (request, status, schedule = {}) => {
    setWorkingId(request._id);
    try {
      const values = { status, ...schedule };
      await reuseService.updateCollectionStatus(request._id, values);
      toast.success(`Collection marked ${formatStatus(status).toLowerCase()}.`);
      await refreshData();
    } catch (requestError) {
      toast.error(requestError.message || "Could not update this collection.");
    } finally {
      setWorkingId(null);
    }
  };

  if (loading) {
    return <DashboardShell user={user}><PageLoader label="Loading your partner space" /></DashboardShell>;
  }

  return (
    <DashboardShell user={user}>
      <main className="dashboard-content">
        <div className="dashboard-heading">
          <div><span className="eyebrow">Your partner space</span><h1>Welcome, {user.fullName.split(" ")[0]}.</h1><p>Keep donation handoffs clear and community-centered.</p></div>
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
              <div className="panel-heading"><div><span className="eyebrow">Doorstep handoffs</span><h2>Collection requests</h2></div><span className="panel-heading__count">{requests.length} total</span></div>
              {requests.length === 0 ? (
                <div className="empty-state"><span className="empty-state__icon"><Package size={22} /></span><h3>No requests just yet.</h3><p>Verified partner profiles can receive new donations from nearby donors.</p></div>
              ) : (
                <div className="request-list">
                  {requests.map((request) => {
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
                        </div>
                        {nextStatus === "scheduled" && beneficiary.verificationStatus === "verified" && (
                          <SchedulePickupForm
                            request={request}
                            isWorking={workingId === request._id}
                            onSchedule={(schedule) => advanceRequest(request, nextStatus, schedule)}
                          />
                        )}
                        {nextStatus && nextStatus !== "scheduled" && beneficiary.verificationStatus === "verified" && (
                          <button
                            className="button button--small button--outline"
                            onClick={() => advanceRequest(request, nextStatus)}
                            disabled={workingId === request._id}
                          >
                            {workingId === request._id ? "Updating…" : nextLabel} <ArrowRight size={15} />
                          </button>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </DashboardShell>
  );
}

function AdminDashboard({ user }) {
  return (
    <DashboardShell user={user}>
      <main className="dashboard-content">
        <div className="dashboard-heading"><div><span className="eyebrow">Platform oversight</span><h1>Admin workspace</h1><p>Keep community partners verified and handoffs transparent.</p></div></div>
        <section className="admin-placeholder panel">
          <span className="onboarding-panel__icon"><ShieldCheck size={22} /></span>
          <h2>Verification tools are ready for the next dashboard feature.</h2>
          <p>The secure verification API is available. The admin review queue and impact reports will be added in the next frontend milestone.</p>
        </section>
      </main>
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
