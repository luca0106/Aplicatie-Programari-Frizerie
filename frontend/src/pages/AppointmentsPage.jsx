import { useEffect, useRef, useState } from "react";
import AppointmentList from "../components/AppointmentList.jsx";
import AppointmentForm from "../components/AppointmentForm.jsx";
import {
  createAppointment,
  deleteAppointment,
  fetchAppointments,
  fetchBarbers,
  updateAppointment
} from "../api.js";
import styles from "./AppointmentsPage.module.css";

export default function AppointmentsPage() {
  const [programari, setProgramari] = useState([]);
  const [barbers, setBarbers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  function showToast(message, tone = "success") {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, tone });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3200);
  }

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        // Fetch appointments and barbers in parallel for faster initial load
        const [appointmentsData, barbersData] = await Promise.all([
          fetchAppointments(),
          fetchBarbers()
        ]);
        if (!ignore) {
          setProgramari(appointmentsData);
          setBarbers(barbersData);
        }
      } catch (err) {
        if (!ignore) setError(err.message);
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    load();

    return () => {
      ignore = true;
    };
  }, []);

  async function handleAdd(nouaProgramare) {
    const creat = await createAppointment(nouaProgramare);
    // Newest appointments appear first, matching the server ORDER BY
    setProgramari((prev) => [creat, ...prev]);
    const specialistText = creat.barber_name ? ` with ${creat.barber_name}` : "";
    showToast(`Appointment booked for ${creat.clientName}${specialistText}`);
  }

  async function handleToggle(id) {
    const curent = programari.find((p) => p.id === id);
    if (!curent) return;

    try {
      const actualizat = await updateAppointment(id, { done: !curent.done });
      setProgramari((prev) =>
        prev.map((p) => (p.id === id ? actualizat : p))
      );
      showToast(
        actualizat.done
          ? `Marked ${actualizat.clientName} as completed`
          : `Moved ${actualizat.clientName} back to upcoming`
      );
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    const curent = programari.find((p) => p.id === id);
    try {
      await deleteAppointment(id);
      setProgramari((prev) => prev.filter((p) => p.id !== id));
      showToast(
        curent ? `Removed appointment for ${curent.clientName}` : "Appointment removed",
        "neutral"
      );
    } catch (err) {
      setError(err.message);
    }
  }

  const active = programari.filter((p) => !p.done).length;
  const completed = programari.length - active;

  const cleanQuery = searchQuery.trim().toLowerCase();
  const isFiltering = cleanQuery !== "" || statusFilter !== "all";
  const filteredAppointments = isFiltering
    ? programari.filter((item) => {
        if (statusFilter === "active" && item.done) return false;
        if (statusFilter === "completed" && !item.done) return false;
        if (!cleanQuery) return true;
        const haystack = [
          item.clientName,
          item.serviceName,
          item.barber_name,
          item.tag,
          item.date,
          item.time
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return haystack.includes(cleanQuery);
      })
    : programari;

  return (
    <div className={styles.pageWrapper}>
      {/* Executive KPIs */}
      <div className={styles.kpisRow}>
        <div className={styles.kpiCard}>
          <span className={styles.kpiNumber}>{programari.length}</span>
          <span className={styles.kpiLabel}>Total Bookings</span>
        </div>
        <div className={`${styles.kpiCard} ${styles.kpiHighlight}`}>
          <span className={styles.kpiNumber}>{active}</span>
          <span className={styles.kpiLabel}>Active / Upcoming</span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiNumber}>{completed}</span>
          <span className={styles.kpiLabel}>Completed Sessions</span>
        </div>
      </div>

      {/* Main 2-column grid */}
      <div className={styles.grid}>
        <section className={`panel ${styles.formPanel}`}>
          <AppointmentForm
            barbers={barbers}
            appointments={programari}
            onSubmit={handleAdd}
          />
        </section>

        <section className="panel">
          <div className={styles.panelHeaderRow}>
            <h2>Studio Appointments</h2>
            <span className={styles.liveStatusPill}>
              <span className={styles.livePulse}></span>
              Live Studio
            </span>
          </div>

          <p className={styles.summary}>
            {programari.length} appointments, of which {active} active
          </p>

          {/* Search & Status Filter Toolbar */}
          {!loading && programari.length > 0 && (
            <div className={styles.filterToolbar}>
              <div className={styles.searchWrap}>
                <svg
                  className={styles.searchIcon}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="search"
                  className={styles.searchInput}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search client, service, or specialist..."
                  aria-label="Search appointments"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className={styles.clearSearchBtn}
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                  >
                    ×
                  </button>
                )}
              </div>

              <div className={styles.filterTabs} role="tablist" aria-label="Filter by status">
                <button
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === "all"}
                  className={`${styles.filterTab} ${
                    statusFilter === "all" ? styles.filterTabActive : ""
                  }`}
                  onClick={() => setStatusFilter("all")}
                >
                  All ({programari.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === "active"}
                  className={`${styles.filterTab} ${
                    statusFilter === "active" ? styles.filterTabActive : ""
                  }`}
                  onClick={() => setStatusFilter("active")}
                >
                  Upcoming ({active})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === "completed"}
                  className={`${styles.filterTab} ${
                    statusFilter === "completed" ? styles.filterTabActive : ""
                  }`}
                  onClick={() => setStatusFilter("completed")}
                >
                  Completed ({completed})
                </button>
              </div>
            </div>
          )}

          {loading && (
            <p className="info" data-testid="loading">
              Loading appointments...
            </p>
          )}

          {error && (
            <p className="error" data-testid="error">
              Failed to communicate with server: {error}. Is the backend running? Run{" "}
              <code>npm run dev</code> in <code>backend/</code>.
            </p>
          )}

          {!loading &&
            (isFiltering && filteredAppointments.length === 0 ? (
              <div className={styles.noMatchesBox}>
                <p className={styles.noMatchesTitle}>No matching appointments</p>
                <p className={styles.noMatchesSub}>
                  Try clearing your search or switching the status filter.
                </p>
                <button
                  type="button"
                  className={styles.resetFilterBtn}
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("all");
                  }}
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <AppointmentList
                programari={filteredAppointments}
                onToggle={handleToggle}
                onDelete={handleDelete}
              />
            ))}
        </section>
      </div>

      {/* Tactile Toast Notification */}
      {toast && (
        <div
          className={`${styles.toast} ${
            toast.tone === "neutral" ? styles.toastNeutral : styles.toastSuccess
          }`}
          role="status"
          aria-live="polite"
        >
          <span className={styles.toastDot} aria-hidden="true"></span>
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
