/** Product card — one renderer, used by home, shop and the PDP carousel. */
import { formatPrice, productPicture, COLOURWAYS } from "../data.js";

export function productCard(p, { eager = false, sizes } = {}) {
  const badge = p.badge
    ? `<span class="badge badge-${p.badge.toLowerCase()}">${p.badge}</span>`
    : "";

  const price = p.oldPrice
    ? `<s class="price-old">${formatPrice(p.oldPrice)}</s> <span class="price">${formatPrice(p.price)}</span>`
    : `<span class="price">${formatPrice(p.price)}</span>`;

  // Scarcity, stated plainly — a real count, never a countdown.
  const scarce = p.drop.left <= 20;

  return `
  <article class="product-card" data-reveal data-reveal-group="grid">
    <a class="card-media" href="product.html?id=${p.id}" aria-label="${p.name}">
      ${badge}
      ${productPicture(p, { eager, sizes })}
    </a>
    <div class="card-info">
      <h3 class="card-title"><a href="product.html?id=${p.id}">${p.name}</a></h3>
      <p class="card-meta">
        <span class="swatch-dot" style="--sw:${COLOURWAYS[p.colour]}" aria-hidden="true"></span>
        ${p.colour} · ${p.category}
      </p>
      <div class="card-row">
        <p class="card-price">${price}</p>
        <p class="card-left${scarce ? " is-scarce" : ""}">${p.drop.left} left</p>
      </div>
    </div>
  </article>`;
}
