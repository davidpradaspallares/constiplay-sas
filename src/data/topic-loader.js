// =========================================================
// topic-loader.js — Carga el manifiesto y los temas JSON
// =========================================================

import { state } from '../core/store.js';
import { UPCOMING_TOPICS } from '../config/upcoming-topics.js';
import { validateTopic } from './topic-validator.js';

const MANIFEST_URL = './temas/index.json';

/**
 * Carga el manifiesto y todos los temas.
 * Devuelve { topics, problems } donde "problems" lista archivos rechazados.
 */
export async function loadTopics() {
    const problems = [];

    const res = await fetch(MANIFEST_URL);
    if (!res.ok) {
        throw new Error(`No se pudo cargar el manifiesto de temas (${MANIFEST_URL}). ¿Has ejecutado "npm run manifest"?`);
    }
    const manifest = await res.json();
    const files = Array.isArray(manifest.topics) ? manifest.topics : [];

    const results = await Promise.allSettled(
        files.map(f => fetch(`./temas/${f}`).then(r => {
            if (!r.ok) throw new Error(`HTTP ${r.status}`);
            return r.json();
        }))
    );

    const topics = [];
    results.forEach((r, i) => {
        const file = files[i];
        if (r.status === 'rejected') {
            problems.push({ file, error: String(r.reason && r.reason.message ? r.reason.message : r.reason) });
            return;
        }
        const check = validateTopic(r.value, file);
        if (!check.valid) {
            problems.push({ file, error: check.errors.join('; ') });
            check.warnings.forEach(w => console.warn('[ConstiPlay]', w));
            return;
        }
        const topic = r.value;
        topic.status = 'active';
        topics.push(topic);
        check.warnings.forEach(w => console.warn('[ConstiPlay]', w));
    });

    // Detección de duplicados por id o number
    const seenIds = new Set();
    const seenNumbers = new Set();
    const accepted = [];
    for (const t of topics) {
        if (seenIds.has(t.id) || seenNumbers.has(t.number)) {
            problems.push({ file: t.id, error: `id o number duplicado (${t.id} / ${t.number}).` });
            continue;
        }
        seenIds.add(t.id);
        seenNumbers.add(t.number);
        accepted.push(t);
    }

    // Añadir ranuras "Próximamente" para números no cubiertos
    for (const up of UPCOMING_TOPICS) {
        if (!seenNumbers.has(up.number)) {
            accepted.push({
                ...up,
                status: 'locked',
                epigraphs: [],
                flashcards: [],
                questions: [],
            });
        }
    }

    accepted.sort((a, b) => a.number - b.number);
    state.topics = accepted;

    return { topics: accepted, problems };
}
