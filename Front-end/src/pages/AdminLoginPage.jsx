import { useState } from "react";
import { useForm } from "react-hook-form";
import { useDispatch, useSelector } from "react-redux";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import Brand from "../components/Brand.jsx";
import { adminLoginUser } from "../app/authSlice.js";
import { authRules } from "../validations/authRules.js";

function FieldError({ children }) {
  return children ? <span className="field-error">{children}</span> : null;
}

export default function AdminLoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, status } = useSelector((state) => state.auth);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  if (user?.role === "admin" && user.isAdmin === true) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = async ({ email, password }) => {
    try {
      await dispatch(adminLoginUser({ email, password })).unwrap();
      toast.success("Administrator sign-in successful.");
      navigate("/dashboard", { replace: true });
    } catch (error) {
      toast.error(error?.errors?.[0] || error?.message || "Could not sign in.");
    }
  };

  return (
    <main className="auth-page admin-login-page">
      <div className="auth-page__left">
        <header className="auth-topbar">
          <Brand />
          <Link to="/" className="auth-back">Back to home</Link>
        </header>
        <div className="auth-form-wrap">
          <div className="auth-intro">
            <span className="eyebrow">Authorized administrators</span>
            <h1>Admin sign in.</h1>
            <p>Access platform oversight, partner verification, and community reports.</p>
          </div>
          <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
            <label className="form-field">
              <span>Administrator email</span>
              <input
                autoComplete="username"
                placeholder="admin@example.com"
                type="email"
                {...register("email", authRules.email)}
              />
              <FieldError>{errors.email?.message}</FieldError>
            </label>
            <label className="form-field">
              <span>Password</span>
              <span className="password-input">
                <input
                  autoComplete="current-password"
                  placeholder="Your administrator password"
                  type={showPassword ? "text" : "password"}
                  {...register("password", {
                    required: "Please enter your password",
                  })}
                />
                <button
                  type="button"
                  className="password-toggle"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((value) => !value)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
              <FieldError>{errors.password?.message}</FieldError>
            </label>
            <button className="button button--primary auth-submit" disabled={status === "loading"}>
              {status === "loading" ? "Checking access…" : "Sign in to admin"}
            </button>
          </form>
          <p className="auth-terms">
            Admin access is provisioned by an authorized operator.{" "}
            <Link to="/auth?mode=login">Community sign in</Link>
          </p>
        </div>
      </div>
      <aside className="auth-aside">
        <div className="auth-aside__top">
          <span className="auth-aside__badge"><ShieldCheck size={18} /> Platform administration</span>
          <h2>Trust is built one clear handoff at a time.</h2>
          <p>Review partner applications, maintain donation options, and help resolve community reports.</p>
        </div>
        <div className="auth-aside__card">
          <div className="auth-aside__card-icon"><ShieldCheck size={22} /></div>
          <div>
            <strong>Protected administrator access</strong>
            <p>Only accounts explicitly provisioned for administration can enter this workspace.</p>
          </div>
        </div>
        <div className="auth-aside__dots" aria-hidden="true"><i /><i /><i /><i /><i /></div>
      </aside>
    </main>
  );
}
