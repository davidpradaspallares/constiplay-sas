// =========================================================
// stats-modal.js — Modal de progreso por epígrafes y rangos
// =========================================================

import { state, getActiveTopic, ensureTopicProgressStructure, resetProgress } from '../../core/store.js';
import { getCurrentRank } from '../../utils/xp.js';
import { RANKS } from '../../config/ranks.js';
import { saveProgress } from '../../data/progress-storage.js';
import { openModal, closeModal, showConfirm } from '../../ui/modal.js';
import { $, createEl } from '../../ui/dom.js';
import { goHome } from '../../core/router.js';

/** Abre el modal de estadísticas. */
export function openStats() {
    const topic = getActiveTopic();
    if (!topic) return;
    ensureTopicProgressStructure(topic.id);
    const prog = state.progress.byTopic[topic.id];

    const topicName = $('modal-topic-name');
    if (topicName) topicName.textContent = `Tema ${topic.number}`;

    const epContainer = $('modal-epigraphs-progress');
    if (epContainer) {
        epContainer.innerHTML = '';

        topic.epigraphs.forEach(ep => {
            const epQ = topic.questions.filter(q => q.epigraph === ep.id);
            const mastered = epQ.filter(q => prog.masteredIds.includes(q.id)).length;
            const pct = epQ.length > 0 ? Math.round((mastered / epQ.length) * 100) : 0;

            const row = createEl('div');
            row.className = "bg-slate-50 p-2.5 rounded-xl border border-slate-200 space-y-1";
            row.innerHTML = `
                <div class="flex justify-between text-xs font-semibold">
                    <span class="text-navy-900 truncate pr-2"><strong>${ep.code}</strong> ${ep.name}</span>
                    <span class="text-sas-700 shrink-0">${mastered}/${epQ.length} (${pct}%)</span>
                </div>
                <div class="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                    <div class="bg-sas-600 h-full" style="width: ${pct}%"></div>
                </div>
            `;
            epContainer.appendChild(row);
        });
    }

    const ranksList = $('ranks-list');
    if (ranksList) {
        ranksList.innerHTML = '';
        const currentRankName = getCurrentRank(state.progress.xp).current.name;

        RANKS.forEach(r => {
            const unlocked = state.progress.xp >= r.minXP;
            const isCurrent = r.name === currentRankName;
            const div = createEl('div');
            div.className = `flex items-center justify-between p-2 rounded-xl border ${isCurrent ? 'border-amber-400 bg-amber-50/70' : unlocked ? 'border-slate-200 bg-white' : 'border-slate-100 bg-slate-50 opacity-55'}`;
            div.innerHTML = `
                <div class="flex items-center gap-2">
                    <i class="fa-solid ${r.icon} ${r.color} w-4 text-center"></i>
                    <span class="font-bold text-navy-900">${r.name}</span>
                    ${isCurrent ? '<span class="text-[9px] bg-amber-500 text-white px-1.5 rounded font-bold">ACTUAL</span>' : ''}
                </div>
                <span class="font-mono text-[11px] font-semibold text-slate-500">${r.minXP} XP</span>
            `;
            ranksList.appendChild(div);
        });
    }

    openModal('stats-modal');
}

/** Cierra el modal de estadísticas. */
export function closeStats() {
    closeModal('stats-modal');
}

/** Pide confirmación para reiniciar el progreso. */
export function confirmResetProgress() {
    closeModal('stats-modal');
    showConfirm({
        title: "¿Reiniciar todo tu progreso?",
        desc: "Se pondrán a cero tus XP, estadísticas por epígrafe y preguntas falladas.",
        onYes: () => {
            resetProgress();
            ensureTopicProgressStructure(state.progress.activeTopicId);
            saveProgress();
            goHome();
        },
    });
}
