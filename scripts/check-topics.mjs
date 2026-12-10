// =========================================================
// check-topics.mjs — Valida todos los temas de la carpeta /temas
// usando el mismo validador que la aplicación en el navegador.
//
// Uso: npm run check
// =========================================================

import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const TEMAS_DIR = join(__dirname, '..', 'temas');

// Cargamos el validador real (módulo ES compartido con la app).
const validatorUrl = pathToFileURL(join(__dirname, '..', 'src', 'data', 'topic-validator.js')).href;
const { validateTopic } = await import(validatorUrl);

const files = readdirSync(TEMAS_DIR)
    .filter(f => f.endsWith('.json') && f !== 'index.json' && !f.startsWith('_'));

let exitCode = 0;

for (const file of files) {
    try {
        const topic = JSON.parse(readFileSync(join(TEMAS_DIR, file), 'utf8'));
        const { valid, errors, warnings } = validateTopic(topic, file);
        if (valid) {
            console.log(`✔ ${file} — ${topic.questions.length} preguntas, ${(topic.flashcards || []).length} flashcards, ${topic.epigraphs.length} epígrafes`);
        } else {
            exitCode = 1;
            console.log(`✘ ${file}`);
            errors.forEach(e => console.log(`    · ERROR: ${e}`));
        }
        warnings.forEach(w => console.log(`    · aviso: ${w}`));
    } catch (e) {
        exitCode = 1;
        console.log(`✘ ${file} — JSON inválido: ${e.message}`);
    }
}

if (exitCode === 0) {
    console.log('\nTodos los temas son válidos.');
} else {
    console.log('\nHay temas con errores. Corrígelos antes de desplegar.');
}
process.exit(exitCode);
