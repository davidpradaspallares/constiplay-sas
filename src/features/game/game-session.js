// =========================================================
// game-session.js — Motor de juego (Simulacro y Contrarreloj)
// =========================================================

import { state, getActiveTopic, ensureTopicProgressStructure, resetSession } from '../../core/store.js';
import { switchView, goHome } from '../../core/router.js';
import { updateHeaderStats } from '../topics/topics-view.js';
import { startFlashcardsMode } from '../flashcards/flashcards-view.js';
import { showConfirm } from '../../ui/modal.js';
import { startSpeedTimer, startExamStopwatch } from '../../ui/timer.js';
import { $, checked, value } from '../../ui/dom.js';
import { saveProgress } from '../../data/progress-storage.js';
import { shuffleArray } from '../../utils/shuffle.js';
import { getCurrentRank, rawGrade, penaltyGrade } from '../../utils/xp.js';
import { XP, PENALTY_LABEL } from '../../config/constants.js';

/**
 * Devuelve las dos versiones (verdadera y falsa) de la afirmación de una
 * pregunta. Si el tema solo trae tfStatement/tfAnswer, se usa como fallback.
 */
function getTfTexts(q) {
    const has = v => typeof v === 'string' && v.trim().length > 0;
    const trueText = has(q.tfTrue) ? q.tfTrue : (q.tfAnswer === true ? q.tfStatement : null);
    const falseText = has(q.tfFalse) ? q.tfFalse : (q.tfAnswer === false ? q.tfStatement : null);
    return { trueText, falseText };
}

/** Inicia una partida (simulacro, contrarreloj o repaso de fallos). */
export function startGame(customQuestionList = null) {
    const topic = getActiveTopic();
    if (!topic) return;

    // Modo Esquema & Trampas (y no es repaso de fallos)
    if (!customQuestionList && state.game.mode === 'flashcards') {
        startFlashcardsMode(topic);
        return;
    }

    state.game.penaltyEnabled = checked('toggle-penalty');
    state.game.examTimerEnabled = checked('toggle-exam-timer');
    const rawCount = value('select-num-questions');

    let pool = [];
    if (customQuestionList) {
        pool = [...customQuestionList];
        state.game.isReviewMode = true;
    } else {
        state.game.isReviewMode = false;
        pool = state.game.epigraphFilter === 'ALL'
            ? [...topic.questions]
            : topic.questions.filter(q => q.epigraph === state.game.epigraphFilter);
    }

    if (pool.length === 0) return;

    pool = shuffleArray(pool);

    if (!customQuestionList && state.game.mode === 'simulacro' && rawCount !== 'all') {
        pool = pool.slice(0, parseInt(rawCount, 10));
    }

    resetSession();
    state.session.questions = pool;

    // Contrarreloj: alternar afirmaciones verdaderas y falsas (50/50) para que
    // no se pueda ganar pulsando siempre "Verdadero".
    if (state.game.mode === 'contrarreloj' && !state.game.isReviewMode) {
        pool.forEach(q => {
            const { trueText, falseText } = getTfTexts(q);
            if (trueText && falseText) {
                state.session.tfVariants[q.id] = Math.random() < 0.5 ? 'true' : 'false';
            } else {
                state.session.tfVariants[q.id] = falseText ? 'false' : 'true';
            }
        });
    }

    switchView('view-game');

    const modeBadge = $('game-mode-badge');
    const timerBox = $('timer-box');
    const penaltyTag = $('question-penalty-tag');

    if (state.game.isReviewMode) {
        if (modeBadge) {
            modeBadge.textContent = "Repaso de Fallos";
            modeBadge.className = "text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-crimson-100 text-crimson-800";
        }
        timerBox?.classList.add('hidden');
        timerBox?.classList.remove('flex');
        if (penaltyTag) penaltyTag.textContent = "Modo Repaso (sin penalización)";
    } else if (state.game.mode === 'simulacro') {
        if (modeBadge) {
            modeBadge.textContent = `Tema ${topic.number} • Simulacro SAS`;
            modeBadge.className = "text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-navy-100 text-navy-800";
        }
        if (penaltyTag) penaltyTag.textContent = state.game.penaltyEnabled ? `Penalización oficial: ${PENALTY_LABEL}` : "Sin penalización";
        if (state.game.examTimerEnabled) {
            timerBox?.classList.remove('hidden');
            timerBox?.classList.add('flex');
            startExamStopwatch();
        } else {
            timerBox?.classList.add('hidden');
            timerBox?.classList.remove('flex');
        }
    } else if (state.game.mode === 'contrarreloj') {
        if (modeBadge) {
            modeBadge.textContent = `Tema ${topic.number} • Contrarreloj 60s`;
            modeBadge.className = "text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-crimson-100 text-crimson-800";
        }
        timerBox?.classList.remove('hidden');
        timerBox?.classList.add('flex');
        if (penaltyTag) penaltyTag.textContent = "¡Ráfaga Verdadero / Falso!";
        startSpeedTimer(() => finishGame());
    }

    updateLiveScoreboard();
    renderCurrentQuestion();
}

