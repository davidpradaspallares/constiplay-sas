// =========================================================
// actions.js — Delegación de eventos [data-action]
// Convierte los atributos data-action de los parciales HTML
// en llamadas a los módulos correspondientes.
// =========================================================

import { goHome } from './router.js';
import { selectMode } from '../features/topics/topics-view.js';
import {
    startGame,
    startFailedReview,
    retrySessionFailed,
    confirmExitGame,
    handleAnswerTF,
    nextQuestion,
} from '../features/game/game-session.js';
import { flipFlashcard, rateFlashcard } from '../features/flashcards/flashcards-view.js';
import { openStats, closeStats, confirmResetProgress } from '../features/stats/stats-modal.js';
import { closeConfirmModal, triggerConfirmYes } from '../ui/modal.js';

const ACTIONS = {
    'go-home': () => goHome(),
    'open-stats': () => openStats(),
    'close-stats': () => closeStats(),
    'reset-progress': () => confirmResetProgress(),
    'select-mode': (el) => selectMode(el.dataset.mode),
    'start-game': () => startGame(),
    'start-failed-review': () => startFailedReview(),
    'confirm-exit': () => confirmExitGame(),
    'answer-tf': (el) => handleAnswerTF(el.dataset.tf === 'true'),
    'next-question': () => nextQuestion(),
    'flip-flashcard': () => flipFlashcard(),
    'rate-flashcard': (el) => rateFlashcard(el.dataset.known === 'true'),
    'retry-session-failed': () => retrySessionFailed(),
    'close-confirm': () => closeConfirmModal(),
    'confirm-yes': () => triggerConfirmYes(),
};

/** Registra el listener global de acciones. */
export function initActions() {
    document.addEventListener('click', (e) => {
        const el = e.target.closest('[data-action]');
        if (!el) return;
        const handler = ACTIONS[el.dataset.action];
        if (handler) handler(el, e);
    });
}
