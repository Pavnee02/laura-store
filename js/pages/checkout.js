import { getProduct, formatPrice, productPicture, FREE_SHIPPING_THRESHOLD } from "../data.js";
import { describe } from "../custom.js";
import { garmentThumb } from "../ui/garments.js";
import * as cart from "../cart.js";
import { validate, liveClear } from "../ui/form.js";

const EMPTY = `
  <div class="form-success" style="grid-column:1/-1">
    <div class="care-label">
      <span class="care-hole" aria-hidden="true"></span>
      <p class="care-eyebrow">LAURA</p>
      <p class="care-big">Your cart is empty</p>
    </div>
    <a href="shop.html" class="btn btn-primary">Start shopping</a>
  </div>`;

export function initCheckout(view) {
  const root = view.querySelector("#checkout");
  const lines = cart.getLines();

  if (lines.length === 0) {
    root.innerHTML = EMPTY;
    return;
  }

  view.querySelector("#summary-lines").innerHTML = lines
    .map((l) => {
      const name = cart.lineName(l);
      const thumb = l.custom ? garmentThumb(l.custom) : productPicture(getProduct(l.id), { sizes: "48px" });
      // The print spec and the file name travel with the order — this is what
      // the press works from, so it has to be visible before paying.
      const meta = l.custom
        ? `Size ${l.size} · ${l.custom.colour} · qty ${l.qty}<br>${describe(l.custom)}<br>${l.custom.artName} · ${l.custom.dpi} DPI`
        : `Size ${l.size} · ${getProduct(l.id).colour} · qty ${l.qty}`;

      return `
      <div class="summary-line">
        <span class="cart-thumb${l.custom ? " is-flat" : ""}">${thumb}</span>
        <span class="summary-line-name">${name}<small>${meta}</small></span>
        <strong>${formatPrice(cart.linePrice(l) * l.qty)}</strong>
      </div>`;
    })
    .join("");

  // Made-to-order changes what the customer should expect next.
  if (lines.some((l) => l.custom)) {
    view.querySelector("#summary-lines").insertAdjacentHTML(
      "beforeend",
      `<p class="summary-custom-note">Your order includes made-to-order printing. We'll email a proof within one working day and won't press anything until you approve it.</p>`
    );
  }

  const ship = cart.shipping();
  view.querySelector("#summary-totals").innerHTML = `
    <div><span>Subtotal</span><span>${formatPrice(cart.subtotal())}</span></div>
    <div><span>Delivery${ship === 0 ? "" : " · island-wide"}</span><span>${
      ship === 0 ? "Free" : formatPrice(ship)
    }</span></div>
    ${
      ship === 0
        ? `<p class="summary-note">Free delivery — order is over ${formatPrice(FREE_SHIPPING_THRESHOLD)}.</p>`
        : ""
    }
    <div class="grand"><span>Total</span><span>${formatPrice(cart.total())}</span></div>`;

  const form = view.querySelector("#shipping-form");
  liveClear(form);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validate(form)) return;

    // v1 stops at the payment hand-off. Wire the processor's redirect here —
    // clear the cart only once payment actually confirms, not before.
    const ref = `LA-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    cart.clear();
    root.innerHTML = `
      <div class="form-success" style="grid-column:1/-1">
        <div class="care-label">
          <span class="care-hole" aria-hidden="true"></span>
          <p class="care-eyebrow">Order ${ref}</p>
          <p class="care-big">Order placed</p>
        </div>
        <p>A confirmation is on its way. We pack Drop 01 orders by hand — yours ships in 2–3 working days.</p>
        <a href="index.html" class="btn btn-primary">Back home</a>
      </div>`;
  });
}
