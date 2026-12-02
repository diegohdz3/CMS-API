# `cms-core-api` — API REST, WebSocket Live Preview & CMS Studio

API de Gestión de Contenido y Orquestación Editorial (`cms-core-api`) junto con su consola web **CMS Studio** (editor modular con vista dividida, vista previa en tiempo real, simulador de resoluciones e inspector de 4 pestañas) y telemetría real en SQLite.

Construida con **Node.js 22+ nativo (`node:sqlite`, TypeScript nativo, cero dependencias externas en producción)**.

---

## 🌐 Instancia en Producción (Railway)

- **CMS Studio (Consola Web):** https://cms-core-api-production.up.railway.app/admin
- **Healthcheck API:** https://cms-core-api-production.up.railway.app/api/v1/health
- **Base API REST:** `https://cms-core-api-production.up.railway.app/api/v1`

---

## 🚀 Requisitos y Ejecución Local

Requiere **Node.js >= 22.6.0** (no requiere `npm install` de paquetes externos).

```bash
# 1. Iniciar el servidor API + Consola CMS Studio (crea y siembra SQLite automáticamente)
npm start

# 2. Modo desarrollo con recarga automática
npm run dev

# 3. Ejecutar la suite completa de pruebas automatizadas (14 endpoints + invariantes de dominio)
npm test

# 4. Ejecutar el seeder manualmente (opcional)
npm run seed
```

Una vez iniciado en local:
- **Consola Web CMS Studio:** `http://127.0.0.1:4000/admin`
- **API REST:** `http://127.0.0.1:4000/api/v1`
- **WebSocket Live Preview:** `ws://127.0.0.1:4000/api/v1/documents/{document_id}/live-preview`

---

## 🐳 Despliegue con Docker / Railway

El repositorio incluye [Dockerfile](Dockerfile) y [railway.toml](railway.toml) listos para despliegue en contenedores con volumen persistente en `/data`:

```bash
docker build -t cms-core-api .
docker run -p 4000:4000 -v cms-data:/data cms-core-api
```

Variables de entorno opcionales:
- `PORT` (por defecto `4000`)
- `CMS_HOST` (por defecto `127.0.0.1`, en contenedor `0.0.0.0`)
- `CMS_DB_PATH` (por defecto `./data/cms-core.sqlite`)
- `CMS_SNAPSHOTS_DIR` (por defecto `./snapshots`)
- `CMS_UPLOADS_DIR` (por defecto `./public/uploads`)

---

## 🗂️ Estructura del Proyecto

```text
.
├── Dockerfile                     # Imagen de producción (node:22-slim)
├── railway.toml                   # Configuración de despliegue y healthcheck en Railway
├── package.json                   # Scripts nativos (start, dev, seed, test)
├── tsconfig.json                  # Configuración TypeScript estricta
├── src/
│   ├── index.ts                   # Servidor HTTP + Upgrade WebSocket (puerto 4000)
│   ├── app.ts                     # Router REST (14 endpoints + telemetría + uploads + idempotencia)
│   ├── domain/
│   │   ├── types.ts               # Entidades de dominio y contratos
│   │   ├── template-service.ts    # Gestión de plantillas e invariantes
│   │   └── document-service.ts    # Ciclo de vida editorial (BORRADOR → EN_REVISION → PUBLICADO → ARCHIVADO)
│   ├── neighbors/
│   │   ├── review-agent.ts        # Agente Experto de Revisión editorial
│   │   ├── preview-server.ts      # Motor de previsualización en tiempo real
│   │   ├── static-pipeline.ts     # Generación de snapshots JSON/HTML con integridad SHA-256
│   │   └── analytics-service.ts   # Telemetría real de visitas y permanencia en SQLite
│   ├── ws/
│   │   └── live-preview-ws.ts     # Servidor WebSocket RFC 6455 (101 Switching Protocols + Heartbeat 30s)
│   ├── db/
│   │   ├── database.ts            # Persistencia ACID con node:sqlite (WAL)
│   │   ├── idempotency.ts         # Almacén de Idempotency-Key con TTL
│   │   ├── seed.ts                # Datos iniciales de plantillas y artículos
│   │   └── seed-cli.ts            # CLI del seeder
│   └── utils/
│       ├── uuidv7.ts              # Generador RFC 9562 UUIDv7
│       ├── validation.ts          # Validación de contratos de metadatos, slugs y bloques
│       └── errors.ts              # Errores de dominio HTTP (400, 404, 409, 422, 504)
├── public/                        # Consola Web CMS Studio (Split Live Preview, Modo Claro/Oscuro, Inspector)
│   ├── index.html
│   ├── styles.css
│   └── app.js
└── tests/
    └── cms-api.test.ts            # Suite automatizada de los 14 endpoints e invariantes de dominio
```