/** Repasa los fallos pendientes del tema activo. */
export function startFailedReview() {
    const topic = getActiveTopic();
    if (!topic) return;
    const prog = state.progress.byTopic[topic.id];
    if (!prog) return;
    const failedQuestions = topic.questions.filter(q => prog.failedIds.includes(q.id));
    if (failedQuestions.length === 0) return;
    state.game.mode = 'simulacro';
    startGame(failedQuestions);
}

/** Repasa los fallos de la sesión recién terminada. */
export function retrySessionFailed() {
    const topic = getActiveTopic();
    if (!topic) return;
    const failedQuestions = topic.questions.filter(q => state.session.sessionFailedIds.includes(q.id));
    if (failedQuestions.length === 0) return;
    // El repaso siempre se juega en modo simulacro (opción múltiple), aunque
    // la partida anterior fuera un contrarreloj de Verdadero/Falso.
    state.game.mode = 'simulacro';
    startGame(failedQuestions);
}

/** Confirmación para abandonar la partida. */
export function confirmExitGame() {
    showConfirm({
        title: "¿Abandonar el simulacro?",
        desc: "Si sales ahora, perderás el progreso de esta partida en curso.",
        onYes: () => goHome(),
    });
}

/** Actualiza marcador en vivo y racha. */
export function updateLiveScoreboard() {
    const correct = $('live-correct');
    const wrong = $('live-wrong');
    if (correct) correct.textContent = String(state.session.correctCount);
    if (wrong) wrong.textContent = String(state.session.wrongCount);

    const comboContainer = $('combo-container');
    if (comboContainer) {
        if (state.session.streak >= 2) {
            comboContainer.classList.remove('hidden');
            comboContainer.classList.add('flex');
            const comboCount = $('combo-count');
            if (comboCount) comboCount.textContent = String(state.session.streak);
        } else {
            comboContainer.classList.add('hidden');
            comboContainer.classList.remove('flex');
        }
    }
}

