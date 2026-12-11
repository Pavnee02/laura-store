import { PRODUCTS, getProduct, formatPrice, productPicture } from "../data.js";
import { productCard } from "../ui/card.js";
import { createLiquid } from "../fx/liquid.js";

export function initHome(view) {
  const teardown = [];

  /* Hero: the liquid canvas paints over a real <img>, so the hero is complete
     before any JS runs and merely becomes fluid once WebGL is ready. The
     shader streams the video loop; if it can't, it warps the poster instead. */
  const canvas = view.querySelector("#liquid-canvas");
  if (canvas) {
    const liquid = createLiquid(canvas, {
      video: "assets/video/flower-field-720.mp4",
      poster: "assets/img/flower-field.webp",
    });
    if (liquid) teardown.push(() => liquid.destroy());
  }

  const featured = view.querySelector("#featured-scroller");
  if (featured) {
    featured.innerHTML = PRODUCTS.filter((p) => p.collections.includes("featured"))
      .map((p) => productCard(p, { sizes: "(max-width: 768px) 70vw, 300px" }))
      .join("");
  }

  const best = view.querySelector("#best-grid");
  if (best) {
    best.innerHTML = PRODUCTS.filter((p) => p.collections.includes("best"))
      .slice(0, 4)
      .map((p) => productCard(p, { sizes: "(max-width: 768px) 50vw, 280px" }))
      .join("");
  }

  /* Editorial block pulls its facts from the catalogue so the copy can never
     drift from the real stock count. */
  const look = view.querySelector("#editorial-look");
  if (look) {
    const p = getProduct("field-green");
    look.innerHTML = `
      <a class="editorial-art" href="product.html?id=${p.id}" aria-label="${p.name}">
        <picture>
          <source type="image/webp" srcset="assets/img/lookbook-green.webp">
          <img src="assets/img/lookbook-green.jpg" alt="${p.alt}" width="1200" height="1318" loading="lazy" decoding="async">
        </picture>
      </a>
      <div class="editorial-card care-label">
        <span class="care-hole" aria-hidden="true"></span>
        <p class="care-eyebrow">Drop 0${p.drop.no} · Piece 05</p>
        <p class="care-big">${p.name}</p>
        <p class="care-fine">${p.drop.left} of ${p.drop.made} left · ${formatPrice(p.price)}</p>
      </div>`;
  }

  return () => teardown.forEach((fn) => fn());
}
