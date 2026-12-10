// =========================================================
// topics-view.js — Selector de temas, dashboard y filtros
// =========================================================

import { state, getActiveTopic, ensureTopicProgressStructure } from '../../core/store.js';
import { getCurrentRank } from '../../utils/xp.js';
import { MOTIVATIONAL_QUOTES } from '../../config/quotes.js';
import { saveProgress } from '../../data/progress-storage.js';
import { $, createEl } from '../../ui/dom.js';

/** Actualiza rango, XP y récord en la cabecera. */
export function updateHeaderStats() {
    const { current } = getCurrentRank(state.progress.xp);
    const rank = $('header-rank-title');
    const xp = $('header-total-xp');
    const record = $('speed-record');
    if (rank) rank.textContent = current.name;
    if (xp) xp.textContent = String(state.progress.xp);
    if (record) record.textContent = String(state.progress.speedRecord);
}

/** Renderiza el grid de temas disponibles. */
export function renderTopicsGrid() {
    const grid = $('topics-selector-grid');
    if (!grid) return;
    grid.innerHTML = '';

    state.topics.forEach(topic => {
        const isSelected = topic.id === state.progress.activeTopicId;
        const isLocked = topic.status === 'locked';

        const card = createEl('div');
        if (isLocked) {
            card.className = "p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 opacity-70 flex flex-col justify-between";
            card.innerHTML = `
                <div class="flex items-center justify-between mb-1.5">
                    <span class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Tema ${topic.number}</span>
                    <span class="text-[10px] font-bold bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full"><i class="fa-solid fa-lock mr-1"></i> Próximamente</span>
                </div>
                <div class="font-display font-bold text-sm text-slate-600">${topic.title}</div>
                <div class="text-[11px] text-slate-400 mt-1">${topic.subtitle}</div>
            `;
        } else {
            ensureTopicProgressStructure(topic.id);
            const prog = state.progress.byTopic[topic.id];
            const totalQ = topic.questions.length;
            const masteredCount = prog.masteredIds.length;
            const pct = totalQ > 0 ? Math.round((masteredCount / totalQ) * 100) : 0;

            card.onclick = () => selectTopic(topic.id);
            card.className = `cursor-pointer p-4 rounded-xl border-2 transition flex flex-col justify-between ${isSelected ? 'border-sas-600 bg-emerald-50/40 shadow-sm' : 'border-slate-200 bg-white hover:border-slate-300'}`;
            card.innerHTML = `
                <div>
                    <div class="flex items-center justify-between mb-1.5">
                        <span class="text-[11px] font-extrabold uppercase tracking-wider ${isSelected ? 'text-sas-700' : 'text-navy-800'}">Tema ${topic.number}</span>
                        <span class="text-[10px] font-bold ${isSelected ? 'bg-sas-600 text-white' : 'bg-slate-100 text-slate-600'} px-2 py-0.5 rounded-full">${totalQ} preguntas</span>
                    </div>
                    <div class="font-display font-bold text-sm text-navy-900 leading-snug">${topic.title}</div>
                </div>
                <div class="mt-3 pt-2.5 border-t border-slate-200/70 space-y-1">
                    <div class="flex justify-between text-[11px] font-semibold">
                        <span class="text-slate-500">Dominio del tema</span>
                        <span class="text-sas-700">${pct}% (${masteredCount}/${totalQ})</span>
                    </div>
                    <div class="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                        <div class="bg-sas-600 h-full transition-all duration-300" style="width: ${pct}%"></div>
                    </div>
                </div>
            `;
        }
        grid.appendChild(card);
    });
}

/** Selecciona un tema y refresca la interfaz. */
export function selectTopic(topicId) {
    state.progress.activeTopicId = topicId;
    state.game.epigraphFilter = 'ALL';
    saveProgress();
    renderTopicsGrid();
    renderActiveTopicDashboard();
}

