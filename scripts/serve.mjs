// =========================================================
// serve.mjs — Servidor estático de desarrollo sin dependencias
//
// Uso: npm run dev   →  http://localhost:5173
//
// Regenera /temas/index.json en cada petición para que baste
// con copiar un JSON nuevo y recargar el navegador.
// =========================================================

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname, sep } from 'node:path';
import { spawn } from 'node:child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const PORT = process.env.PORT || 5173;

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.ico': 'image/x-icon',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
    '.md': 'text/markdown; charset=utf-8',
};

/** Regenera el manifiesto de temas ejecutando el script. */
function regenerateManifest() {
    return new Promise((resolve) => {
        const child = spawn(process.execPath, [join(__dirname, 'generate-manifest.mjs')], { cwd: ROOT });
        child.stdout.on('data', () => {});
        child.stderr.on('data', () => {});
        child.on('close', () => resolve());
    });
}

function send(res, status, body, contentType) {
    res.writeHead(status, {
        'Content-Type': contentType || 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
    });
    res.end(body);
}

const server = createServer(async (req, res) => {
    try {
        let pathname = decodeURIComponent(new URL(req.url, `http://${req.headers.host}`).pathname);

        if (pathname === '/' || pathname === '') pathname = '/index.html';

        // Regenerar manifiesto bajo demanda
        if (pathname === '/temas/index.json') {
            await regenerateManifest();
        }

        const filePath = normalize(join(ROOT, pathname));

        // Seguridad: evitar salir del directorio raíz (ROOT + separador evita
        // que un directorio vecino con el mismo prefijo pase el filtro).
        if (!filePath.startsWith(ROOT + sep)) {
            send(res, 403, 'Forbidden');
            return;
        }

        if (!existsSync(filePath)) {
            send(res, 404, 'Not found', 'text/plain; charset=utf-8');
            return;
        }

        const info = await stat(filePath);
        if (info.isDirectory()) {
            const idx = join(filePath, 'index.html');
            if (existsSync(idx)) {
                const data = await readFile(idx);
                send(res, 200, data, MIME['.html']);
            } else {
                send(res, 404, 'Not found', 'text/plain; charset=utf-8');
            }
            return;
        }

        const data = await readFile(filePath);
        const ext = extname(filePath).toLowerCase();
        send(res, 200, data, MIME[ext] || 'application/octet-stream');
    } catch (e) {
        send(res, 500, `Error interno: ${e.message}`, 'text/plain; charset=utf-8');
    }
});

server.listen(PORT, () => {
    console.log('──────────────────────────────────────────────');
    console.log('  ConstiPlay SAS — Servidor de desarrollo');
    console.log(`  ➜  http://localhost:${PORT}`);
    console.log('');
    console.log('  Consejo: copia un JSON nuevo en /temas y');
    console.log('  recarga el navegador; el manifiesto se');
    console.log('  regenera automáticamente.');
    console.log('──────────────────────────────────────────────');
});
