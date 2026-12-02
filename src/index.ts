import { createCmsServer } from './app.ts';
import { getDatabase } from './db/database.ts';
import { seedInitialData } from './db/seed.ts';

const PORT = Number(process.env.PORT || process.env.CMS_PORT || 4000);
const HOST = process.env.CMS_HOST || (process.env.PORT ? '0.0.0.0' : '127.0.0.1');

const db = getDatabase();
const seedSummary = seedInitialData(db);

const server = createCmsServer(db);

server.listen(PORT, HOST, () => {
  console.log('======================================================================');
  console.log(' 🚀 cms-core-api + Consola de Administración Web Activa');
  console.log(` 🌐 Consola Web CMS: http://${HOST}:${PORT}/admin`);
  console.log(` 🔌 Base API REST:   http://${HOST}:${PORT}/api/v1`);
  console.log(` ⚡ Live Preview WS: ws://${HOST}:${PORT}/api/v1/documents/{id}/live-preview`);
  console.log(
    ` 📦 Estado DB:       ${seedSummary.templates_count} plantillas | ${seedSummary.documents_count} documentos`
  );
  console.log('======================================================================');
});
