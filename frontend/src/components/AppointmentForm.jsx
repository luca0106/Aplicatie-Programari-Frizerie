import { useEffect, useState, useMemo } from "react";
import { fetchBusySlots } from "../api.js";
import { SERVICES_CATALOG, formatDurationLabel } from "../constants.js";
import styles from "./AppointmentForm.module.css";

// Parse ISO date string ("YYYY-MM-DD") in local timezone at noon to prevent any timezone shifts
function parseISODate(isoStr) {
  const [y, m, d] = (isoStr || "").split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

// Format local Date object to "YYYY-MM-DD" without UTC shift
function formatDateToISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getTodayDate() {
  return formatDateToISO(new Date());
}

// Compute week offset between todayStr's week and targetDateStr's week
function getWeekOffsetForDate(todayStr, targetDateStr) {
  if (!targetDateStr) return 0;
  const today = parseISODate(todayStr);
  const target = parseISODate(targetDateStr);
  const mondayOf = (dt) => {
    const copy = new Date(dt);
    copy.setDate(copy.getDate() - ((copy.getDay() + 6) % 7));
    return copy;
  };
  const diffDays = Math.round(
    (mondayOf(target).getTime() - mondayOf(today).getTime()) / (1000 * 60 * 60 * 24)
  );
  return Math.round(diffDays / 7);
}

// Barbershop Working Hours:
// - Monday (1) & Sunday (0): CLOSED (Day off)
// - Tuesday – Friday (2 - 5): 10:00 – 19:00
// - Saturday (6): 09:00 – 15:00
function getStudioHours(dateStr) {
  if (!dateStr) return null;
  const date = parseISODate(dateStr);
  const day = date.getDay();

  if (day === 0 || day === 1) {
    return null;
  }

  if (day === 6) {
    return {
      openMinutes: 9 * 60,
      closeMinutes: 15 * 60,
      label: "Saturday: 09:00 – 15:00"
    };
  }

  return {
    openMinutes: 10 * 60,
    closeMinutes: 19 * 60,
    label: "Tue – Fri: 10:00 – 19:00"
  };
}

function isDayClosed(dateStr) {
  return getStudioHours(dateStr) === null;
}

// Find first open working day starting from base date
function getFirstOpenDate(baseDateStr) {
  const date = parseISODate(baseDateStr);
  while (date.getDay() === 0 || date.getDay() === 1) {
    date.setDate(date.getDate() + 1);
  }
  return formatDateToISO(date);
}

// Convert "HH:MM" string to minutes from midnight
function timeToMinutes(timeStr) {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

// Convert minutes from midnight to "HH:MM" string
function minutesToTime(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

// Collision calculation with mandatory 10-minute buffer between any two appointments
function isColliding(candidateStart, candidateDuration, existingStart, existingDuration) {
  const candidateEnd = candidateStart + candidateDuration;
  const existingEnd = existingStart + existingDuration;
  return candidateStart < existingEnd + 10 && candidateEnd + 10 > existingStart;
}

// Generate intelligent available slots based on studio schedule, chair capacity, and 10-minute break buffer
function getAvailableTimeSlots(
  dateStr,
  duration,
  busySlots = [],
  ignoreId = null,
  capacity = 1
) {
  const hours = getStudioHours(dateStr);
  if (!hours) return [];

  const openingMinutes = hours.openMinutes;
  const closingMinutes = hours.closeMinutes;
  const step = 20;

  const dateAppointments = busySlots
    .filter((a) => a.id !== ignoreId && a.date === dateStr && !a.done)
    .map((a) => ({
      start: timeToMinutes(a.time),
      duration: a.duration || 40
    }));

  const candidateMinutesSet = new Set();

  for (let m = openingMinutes; m + duration <= closingMinutes; m += step) {
    candidateMinutesSet.add(m);
  }

  dateAppointments.forEach((app) => {
    const afterBreak = app.start + app.duration + 10;
    if (afterBreak >= openingMinutes && afterBreak + duration <= closingMinutes) {
      candidateMinutesSet.add(afterBreak);
    }
  });

  const sortedCandidates = Array.from(candidateMinutesSet).sort((a, b) => a - b);

  const available = [];
  for (const start of sortedCandidates) {
    const overlappingCount = dateAppointments.filter((app) =>
      isColliding(start, duration, app.start, app.duration)
    ).length;
    if (overlappingCount < capacity) {
      available.push(minutesToTime(start));
    }
  }

  return available;
}

// Generate 7 days for the week navigation strip
function getDaysOfWeek(baseDateStr, weekOffset = 0) {
  const base = parseISODate(baseDateStr);
  base.setDate(base.getDate() + weekOffset * 7);

  const dayOfWeek = base.getDay();
  const distanceToMonday = (dayOfWeek + 6) % 7;
  const monday = new Date(base);
  monday.setDate(base.getDate() - distanceToMonday);

  const days = [];
  const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  for (let i = 0; i < 7; i++) {
    const cur = new Date(monday);
    cur.setDate(monday.getDate() + i);
    const isoDate = formatDateToISO(cur);
    days.push({
      isoDate,
      dayNumber: cur.getDate(),
      dayName: dayNames[i],
      monthShort: cur.toLocaleString("en-US", { month: "short" }),
      isClosed: isDayClosed(isoDate)
    });
  }

  return days;
}

function findInitialServiceId(initial) {
  if (!initial) return "";
  const byName = SERVICES_CATALOG.find((s) => s.name === initial.serviceName);
  if (byName) return byName.id;
  const byTag = SERVICES_CATALOG.find((s) => s.tag === initial.tag);
  return byTag ? byTag.id : "";
}

// Client-side validation
function valideaza(nume, isClosed, availableSlotsCount) {
  const t = (nume || "").trim();
  if (t === "") {
    return "Client name is required.";
  }
  if (t.length > 100) {
    return "Client name cannot exceed 100 characters.";
  }
  if (isClosed) {
    return "The studio is closed on Mondays and Sundays. Please select Tuesday – Saturday.";
  }
  if (availableSlotsCount === 0) {
    return "No available slots on this date. Please select another day.";
  }
  return "";
}

// Reusable for both creating (AppointmentsPage) and editing (AppointmentDetailPage).
export default function AppointmentForm({
  barbers = [],
  appointments = [],
  initial = null,
  onSubmit,
  onAdd,
  onCreeaza,
  submitLabel = "",
  resetAfterSave = true,
  showStatus = false
}) {
  const isEditing = Boolean(initial);
  const todayStr = useMemo(() => getTodayDate(), []);
  const initialOpenDate = useMemo(() => getFirstOpenDate(todayStr), [todayStr]);

  const startDate = initial?.date || initialOpenDate;

  const [clientName, setClientName] = useState(initial?.clientName || "");
  const [serviceId, setServiceId] = useState(() => findInitialServiceId(initial));
  const [barberId, setBarberId] = useState(initial?.barber_id ?? null);
  const [done, setDone] = useState(Boolean(initial?.done));
  const [selectedDate, setSelectedDate] = useState(startDate);
  const [weekOffset, setWeekOffset] = useState(() =>
    getWeekOffsetForDate(todayStr, startDate)
  );
  const [userSelectedTime, setUserSelectedTime] = useState(initial?.time || "");
  const [studioBusySlots, setStudioBusySlots] = useState([]);
  const [eroare, setEroare] = useState("");
  const [trimite, setTrimite] = useState(false);

  const selectedService = SERVICES_CATALOG.find((s) => s.id === serviceId) || null;
  const effectiveService = selectedService || SERVICES_CATALOG[1];

  // Fetch anonymized busy intervals across the studio (filtered by barberId when one is chosen)
  useEffect(() => {
    if (!selectedDate) return;

    let ignore = false;
    fetchBusySlots(selectedDate, barberId)
      .then((slots) => {
        if (!ignore) setStudioBusySlots(slots);
      })
      .catch(() => {
        if (!ignore) setStudioBusySlots([]);
      });

    return () => {
      ignore = true;
    };
  }, [selectedDate, barberId, appointments]);

  // Dynamic available slots: specific barber (capacity 1) or whole studio (capacity = total barbers)
  const availableSlots = useMemo(() => {
    const filteredBusy = studioBusySlots.filter(
      (slot) =>
        !(
          initial &&
          initial.date === slot.date &&
          initial.time === slot.time &&
          initial.barber_id === slot.barber_id
        )
    );

    const chairCapacity = barberId !== null ? 1 : Math.max(barbers.length, 1);

    const slots = getAvailableTimeSlots(
      selectedDate,
      effectiveService.duration,
      filteredBusy,
      initial?.id ?? null,
      chairCapacity
    );

    // Keep the appointment's original time selectable while editing the same date & barber
    if (
      initial?.time &&
      initial?.date === selectedDate &&
      initial?.barber_id === barberId &&
      !slots.includes(initial.time)
    ) {
      return [...slots, initial.time].sort();
    }
    return slots;
  }, [
    selectedDate,
    barberId,
    barbers.length,
    studioBusySlots,
    effectiveService.duration,
    initial
  ]);

  // Selected time: user choice or first available slot
  const selectedTime = availableSlots.includes(userSelectedTime)
    ? userSelectedTime
    : availableSlots[0] || "10:00";

  // 7 days of the current target week
  const daysOfWeek = useMemo(() => {
    return getDaysOfWeek(todayStr, weekOffset);
  }, [todayStr, weekOffset]);

  const weekRangeText = `${daysOfWeek[0].dayNumber} ${daysOfWeek[0].monthShort} – ${daysOfWeek[6].dayNumber} ${daysOfWeek[6].monthShort}`;
  const isSelectedDateClosed = isDayClosed(selectedDate);
  const studioHours = getStudioHours(selectedDate);

  function handleChange(e) {
    setClientName(e.target.value);
    if (eroare) setEroare("");
  }

  function handleServiceChange(e) {
    setServiceId(e.target.value);
    setUserSelectedTime("");
    if (eroare) setEroare("");
  }

  function handleWeekChange(newOffset) {
    setWeekOffset(newOffset);
    const newDays = getDaysOfWeek(todayStr, newOffset);
    const firstOpen = newDays.find((d) => !d.isClosed) || newDays[1];
    setSelectedDate(firstOpen.isoDate);
    setUserSelectedTime("");
    if (eroare) setEroare("");
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const mesajEroare = valideaza(
      clientName,
      isSelectedDateClosed,
      availableSlots.length
    );

    if (mesajEroare) {
      setEroare(mesajEroare);
      return;
    }

    setTrimite(true);
    setEroare("");

    try {
      const callback = onSubmit || onAdd || onCreeaza;
      if (callback) {
        await callback({
          clientName: clientName.trim(),
          tag: effectiveService.tag,
          barber_id: barberId,
          done,
          serviceName: effectiveService.name,
          duration: effectiveService.duration,
          price: effectiveService.price,
          desc: effectiveService.desc,
          date: selectedDate,
          time: selectedTime
        });
      }

      if (resetAfterSave) {
        setClientName("");
        setServiceId("");
        setBarberId(null);
        setDone(false);
        setUserSelectedTime("");
      }
    } catch (err) {
      setEroare(err.message || "Failed to save appointment.");
    } finally {
      setTrimite(false);
    }
  }

  const prettySelectedDate = parseISODate(selectedDate).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric"
  });

  const buttonText = trimite
    ? "Saving..."
    : submitLabel
    ? submitLabel
    : serviceId
    ? `Book Appointment for ${selectedTime}`
    : "Book Appointment";

  return (
    <form
      className={styles.form}
      onSubmit={handleSubmit}
      noValidate
      data-testid="form"
    >
      {!isEditing && (
        <div className={styles.headerGroup}>
          <h3 className={styles.heading}>New Appointment</h3>
          <p className={styles.subheading}>
            Book an executive grooming slot with real-time schedule sync
          </p>
        </div>
      )}

      {/* 1. Client Name */}
      <div className={styles.formGroup}>
        <label htmlFor="appointment-client-input" className={styles.label}>
          Client Name <span className={styles.requiredStar}>*</span>
        </label>
        <input
          id="appointment-client-input"
          type="text"
          className={`${styles.input} ${eroare ? styles.inputError : ""}`}
          value={clientName}
          onChange={handleChange}
          placeholder="e.g. Alexander Pierce"
          maxLength={100}
          aria-invalid={Boolean(eroare)}
          aria-describedby={eroare ? "form-error-message" : undefined}
          data-testid="form-title"
        />
      </div>

      {/* 2. Service Package (also supplies the tag ENUM via data-testid="form-tag") */}
      <div className={styles.formGroup}>
        <label htmlFor="appointment-service-select" className={styles.label}>
          Service Package
        </label>
        <select
          id="appointment-service-select"
          className={styles.select}
          value={serviceId}
          onChange={handleServiceChange}
          data-testid="form-tag"
        >
          <option value="">-- Select a service package --</option>
          {SERVICES_CATALOG.map((service) => (
            <option key={service.id} value={service.id}>
              {service.name} ({formatDurationLabel(service.duration)} • {service.price})
            </option>
          ))}
        </select>

        {selectedService && (
          <div className={styles.serviceDetailsHint}>
            <span className={styles.hintPill}>{selectedService.name}</span>
            <span className={styles.hintPill}>
              {formatDurationLabel(selectedService.duration)}
            </span>
            <span className={styles.hintPill}>{selectedService.price}</span>
            <p className={styles.hintDesc}>{selectedService.desc}</p>
          </div>
        )}
      </div>

      {/* 3. Specialist / Barber (from MariaDB /barbers; "Any Available" auto-assigns least busy on server) */}
      <div className={styles.formGroup}>
        <label htmlFor="appointment-barber-select" className={styles.label}>
          Specialist / Barber
        </label>
        <select
          id="appointment-barber-select"
          className={styles.select}
          value={barberId ?? ""}
          onChange={(e) => {
            setBarberId(e.target.value === "" ? null : Number(e.target.value));
            if (eroare) setEroare("");
          }}
          data-testid="form-barber_id"
        >
          <option value="">Any Available Specialist</option>
          {barbers.map((barber) => (
            <option key={barber.id} value={barber.id}>
              {barber.name}
            </option>
          ))}
        </select>
      </div>

      {/* 4. Interactive Date & Time Slot Picker (shown once a service is selected or in edit mode) */}
      {(selectedService || isEditing) && (
        <div className={styles.scheduleGroup}>
          <div className={styles.weekNavBar}>
            <button
              type="button"
              className={styles.btnWeekNav}
              onClick={() => handleWeekChange(weekOffset - 1)}
            >
              ‹ Prev
            </button>
            <span className={styles.weekRangeText}>{weekRangeText}</span>
            <button
              type="button"
              className={styles.btnWeekNav}
              onClick={() => handleWeekChange(weekOffset + 1)}
            >
              Next ›
            </button>
          </div>

          <div className={styles.weekDaysStrip}>
            {daysOfWeek.map((day) => {
              const isActive = day.isoDate === selectedDate;
              return (
                <button
                  key={day.isoDate}
                  type="button"
                  className={`${styles.dayCardBtn} ${isActive ? styles.active : ""} ${
                    day.isClosed ? styles.closed : ""
                  }`}
                  disabled={day.isClosed}
                  onClick={() => {
                    if (!day.isClosed) {
                      setSelectedDate(day.isoDate);
                      setUserSelectedTime("");
                      if (eroare) setEroare("");
                    }
                  }}
                  title={
                    day.isClosed
                      ? "Closed on Mondays and Sundays"
                      : `${day.dayName}, ${day.monthShort} ${day.dayNumber}`
                  }
                >
                  <span className={styles.dayName}>{day.dayName}</span>
                  <span className={styles.dayNumberCircle}>{day.dayNumber}</span>
                  {day.isClosed && <span className={styles.dayClosedSub}>Closed</span>}
                </button>
              );
            })}
          </div>

          <div className={styles.availableTimesBar}>
            <div className={styles.availableTitleWrap}>
              <span className={styles.availableHeadingText}>
                Available Times: <strong>{prettySelectedDate}</strong>
              </span>
              {studioHours && (
                <span className={styles.studioScheduleNote}>{studioHours.label}</span>
              )}
            </div>
            {!isSelectedDateClosed && (
              <span className={styles.slotsCountPill}>
                {availableSlots.length} available
              </span>
            )}
          </div>

          <div className={styles.timeSlotsContainer}>
            {isSelectedDateClosed ? (
              <div className={`${styles.noSlotsBox} ${styles.closedDayBox}`}>
                <p className={styles.noSlotsMsg}>Studio Closed on Mondays &amp; Sundays</p>
                <span className={styles.noSlotsSub}>
                  Working hours: Tue – Fri (10:00 – 19:00), Sat (09:00 – 15:00)
                </span>
              </div>
            ) : availableSlots.length === 0 ? (
              <div className={styles.noSlotsBox}>
                <p className={styles.noSlotsMsg}>No slots available on this date.</p>
                <span className={styles.noSlotsSub}>
                  All sessions are occupied with 10-min buffers. Please select another day.
                </span>
              </div>
            ) : (
              <div className={styles.timeSlotsList}>
                {availableSlots.map((slot) => {
                  const isSelected = selectedTime === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      className={`${styles.timeSlotCard} ${
                        isSelected ? styles.selected : ""
                      }`}
                      onClick={() => {
                        setUserSelectedTime(slot);
                        if (eroare) setEroare("");
                      }}
                      aria-pressed={isSelected}
                    >
                      <div className={styles.slotLeftCol}>
                        <span className={styles.slotTimeBold}>{slot}</span>
                        {isSelected && (
                          <span className={styles.slotActiveBadge}>✓ Selected</span>
                        )}
                      </div>
                      <div className={styles.slotRightCol}>
                        <span className={styles.slotPriceLabel}>
                          {effectiveService.price}
                        </span>
                        <span className={styles.slotArrow}>›</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. Completed Status Checkbox (shown only in Edit mode) */}
      {showStatus && (
        <label className={styles.checkboxRow}>
          <input
            type="checkbox"
            checked={done}
            onChange={(e) => setDone(e.target.checked)}
            data-testid="form-done"
          />
          <span>Completed session</span>
        </label>
      )}

      {eroare && (
        <p
          id="form-error-message"
          className="error"
          data-testid="form-error"
          role="alert"
        >
          {eroare}
        </p>
      )}

      <button
        type="submit"
        className={`btn ${styles.submitBtn}`}
        disabled={trimite}
        data-testid="form-submit"
      >
        {buttonText}
      </button>
    </form>
  );
}