/** Renderiza la pregunta actual. */
export function renderCurrentQuestion() {
    const topic = getActiveTopic();
    if (!topic) return;

    if (state.session.currentIndex >= state.session.questions.length) {
        if (state.game.mode === 'contrarreloj' && state.session.timeLeft > 0) {
            state.session.questions = shuffleArray(state.session.questions);
            state.session.currentIndex = 0;
        } else {
            finishGame();
            return;
        }
    }

    state.session.answeredCurrent = false;
    const q = state.session.questions[state.session.currentIndex];
    const total = state.session.questions.length;
    const epObj = topic.epigraphs.find(e => e.id === q.epigraph);
    const epName = epObj ? `${epObj.code} ${epObj.name}` : `Epígrafe ${q.epigraph}`;

    if (state.game.mode === 'contrarreloj') {
        const progressText = $('game-progress-text');
        if (progressText) progressText.textContent = `Ráfaga rápida • Pregunta #${state.session.correctCount + state.session.wrongCount + 1}`;
        const bar = $('game-progress-bar');
        if (bar) bar.style.width = `${(state.session.timeLeft / 60) * 100}%`;
    } else {
        const progressText = $('game-progress-text');
        if (progressText) progressText.textContent = `Pregunta ${state.session.currentIndex + 1} de ${total} (${q.numLabel})`;
        const pct = ((state.session.currentIndex + 1) / total) * 100;
        const bar = $('game-progress-bar');
        if (bar) bar.style.width = `${pct}%`;
    }

    const feedbackBox = $('feedback-box');
    if (feedbackBox) feedbackBox.classList.add('hidden');
    const epTag = $('question-epigraph-tag');
    const epTagSpan = epTag?.querySelector('span');
    if (epTagSpan) epTagSpan.textContent = epName;

    const questionText = $('question-text');
    const optionsContainer = $('options-container');
    const tfContainer = $('tf-container');

    if (state.game.mode === 'contrarreloj') {
        const variant = state.session.tfVariants[q.id] || (q.tfAnswer ? 'true' : 'false');
        const { trueText, falseText } = getTfTexts(q);
        const statement = variant === 'false' ? (falseText || q.tfStatement) : (trueText || q.tfStatement);
        if (questionText) questionText.textContent = statement;
        optionsContainer?.classList.add('hidden');
        tfContainer?.classList.remove('hidden');

        const tfFeedback = $('tf-feedback');
        if (tfFeedback) {
            tfFeedback.classList.add('hidden');
            tfFeedback.textContent = '';
        }

        const btnTrue = $('btn-tf-true');
        const btnFalse = $('btn-tf-false');
        if (btnTrue) {
            btnTrue.disabled = false;
            btnTrue.className = "option-btn py-5 px-4 rounded-2xl border-2 border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-900 font-display font-extrabold text-lg flex flex-col items-center justify-center gap-2";
        }
        if (btnFalse) {
            btnFalse.disabled = false;
            btnFalse.className = "option-btn py-5 px-4 rounded-2xl border-2 border-crimson-200 bg-crimson-50/70 hover:bg-crimson-100 text-crimson-900 font-display font-extrabold text-lg flex flex-col items-center justify-center gap-2";
        }
    } else {
        optionsContainer?.classList.remove('hidden');
        tfContainer?.classList.add('hidden');
        if (optionsContainer) optionsContainer.innerHTML = '';

        if (questionText) questionText.textContent = q.question;

        // Barajar opciones manteniendo referencia a la correcta
        const indexedOptions = q.options.map((text, idx) => ({
            text,
            isCorrect: idx === q.correctIndex,
        }));
        const shuffledOptions = shuffleArray(indexedOptions);
        const letters = ['A', 'B', 'C', 'D'];

        shuffledOptions.forEach((opt, i) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = "option-btn w-full text-left p-4 rounded-xl border-2 border-slate-200 bg-white hover:border-navy-800 hover:bg-blue-50/30 flex items-start gap-3.5 group";
            btn.dataset.correct = opt.isCorrect ? "true" : "false";
            btn.onclick = () => handleAnswerMultiple(btn, opt.isCorrect, q);

            btn.innerHTML = `
                <span class="letter-badge shrink-0 w-7 h-7 rounded-lg bg-slate-100 group-hover:bg-navy-900 group-hover:text-white text-navy-900 font-display font-bold text-xs flex items-center justify-center transition">
                    ${letters[i]}
                </span>
                <span class="text-sm sm:text-[15px] font-medium text-slate-800 leading-snug pt-0.5">${opt.text}</span>
            `;
            optionsContainer.appendChild(btn);
        });
    }
}

/** Gestiona la respuesta de opción múltiple. */
export function handleAnswerMultiple(selectedBtn, isCorrect, questionObj) {
    if (state.session.answeredCurrent) return;
    state.session.answeredCurrent = true;

    const allBtns = document.querySelectorAll('#options-container .option-btn');
    allBtns.forEach(btn => {
        btn.disabled = true;
        const btnIsCorrect = btn.dataset.correct === "true";
        const badge = btn.querySelector('.letter-badge');

        if (btnIsCorrect) {
            btn.classList.remove('border-slate-200', 'bg-white');
            btn.classList.add('border-emerald-500', 'bg-emerald-50/90');
            badge?.classList.remove('bg-slate-100', 'text-navy-900');
            badge?.classList.add('bg-emerald-600', 'text-white');
        } else if (btn === selectedBtn && !isCorrect) {
            btn.classList.remove('border-slate-200', 'bg-white');
            btn.classList.add('border-crimson-500', 'bg-crimson-50/90');
            badge?.classList.remove('bg-slate-100', 'text-navy-900');
            badge?.classList.add('bg-crimson-600', 'text-white');
        } else {
            btn.classList.add('opacity-50');
        }
    });

    processResult(isCorrect, questionObj);
    showExplanationBox(isCorrect, questionObj);
}

