// =========================================================
// router.js — Navegación entre vistas
// =========================================================

import { state } from './store.js';
import { updateHeaderStats, renderTopicsGrid, renderActiveTopicDashboard } from '../features/topics/topics-view.js';

const VIEW_IDS = ['view-home', 'view-game', 'view-flashcards', 'view-results'];

/** Muestra la vista indicada y oculta el resto. */
export function switchView(viewId) {
    VIEW_IDS.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
    });
    const target = document.getElementById(viewId);
    if (target) target.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

/** Vuelve al menú principal (limpia timers y refresca el dashboard). */
export function goHome() {
    clearInterval(state.session.timerInterval);
    updateHeaderStats();
    renderTopicsGrid();
    renderActiveTopicDashboard();
    switchView('view-home');
}
