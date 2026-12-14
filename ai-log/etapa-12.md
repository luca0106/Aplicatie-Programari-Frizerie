# Etapa 12: AI log

## Instrumente
- Gemini

## Conversații
- Analiza cerințelor Etapei 12 (Containerizarea completă cu Docker Compose: MariaDB, Node.js/Express și Nginx pentru React SPA) și stabilirea deciziilor arhitecturale înainte de implementare: păstrarea bazei de date MariaDB exclusiv în rețeaua internă Docker (`db:3306`, fără port publicat pe host), porturi standard `8080` (frontend) și `3001` (backend), și validarea prezenței fișierelor `package-lock.json` în ambele proiecte.
- Pregătirea backend-ului pentru rularea în container:
  - Actualizarea `backend/src/server.js` cu funcția `waitForDb(10, 3000)` care reîncearcă conectarea la MariaDB de până la 10 ori cu pauză de 3 secunde înainte de oprire, prevenind erorile de cursă la pornirea containerelor;
  - Crearea `backend/Dockerfile` bazat pe `node:22-alpine`, cu `NODE_ENV=production`, optimizarea cache-ului Docker (`COPY package*.json` + `RUN npm ci --omit=dev` înainte de `COPY src ./src`) și rularea fără privilegii de administrator prin `USER node`;
  - Crearea `backend/.dockerignore` (`node_modules`, `.env`, `.git`).
- Containerizarea frontend-ului prin **Multi-Stage Build** + Nginx:
  - Crearea `frontend/Dockerfile` în 2 etape: etapa `build` (`node:22-alpine`) instalează cu `npm ci` și rulează `npm run build` primind `ARG VITE_API_URL=http://localhost:3001`; etapa finală (`nginx:1.27-alpine`) copiază exclusiv `nginx.conf` și `/app/dist` (fără Node.js sau cod sursă în imaginea finală);
  - Crearea `frontend/nginx.conf` cu regula `try_files $uri $uri/ /index.html;` pentru a preveni `404 Not Found` la reîncărcarea rutelor React Router (`/appointments/1`) și antete `Cache-Control "public, immutable"` pe `/assets/`;
  - Crearea `frontend/.dockerignore` (`node_modules`, `dist`, `.env`, `.git`).
- Orchestrarea întregii stive în `docker-compose.yml` și actualizarea `.env.example`:
  - Definirea celor 3 servicii (`db`, `backend`, `frontend`), cu `depends_on: db: condition: service_healthy`, variabile obligatorii `${DB_ROOT_PASSWORD:?...}`, `${DB_PASSWORD:?...}`, `${JWT_SECRET:?...}`, `DB_HOST: db` (DNS intern Docker), `CORS_ORIGIN: http://localhost:${FRONTEND_PORT:-8080}` și `VITE_API_URL: http://localhost:${BACKEND_PORT:-3001}` (adresa accesibilă din browserul gazdei).
- Validare și testare end-to-end: `docker compose config --services`, `docker compose up --build -d`, autentificare pe `http://localhost:8080`, refresh pe pagina de detaliu fără `404`, și verificarea persistenței datelor după `docker compose down` + `docker compose up -d`.

## Ce am învățat
- Diferența dintre **rețeaua internă Docker** (unde serviciile comunică prin nume DNS: `backend` → `db:3306`, iar baza de date rămâne izolată față de exterior) și **adresele văzute de browser** (codul React rulează pe calculatorul utilizatorului, deci `VITE_API_URL` trebuie să fie `http://localhost:3001`, nu `http://backend:3001`).
- De ce variabilele Vite (`VITE_*`) trebuie furnizate ca **`ARG` la build** în Dockerfile, nu ca variabile de mediu la rularea containerului Nginx.
- Avantajele unui **Multi-Stage Build** (imagine finală mică bazată pe Nginx, fără Node.js sau surse expuse), ale ordinii straturilor pentru **Docker Layer Caching** și ale rulării containerelor cu **`USER node`** (principiul *Least Privilege*).
- De ce o aplicație **Single Page Application (SPA)** servită de Nginx necesită regula `try_files $uri $uri/ /index.html;` pentru ca refresh-ul pe rute client-side precum `/appointments/1` să funcționeze corect.
