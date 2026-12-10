// =========================================================
// progress-storage.js — Persistencia del progreso del usuario
// =========================================================

import { STORAGE_KEYS } from '../config/constants.js';
import { state } from '../core/store.js';

/** Carga el progreso guardado y lo fusiona con el estado por defecto. */
export function loadProgress() {
    try {
        const saved = localStorage.getItem(STORAGE_KEYS.progress);
        if (saved) {
            const parsed = JSON.parse(saved);
            state.progress = { ...state.progress, ...parsed };
        }
    } catch (e) {
        console.error('[ConstiPlay] No se pudo leer el progreso:', e);
    }
}

/** Guarda el progreso actual en localStorage. */
export function saveProgress() {
    try {
        localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify(state.progress));
    } catch (e) {
        console.error('[ConstiPlay] No se pudo guardar el progreso:', e);
    }
}
