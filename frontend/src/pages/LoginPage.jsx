import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth.js";
import styles from "./AuthForm.module.css";

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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

  return (
    <section className={`panel ${styles.wrap}`}>
      <div className={styles.headerBlock}>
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
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            placeholder="Enter your password"
            data-testid="login-password"
          />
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
        <strong>Demo accounts</strong> (password: <code>parola123</code>):
        <br />
        • <code>alex@barberflow.local</code> (Alex Morgan)
        <br />
        • <code>marcus@barberflow.local</code> (Marcus Reed)
      </div>
    </section>
  );
}
