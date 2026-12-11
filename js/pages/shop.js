import { PRODUCTS, CATEGORIES, SIZES, COLOURWAYS } from "../data.js";
import { productCard } from "../ui/card.js";
import { initReveals } from "../fx/motion.js";

const COLLECTION_COPY = {
  new: { title: "New <em>in</em>", desc: "Fresh off the cutting table. Drop 01 pieces, numbered and never re-cut." },
  best: { title: "Best <em>sellers</em>", desc: "What Colombo keeps coming back for — and what runs out first." },
};

export function initShop(view) {
  const grid = view.querySelector("#shop-grid");
  const empty = view.querySelector("#empty-state");
  const countEl = view.querySelector("#shop-count");
  const params = new URLSearchParams(location.search);
  const collection = params.get("collection");

  if (collection && COLLECTION_COPY[collection]) {
    view.querySelector("#shop-title").innerHTML = COLLECTION_COPY[collection].title;
    view.querySelector("#shop-desc").textContent = COLLECTION_COPY[collection].desc;
  }

  const state = { category: "", size: "", colour: "", sort: "featured" };
  const base = () =>
    collection ? PRODUCTS.filter((p) => p.collections.includes(collection)) : [...PRODUCTS];

  /* Filter options are derived from the catalogue, never hand-written — a new
     product can't introduce a value the filters don't know about. */
  const colours = [...new Set(PRODUCTS.map((p) => p.colour))];
  const options = (list, label) =>
    `<option value="">${label}</option>` + list.map((v) => `<option>${v}</option>`).join("");

  view.querySelectorAll("[data-filter='category']").forEach((s) => (s.innerHTML = options(CATEGORIES, "All categories")));
  view.querySelectorAll("[data-filter='size']").forEach((s) => (s.innerHTML = options(SIZES, "All sizes")));
  view.querySelectorAll("[data-filter='colour']").forEach((s) => (s.innerHTML = options(colours, "All colours")));

  function apply() {
    let list = base();
    if (state.category) list = list.filter((p) => p.category === state.category);
    if (state.size) list = list.filter((p) => p.sizes[state.size]);
    if (state.colour) list = list.filter((p) => p.colour === state.colour);

    const sorters = {
      "price-asc": (a, b) => a.price - b.price,
      "price-desc": (a, b) => b.price - a.price,
      left: (a, b) => a.drop.left - b.drop.left,
    };
    if (sorters[state.sort]) list.sort(sorters[state.sort]);

    grid.innerHTML = list.map((p) => productCard(p, { sizes: "(max-width: 768px) 50vw, 300px" })).join("");
    grid.hidden = list.length === 0;
    empty.hidden = list.length > 0;
    countEl.textContent = `${list.length} ${list.length === 1 ? "piece" : "pieces"}`;
    initReveals(grid);
  }

  function sync() {
    view.querySelectorAll("[data-filter]").forEach((el) => (el.value = state[el.dataset.filter] ?? ""));
  }

  view.addEventListener("change", (e) => {
    const el = e.target.closest("[data-filter]");
    if (!el) return;
    state[el.dataset.filter] = el.value;
    sync();
    apply();
  });

  const clear = () => {
    state.category = state.size = state.colour = "";
    sync();
    apply();
  };
  view.querySelectorAll("[data-clear-filters]").forEach((b) => b.addEventListener("click", clear));

  /* Mobile: filters collapse into a bottom sheet (wireframe notes). */
  const sheet = view.querySelector("#filter-sheet");
  const scrim = view.querySelector("#sheet-scrim");
  const openSheet = () => {
    scrim.hidden = false;
    sheet.classList.add("is-open");
    document.body.classList.add("no-scroll");
  };
  const closeSheet = () => {
    scrim.hidden = true;
    sheet.classList.remove("is-open");
    document.body.classList.remove("no-scroll");
  };
  view.querySelector("#filters-open").addEventListener("click", openSheet);
  view.querySelector("#sheet-apply").addEventListener("click", closeSheet);
  scrim.addEventListener("click", closeSheet);

  apply();
  return () => closeSheet();
}
