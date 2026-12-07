import { useDispatch } from "react-redux";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { profileUpdated } from "../app/authSlice.js";
import * as reuseService from "../services/reuseService.js";
import Modal from "./Modal.jsx";

export default function ProfileForm({ user, onCancel }) {
  const dispatch = useDispatch();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      fullName: user.fullName,
      phone: user.phone || "",
    },
  });

  const saveProfile = async (values) => {
    try {
      const updatedUser = await reuseService.updateMyProfile({
        fullName: values.fullName.trim(),
        phone: values.phone.trim(),
      });
      if (!updatedUser?.id) {
        throw new Error("The server returned an invalid profile response.");
      }
      dispatch(profileUpdated(updatedUser));
      toast.success("Your profile has been updated.");
      onCancel();
    } catch (error) {
      toast.error(error.message || "Could not update your profile.");
    }
  };

  return (
    <Modal
      title="Edit your profile"
      description="Update the name and phone number shown to your community."
      onClose={onCancel}
    >
      <form className="stacked-form" onSubmit={handleSubmit(saveProfile)} noValidate>
        <label className="form-field">
          <span>Full name</span>
          <input
            maxLength="100"
            autoComplete="name"
            {...register("fullName", {
              required: "Enter your name.",
              validate: (value) => Boolean(value.trim()) || "Enter your name.",
            })}
          />
          {errors.fullName && <span className="field-error">{errors.fullName.message}</span>}
        </label>
        <label className="form-field">
          <span>Phone number <small>Optional</small></span>
          <input maxLength="30" type="tel" autoComplete="tel" {...register("phone")} />
        </label>
        <label className="form-field">
          <span>Sign-in email</span>
          <input value={user.email} readOnly />
          <small>Email changes are not available without an ownership verification step.</small>
        </label>
        <div className="modal-actions">
          <button className="button button--quiet" type="button" onClick={onCancel}>Cancel</button>
          <button className="button button--primary" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : "Save profile"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
