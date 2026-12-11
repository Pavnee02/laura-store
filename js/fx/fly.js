/**
 * Fly-to-cart.
 *
 * Clones the product image and arcs it into the cart button, then bumps the
 * badge. The arc comes from tweening x and y on separate eases (x out, y in)
 * rather than a motion path — same parabola, one less plugin.
 *
 * Purely decorative: the cart is already updated before this runs, so if it
 * is skipped (reduced motion, missing nodes) nothing is lost.
 */
import gsap from "gsap";

export function flyToCart(sourceEl) {
  const target = document.getElementById("cart-toggle");
  if (!sourceEl || !target) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    bumpCart();
    return;
  }

  const img = sourceEl.querySelector("img") || sourceEl;
  const from = img.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  if (!from.width || !to.width) return;

  const ghost = img.cloneNode(true);
  Object.assign(ghost.style, {
    position: "fixed",
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
    margin: "0",
    borderRadius: "14px",
    objectFit: "cover",
    pointerEvents: "none",
    zIndex: "95",
    willChange: "transform, opacity",
  });
  ghost.setAttribute("aria-hidden", "true");
  document.body.appendChild(ghost);

  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);

  const tl = gsap.timeline({
    onComplete: () => {
      ghost.remove();
      bumpCart();
    },
  });

  // Small anticipation, then the arc: horizontal decelerates, vertical
  // accelerates — the ghost falls into the bag rather than sliding to it.
  tl.to(ghost, { scale: 1.06, duration: 0.12, ease: "power2.out" })
    .to(ghost, { x: dx, duration: 0.72, ease: "power1.out" }, "arc")
    .to(ghost, { y: dy, duration: 0.72, ease: "power2.in" }, "arc")
    .to(ghost, { scale: 0.12, rotate: 12, duration: 0.72, ease: "power2.in" }, "arc")
    .to(ghost, { opacity: 0, duration: 0.22, ease: "power1.in" }, "arc+=0.5");
}

function bumpCart() {
  const badge = document.getElementById("cart-count");
  const btn = document.getElementById("cart-toggle");
  if (!badge || !btn) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  gsap.fromTo(btn, { scale: 1 }, { scale: 1.18, duration: 0.14, yoyo: true, repeat: 1, ease: "power2.out" });
  gsap.fromTo(badge, { scale: 0.4 }, { scale: 1, duration: 0.38, ease: "back.out(3)" });
}
