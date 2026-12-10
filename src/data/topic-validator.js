// =========================================================
// topic-validator.js — Validación del formato de un tema
// Devuelve { valid, errors: [], warnings: [] }.
// =========================================================

function isNonEmptyString(v) {
    return typeof v === 'string' && v.trim().length > 0;
}

function isNonEmptyArray(v) {
    return Array.isArray(v) && v.length > 0;
}

/**
 * Valida un objeto tema según el contrato de formato.
 * @param {object} topic
 * @param {string} [source] Nombre del archivo para los mensajes.
 */
export function validateTopic(topic, source = 'tema') {
    const errors = [];
    const warnings = [];
    const where = (msg) => (source ? `[${source}] ${msg}` : msg);

    if (!topic || typeof topic !== 'object') {
        return { valid: false, errors: [where('El tema no es un objeto JSON válido.')], warnings: [] };
    }

    // Campos raíz
    if (!isNonEmptyString(topic.id)) errors.push(where('Falta el campo obligatorio "id".'));
    if (!Number.isInteger(topic.number) || topic.number <= 0) errors.push(where('Falta un "number" entero positivo.'));
    if (!isNonEmptyString(topic.title)) errors.push(where('Falta el campo obligatorio "title".'));
    if (!isNonEmptyString(topic.subtitle)) warnings.push(where('"subtitle" está vacío; se recomienda una descripción breve.'));

    // Epígrafes
    if (!isNonEmptyArray(topic.epigraphs)) {
        errors.push(where('Debe incluir un array "epigraphs" con al menos un epígrafe.'));
    } else {
        const epIds = new Set();
        topic.epigraphs.forEach((ep, i) => {
            if (!ep || !isNonEmptyString(ep.id)) {
                errors.push(where(`Epígrafe ${i + 1}: falta "id".`));
                return;
            }
            if (epIds.has(ep.id)) errors.push(where(`Epígrafe ${i + 1}: id duplicado "${ep.id}".`));
            epIds.add(ep.id);
            if (!isNonEmptyString(ep.code)) errors.push(where(`Epígrafe "${ep.id}": falta "code".`));
            if (!isNonEmptyString(ep.name)) errors.push(where(`Epígrafe "${ep.id}": falta "name".`));
        });
    }

    const epIds = new Set((topic.epigraphs || []).map(e => e && e.id).filter(Boolean));

    // Preguntas
    if (!isNonEmptyArray(topic.questions)) {
        errors.push(where('Debe incluir un array "questions" con al menos una pregunta.'));
    } else {
        const qIds = new Set();
        topic.questions.forEach((q, i) => {
            const label = q && q.id ? `Pregunta "${q.id}"` : `Pregunta ${i + 1}`;
            if (!q || !isNonEmptyString(q.id)) {
                errors.push(where(`${label}: falta "id".`));
                return;
            }
            if (qIds.has(q.id)) errors.push(where(`${label}: id duplicado "${q.id}".`));
            qIds.add(q.id);

            if (!isNonEmptyString(q.question)) errors.push(where(`${label}: falta "question".`));
            if (!isNonEmptyString(q.epigraph)) {
                errors.push(where(`${label}: falta "epigraph".`));
            } else if (!epIds.has(q.epigraph)) {
                errors.push(where(`${label}: el epígrafe "${q.epigraph}" no existe en "epigraphs".`));
            }

            if (!Array.isArray(q.options) || q.options.length !== 4) {
                errors.push(where(`${label}: "options" debe tener exactamente 4 opciones.`));
            } else if (q.options.some(o => !isNonEmptyString(o))) {
                errors.push(where(`${label}: hay opciones vacías en "options".`));
            }

            if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3) {
                errors.push(where(`${label}: "correctIndex" debe ser un entero entre 0 y 3.`));
            }

            if (!isNonEmptyString(q.tfStatement)) errors.push(where(`${label}: falta "tfStatement".`));
            if (typeof q.tfAnswer !== 'boolean') errors.push(where(`${label}: "tfAnswer" debe ser true o false.`));

            // Variantes opcionales para el modo Contrarreloj (Verdadero/Falso).
            for (const key of ['tfTrue', 'tfFalse']) {
                if (q[key] == null) continue;
                if (!isNonEmptyString(q[key])) {
                    errors.push(where(`${label}: "${key}" debe ser una cadena no vacía.`));
                } else if (q.tfStatement && q[key].trim().toLowerCase() === q.tfStatement.trim().toLowerCase()) {
                    errors.push(where(`${label}: "${key}" no puede ser idéntica a "tfStatement".`));
                }
            }
            if (isNonEmptyString(q.tfTrue) && isNonEmptyString(q.tfFalse) &&
                q.tfTrue.trim().toLowerCase() === q.tfFalse.trim().toLowerCase()) {
                errors.push(where(`${label}: "tfTrue" y "tfFalse" no pueden ser idénticas.`));
            }
            if (q.tfAnswer === false && !isNonEmptyString(q.tfTrue)) {
                warnings.push(where(`${label}: "tfAnswer" es false y no hay "tfTrue"; el drill solo mostrará la versión falsa.`));
            }
            if (q.tfAnswer === true && !isNonEmptyString(q.tfFalse)) {
                warnings.push(where(`${label}: sin "tfFalse"; el drill solo mostrará la versión verdadera.`));
            }
            if (!isNonEmptyString(q.foundation)) errors.push(where(`${label}: falta "foundation".`));
            if (!isNonEmptyString(q.explanation)) errors.push(where(`${label}: falta "explanation".`));
        });
    }

    // Flashcards (opcionales)
    if (topic.flashcards != null && !Array.isArray(topic.flashcards)) {
        errors.push(where('"flashcards" debe ser un array.'));
    } else if (Array.isArray(topic.flashcards)) {
        const fcIds = new Set();
        topic.flashcards.forEach((fc, i) => {
            const label = fc && fc.id ? `Flashcard "${fc.id}"` : `Flashcard ${i + 1}`;
            if (!fc || !isNonEmptyString(fc.id)) {
                errors.push(where(`${label}: falta "id".`));
                return;
            }
            if (fcIds.has(fc.id)) errors.push(where(`${label}: id duplicado "${fc.id}".`));
            fcIds.add(fc.id);

            if (!isNonEmptyString(fc.epigraph)) {
                errors.push(where(`${label}: falta "epigraph".`));
            } else if (!epIds.has(fc.epigraph)) {
                errors.push(where(`${label}: el epígrafe "${fc.epigraph}" no existe en "epigraphs".`));
            }
            if (!isNonEmptyString(fc.front)) errors.push(where(`${label}: falta "front".`));
            if (!isNonEmptyString(fc.back)) errors.push(where(`${label}: falta "back".`));
            if (!isNonEmptyString(fc.trap)) errors.push(where(`${label}: falta "trap".`));
            if (!isNonEmptyString(fc.type)) warnings.push(where(`${label}: "type" vacío; se recomienda un tipo (p. ej. "Fechas Clave").`));
            if (!isNonEmptyString(fc.article)) warnings.push(where(`${label}: "article" vacío; se recomienda el precepto de referencia.`));
        });
    }

    return { valid: errors.length === 0, errors, warnings };
}