/** Gestiona la respuesta Verdadero/Falso. */
export function handleAnswerTF(userSaidTrue) {
    if (state.session.answeredCurrent) return;
    state.session.answeredCurrent = true;

    const q = state.session.questions[state.session.currentIndex];
    const variant = state.session.tfVariants[q.id] || (q.tfAnswer ? 'true' : 'false');
    const isCorrect = (userSaidTrue === (variant === 'true'));

    const btnTrue = $('btn-tf-true');
    const btnFalse = $('btn-tf-false');
    if (btnTrue) btnTrue.disabled = true;
    if (btnFalse) btnFalse.disabled = true;

    const targetBtn = userSaidTrue ? btnTrue : btnFalse;
    if (targetBtn) {
        if (isCorrect) {
            targetBtn.classList.add('ring-4', 'ring-emerald-400', 'bg-emerald-200');
        } else {
            targetBtn.classList.add('ring-4', 'ring-crimson-400', 'bg-crimson-200');
        }
    }

    processResult(isCorrect, q);

    // Refuerzo: al fallar se muestra la afirmación verdadera; al acertar,
    // solo la confirmación. Así la ráfaga no enseña datos incorrectos.
    const feedback = $('tf-feedback');
    if (feedback) {
        const { trueText } = getTfTexts(q);
        feedback.className = isCorrect
            ? "text-sm font-semibold rounded-xl px-4 py-3 border-l-4 leading-snug bg-emerald-50/90 border-emerald-500 text-emerald-900"
            : "text-sm font-semibold rounded-xl px-4 py-3 border-l-4 leading-snug bg-crimson-50/90 border-crimson-500 text-crimson-900";
        feedback.textContent = isCorrect
            ? `✔ Correcto — la afirmación era ${variant === 'true' ? 'VERDADERA' : 'FALSA'}.`
            : `✘ Era ${variant === 'true' ? 'VERDADERA' : 'FALSA'}. Lo correcto: ${trueText || q.tfStatement}`;
        feedback.classList.remove('hidden');
    }

    setTimeout(() => {
        const viewGame = $('view-game');
        if (state.session.timeLeft > 0 && viewGame && !viewGame.classList.contains('hidden')) {
            state.session.currentIndex++;
            renderCurrentQuestion();
        }
    }, isCorrect ? 850 : 1800);
}

/** Registra el resultado y actualiza progreso/XP. */
function processResult(isCorrect, questionObj) {
    const topic = getActiveTopic();
    if (!topic) return;
    ensureTopicProgressStructure(topic.id);
    const prog = state.progress.byTopic[topic.id];

    if (isCorrect) {
        state.session.correctCount++;
        state.session.streak++;
        if (state.session.streak > state.session.maxStreak) {
            state.session.maxStreak = state.session.streak;
        }
        if (!prog.masteredIds.includes(questionObj.id)) {
            prog.masteredIds.push(questionObj.id);
        }
        prog.failedIds = prog.failedIds.filter(id => id !== questionObj.id);
    } else {
        state.session.wrongCount++;
        state.session.streak = 0;
        if (!state.session.sessionFailedIds.includes(questionObj.id)) {
            state.session.sessionFailedIds.push(questionObj.id);
        }
        if (!prog.failedIds.includes(questionObj.id)) {
            prog.failedIds.push(questionObj.id);
        }
    }
    saveProgress();
    updateLiveScoreboard();
}

/** Muestra el panel de justificación jurídica. */
function showExplanationBox(isCorrect, q) {
    const box = $('feedback-box');
    const header = $('feedback-header');
    const badge = $('feedback-article-badge');
    const explanation = $('feedback-explanation');
    if (!box) return;

    box.classList.remove('hidden', 'bg-emerald-50/90', 'border-emerald-500', 'bg-crimson-50/90', 'border-crimson-500');

    if (isCorrect) {
        box.classList.add('bg-emerald-50/90', 'border-emerald-500');
        if (header) {
            header.className = "flex items-center gap-2 font-display font-bold text-base text-emerald-800";
            header.innerHTML = `<i class="fa-solid fa-circle-check text-emerald-600"></i> <span>¡Correcto! (${q.numLabel})</span>`;
        }
    } else {
        box.classList.add('bg-crimson-50/90', 'border-crimson-500');
        if (header) {
            header.className = "flex items-center gap-2 font-display font-bold text-base text-crimson-800";
            header.innerHTML = `<i class="fa-solid fa-circle-xmark text-crimson-600"></i> <span>Fallo registrado para repaso (${q.numLabel})</span>`;
        }
    }

    if (badge) badge.textContent = q.foundation;
    if (explanation) explanation.textContent = q.explanation;

    const nextBtn = $('btn-next-question');
    const nextSpan = nextBtn?.querySelector('span');
    if (nextSpan) {
        nextSpan.textContent = state.session.currentIndex >= state.session.questions.length - 1
            ? "Ver resultados del simulacro"
            : "Siguiente pregunta";
    }
}

