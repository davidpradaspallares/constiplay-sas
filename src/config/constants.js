// =========================================================
// constants.js — Claves de almacenamiento y reglas del juego
// =========================================================

/** Claves de localStorage (se conservan de la versión original para no perder progreso). */
export const STORAGE_KEYS = {
    progress: 'constiplay_sas_progress_v2',
};

/** Tema activo por defecto. */
export const DEFAULT_ACTIVE_TOPIC_ID = 'tema_1';

/** Penalización oficial por fallo en el simulacro SAS. */
export const PENALTY = 0.3333;
export const PENALTY_LABEL = '-0,33';

/** Segundos de la modalidad Contrarreloj. */
export const SPEED_TIME = 60;

/** Reglas de ganancia de experiencia. */
export const XP = {
    correct: 15,
    streak: 5,
    flashcard: 10,
};
