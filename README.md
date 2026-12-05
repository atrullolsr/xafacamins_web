# Xafacamins Web — Associació Esportiva Xafacamins

**Autor:** Albert Trullols Roselló  
**Tutor:** Carles Arnal  
**Titulació:** Màster Universitari en Desenvolupament de Llocs i Aplicacions Web (UOC)

Aplicació web per a la gestió de socis, caminades, control d'assistència i informes de l'Associació Xafacamins, construïda amb **Angular** (frontend) i **PocketBase** (backend i base de dades SQLite), desplegada en producció/beta amb **Docker Compose**, **Nginx** i **Caddy** com a *reverse proxy*.

---

## Estructura del projecte

- **`xafacamins-frontend/`**: Aplicació Angular amb el servei d'inicialització (`PocketbaseSetupService`), esquemes (`pocketbase-schema.json`) i vistes de gestió.
- **`xafacamins-backend/`**: Binari i configuració de PocketBase (`pb_migrations/`, `pb_hooks/`, `pb_public/` i `pb_data/` en local/servidor, exclòs de Git).
- **`scripts/`**: Scripts Node.js per compilar, preparar releases i arrencar el backend/frontend (`copy-pocketbase.mjs`, `run-dev.mjs`, `prepare-back-release.mjs`, `prepare-front-release.mjs`, `run-release.mjs`).
- **`docker-compose.yml`**: Orquestració dels tres serveis a `~/apps/xafacamins_web` dins la xarxa interna `xafacamins_web_xafacamins_net`:
  - `xafacamins-front` (`nginx:alpine`): serveix el frontend Angular al port `80` intern.
  - `xafacamins-pb` (`ghcr.io/muchobien/pocketbase:latest`): API REST, panell admin i SQLite (`pb_data`).
  - `caddy-proxy` (`caddy:latest`): *reverse proxy* als ports `80` i `443`.

---

## Desenvolupament en local

### 1. Instal·lació de dependències
Des de l'arrel del projecte i dins del frontend:

```bash
npm install
npm --prefix xafacamins-frontend install
```

### 2. Execució en mode desenvolupament
Arrenca alhora el servidor d'Angular i el backend de PocketBase:

```bash
npm run dev
```

* **Frontend (dev):** `http://localhost:4200`
* **Backend / API / Admin PocketBase:** `http://127.0.0.1:8090` (tauler d'administració a `http://127.0.0.1:8090/_/`)

### 3. Compilació del frontend i release local
Per generar la versió compilada a `xafacamins-backend/pb_public` o provar l'empaquetat:

```bash
node scripts/prepare-back-release.mjs
node scripts/prepare-front-release.mjs
```

---

## Desplegament amb Docker (Servidor Ubuntu)

El projecte s'executa a ubuntu-srv (192.168.0.179) des de ~/apps/xafacamins_web (mantenint lliures els ports 3000 i 8083 per a AdGuard Home), exposa el trànsit web a través de caddy-proxy (ports 80/443) i és accessible mitjançant Tailscale (`https://ubuntu-srv.tail0047b8.ts.net`).

```bash
cd ~/apps/xafacamins_web

# Aixecar els 3 contenidors del projecte
docker compose up -d

# Comprovar estat i reiniciar un servei
docker compose ps
docker compose restart xafacamins-front
```

* **Accés al servei desplegat:** A través de `caddy-proxy` (ports `80`/`443` o el domini configurat al `Caddyfile`) i per Tailscale a `https://ubuntu-srv.tail0047b8.ts.net` (amb autenticació d'accés).

### Sincronització de `pb_data` via `scp`
Com que `pb_data/` està ignorat a `.gitignore`, per sincronitzar dades entre l'entorn local i el servidor cal aturar prèviament el contenidor `xafacamins-pb` (`docker compose stop xafacamins-pb`) i ajustar permisos (`chown -R albert:albert ...`) quan es transfereixi cap a Linux.

---

## Funcionalitats i requisits del projecte

* **Accessibilitat WCAG 2.2 AA:** Botons amplis (mínim 48px), alt contrast visual, mida de font adaptable de 18px i etiquetes ARIA.
* **Control d'assistència:** Registre i consulta d'assistència per número de soci en temps real.
* **Recomptes per franja d'edat:** Càlcul dinàmic segons la data de naixement.
* **Exportació d'informes (`.XLSX`):** Descàrrega d'informes per a fulls de càlcul.