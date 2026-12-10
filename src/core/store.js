// =========================================================
// store.js — Estado global de la aplicación (singleton)
// =========================================================

import { DEFAULT_ACTIVE_TOPIC_ID } from '../config/constants.js';

function freshSession() {
    return {
        questions: [],
        currentIndex: 0,
        correctCount: 0,
        wrongCount: 0,
        streak: 0,
        maxStreak: 0,
        sessionFailedIds: [],
        answeredCurrent: false,
        // Variante mostrada en Contrarreloj por pregunta: 'true' | 'false'.
        tfVariants: {},
        timerInterval: null,
        timeLeft: 60,
        elapsedSeconds: 0,
    };
}

function freshFlashcards() {
    return {
        cards: [],
        currentIndex: 0,
        knownCount: 0,
        isFlipped: false,
    };
}

export const state = {
    topics: [],
    progress: {
        xp: 0,
        speedRecord: 0,
        activeTopicId: DEFAULT_ACTIVE_TOPIC_ID,
        // Por tema: { masteredIds: [], failedIds: [], masteredFlashcardIds: [] }
        byTopic: {},
    },
    game: {
        mode: 'simulacro', // 'simulacro' | 'flashcards' | 'contrarreloj'
        epigraphFilter: 'ALL',
        questionCount: 10,
        penaltyEnabled: true,
        examTimerEnabled: false,
        isReviewMode: false,
    },
    session: freshSession(),
    flashcards: freshFlashcards(),
};

/** Tema activo actual (o el primero disponible). */
export function getActiveTopic() {
    return state.topics.find(t => t.id === state.progress.activeTopicId) || state.topics[0];
}

/** Garantiza la estructura de progreso por tema. */
export function ensureTopicProgressStructure(topicId) {
    if (!state.progress.byTopic[topicId]) {
        state.progress.byTopic[topicId] = {
            masteredIds: [],
            failedIds: [],
            masteredFlashcardIds: [],
        };
    }
}

/** Resetea la sesión de juego en curso. */
export function resetSession() {
    state.session = freshSession();
}

/** Resetea la sesión de flashcards. */
export function resetFlashcards() {
    state.flashcards = freshFlashcards();
}

/** Reinicia por completo el progreso del usuario (conserva el tema activo). */
export function resetProgress() {
    state.progress = {
        xp: 0,
        speedRecord: 0,
        activeTopicId: state.progress.activeTopicId,
        byTopic: {},
    };
}