/** Avanza a la siguiente pregunta. */
export function nextQuestion() {
    state.session.currentIndex++;
    renderCurrentQuestion();
}

/** Finaliza la partida y muestra el resumen. */
export function finishGame() {
    clearInterval(state.session.timerInterval);
    const topic = getActiveTopic();
    if (!topic) return;

    const totalAnswered = state.session.correctCount + state.session.wrongCount;
    const totalQuestions = state.game.mode === 'contrarreloj'
        ? Math.max(totalAnswered, 1)
        : state.session.questions.length;

    const raw = rawGrade(state.session.correctCount, totalQuestions);
    const pen = penaltyGrade(state.session.correctCount, state.session.wrongCount, totalQuestions);
    const accuracy = totalAnswered > 0 ? Math.round((state.session.correctCount / totalAnswered) * 100) : 0;

    const prevRank = getCurrentRank(state.progress.xp).current.name;
    const earnedXP = (state.session.correctCount * XP.correct) + (state.session.maxStreak * XP.streak);
    state.progress.xp += earnedXP;

    if (state.game.mode === 'contrarreloj' && state.session.correctCount > state.progress.speedRecord) {
        state.progress.speedRecord = state.session.correctCount;
    }

    saveProgress();
    updateHeaderStats();

    const { current: newRank, next: nextRank } = getCurrentRank(state.progress.xp);
    const rankedUp = prevRank !== newRank.name;

    const topicLabel = $('result-topic-label');
    if (topicLabel) topicLabel.textContent = `Tema ${topic.number} • ${topic.title}`;

    const setText = (id, text) => { const el = $(id); if (el) el.textContent = text; };
    setText('result-grade-penalty', pen.toFixed(2));
    setText('result-grade-raw', raw.toFixed(2));
    setText('result-correct', String(state.session.correctCount));
    setText('result-accuracy', `${accuracy}% precisión`);
    setText('result-wrong', String(state.session.wrongCount));
    setText('result-xp-earned', `+${earnedXP} XP ganados`);

    const resTitle = $('result-title');
    const resSubtitle = $('result-subtitle');
    if (rankedUp) {
        if (resTitle) resTitle.textContent = `¡Has ascendido a ${newRank.name}!`;
        if (resSubtitle) resSubtitle.textContent = "¡Enhorabuena! Tu dominio del temario SAS sigue subiendo de nivel.";
    } else if (pen >= 8) {
        if (resTitle) resTitle.textContent = "¡Nivel de Plaza en el SAS!";
        if (resSubtitle) resSubtitle.textContent = "Dominio sobresaliente de este bloque. ¡Sigue así!";
    } else if (pen >= 5) {
        if (resTitle) resTitle.textContent = "¡Simulacro Aprobado!";
        if (resSubtitle) resSubtitle.textContent = "Buen resultado incluso aplicando el descuento oficial de -0,33.";
    } else {
        if (resTitle) resTitle.textContent = "¡Buen entrenamiento!";
        if (resSubtitle) resSubtitle.textContent = "Tus fallos ya están guardados en el banco de repaso para fijarlos hoy mismo.";
    }

    setText('result-rank-name', newRank.name);

    if (nextRank) {
        const range = nextRank.minXP - newRank.minXP;
        const progress = state.progress.xp - newRank.minXP;
        const pct = Math.min(100, Math.round((progress / range) * 100));
        setText('result-xp-progress-text', `${state.progress.xp} / ${nextRank.minXP} XP`);
        const bar = $('result-rank-bar');
        if (bar) bar.style.width = `${pct}%`;
    } else {
        setText('result-xp-progress-text', `${state.progress.xp} XP (Nivel Máximo)`);
        const bar = $('result-rank-bar');
        if (bar) bar.style.width = '100%';
    }

    const retryFailedBtn = $('btn-retry-session-failed');
    if (state.session.sessionFailedIds.length > 0) {
        retryFailedBtn?.classList.remove('hidden');
        retryFailedBtn?.classList.add('flex');
        setText('session-failed-count', String(state.session.sessionFailedIds.length));
    } else {
        retryFailedBtn?.classList.add('hidden');
        retryFailedBtn?.classList.remove('flex');
    }

    switchView('view-results');

    if (pen >= 7 || rankedUp || (state.game.mode === 'contrarreloj' && state.session.correctCount >= 10)) {
        try {
            if (typeof confetti === 'function') {
                confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 }, colors: ['#10b981', '#f59e0b', '#1e3a8a'] });
            }
        } catch (e) { /* sin confetti */ }
    }
}
