// =========================================================
// generate-manifest.mjs — Escanea la carpeta /temas y genera
// el manifiesto index.json con la lista de archivos válidos.
//
// Uso: npm run manifest
// =========================================================

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const TEMAS_DIR = join(__dirname, '..', 'temas');
const MANIFEST_PATH = join(TEMAS_DIR, 'index.json');

// Usamos el mismo validador que la app y que "npm run check", para que
// ningún tema inválido llegue al manifiesto y rompa el arranque.
const validatorUrl = pathToFileURL(join(__dirname, '..', 'src', 'data', 'topic-validator.js')).href;
const { validateTopic } = await import(validatorUrl);

function generateManifest() {
    const files = readdirSync(TEMAS_DIR)
        .filter(f => f.endsWith('.json') && f !== 'index.json' && !f.startsWith('_'));

    const entries = [];
    const problems = [];

    for (const file of files) {
        try {
            const raw = readFileSync(join(TEMAS_DIR, file), 'utf8');
            const topic = JSON.parse(raw);
            const check = validateTopic(topic, file);
            if (!check.valid) {
                problems.push({ file, errors: check.errors });
                continue;
            }
            entries.push({ file, number: topic.number, id: topic.id, title: topic.title || '' });
        } catch (e) {
            problems.push({ file, errors: [`JSON inválido: ${e.message}`] });
        }
    }

    // Detección de números/id duplicados
    const seenNumbers = new Set();
    const seenIds = new Set();
    const accepted = [];
    for (const e of entries) {
        if (seenNumbers.has(e.number) || seenIds.has(e.id)) {
            problems.push({ file: e.file, errors: [`id o number duplicado (${e.id} / ${e.number})`] });
            continue;
        }
        seenNumbers.add(e.number);
        seenIds.add(e.id);
        accepted.push(e);
    }

    accepted.sort((a, b) => a.number - b.number);

    const manifest = {
        version: 1,
        topics: accepted.map(e => e.file),
    };

    writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n');

    console.log(`✔ Manifiesto generado con ${accepted.length} tema(s):`);
    accepted.forEach(e => console.log(`  - ${e.file} (Tema ${e.number}: ${e.title})`));

    if (problems.length > 0) {
        console.log('\n⚠ Archivos descartados:');
        problems.forEach(p => console.log(`  - ${p.file}: ${p.errors.join('; ')}`));
    }
}

generateManifest();
