import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import Modal from "./Modal.jsx";
import * as reuseService from "../services/reuseService.js";

export default function BeneficiaryProfileForm({ beneficiary, onCancel, onSaved }) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      name: beneficiary.name,
      type: beneficiary.type,
      registrationNumber: beneficiary.registrationNumber || "",
      contactName: beneficiary.contactName,
      email: beneficiary.email,
      phone: beneficiary.phone,
      description: beneficiary.description || "",
    },
  });

  const saveProfile = async (values) => {
    try {
      const { verificationDocument, ...details } = values;
      const result = await reuseService.updateMyBeneficiary({
        ...details,
        verificationDocument: verificationDocument?.[0],
      });
      toast.success(
        result.resubmittedForReview
          ? "Profile saved and sent for verification."
          : "No profile changes to submit.",
      );
      onSaved(result.beneficiary);
    } catch (error) {
      toast.error(error.message || "Could not update this organization profile.");
    }
  };

  return (
    <Modal
      title="Edit partner profile"
      description="Changes to your organization details are sent to the admin team for verification."
      onClose={onCancel}
    >
      <form className="stacked-form" onSubmit={handleSubmit(saveProfile)} noValidate>
        <label className="form-field">
          <span>Organization or beneficiary name</span>
          <input maxLength="150" {...register("name", {
            required: "Enter a name.",
            validate: (value) => Boolean(value.trim()) || "Enter a name.",
          })} />
          {errors.name && <span className="field-error">{errors.name.message}</span>}
        </label>
        <div className="form-grid">
          <label className="form-field">
            <span>Organization type</span>
            <select {...register("type", { required: true })}>
              <option value="ngo">NGO</option>
              <option value="orphanage">Orphanage</option>
              <option value="individual">Individual beneficiary</option>
            </select>
          </label>
          <label className="form-field">
            <span>Registration number <small>Optional</small></span>
            <input maxLength="100" {...register("registrationNumber")} />
          </label>
        </div>
        <div className="form-grid">
          <label className="form-field">
            <span>Contact person</span>
            <input maxLength="100" {...register("contactName", {
              required: "Enter a contact name.",
              validate: (value) => Boolean(value.trim()) || "Enter a contact name.",
            })} />
            {errors.contactName && <span className="field-error">{errors.contactName.message}</span>}
          </label>
          <label className="form-field">
            <span>Contact phone</span>
            <input maxLength="30" type="tel" {...register("phone", {
              required: "Enter a contact phone.",
              validate: (value) => Boolean(value.trim()) || "Enter a contact phone.",
            })} />
            {errors.phone && <span className="field-error">{errors.phone.message}</span>}
          </label>
        </div>
        <label className="form-field">
          <span>Organization email</span>
          <input
            type="email"
            maxLength="254"
            {...register("email", {
              required: "Enter an email.",
              pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: "Enter a valid email.",
              },
            })}
          />
          {errors.email && <span className="field-error">{errors.email.message}</span>}
        </label>
        <label className="form-field">
          <span>About your work <small>Optional</small></span>
          <textarea rows="3" maxLength="2000" {...register("description")} />
        </label>
        <label className="form-field">
          <span>Verification document <small>Optional replacement</small></span>
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            {...register("verificationDocument")}
          />
          {beneficiary.verificationDocument?.originalName && (
            <small>Current document: {beneficiary.verificationDocument.originalName}</small>
          )}
          <small>PDF, JPG, or PNG, up to 5 MB.</small>
        </label>
        <div className="modal-actions">
          <button className="button button--quiet" type="button" onClick={onCancel}>Cancel</button>
          <button className="button button--primary" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : "Submit for verification"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