/** Renderiza el panel de resumen del tema activo y los filtros por epígrafe. */
export function renderActiveTopicDashboard() {
    const topic = getActiveTopic();
    if (!topic) return;
    ensureTopicProgressStructure(topic.id);
    const prog = state.progress.byTopic[topic.id];

    const totalQ = topic.questions.length;
    const masteredQ = prog.masteredIds.length;
    const masteryPct = totalQ > 0 ? Math.round((masteredQ / totalQ) * 100) : 0;

    const badge = $('active-topic-badge');
    const title = $('active-topic-title');
    const mastery = $('active-topic-mastery-text');
    const quote = $('motivational-quote');
    if (badge) badge.textContent = `TEMA ${topic.number} SELECCIONADO`;
    if (title) title.textContent = topic.title;
    if (mastery) mastery.textContent = `Dominio global: ${masteryPct}% (${masteredQ}/${totalQ})`;
    if (quote) quote.textContent = MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)];

    // Fallos pendientes en este tema
    const failedCount = prog.failedIds.length;
    const failedCountEl = $('home-failed-count');
    const reviewBtn = $('btn-review-failed-home');
    if (failedCountEl) failedCountEl.textContent = String(failedCount);
    if (reviewBtn) reviewBtn.disabled = failedCount === 0;

    // Actualizar opción "Examen Completo"
    const selectCount = $('select-num-questions');
    if (selectCount) {
        const allOption = selectCount.querySelector('option[value="all"]');
        if (allOption) allOption.textContent = `Examen Completo (${totalQ})`;
    }

    // Renderizar epígrafes del tema
    const epGrid = $('epigraphs-filter-grid');
    if (!epGrid) return;
    epGrid.innerHTML = '';

    // Chip "Todos los epígrafes"
    const isAllSelected = state.game.epigraphFilter === 'ALL';
    const allChip = createEl('button');
    allChip.type = 'button';
    allChip.onclick = () => selectEpigraphFilter('ALL');
    allChip.className = `text-left p-3.5 rounded-xl border-2 transition flex flex-col justify-between ${isAllSelected ? 'border-navy-800 bg-navy-900 text-white shadow-sm' : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'}`;
    allChip.innerHTML = `
        <div class="flex items-center justify-between w-full">
            <span class="text-xs font-extrabold uppercase tracking-wider ${isAllSelected ? 'text-amber-400' : 'text-navy-800'}">Todos los epígrafes</span>
            <span class="text-[11px] font-bold px-2 py-0.5 rounded ${isAllSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}">${totalQ} preg.</span>
        </div>
        <div class="text-xs font-semibold mt-1.5 ${isAllSelected ? 'text-slate-200' : 'text-slate-600'}">Simulacro global del Tema ${topic.number}</div>
    `;
    epGrid.appendChild(allChip);

    // Chips individuales por epígrafe
    topic.epigraphs.forEach(ep => {
        const epQuestions = topic.questions.filter(q => q.epigraph === ep.id);
        const epMastered = epQuestions.filter(q => prog.masteredIds.includes(q.id)).length;
        const epPct = epQuestions.length > 0 ? Math.round((epMastered / epQuestions.length) * 100) : 0;
        const isSelected = state.game.epigraphFilter === ep.id;

        const chip = createEl('button');
        chip.type = 'button';
        chip.onclick = () => selectEpigraphFilter(ep.id);
        chip.className = `text-left p-3.5 rounded-xl border-2 transition flex flex-col justify-between ${isSelected ? 'border-navy-800 bg-navy-900 text-white shadow-sm' : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'}`;
        chip.innerHTML = `
            <div>
                <div class="flex items-center justify-between w-full mb-1">
                    <span class="text-xs font-extrabold ${isSelected ? 'text-amber-400' : 'text-sas-700'}">Epígrafe ${ep.code}</span>
                    <span class="text-[10px] font-bold px-2 py-0.5 rounded ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}">${epQuestions.length} preg. • ${epPct}%</span>
                </div>
                <div class="text-xs font-semibold leading-snug ${isSelected ? 'text-white' : 'text-slate-800'}">${ep.name}</div>
            </div>
            <div class="w-full ${isSelected ? 'bg-white/20' : 'bg-slate-100'} h-1 rounded-full overflow-hidden mt-2.5">
                <div class="${isSelected ? 'bg-amber-400' : 'bg-sas-500'} h-full" style="width: ${epPct}%"></div>
            </div>
        `;
        epGrid.appendChild(chip);
    });
}

/** Selecciona un filtro de epígrafe. */
export function selectEpigraphFilter(epId) {
    state.game.epigraphFilter = epId;
    renderActiveTopicDashboard();
}

/** Selecciona la modalidad de entrenamiento. */
export function selectMode(mode) {
    state.game.mode = mode;

    document.querySelectorAll('.mode-card').forEach(card => {
        card.classList.remove('border-navy-800', 'bg-blue-50/30');
        card.classList.add('border-transparent');
    });
    const activeCard = document.getElementById(`card-mode-${mode}`);
    if (activeCard) {
        activeCard.classList.remove('border-transparent');
        activeCard.classList.add('border-navy-800', 'bg-blue-50/30');
    }

    const countContainer = $('question-count-container');
    const timerOption = $('exam-timer-option');
    const startLabel = $('start-btn-label');

    if (mode === 'simulacro') {
        countContainer?.classList.remove('opacity-40', 'pointer-events-none');
        timerOption?.classList.remove('opacity-40', 'pointer-events-none');
        if (startLabel) startLabel.textContent = "COMENZAR SIMULACRO SAS";
    } else if (mode === 'flashcards') {
        countContainer?.classList.add('opacity-40', 'pointer-events-none');
        timerOption?.classList.add('opacity-40', 'pointer-events-none');
        if (startLabel) startLabel.textContent = "ABRIR TARJETAS DE ESQUEMA & TRAMPAS";
    } else if (mode === 'contrarreloj') {
        countContainer?.classList.add('opacity-40', 'pointer-events-none');
        timerOption?.classList.add('opacity-40', 'pointer-events-none');
        if (startLabel) startLabel.textContent = "INICIAR CONTRARRELOJ 60s";
    }
}
