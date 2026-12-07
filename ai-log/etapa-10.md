# Etapa 10: AI log

## Instrumente
- Gemini

## Conversații
- Analiza cerințelor din ghidul Etapei 10 (Persistență cu MariaDB în Docker și CRUD complet) și luarea deciziilor de arhitectură înainte de implementare: alegerea tabelei normalizate `barbers` (eliminând hardcodarea frizerului din formular), păstrarea interfeței și mesajelor API în engleză, refolosirea `AppointmentForm` atât pentru creare cât și pentru editare completă pe pagina de detaliu.
- Configurarea stratului de infrastructură și bază de date:
  - Crearea `.gitignore` în rădăcina proiectului (blocând `.env`, `node_modules/`, `dist/` pentru a nu urca niciodată parole pe GitHub);
  - Crearea `.env.example` și `docker-compose.yml` cu `mariadb:11.4`, utilizator dedicat `barberflow` (principiul *Least Privilege*, fără `root`), volum persistent `db_data`, montarea `database/schema.sql` în `/docker-entrypoint-initdb.d/` și `healthcheck`;
  - Rezolvarea conflictului de port `3306` pe host prin maparea `${DB_PORT:-3306}:3306` și setarea `DB_PORT=3307` exclusiv în fișierele locale `.env` și `backend/.env` (păstrând `3306` curat în `.env.example`).
- Proiectarea schemei relaționale `database/schema.sql`:
  - `SET NAMES utf8mb4;` pe prima linie executabilă;
  - 3 tabele normalizate: `users`, `barbers` și `appointments` cu chei primare `AUTO_INCREMENT`, `ENUM('Combo', 'Haircut', 'Beard')`, `BOOLEAN`, chei străine (`fk_appointments_user` cu `ON DELETE CASCADE`, `fk_appointments_barber` cu `ON DELETE SET NULL`), index `idx_appointments_user` și date inițiale (inclusiv o programare cu `barber_id = NULL` pentru a demonstra `LEFT JOIN`).
- Conectarea backend-ului la MariaDB:
  - Instalarea `mysql2` și `dotenv` în `backend/`;
  - Crearea `backend/src/db.js` cu pool de conexiuni (`mysql.createPool`, `connectionLimit: 10`, `charset: "utf8mb4"`) și a verificării *fail-fast* (`await pool.query("SELECT 1")`) în `backend/src/server.js`.
- Migrarea rutelor Express pe SQL parametrizat:
  - Crearea `backend/src/routes/barbers.js` (`GET /barbers`);
  - Rescrierea `backend/src/routes/appointments.js` cu interogări parametrizate (`?`), `SELECT_APPOINTMENT` cu `LEFT JOIN barbers`, conversia `Boolean(row.done)`, re-citirea prin `LEFT JOIN` după `INSERT` și `UPDATE`, dicționar static `FIELD_TO_COLUMN` pentru `PATCH` sigur și filtrare `AND user_id = ?` pregătită pentru Etapa 11;
  - Extinderea `backend/src/validation.js` cu validarea `barber_id` și tratarea `ER_NO_REFERENCED_ROW_2` → `400` în middleware-ul centralizat de erori din `backend/src/app.js`.
- Upgrade-ul frontend-ului pentru CRUD complet:
  - Actualizarea `tw.json` cu `"categories": "barbers"` și `"barber_id": 1`;
  - Adăugarea `fetchBarbers()` în `frontend/src/api.js`;
  - Transformarea `AppointmentForm.jsx` într-o componentă refolosibilă (`barbers`, `initial`, `onSubmit`, `submitLabel`, `resetAfterSave`, `showStatus`, cu `data-testid="form-barber_id"` și `data-testid="form-done"` și excluderea propriului `id` din coliziuni la editare);
  - Încărcarea în paralel cu `Promise.all([fetchAppointments(), fetchBarbers()])` în `AppointmentsPage.jsx` și afișarea `barber_name` în `AppointmentCard.jsx`;
  - Adăugarea modului Edit (`data-testid="detail-edit"`) și Delete (`data-testid="detail-delete"` cu `window.confirm` + `navigate("/")`) în `AppointmentDetailPage.jsx`.
- Testarea completă: verificarea `LEFT JOIN` direct în MariaDB, testarea protecției la cheie străină (`barber_id: 99` → `400`) și SQL Injection (`x'); DROP TABLE appointments; --` salvat ca text + `1 OR 1=1` respins cu `400`), CRUD complet în browser, `oxlint` (0 erori) și `vite build`.

## Ce am învățat
- Cum decuplează volumele Docker (`db_data`) starea bazei de date de ciclul de viață al containerului (`docker compose down` păstrează datele, iar `docker compose down -v` le șterge și re-execută `schema.sql`).
- De ce interogările SQL parametrizate (`?`) elimină complet riscul de **SQL Injection**, separând codul SQL de valorile introduse de utilizator.
- Cum funcționează regulile de integritate referențială (`ON DELETE CASCADE` vs `ON DELETE SET NULL`), diferența dintre `LEFT JOIN` și `INNER JOIN` și de ce valorile `BOOLEAN` din MariaDB vin ca `0`/`1` și trebuie convertite cu `Boolean(...)`.
- Rolul unui **connection pool** (`mysql2/promise`) și al verificării *fail-fast* (`SELECT 1`) la pornirea serverului, precum și propagarea automată a erorilor din rute `async` în Express 5 (ex. traducerea `ER_NO_REFERENCED_ROW_2` în `400 Bad Request`).
- Cum se elimină *network waterfalls* pe frontend prin `Promise.all` și cum se proiectează un formular refolosibil (*Inversion of Control* prin `initial` + `onSubmit`).
