/* AB 3 „Für die Schnellen“ (Sauerstoff) – folgt. */
export function o2Zeigen(h) {
  h.app.innerHTML = '';
  h.app.appendChild(h.el('section', { class: 'karte mitte' }, [h.el('h2', { text: 'Sauerstoff – Für die Schnellen' }), h.el('p', { text: 'Diese Übung kommt mit Arbeitsblatt 3.' })]));
}
