# Etapa 11: AI log

## Instrumente
- Gemini

## Conversații
- Analiza cerințelor Etapei 11 (Autentificare JWT, hash-uri bcrypt, middleware de protecție și izolare multi-tenant a datelor pe utilizatori) și alinierea deciziilor arhitecturale înainte de implementare: conturi demo în tema frizeriei (`alex@barberflow.local` și `marcus@barberflow.local`), rute publice (`/about`, `/login`, `/register`) vs. private (`/`, `/appointments/:id`), compatibilitate pe backend cu contractul evaluatorului automat (`nume`, `email`, `parola`) și interfață React 100% în engleză.
- Instalarea pachetelor `bcryptjs` și `jsonwebtoken` în `backend/`, generarea unui `JWT_SECRET` cryptografic aleator (48 bytes hex) în `backend/.env`, actualizarea `backend/.env.example` și adăugarea verificării *fail-fast* (`JWT_SECRET.length < 32` → `process.exit(1)`) în `backend/src/server.js`.
- Actualizarea `database/schema.sql` cu doi utilizatori demo cu parola `parola123` stocată exclusiv ca hash bcrypt (`$2b$10$...`, cu salt-uri distincte) și 5 programări separate (3 ale lui Alex Morgan, 2 ale lui Marcus Reed), urmată de resetarea volumului Docker (`docker compose down -v && docker compose up -d`).
- Implementarea stratului de securitate pe backend:
  - `backend/src/middleware/auth.js`: middleware-ul `requireAuth` verifică antetul `Authorization: Bearer <token>`, validează semnătura JWT cu `JWT_SECRET` și populează `req.user = { id: payload.sub, email: payload.email }` (sau răspunde `401`);
  - `backend/src/routes/auth.js`: `POST /auth/register` (validare, hash bcrypt cost 10, `409 Conflict` pe `ER_DUP_ENTRY`), `POST /auth/login` (mesaj identic `401` la email inexistent și parolă greșită pentru prevenirea enumerării de conturi) și `GET /auth/me` (verificarea sesiunii, fără a returna niciodată `parola_hash`);
  - `backend/src/app.js`: montarea `/auth` și protejarea `/appointments` cu `requireAuth`;
  - `backend/src/routes/appointments.js`: eliminarea completă a constantei `DEMO_USER_ID` și înlocuirea în toate interogările SQL cu `req.user.id`, asigurând `404` (nu `403`) la încercările de acces/ștergere pe elementele altui utilizator.
- Testarea din terminal (`curl.exe` + PowerShell `Invoke-RestMethod`): verificare `401` fără token, generare JWT la login, listă izolată pentru Alex (3 elemente), `404` la `GET` și `DELETE` pe elementul #4 al lui Marcus.
- Implementarea autentificării în frontend:
  - `frontend/src/api.js`: stocare token în `localStorage`, atașare automată `Authorization: Bearer <token>`, funcțiile `login`, `register`, `fetchMe` și logout automat la `401` prin callback (`setUnauthorizedHandler`);
  - `frontend/src/auth/useAuth.js` + `frontend/src/auth/AuthContext.jsx`: context global cu verificare automată `/auth/me` la refresh (`F5`), separat în 2 fișiere pentru a respecta regula `react(only-export-components)` din `oxlint`;
  - `frontend/src/auth/ProtectedRoute.jsx`: redirecționare către `/login` cu păstrarea destinației cerute (`state={{ from: location }}`);
  - `frontend/src/pages/LoginPage.jsx` (`login-email`, `login-password`, `login-submit`, `login-error`), `RegisterPage.jsx`, `AuthForm.module.css`, actualizarea `main.jsx`, `App.jsx` și `Layout.jsx` (afișarea numelui utilizatorului și butonul `Log Out` cu `data-testid="logout"`).
- Verificare finală: `oxlint` (0 avertismente, 0 erori pe 18 fișiere), `vite build` reușit și testare end-to-end în browser.

## Ce am învățat
- Diferența fundamentală dintre **hashing cu salt (`bcrypt`, cost 10)** și criptare reversibilă: parolele nu se decriptează niciodată, ci se compară cu `bcrypt.compare`, iar salt-ul aleator face ca parole identice să producă hash-uri diferite.
- Structura unui **JWT** (`header.payload.signature`): payload-ul este doar codificat Base64URL (oricine îl poate citi, deci nu punem secrete în el), dar semnătura cu `JWT_SECRET` îl face imposibil de falsificat.
- De ce securitatea reală stă exclusiv pe **server** (middleware `requireAuth` + regula de proprietate `WHERE user_id = req.user.id`), în timp ce `ProtectedRoute` din React ține doar de experiența utilizatorului (UX).
- Principii defensive concrete: răspuns **`404` în loc de `403`** pentru resursele altor utilizatori (anti-IDOR), mesaj identic **`401`** la login eșuat (anti-user enumeration), refuzul serverului de a porni fără `JWT_SECRET` (*fail-fast*) și compromisul `localStorage` vs. cookie `HttpOnly` (protecție XSS).
