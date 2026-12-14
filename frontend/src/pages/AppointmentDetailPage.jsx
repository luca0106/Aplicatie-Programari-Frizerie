import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import AppointmentForm from "../components/AppointmentForm.jsx";
import {
  deleteAppointment,
  fetchAppointment,
  fetchAppointments,
  fetchBarbers,
  updateAppointment
} from "../api.js";
import {
  ETICHETE_TAG,
  formatDurationLabel,
  getInitials,
  SERVICES_CATALOG
} from "../constants.js";
import styles from "./AppointmentDetailPage.module.css";

export default function AppointmentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
  const [barbers, setBarbers] = useState([]);
  const [allAppointments, setAllAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(false);
  const [savedNotice, setSavedNotice] = useState("");
  const noticeTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let ignore = false;

    Promise.all([fetchAppointment(id), fetchBarbers(), fetchAppointments()])
      .then(([appointmentData, barbersData, listData]) => {
        if (!ignore) {
          setTask(appointmentData);
          setBarbers(barbersData);
          setAllAppointments(listData);
          setError(null);
        }
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [id]);

  // "Update" in CRUD
  async function handleSave(changes) {
    const updated = await updateAppointment(task.id, changes);
    setTask(updated);
    setAllAppointments((prev) =>
      prev.map((a) => (a.id === updated.id ? updated : a))
    );
    setEditing(false);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    setSavedNotice("Appointment details updated");
    noticeTimerRef.current = setTimeout(() => setSavedNotice(""), 3200);
  }

  // "Delete" in CRUD from detail page
  async function handleDelete() {
    const displayName = task.clientName || task.title || "this client";
    if (!window.confirm(`Delete appointment for "${displayName}"?`)) return;
    try {
      await deleteAppointment(task.id);
      navigate("/");
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return (
      <p className="info" data-testid="loading">
        Loading appointment details...
      </p>
    );
  }

  if (error && !task) {
    return (
      <section className="panel">
        <p className="error" data-testid="error">
          Appointment could not be loaded: {error}
        </p>
        <Link to="/" className={styles.back}>
          ← Back to appointments
        </Link>
      </section>
    );
  }

  if (!task) {
    return (
      <section className="panel">
        <p className="error" data-testid="error">
          Appointment not found
        </p>
        <Link to="/" className={styles.back}>
          ← Back to appointments
        </Link>
      </section>
    );
  }

  const isDone = task.done !== undefined ? task.done : Boolean(task.gata);
  const clientName = task.clientName || task.titlu || task.title || "Client";
  const tag = task.tag || "Combo";
  const barberDisplay = task.barber_name || task.barber || "Any Available Specialist";
  const catalogMatch = SERVICES_CATALOG.find((s) => s.name === task.serviceName);
  const priceDisplay = task.price || (catalogMatch ? catalogMatch.price : "60 RON");
  const descDisplay =
    task.desc ||
    (catalogMatch
      ? catalogMatch.desc
      : "Includes executive consultation, hair wash, and signature styling");

  return (
    <section className={`panel ${styles.detail}`} data-testid="detail">
      <Link to="/" className={styles.back}>
        ← Back to appointments
      </Link>

      {editing ? (
        <>
          <div className={styles.editHeader}>
            <h2>Edit Appointment</h2>
            <p className={styles.subtitle}>
              Update booking details for Reference #{task.id}
            </p>
          </div>

          <AppointmentForm
            barbers={barbers}
            appointments={allAppointments}
            initial={task}
            onSubmit={handleSave}
            submitLabel="Save Changes"
            resetAfterSave={false}
            showStatus
          />

          <button
            type="button"
            className={styles.cancel}
            onClick={() => setEditing(false)}
          >
            Cancel
          </button>
        </>
      ) : (
        <>
          <div className={styles.headerBanner}>
            <div className={styles.avatarLarge}>{getInitials(clientName)}</div>
            <div className={styles.headerText}>
              <h2
                className={isDone ? styles.done : undefined}
                data-testid="detail-title"
              >
                {clientName}
              </h2>
              <p className={styles.subtitle}>
                Executive Grooming Reservation • Reference #{task.id}
              </p>
            </div>
          </div>

          <dl className={styles.fields}>
            <dt>Category</dt>
            <dd>
              <span
                className={`badge badge-${tag.toLowerCase()} tag-badge tag-${tag.toLowerCase()}`}
              >
                {ETICHETE_TAG[tag] || tag}
              </span>
            </dd>

            <dt>Assigned Specialist</dt>
            <dd>{barberDisplay}</dd>

            <dt>Service Package</dt>
            <dd>{task.serviceName || "Executive Haircut & Grooming"}</dd>

            <dt>Included Benefits</dt>
            <dd>{descDisplay}</dd>

            <dt>Session Duration</dt>
            <dd>
              {formatDurationLabel(task.duration || 40)} (+ 10 min studio sanitization break)
            </dd>

            <dt>Fixed Price</dt>
            <dd className={styles.priceHighlight}>{priceDisplay}</dd>

            <dt>Scheduled Date</dt>
            <dd>{task.date || "Not scheduled"}</dd>

            <dt>Scheduled Time</dt>
            <dd>{task.time || "Not scheduled"}</dd>

            <dt>Status</dt>
            <dd className={isDone ? styles.statusCompleted : styles.statusActive}>
              {isDone ? "✓ Completed" : "● Active / Upcoming"}
            </dd>

            {task.created_at && (
              <>
                <dt>Created At</dt>
                <dd>{new Date(task.created_at).toLocaleString("en-GB")}</dd>
              </>
            )}

            <dt>ID</dt>
            <dd>{task.id}</dd>
          </dl>

          {error && (
            <p className="error" data-testid="error">
              {error}
            </p>
          )}

          <div className={styles.actions}>
            <button
              type="button"
              className="btn"
              onClick={() => setEditing(true)}
              data-testid="detail-edit"
            >
              Edit Appointment
            </button>
            <button
              type="button"
              className="btn-danger"
              onClick={handleDelete}
              data-testid="detail-delete"
            >
              Delete
            </button>
          </div>

          {savedNotice && (
            <div className={styles.toast} role="status" aria-live="polite">
              <span className={styles.toastDot} aria-hidden="true"></span>
              <span>{savedNotice}</span>
            </div>
          )}
        </>
      )}
    </section>
  );
}
