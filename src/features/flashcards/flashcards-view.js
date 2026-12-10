// =========================================================
// flashcards-view.js — Modo Esquema & Trampas (flashcards)
// =========================================================

import { state, getActiveTopic, resetFlashcards } from '../../core/store.js';
import { switchView } from '../../core/router.js';
import { updateHeaderStats } from '../topics/topics-view.js';
import { $ } from '../../ui/dom.js';
import { saveProgress } from '../../data/progress-storage.js';
import { shuffleArray } from '../../utils/shuffle.js';
import { XP } from '../../config/constants.js';

/** Inicia el modo flashcards filtrando por epígrafe si procede. */
export function startFlashcardsMode(topic) {
    let cards = state.game.epigraphFilter === 'ALL'
        ? [...topic.flashcards]
        : topic.flashcards.filter(c => c.epigraph === state.game.epigraphFilter);

    if (cards.length === 0) cards = [...topic.flashcards];

    resetFlashcards();
    state.flashcards.cards = shuffleArray(cards);

    switchView('view-flashcards');
    renderFlashcard();
}

/** Renderiza la tarjeta actual. */
export function renderFlashcard() {
    if (state.flashcards.currentIndex >= state.flashcards.cards.length) {
        state.flashcards.currentIndex = 0;
        state.flashcards.cards = shuffleArray(state.flashcards.cards);
    }

    const topic = getActiveTopic();
    if (!topic) return;
    const card = state.flashcards.cards[state.flashcards.currentIndex];
    if (!card) return;
    const epObj = topic.epigraphs.find(e => e.id === card.epigraph);

    state.flashcards.isFlipped = false;
    const inner = $('flashcard-inner');
    if (inner) inner.classList.remove('is-flipped');

    const setText = (id, text) => { const el = $(id); if (el) el.textContent = text; };
    setText('fc-progress-text', `Tarjeta ${state.flashcards.currentIndex + 1} de ${state.flashcards.cards.length}`);
    setText('fc-known-count', String(state.flashcards.knownCount));
    setText('fc-epigraph-badge', epObj ? `${epObj.code} ${epObj.name}` : `Epígrafe ${card.epigraph}`);
    setText('fc-type-badge', card.type);
    setText('fc-front-text', card.front);
    setText('fc-article-ref', card.article);

    const backAnswer = $('fc-back-answer');
    if (backAnswer) backAnswer.innerText = card.back;
    setText('fc-back-trap', card.trap);
}

/** Gira la tarjeta (3D). */
export function flipFlashcard() {
    state.flashcards.isFlipped = !state.flashcards.isFlipped;
    const inner = $('flashcard-inner');
    if (!inner) return;
    if (state.flashcards.isFlipped) {
        inner.classList.add('is-flipped');
    } else {
        inner.classList.remove('is-flipped');
    }
}

/** Evalúa la tarjeta: dominada o repetición. */
export function rateFlashcard(known) {
    if (known) {
        state.flashcards.knownCount++;
        state.progress.xp += XP.flashcard;
        saveProgress();
        updateHeaderStats();
        state.flashcards.currentIndex++;
    } else {
        // Reinsertar 3 posiciones más adelante para repasarla en la misma sesión
        const currentCard = state.flashcards.cards.splice(state.flashcards.currentIndex, 1)[0];
        const reinsertPos = Math.min(state.flashcards.currentIndex + 2, state.flashcards.cards.length);
        state.flashcards.cards.splice(reinsertPos, 0, currentCard);
    }
    renderFlashcard();
}
