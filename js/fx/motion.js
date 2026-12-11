/**
 * Smooth scrolling (Lenis) + scroll-triggered reveals (GSAP ScrollTrigger).
 *
 * Lenis drives ScrollTrigger from GSAP's ticker so the two share one rAF loop
 * instead of fighting over scroll position.
 */
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

let lenis = null;

export function initScroll() {
  if (reduced()) return null; // native scrolling; no hijack

  lenis = new Lenis({
    duration: 1.05,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    // Never hijack touch — it breaks the mobile feel this brief is built for.
    smoothTouch: false,
  });

  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  return lenis;
}

export const getLenis = () => lenis;

export function scrollToTop(immediate = true) {
  if (lenis) lenis.scrollTo(0, { immediate });
  else window.scrollTo(0, 0);
}

/**
 * Reveal every [data-reveal] inside `root`. Elements sharing a
 * [data-reveal-group] stagger together.
 * Safe to call on each page enter — old triggers are cleaned up by the caller.
 */
export function initReveals(root = document) {
  if (reduced()) {
    root.querySelectorAll("[data-reveal]").forEach((el) => el.classList.add("is-revealed"));
    return;
  }

  const groups = new Map();
  root.querySelectorAll("[data-reveal]").forEach((el) => {
    const key = el.dataset.revealGroup || el;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(el);
  });

  groups.forEach((els) => {
    gsap.fromTo(
      els,
      { y: 26, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.7,
        ease: "power2.out",
        stagger: els.length > 1 ? 0.07 : 0,
        scrollTrigger: { trigger: els[0], start: "top 88%", once: true },
        onComplete: () => els.forEach((el) => el.classList.add("is-revealed")),
      }
    );
  });
}

/** Tear down triggers before a page swap so they don't leak across views. */
export function killReveals() {
  ScrollTrigger.getAll().forEach((t) => t.kill());
}

export { ScrollTrigger };
