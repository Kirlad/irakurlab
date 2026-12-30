// Funciones compartidas: arrastre.js
function select(card) {
  selected?.classList.remove('selected');
  selected = card;
  card?.classList.add('selected');
}

function slide(change) {
  const before = new Map(words().map(card => [card, card.getBoundingClientRect()]));
  change();
  if (still.matches) return;
  before.forEach((old, card) => {
    if (!card.isConnected || card.classList.contains('dragging')) return;
    const now = card.getBoundingClientRect();
    const dx = old.left - now.left, dy = old.top - now.top;
    if (dx || dy) card.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
  });
}

function insertInPool(slot, index) {
  $('pool').insertBefore(slot, poolSlots()[index] || null);
}

function placeOf(card) {
  const slot = card.parentElement;
  const index = poolSlots().indexOf(slot);
  return index < 0 ? { slot } : { index };
}

function put(card, place) {
  if (place.slot) return place.slot.append(card);
  const slot = newSlot();
  slot.append(card);
  insertInPool(slot, place.index);
}

function take(card) {
  const slot = card.parentElement;
  card.remove();
  if (slot.parentElement === $('pool')) slot.remove();
}

function moveTo(card, target) {
  slide(() => {
    const origin = placeOf(card);
    if (target.slot === card.parentElement) return;
    take(card);
    settle(card, origin, target);
  });
  select(null);
  check();
}

function tap(card) {
  if (done) return;
  if (!selected || selected === card) return select(selected ? null : card);
  const place = placeOf(card);
  if (place.slot) return moveTo(selected, place);
  // Sobre una tarjeta del centro: intercambio si la elegida viene de un lado
  const from = placeOf(selected);
  if (from.slot) return moveTo(card, from);
  select(card);
}

function preview(target) {
  document.querySelectorAll('.slot').forEach(s => s.classList.toggle('over', s === target?.slot));
  const { gap } = drag;
  const index = target && !target.slot ? target.index : null;
  if (index === null) {
    if (gap.isConnected) slide(() => gap.remove());
  } else if (poolSlots().indexOf(gap) !== index) {
    slide(() => { gap.remove(); insertInPool(gap, index); });
  }
}

function startDrag(e) {
  if (done || drag || e.button !== 0) return;
  drag = { card: e.currentTarget, id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
}

function lift() {
  const { card } = drag;
  const rect = card.getBoundingClientRect();
  Object.assign(drag, { moved: true, origin: placeOf(card), left: rect.left, top: rect.top, gap: newSlot() });
  card.getAnimations().forEach(a => a.cancel());
  slide(() => {
    take(card);
    card.classList.add('dragging');
    Object.assign(card.style, { left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px', height: rect.height + 'px' });
    document.body.append(card);
  });
}

function endDrag(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const { card, moved, origin, gap } = drag;
  const cancelled = e.type === 'pointercancel';
  if (!moved) {
    drag = null;
    if (!cancelled) tap(card);
    return;
  }
  const target = (!cancelled && targetAt(e.clientX, e.clientY)) || origin;
  drag = null;
  document.querySelectorAll('.slot').forEach(s => s.classList.remove('over'));
  const from = card.getBoundingClientRect();
  slide(() => {
    gap.remove();
    card.classList.remove('dragging');
    card.removeAttribute('style');
    settle(card, origin, target);
  });
  if (!still.matches) {
    const to = card.getBoundingClientRect();
    card.animate([{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)` }, { transform: 'none' }], { duration: 160, easing: 'ease-out' });
  }
  select(null);
  check();
}
