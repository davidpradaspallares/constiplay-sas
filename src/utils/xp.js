// =========================================================
// xp.js — Cálculo de rangos y notas
// =========================================================

import { RANKS } from '../config/ranks.js';
import { PENALTY } from '../config/constants.js';

/** Devuelve el rango actual y el siguiente en función de los XP. */
export function getCurrentRank(xp) {
    let current = RANKS[0];
    let next = RANKS[1] || null;
    for (let i = 0; i < RANKS.length; i++) {
        if (xp >= RANKS[i].minXP) {
            current = RANKS[i];
            next = RANKS[i + 1] || null;
        }
    }
    return { current, next };
}

/** Nota bruta sobre 10. */
export function rawGrade(correct, total) {
    return total > 0 ? (correct / total) * 10 : 0;
}

/** Nota con descuento oficial (-0,33 por fallo) sobre 10. */
export function penaltyGrade(correct, wrong, total) {
    const net = Math.max(0, correct - wrong * PENALTY);
    return total > 0 ? (net / total) * 10 : 0;
}
