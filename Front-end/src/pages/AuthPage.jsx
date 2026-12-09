import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useDispatch, useSelector } from "react-redux";
import { Eye, EyeOff, HeartHandshake, ShieldCheck } from "lucide-react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import Brand from "../components/Brand.jsx";
import { authRules } from "../validations/authRules.js";
import { loginUser, registerUser, signOut } from "../app/authSlice.js";

function FieldError({ children }) {
  return children ? <span className="field-error">{children}</span> : null;
}

export default function AuthPage({ partnerOnly = false, initialMode = "register" }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedMode = searchParams.get("mode");
  const mode = requestedMode === "login" || requestedMode === "register"
    ? requestedMode
    : initialMode;
  const isLogin = mode === "login";
  const [showPassword, setShowPassword] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, status } = useSelector((state) => state.auth);
  const {
    register: registerField,
    handleSubmit,
    formState: { errors },
  } = useForm({ defaultValues: { role: partnerOnly ? "recipient" : "donor" } });

  useEffect(() => {
    if (user && (!partnerOnly || user.role === "recipient")) {
      navigate("/dashboard", { replace: true });
    }
  }, [navigate, partnerOnly, user]);

  if (user && (!partnerOnly || user.role === "recipient")) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = async (values) => {
    const action = isLogin
      ? dispatch(loginUser({ email: values.email, password: values.password }))
      : dispatch(registerUser(values));

    try {
      const session = await action.unwrap();
      if (partnerOnly && isLogin && session.user?.role !== "recipient") {
        await dispatch(signOut());
        throw new Error("Use an NGO partner account to sign in here.");
      }
      toast.success(isLogin ? "Welcome back!" : "Your Rekindly account is ready.");
      navigate("/dashboard", { replace: true });
    } catch (error) {
      toast.error(error?.errors?.[0] || error?.message || "We couldn’t complete that request.");
    }
  };
  const switchMode = (nextMode) => {
    if (partnerOnly) {
      navigate(nextMode === "login" ? "/ngo/login" : "/ngo/register");
      return;
    }
    setSearchParams({ mode: nextMode });
  };

  return (
    <main className="auth-page">
      <div className="auth-page__left">
        <header className="auth-topbar">
          <Brand />
          <Link to="/" className="auth-back">Back to home</Link>
        </header>
        <div className="auth-form-wrap">
          <div className="auth-intro">
            <span className="eyebrow">{partnerOnly
              ? "Community partner portal"
              : isLogin ? "Your reuse circle" : "A little good goes a long way"}</span>
            <h1>{partnerOnly
              ? isLogin ? "NGO sign in." : "Register your NGO."
              : isLogin ? "Welcome back." : "Let’s pass it on."}</h1>
            <p>{isLogin
              ? partnerOnly
                ? "Sign in to manage your organization and donation requests."
                : "Sign in to pick up where your good work left off."
              : partnerOnly
                ? "Create a partner account, then submit your organization details and registration document for review."
                : "Create an account to connect useful things with people who need them."}</p>
          </div>

          <div className="auth-tabs" role="tablist" aria-label="Account action">
            <button
              className={!isLogin ? "is-active" : ""}
              onClick={() => switchMode("register")}
              role="tab"
              aria-selected={!isLogin}
              type="button"
            >
              Create account
            </button>
            <button
              className={isLogin ? "is-active" : ""}
              onClick={() => switchMode("login")}
              role="tab"
              aria-selected={isLogin}
              type="button"
            >
              Sign in
            </button>
          </div>

          <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
            {!isLogin && (
              <>
                <label className="form-field">
                  <span>Your name</span>
                  <input
                    autoComplete="name"
                    placeholder="e.g. Alex Morgan"
                    {...registerField("fullName", authRules.fullName)}
                  />
                  <FieldError>{errors.fullName?.message}</FieldError>
                </label>
                {partnerOnly ? (
                  <input type="hidden" {...registerField("role")} />
                ) : (
                  <label className="form-field">
                    <span>I’m here as a</span>
                    <select {...registerField("role")}>
                      <option value="donor">Donor — I have useful things to share</option>
                      <option value="recipient">Community partner — I receive donations</option>
                    </select>
                  </label>
                )}
              </>
            )}

            <label className="form-field">
              <span>Email address</span>
              <input
                autoComplete="email"
                placeholder="you@example.com"
                type="email"
                {...registerField("email", authRules.email)}
              />
              <FieldError>{errors.email?.message}</FieldError>
            </label>

            {!isLogin && (
              <label className="form-field">
                <span>Phone number <small>Optional</small></span>
                <input autoComplete="tel" placeholder="Your contact number" {...registerField("phone")} />
              </label>
            )}

            <label className="form-field">
              <span>Password</span>
              <span className="password-input">
                <input
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  placeholder="At least 8 characters"
                  type={showPassword ? "text" : "password"}
                  {...registerField("password", authRules.password)}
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
              {status === "loading" ? "One moment…" : isLogin ? "Sign in" : "Create my account"}
            </button>
          </form>

          <p className="auth-terms">
            By continuing, you agree to use Rekindly for community reuse—not resale.
          </p>
          <p className="auth-terms auth-admin-link">
            <Link to="/admin/login">Administrator sign in</Link>
          </p>
        </div>
      </div>
      <aside className="auth-aside">
        <div className="auth-aside__top">
          <span className="auth-aside__badge"><HeartHandshake size={18} /> Good things, shared</span>
          <h2>Make room for what’s next.</h2>
          <p>Your outgrown jacket or extra set of dishes could be exactly what someone nearby needs.</p>
        </div>
        <div className="auth-aside__card">
          <div className="auth-aside__card-icon"><ShieldCheck size={22} /></div>
          <div>
            <strong>A clear, caring handoff</strong>
            <p>Choose verified partners and follow pickup updates from your dashboard.</p>
          </div>
        </div>
        <div className="auth-aside__dots" aria-hidden="true"><i /><i /><i /><i /><i /></div>
      </aside>
    </main>
  );
}
