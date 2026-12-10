// =========================================================
// timer.js — Temporizadores de juego
// =========================================================

import { state } from '../core/store.js';
import { $ } from './dom.js';
import { SPEED_TIME } from '../config/constants.js';

/** Temporizador de cuenta atrás (Contrarreloj 60s). */
export function startSpeedTimer(onFinish) {
    clearInterval(state.session.timerInterval);
    state.session.timeLeft = SPEED_TIME;

    const timerDisplay = $('timer-display');
    const timerIcon = $('timer-icon');
    if (timerIcon) timerIcon.className = "fa-solid fa-stopwatch text-crimson-600 animate-pulse";
    if (timerDisplay) {
        timerDisplay.className = "font-display font-extrabold text-xl text-crimson-700";
        timerDisplay.textContent = `${SPEED_TIME}s`;
    }

    state.session.timerInterval = setInterval(() => {
        state.session.timeLeft--;
        if (timerDisplay) timerDisplay.textContent = `${state.session.timeLeft}s`;
        if (state.session.timeLeft <= 0) {
            clearInterval(state.session.timerInterval);
            if (onFinish) onFinish();
        }
    }, 1000);
}

/** Cronómetro acumulativo (opcional en Simulacro). */
export function startExamStopwatch() {
    clearInterval(state.session.timerInterval);
    state.session.elapsedSeconds = 0;

    const timerDisplay = $('timer-display');
    const timerIcon = $('timer-icon');
    if (timerIcon) timerIcon.className = "fa-regular fa-clock text-navy-700";
    if (timerDisplay) {
        timerDisplay.className = "font-display font-extrabold text-base text-navy-900 font-mono";
        timerDisplay.textContent = "00:00";
    }

    state.session.timerInterval = setInterval(() => {
        state.session.elapsedSeconds++;
        const mins = String(Math.floor(state.session.elapsedSeconds / 60)).padStart(2, '0');
        const secs = String(state.session.elapsedSeconds % 60).padStart(2, '0');
        if (timerDisplay) timerDisplay.textContent = `${mins}:${secs}`;
    }, 1000);
}
