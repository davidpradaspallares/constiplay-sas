// =========================================================
// toast.js — Notificaciones flotantes no intrusivas
// =========================================================

const STYLES = {
    info: 'bg-navy-900 text-white border border-navy-800',
    error: 'bg-crimson-600 text-white border border-crimson-500',
    success: 'bg-sas-600 text-white border border-sas-500',
};

function ensureContainer() {
    let c = document.getElementById('toast-container');
    if (!c) {
        c = document.createElement('div');
        c.id = 'toast-container';
        c.className = 'fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm';
        document.body.appendChild(c);
    }
    return c;
}

/** Muestra una notificación temporal. */
export function showToast(message, type = 'info') {
    const container = ensureContainer();
    const el = document.createElement('div');
    el.className = `px-4 py-3 rounded-xl shadow-lg text-xs font-semibold leading-snug ${STYLES[type] || STYLES.info}`;
    el.textContent = message;
    container.appendChild(el);

    setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.3s ease';
        setTimeout(() => el.remove(), 320);
    }, 5000);
}
