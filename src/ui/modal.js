// =========================================================
// modal.js — Apertura/cierre de modales y confirmación
// =========================================================

import { $ } from './dom.js';

export function openModal(id) {
    const el = $(id);
    if (!el) return;
    el.classList.remove('hidden');
    el.classList.add('flex');
}

export function closeModal(id) {
    const el = $(id);
    if (!el) return;
    el.classList.add('hidden');
    el.classList.remove('flex');
}

let confirmOnYes = null;

/** Muestra el modal de confirmación con un callback para el "Sí". */
export function showConfirm({ title, desc, onYes }) {
    const t = $('confirm-title');
    const d = $('confirm-desc');
    if (t) t.textContent = title;
    if (d) d.textContent = desc;
    confirmOnYes = onYes || null;
    openModal('confirm-modal');
}

/** Ejecuta la acción del botón "Sí, confirmar". */
export function triggerConfirmYes() {
    closeModal('confirm-modal');
    const fn = confirmOnYes;
    confirmOnYes = null;
    if (fn) fn();
}

/** Cierra el modal de confirmación sin ejecutar nada. */
export function closeConfirmModal() {
    closeModal('confirm-modal');
    confirmOnYes = null;
}
