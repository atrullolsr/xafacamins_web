# Xafacamins Web — Associació Esportiva Xafacamins

**Autor:** Albert Trullols Roselló  
**Tutor:** Carles Arnal  
**Titulació:** Màster Universitari en Desenvolupament de Llocs i Aplicacions Web (UOC)

Aplicació web per a la gestió de socis, caminades, control d'assistència i informes de l'Associació Xafacamins, construïda amb **Angular** (frontend) i **PocketBase** (backend i base de dades SQLite), preparada per a desenvolupament local i desplegament en contenidor Docker.

---

## Estructura del projecte

* **`xafacamins-frontend/`**: Aplicació Angular amb el servei d'inicialització (`PocketbaseSetupService`), esquemes (`pocketbase-schema.json`) i vistes de gestió.
* **`xafacamins-backend/`**: Binari i configuració de PocketBase (`pb_migrations/`, `pb_hooks/`, `pb_public/` generat durant el build i `pb_data/` en local/servidor, exclòs de Git).
* **`scripts/`**: Scripts Node.js per compilar, preparar releases i arrencar el backend/frontend en desenvolupament (`copy-pocketbase.mjs`, `run-dev.mjs`, `prepare-release.mjs`, `run-release.mjs`).
* **`Dockerfile`**: Build multi-etapa que compila Angular dins `pb_public`, empaqueta el binari Linux de PocketBase (`linux_amd64`) i exposa el port `8090`.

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
npm run build:front
# O bé per generar i arrencar la release:
npm run start:release
```

---

## Desplegament amb Docker (Servidor Ubuntu)

El contenidor s'executa al servidor local (`ubuntu-srv` / `192.168.0.179`) al port **`8090`** (per evitar conflictes amb altres serveis com AdGuard Home als ports `3000` i `8083`) i munta `xafacamins-backend/pb_data` a `/pb_data` per mantenir la persistència de dades.

```bash
# Construir la imatge
docker build -t xafacamins-web:tfm .

# Executar el contenidor amb persistència a pb_data
docker run -d \
  --name xafacamins-web \
  --restart unless-stopped \
  -p 8090:8090 \
  -v "$(pwd)/xafacamins-backend/pb_data:/pb_data" \
  xafacamins-web:tfm
```

* **Accés al servei desplegat:** `http://192.168.0.179:8090` (i panell d'administració a `http://192.168.0.179:8090/_/`).

### Sincronització de `pb_data` via `scp`
Com que `pb_data/` està ignorat a `.gitignore`, per sincronitzar dades entre l'entorn local i el servidor cal aturar prèviament el servei/contenidor corresponent i ajustar permisos (`chown -R albert:albert ...`) quan es transfereixi cap a Linux.

---

## Funcionalitats i requisits del projecte

* **Accessibilitat WCAG 2.2 AA:** Botons amplis (mínim 48px), alt contrast visual, mida de font adaptable de 18px i etiquetes ARIA.
* **Control d'assistència:** Registre i consulta d'assistència per número de soci en temps real.
* **Recomptes per franja d'edat:** Càlcul dinàmic segons la data de naixement.
* **Exportació d'informes (`.CSV`):** Descàrrega d'informes per a fulls de càlcul.
* **Generació de diplomes:** Creació i impressió de reconeixements individuals.