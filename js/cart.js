/**
 * Cart store — localStorage-backed with a tiny pub/sub so any view can
 * subscribe without knowing who mutated it.
 *
 * Two kinds of line:
 *   catalogue — { id, size, qty }
 *   custom    — { uid, size, qty, custom: {...print spec} }
 * Everything downstream reads them through lineName/linePrice, so the drawer,
 * the checkout and the totals never branch on which kind they're holding.
 */
import { getProduct, FREE_SHIPPING_THRESHOLD, SHIPPING_FLAT } from "./data.js";
import { BLANKS, PRINT_SIZES, PLACEMENTS, unitPrice } from "./custom.js";

const KEY = "laura-cart";
const listeners = new Set();

/** A line survives a reload only if everything it references still exists. */
const isValid = (l) =>
  l?.custom
    ? !!(BLANKS[l.custom.garment] && PRINT_SIZES[l.custom.printSize] && PLACEMENTS[l.custom.placement])
    : !!getProduct(l?.id);

export const lineName = (l) => (l.custom ? BLANKS[l.custom.garment].name : getProduct(l.id).name);
export const linePrice = (l) => (l.custom ? unitPrice(l.custom) : getProduct(l.id).price);
export const lineHref = (l) => (l.custom ? "customise.html" : `product.html?id=${l.id}`);

let state = read();

function read() {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(parsed) ? parsed.filter(isValid) : [];
  } catch {
    return [];
  }
}

function commit() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (err) {
    // Artwork thumbnails can push a big cart past the quota. The cart still
    // works for this session; it just won't survive a reload.
    console.warn("[cart] could not persist:", err?.name || err);
  }
  listeners.forEach((fn) => fn(state));
}

export function subscribe(fn) {
  listeners.add(fn);
  fn(state);
  return () => listeners.delete(fn);
}

export const getLines = () => state;
export const count = () => state.reduce((n, l) => n + l.qty, 0);
export const subtotal = () => state.reduce((sum, l) => sum + linePrice(l) * l.qty, 0);
export const shipping = () =>
  state.length === 0 || subtotal() >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FLAT;
export const total = () => subtotal() + shipping();

/** Catalogue line — identical id+size merge into one line. */
export function add(id, size, qty = 1) {
  const line = state.find((l) => !l.custom && l.id === id && l.size === size);
  if (line) line.qty = Math.min(99, line.qty + qty);
  else state.push({ id, size, qty });
  commit();
}

/**
 * Custom line — never merged. Two prints that look alike are still two
 * separate jobs with two separate files, so each gets its own line.
 */
export function addCustom(custom, size, qty = 1) {
  state.push({ uid: `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, size, qty, custom });
  commit();
}

export function setQty(index, qty) {
  if (!state[index]) return;
  if (qty <= 0) state.splice(index, 1);
  else state[index].qty = Math.min(99, qty);
  commit();
}

export function clear() {
  state = [];
  commit();
}
