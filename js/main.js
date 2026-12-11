/**
 * App entry.
 *
 * Taxi swaps only [data-taxi-view]; the header, cart drawer and footer live
 * outside it and are built once. Because Taxi does not re-execute scripts in
 * swapped markup, every page's behaviour is registered here and mounted by the
 * renderer — that is why there are no inline <script>s in the page files.
 */
import { Core, Renderer, Transition } from "@unseenco/taxi";
import gsap from "gsap";

import { initShell, syncNav } from "./ui/shell.js";
import { initTheme } from "./fx/theme.js";
import { initScroll, initReveals, killReveals, scrollToTop, getLenis } from "./fx/motion.js";

import { initHome } from "./pages/home.js";
import { initShop } from "./pages/shop.js";
import { initProduct } from "./pages/product.js";
import { initContact } from "./pages/contact.js";
import { initCheckout } from "./pages/checkout.js";
import { initCustomise } from "./pages/customise.js";

const PAGES = {
  home: initHome,
  shop: initShop,
  product: initProduct,
  contact: initContact,
  checkout: initCheckout,
  customise: initCustomise,
  // `about` is static markup — reveals alone carry it, so it needs no controller.
};

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Honour a #fragment after navigation. Taxi (and our transition) reset scroll
 * to the top, so links like policies.html#shipping need this follow-up.
 */
function scrollToHash() {
  const el = location.hash && document.getElementById(location.hash.slice(1));
  if (!el) return;
  const headerOffset = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 72) + 24;
  const lenis = getLenis();
  if (lenis) lenis.scrollTo(el, { offset: -headerOffset });
  else el.scrollIntoView();
}

/** Per-page teardown returned by the controllers (listeners, WebGL contexts). */
let disposePage = null;

function mount(view) {
  const page = view.dataset.page || "home";
  // Drives chrome that varies by page (checkout collapses the nav).
  document.documentElement.dataset.page = page;
  syncNav(page);

  disposePage = PAGES[page]?.(view) ?? null;
  initReveals(view);
}

function unmount() {
  killReveals();
  disposePage?.();
  disposePage = null;
}

class PageRenderer extends Renderer {
  onEnter() {
    mount(this.content);
  }
  onLeaveCompleted() {
    unmount();
  }
}

/**
 * A transition's `done` must fire exactly once, no matter what happens to the
 * animation — if it's ever dropped (killed tween, throttled background tab),
 * Taxi refuses every navigation from then on with "a transition is currently
 * in progress". The deadline is the animation's length plus headroom.
 */
function failsafe(done, ms) {
  let called = false;
  const finish = () => {
    if (called) return;
    called = true;
    done();
  };
  setTimeout(finish, ms);
  return finish;
}

/** Wine curtain wipe — brand-coloured, and short enough to stay out of the way. */
class CurtainTransition extends Transition {
  onLeave({ from, done }) {
    if (reduced()) return done();
    const finish = failsafe(done, 600);
    gsap
      .timeline({ onComplete: finish })
      .to(".page-curtain", { scaleY: 1, transformOrigin: "bottom", duration: 0.24, ease: "power3.in" })
      .to(from, { opacity: 0, duration: 0.12 }, 0.08);
  }

  onEnter({ to, done }) {
    scrollToTop(true);
    if (reduced()) return done();
    const finish = failsafe(done, 900);
    gsap
      .timeline({ onComplete: finish })
      .set(to, { opacity: 1 })
      .to(".page-curtain", { scaleY: 0, transformOrigin: "top", duration: 0.32, ease: "power3.out" })
      // clearProps is load-bearing: a residual transform on the view — even
      // translate(0,0) — makes it the containing block for position:fixed
      // children, so the shop filter sheet and the PDP size-guide modal would
      // paint inside the page instead of off-screen.
      .fromTo(
        to,
        { y: 12, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.32, ease: "power2.out", clearProps: "transform,opacity" },
        0.06
      );
  }
}

function boot() {
  initTheme();
  initShell();
  initScroll();

  document.body.insertAdjacentHTML("beforeend", `<div class="page-curtain" aria-hidden="true"></div>`);

  const taxi = new Core({
    links: "a[href]:not([target]):not([data-taxi-ignore])",
    renderers: { default: PageRenderer },
    transitions: { default: CurtainTransition },
    // Interruption is OFF deliberately: tested with it on, an interrupted
    // swap can drop the old view without inserting the new one — a blank
    // page. Instead the transition is kept short (~0.6s total) so the locked
    // window is barely noticeable, and the failsafe guarantees it unlocks.
    allowInterruption: false,
    bypassCache: false,
  });

  // Warm the cache on intent — by the time the click lands the HTML is usually here.
  document.addEventListener(
    "pointerenter",
    (e) => {
      const a = e.target.closest?.("a[href]");
      if (!a || a.target || a.hasAttribute("data-taxi-ignore")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      taxi.preload(url.href);
    },
    { capture: true }
  );

  // Taxi refuses clicks while a transition runs (interruption is unsafe — it
  // can drop the view). Instead of losing those clicks, remember the last one
  // and honour it once the transition ends. NAVIGATE_END fires *before* the
  // internal lock releases, so the replay polls briefly — and aborts if a
  // newer click supersedes it or the page already arrived.
  let pendingNav = null;
  let clickSeq = 0;
  document.addEventListener(
    "click",
    (e) => {
      const a = e.target.closest?.("a[href]");
      if (!a || a.target || a.hasAttribute("data-taxi-ignore")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      pendingNav = url.href;
      clickSeq++;
    },
    { capture: true }
  );

  taxi.on("NAVIGATE_END", ({ to }) => {
    // Taxi restores the fetched <title>; mirror it for assistive tech that
    // won't notice a title change without an announcement.
    document.getElementById("route-status").textContent = `${document.title} loaded`;
    scrollToHash();

    const wanted = pendingNav;
    const seq = clickSeq;
    pendingNav = null;
    if (!wanted || wanted === location.href) return;

    const attempt = (tries) => {
      if (clickSeq !== seq || location.href === wanted) return; // superseded or arrived
      taxi.navigateTo(wanted).catch(() => {
        if (tries < 6) setTimeout(() => attempt(tries + 1), 150);
      });
    };
    setTimeout(() => attempt(0), 80);
  });

  scrollToHash(); // direct loads of a #fragment URL
  window.addEventListener("pagehide", unmount, { once: true });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot, { once: true });
} else {
  boot();
}
