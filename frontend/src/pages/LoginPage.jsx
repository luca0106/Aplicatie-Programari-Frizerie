import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth.js";
import styles from "./AuthForm.module.css";

function EyeIcon({ visible }) {
  if (visible) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Restore the private URL the visitor originally tried to open
  const destination = location.state?.from?.pathname || "/";

  if (user) {
    return <Navigate to={destination} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Please enter both your email and password.");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      await login(email, password);
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemoAccount(demoEmail) {
    setEmail(demoEmail);
    setPassword("parola123");
    if (error) setError("");
  }

  return (
    <section className={`panel ${styles.wrap}`}>
      <div className={styles.headerBlock}>
        <div className={styles.emblem} aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="6" cy="6" r="3" />
            <circle cx="6" cy="18" r="3" />
            <line x1="20" y1="4" x2="8.12" y2="15.88" />
            <line x1="14.47" y1="14.48" x2="20" y2="20" />
            <line x1="8.12" y1="8.12" x2="12" y2="12" />
          </svg>
        </div>
        <h2>Sign In</h2>
        <p className={styles.subtitle}>
          Access your BarberFlow appointments and schedule
        </p>
      </div>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            placeholder="alex@barberflow.local"
            data-testid="login-email"
          />
        </label>

        <label>
          Password
          <div className={styles.passwordWrap}>
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              placeholder="Enter your password"
              data-testid="login-password"
            />
            <button
              type="button"
              className={styles.togglePassword}
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              <EyeIcon visible={showPassword} />
            </button>
          </div>
        </label>

        {error && (
          <p className="error" data-testid="login-error" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          className={`btn ${styles.submitBtn}`}
          disabled={submitting}
          data-testid="login-submit"
        >
          {submitting ? "Signing in..." : "Sign In"}
        </button>
      </form>

      <p className={styles.alt}>
        Don&apos;t have an account? <Link to="/register">Create one</Link>
      </p>

      <div className={styles.demo}>
        <div className={styles.demoHeader}>
          <strong>Demo Studio Accounts</strong>
          <span>
            Password: <code>parola123</code>
          </span>
        </div>
        <div>
          • <code>alex@barberflow.local</code> (Alex Morgan)
          <br />• <code>marcus@barberflow.local</code> (Marcus Reed)
        </div>
        <div className={styles.demoActions}>
          <button
            type="button"
            className={styles.demoFillBtn}
            onClick={() => fillDemoAccount("alex@barberflow.local")}
          >
            Fill Alex Morgan
          </button>
          <button
            type="button"
            className={styles.demoFillBtn}
            onClick={() => fillDemoAccount("marcus@barberflow.local")}
          >
            Fill Marcus Reed
          </button>
        </div>
      </div>
    </section>
  );
}
