// =========================================================
// dom.js — Helpers de manipulación del DOM
// =========================================================

/** Selecciona un único elemento por id. */
export function $(id) {
    return document.getElementById(id);
}

/** Selecciona todos los elementos que coinciden con el selector. */
export function $$(selector, root = document) {
    return Array.from(root.querySelectorAll(selector));
}

/** Crea un elemento con className opcional y asigna innerHTML. */
export function createEl(tag, className, html) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (html != null) el.innerHTML = html;
    return el;
}

/** Devuelve el valor booleano de un checkbox por id. */
export function checked(id) {
    const el = $(id);
    return el ? el.checked : false;
}

/** Devuelve el valor de un campo por id. */
export function value(id) {
    const el = $(id);
    return el ? el.value : null;
}
