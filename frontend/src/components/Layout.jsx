import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth.js";
import { getInitials } from "../constants.js";
import styles from "./Layout.module.css";

function temaInitiala() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

// NavLink automatically marks the active route
function navClass({ isActive }) {
  return isActive ? `${styles.link} ${styles.active}` : styles.link;
}

export default function Layout() {
  const [tema, setTema] = useState(temaInitiala);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleTema() {
    const noua = tema === "dark" ? "light" : "dark";
    setTema(noua);
    document.documentElement.dataset.theme = noua;
  }

  function handleLogout() {
    logout();
    navigate("/login");
  }

  const displayName = user ? user.name || user.nume || user.email : "";

  return (
    <div className={styles.appShell}>
      <header className={styles.header}>
        <div className={styles.inner}>
          <div className={styles.brandGroup}>
            <span className={styles.badge}>EST. 2026 • EXECUTIVE BARBER SUITE</span>
            <span className={styles.logo}>BarberFlow</span>
          </div>

          <div className={styles.controlsGroup}>
            <nav className={styles.nav} data-testid="nav">
              {user && (
                <NavLink to="/" end className={navClass}>
                  Appointments
                </NavLink>
              )}
              <NavLink to="/about" className={navClass}>
                About Studio
              </NavLink>
              {user ? (
                <>
                  <span className={styles.userDivider} aria-hidden="true"></span>
                  <span className={styles.userChip}>
                    <span className={styles.userAvatar} aria-hidden="true">
                      {getInitials(displayName)}
                    </span>
                    <span className={styles.user}>{displayName}</span>
                  </span>
                  <button
                    type="button"
                    className={styles.logout}
                    onClick={handleLogout}
                    data-testid="logout"
                  >
                    Log Out
                  </button>
                </>
              ) : (
                <>
                  <NavLink to="/login" className={navClass}>
                    Sign In
                  </NavLink>
                  <NavLink to="/register" className={navClass}>
                    Create Account
                  </NavLink>
                </>
              )}
            </nav>

            <button
              type="button"
              className={styles.themeToggle}
              onClick={handleTema}
              aria-pressed={tema === "dark"}
            >
              {tema === "dark" ? "Light Mode" : "Dark Mode"}
            </button>
          </div>
        </div>
      </header>

      <main className={styles.main}>
        <Outlet />
      </main>

      <footer className={styles.footer}>
        BarberFlow Executive Platform © 2026 — Executive Studio Management System
      </footer>
    </div>
  );
}
