import { PRODUCTS, getProduct, formatPrice, productPicture, COLOURWAYS } from "../data.js";
import { productCard } from "../ui/card.js";
import * as cart from "../cart.js";
import { flyToCart } from "../fx/fly.js";
import { toast } from "../ui/toast.js";

const SIZE_TABLE = [
  ["XS", "34–36", 26], ["S", "36–38", 27], ["M", "39–41", 28],
  ["L", "42–44", 29], ["XL", "45–48", 30], ["XXL", "49–52", 31],
];

export function initProduct(view) {
  const id = new URLSearchParams(location.search).get("id");
  const product = getProduct(id);

  if (!product) {
    view.querySelector("#pdp").innerHTML = `
      <div class="form-success" style="grid-column:1/-1">
        <div class="care-label"><span class="care-hole"></span>
          <p class="care-eyebrow">LAURA</p><p class="care-big">We can't find that piece</p></div>
        <p>It may have sold through with Drop 01.</p>
        <a href="shop.html" class="btn btn-primary">Browse the drop</a>
      </div>`;
    return;
  }

  const selected = { size: null, qty: 1 };
  document.title = `${product.name} — LAURA`;

  view.querySelector("#crumb-name").textContent = product.name;
  view.querySelector("#pdp-title").textContent = product.name;
  view.querySelector("#pdp-blurb").textContent = product.blurb;
  view.querySelector("#pdp-price").innerHTML = product.oldPrice
    ? `<s class="price-old">${formatPrice(product.oldPrice)}</s> ${formatPrice(product.price)}`
    : formatPrice(product.price);

  if (product.badge) {
    view.querySelector("#pdp-badge").innerHTML =
      `<span class="badge badge-${product.badge.toLowerCase()}">${product.badge}</span>`;
  }

  view.querySelector("#pdp-main").innerHTML = productPicture(product, {
    sizes: "(max-width: 768px) 100vw, 560px",
    eager: true,
  });

  /* One colourway per product, because one photograph per product. Shown as a
     labelled swatch rather than a picker — there is nothing to pick between. */
  view.querySelector("#pdp-colour").innerHTML =
    `<span class="swatch-dot swatch-lg" style="--sw:${COLOURWAYS[product.colour]}" aria-hidden="true"></span>
     <span>${product.colour}</span>`;

  const drop = product.drop;
  view.querySelector("#pdp-drop").innerHTML = `
    <span class="care-hole" aria-hidden="true"></span>
    <p class="care-eyebrow">Drop 0${drop.no} · Colombo</p>
    <p class="care-big">${drop.left} of ${drop.made} left</p>
    <p class="care-fine">Cut once. When the run is gone we don't re-cut it.</p>`;

  /* sizes */
  const sizeWrap = view.querySelector("#size-options");
  const renderSizes = () => {
    sizeWrap.innerHTML = Object.entries(product.sizes)
      .map(
        ([size, available]) => `<button type="button" data-size="${size}"
        class="${size === selected.size ? "is-active" : ""}"
        aria-pressed="${size === selected.size}"
        ${available ? "" : "disabled aria-label='" + size + ", sold out'"}>${size}</button>`
      )
      .join("");
  };
  renderSizes();
  sizeWrap.addEventListener("click", (e) => {
    const btn = e.target.closest("button:not(:disabled)");
    if (!btn) return;
    selected.size = btn.dataset.size;
    renderSizes();
    view.querySelector("#size-error")?.remove();
  });

  /* quantity */
  const qtyVal = view.querySelector("#qty-val");
  view.querySelector("#qty-dec").addEventListener("click", () => {
    selected.qty = Math.max(1, selected.qty - 1);
    qtyVal.textContent = selected.qty;
  });
  view.querySelector("#qty-inc").addEventListener("click", () => {
    selected.qty = Math.min(10, selected.qty + 1);
    qtyVal.textContent = selected.qty;
  });

  /* add to cart */
  view.querySelector("#add-to-cart").addEventListener("click", () => {
    if (!selected.size) {
      if (!view.querySelector("#size-error")) {
        sizeWrap.insertAdjacentHTML(
          "afterend",
          `<p class="field-error" id="size-error">Choose a size to continue.</p>`
        );
      }
      sizeWrap.querySelector("button:not(:disabled)")?.focus();
      return;
    }
    cart.add(product.id, selected.size, selected.qty);
    flyToCart(view.querySelector("#pdp-main"));
    toast(`${product.name} · size ${selected.size} added`);
  });

  /* accordion */
  const panels = [
    ["Details", `${product.blurb} Drop 0${drop.no} — ${drop.made} made.`],
    ["Fabric & care", product.fabric],
    [
      "Shipping & returns",
      `Island-wide delivery in 2–3 working days, ${formatPrice(450)} flat — free over ${formatPrice(10000)}. Colombo same-day on orders before noon. 14-day returns on unworn pieces with tags attached.`,
    ],
  ];
  view.querySelector("#pdp-accordion").innerHTML = panels
    .map(
      ([title, body], i) => `
      <div class="accordion-item">
        <button class="accordion-trigger" aria-expanded="${i === 0}" aria-controls="acc-${i}" id="acc-t-${i}">${title}</button>
        <div class="accordion-panel" id="acc-${i}" role="region" aria-labelledby="acc-t-${i}" ${i === 0 ? "" : "hidden"}>${body}</div>
      </div>`
    )
    .join("");
  view.querySelector("#pdp-accordion").addEventListener("click", (e) => {
    const btn = e.target.closest(".accordion-trigger");
    if (!btn) return;
    const panel = view.querySelector(`#${btn.getAttribute("aria-controls")}`);
    const open = btn.getAttribute("aria-expanded") === "true";
    btn.setAttribute("aria-expanded", String(!open));
    panel.hidden = open;
  });

  /* size guide modal */
  const modal = view.querySelector("#size-modal");
  const openBtn = view.querySelector("#size-guide-open");
  view.querySelector("#size-table-body").innerHTML = SIZE_TABLE.map(
    ([s, chest, len]) =>
      `<tr${product.sizes[s] ? "" : ' class="is-out"'}><td>${s}</td><td>${chest}</td><td>${len}</td><td>${
        product.sizes[s] ? "In stock" : "Sold out"
      }</td></tr>`
  ).join("");

  const closeModal = () => {
    modal.hidden = true;
    openBtn.focus();
  };
  openBtn.addEventListener("click", () => {
    modal.hidden = false;
    view.querySelector("#size-guide-close").focus();
  });
  view.querySelector("#size-guide-close").addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => e.target === modal && closeModal());
  const onKey = (e) => e.key === "Escape" && !modal.hidden && closeModal();
  document.addEventListener("keydown", onKey);

  /* related — same category first, then the rest of the drop */
  view.querySelector("#related-scroller").innerHTML = PRODUCTS.filter((p) => p.id !== product.id)
    .sort((a, b) => (b.category === product.category) - (a.category === product.category))
    .slice(0, 4)
    .map((p) => productCard(p, { sizes: "(max-width: 768px) 70vw, 280px" }))
    .join("");

  return () => document.removeEventListener("keydown", onKey);
}
