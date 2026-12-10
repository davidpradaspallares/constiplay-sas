// =========================================================
// main.js — Punto de entrada de la aplicación
// 1. Carga los parciales HTML de las vistas.
// 2. Carga los temas desde el manifiesto JSON.
// 3. Carga el progreso y arranca la interfaz.
// =========================================================

import { initActions } from './core/actions.js';
import { loadTopics } from './data/topic-loader.js';
import { loadProgress } from './data/progress-storage.js';
import { state, ensureTopicProgressStructure } from './core/store.js';
import { renderTopicsGrid, renderActiveTopicDashboard, updateHeaderStats } from './features/topics/topics-view.js';
import { showToast } from './ui/toast.js';

const VIEW_URLS = [
    './src/views/header.html',
    './src/views/home.html',
    './src/views/game.html',
    './src/views/flashcards.html',
    './src/views/results.html',
    './src/views/modals/stats.html',
    './src/views/modals/confirm.html',
    './src/views/footer.html',
];

/** Carga e inyecta todos los parciales HTML en #app. */
async function loadViews() {
    const parts = await Promise.all(VIEW_URLS.map(async (url) => {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status} al cargar ${url}`);
        return res.text();
    }));

    const [header, home, game, flashcards, results, statsModal, confirmModal, footer] = parts;

    const app = document.getElementById('app');
    if (!app) throw new Error('No existe el contenedor #app.');

    app.innerHTML =
        header +
        '<main class="flex-grow max-w-5xl w-full mx-auto px-4 py-6 sm:py-8">' +
        home + game + flashcards + results +
        '</main>' +
        statsModal + confirmModal +
        footer;
}

/** Muestra un error fatal (por ejemplo, al abrir con file://). */
function showFatal(err) {
    const app = document.getElementById('app');
    if (!app) return;
    app.innerHTML = `
        <div class="min-h-screen flex items-center justify-center p-6">
            <div class="glass-card rounded-2xl max-w-md w-full p-8 text-center space-y-4 border-l-4 border-l-crimson-600">
                <div class="w-14 h-14 rounded-2xl bg-crimson-100 text-crimson-600 flex items-center justify-center mx-auto text-2xl">
                    <i class="fa-solid fa-triangle-exclamation"></i>
                </div>
                <h1 class="font-display font-extrabold text-xl text-navy-900">No se pudo iniciar la aplicación</h1>
                <p class="text-sm text-slate-600 leading-relaxed">${String(err && err.message ? err.message : err)}</p>
                <div class="bg-slate-50 border border-slate-200 rounded-xl p-4 text-left text-xs text-slate-600 space-y-1">
                    <p class="font-bold text-navy-900">Solución</p>
                    <p>Este juego usa módulos y archivos JSON, por lo que <strong>no funciona abriendo el index.html con doble clic</strong>.</p>
                    <p>Ejecuta en la terminal:</p>
                    <code class="block bg-navy-900 text-emerald-300 font-mono p-2 rounded-lg mt-1">npm run dev</code>
                    <p class="pt-1">y abre la URL indicada (normalmente <code>http://localhost:5173</code>).</p>
                </div>
            </div>
        </div>
    `;
}

async function bootstrap() {
    try {
        await loadViews();
    } catch (err) {
        showFatal(err);
        return;
    }

    try {
        const { problems } = await loadTopics();
        problems.forEach(p => showToast(`Tema rechazado (${p.file}): ${p.error}`, 'error'));
    } catch (err) {
        showFatal(err);
        return;
    }

    loadProgress();
    ensureTopicProgressStructure(state.progress.activeTopicId);

    initActions();
    renderTopicsGrid();
    renderActiveTopicDashboard();
    updateHeaderStats();
}

bootstrap();
