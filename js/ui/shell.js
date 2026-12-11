/**
 * Persistent chrome: header, footer, cart drawer, search overlay.
 *
 * Built once on boot and deliberately left *outside* Taxi's swap container, so
 * the header, cart and footer survive every page transition — the cart drawer
 * can stay open while the page beneath it changes.
 */
import { PRODUCTS, formatPrice, getProduct, productPicture, COLOURWAYS, FREE_SHIPPING_THRESHOLD } from "../data.js";
import { describe } from "../custom.js";
import * as cart from "../cart.js";
import { icon, petalMark } from "./icons.js";
import { garmentThumb } from "./garments.js";
import { toggle as toggleTheme } from "../fx/theme.js";
import { scrollToTop } from "../fx/motion.js";

const NAV = [
  ["Shop", "shop.html"],
  ["New In", "shop.html?collection=new"],
  ["Design Your Own", "customise.html"],
  ["About", "about.html"],
  ["Contact", "contact.html"],
];

const logoMarkup = `<a class="logo" href="index.html" aria-label="LAURA — home">
  ${petalMark}<span class="logo-word">LAURA</span>
</a>`;

/* ---------------------------------------------------------------- build */

export function buildShell() {
  document.body.insertAdjacentHTML(
    "afterbegin",
    `<a class="skip-link" href="#main">Skip to content</a>
    <header class="site-header" id="site-header">
      <div class="container header-inner">
        ${logoMarkup}
        <nav class="main-nav" aria-label="Main">
          ${NAV.map(([label, href]) => `<a href="${href}">${label}</a>`).join("")}
        </nav>
        <div class="header-actions">
          <button class="theme-toggle" data-theme-toggle aria-pressed="false" aria-label="Switch to dark theme">
            <span class="theme-socket" aria-hidden="true">
              <span class="theme-knob">
                <span class="theme-ico theme-ico-sun">${icon.sun}</span>
                <span class="theme-ico theme-ico-moon">${icon.moon}</span>
              </span>
            </span>
          </button>
          <button class="icon-btn" id="search-toggle" aria-label="Search">${icon.search}</button>
          <button class="icon-btn cart-btn" id="cart-toggle" aria-label="Open cart">
            ${icon.bag}<span class="cart-count" id="cart-count">0</span>
          </button>
          <button class="icon-btn menu-btn" id="menu-toggle" aria-label="Open menu" aria-expanded="false">${icon.menu}</button>
        </div>
      </div>
    </header>`
  );

  document.body.insertAdjacentHTML(
    "beforeend",
    `<!-- Body-level on purpose: inside the header, its backdrop-filter would
        hijack this panel's fixed positioning and collapse it to a sliver. -->
    <div class="mobile-nav" id="mobile-nav" hidden>
      <nav aria-label="Mobile">${NAV.map(([l, h]) => `<a href="${h}">${l}</a>`).join("")}</nav>
    </div>

    <div class="search-overlay" id="search-overlay" hidden>
      <div class="container search-inner" role="dialog" aria-modal="true" aria-label="Search products">
        <div class="search-row">
          <input type="search" id="search-input" placeholder="Search jerseys, tees, polos…" aria-label="Search products" autocomplete="off">
          <button class="icon-btn" id="search-close" aria-label="Close search">${icon.close}</button>
        </div>
        <ul class="search-results" id="search-results"></ul>
      </div>
    </div>

    <div class="drawer-scrim" id="drawer-scrim" hidden></div>
    <aside class="cart-drawer" id="cart-drawer" role="dialog" aria-modal="true" aria-label="Shopping cart" aria-hidden="true">
      <div class="drawer-head">
        <h2 class="drawer-title">Your Cart <span id="drawer-count"></span></h2>
        <button class="icon-btn" id="cart-close" aria-label="Close cart">${icon.close}</button>
      </div>
      <div class="drawer-body" id="drawer-body"></div>
      <div class="drawer-foot" id="drawer-foot"></div>
    </aside>

    <footer class="site-footer">
      <div class="container footer-grid">
        <div class="footer-col footer-brand">
          ${logoMarkup}
          <p class="footer-tag">Style meets comfort.<br>Cut, printed and packed in Sri Lanka.</p>
        </div>
        <nav class="footer-col" aria-label="Shop links">
          <h3>Shop</h3>
          <a href="shop.html">All pieces</a>
          <a href="shop.html?collection=new">New in</a>
          <a href="shop.html?collection=best">Best sellers</a>
        </nav>
        <nav class="footer-col" aria-label="Company links">
          <h3>Company</h3>
          <a href="about.html">Our story</a>
          <a href="contact.html">Contact</a>
          <a href="policies.html#shipping">Shipping &amp; returns</a>
        </nav>
        <div class="footer-col footer-news">
          <h3>Get first look at Drop 02</h3>
          <form class="footer-news-form" data-newsletter>
            <label class="visually-hidden" for="footer-email">Email address</label>
            <input type="email" id="footer-email" placeholder="you@example.lk" required>
            <button type="submit" class="btn btn-primary btn-compact">Sign up</button>
          </form>
          <p class="footer-fine">One email per drop. No countdowns, no pressure.</p>
        </div>
      </div>
      <div class="container footer-base">
        <p>© 2026 LAURA · Colombo, Sri Lanka</p>
        <nav class="footer-legal" aria-label="Legal">
          <a href="policies.html#terms">Terms &amp; conditions</a>
          <a href="policies.html#privacy">Privacy</a>
          <a href="policies.html#shipping">Shipping &amp; returns</a>
        </nav>
        <div class="footer-social">
          <a href="#" aria-label="LAURA on Instagram">${icon.instagram}</a>
          <a href="#" aria-label="LAURA on TikTok">${icon.tiktok}</a>
          <a href="#" aria-label="LAURA on Facebook">${icon.facebook}</a>
          <a href="#" aria-label="LAURA on WhatsApp">${icon.whatsapp}</a>
        </div>
      </div>
    </footer>

    <button class="scroll-top" id="scroll-top" type="button" aria-label="Back to top" hidden>
      ${icon.arrowUp}
    </button>`
  );
}

/* ------------------------------------------------------------- drawer */

let lastFocused = null;

export function openCart() {
  lastFocused = document.activeElement;
  document.getElementById("drawer-scrim").hidden = false;
  const d = document.getElementById("cart-drawer");
  d.classList.add("is-open");
  d.setAttribute("aria-hidden", "false");
  document.body.classList.add("no-scroll");
  document.getElementById("cart-close").focus();
}

export function closeCart() {
  document.getElementById("drawer-scrim").hidden = true;
  const d = document.getElementById("cart-drawer");
  d.classList.remove("is-open");
  d.setAttribute("aria-hidden", "true");
  document.body.classList.remove("no-scroll");
  lastFocused?.focus?.();
}

function renderDrawer(lines) {
  const body = document.getElementById("drawer-body");
  const foot = document.getElementById("drawer-foot");
  if (!body) return;

  document.getElementById("drawer-count").textContent = `(${cart.count()})`;

  if (lines.length === 0) {
    body.innerHTML = `
      <div class="drawer-empty">
        <div class="care-label">
          <span class="care-hole" aria-hidden="true"></span>
          <p class="care-eyebrow">LAURA</p>
          <p class="care-big">Your cart is empty</p>
        </div>
        <a href="shop.html" class="btn btn-primary">Start shopping</a>
      </div>`;
    foot.innerHTML = "";
    return;
  }

  body.innerHTML = lines
    .map((line, i) => {
      const name = cart.lineName(line);
      const href = cart.lineHref(line);
      // A custom line has no photograph — it shows its own flat with the
      // artwork in place, which is the only true picture of it that exists.
      const thumb = line.custom ? garmentThumb(line.custom) : productPicture(getProduct(line.id), { sizes: "64px" });
      const meta = line.custom
        ? `Size ${line.size} · ${line.custom.colour}<br><span class="cart-line-spec">${describe(line.custom)}</span>`
        : `Size ${line.size} · ${getProduct(line.id).colour}`;

      return `
      <div class="cart-line">
        <a class="cart-thumb${line.custom ? " is-flat" : ""}" href="${href}" tabindex="-1" aria-hidden="true">${thumb}</a>
        <div class="cart-line-info">
          <a class="cart-line-name" href="${href}">${name}</a>
          <p class="cart-line-meta">${meta}</p>
          <div class="cart-line-row">
            <div class="qty-stepper" data-line="${i}">
              <button type="button" aria-label="Decrease quantity of ${name}" data-step="-1">−</button>
              <span aria-live="polite">${line.qty}</span>
              <button type="button" aria-label="Increase quantity of ${name}" data-step="1">+</button>
            </div>
            <span class="cart-line-price">${formatPrice(cart.linePrice(line) * line.qty)}</span>
          </div>
        </div>
        <button class="cart-remove" aria-label="Remove ${name}" data-remove="${i}">${icon.close}</button>
      </div>`;
    })
    .join("");

  const away = FREE_SHIPPING_THRESHOLD - cart.subtotal();
  foot.innerHTML = `
    <div class="drawer-subtotal"><span>Subtotal</span><strong>${formatPrice(cart.subtotal())}</strong></div>
    <p class="drawer-note">${
      away > 0
        ? `${formatPrice(away)} more for free delivery`
        : "Free delivery unlocked · island-wide"
    }</p>
    <a href="checkout.html" class="btn btn-primary btn-block">Checkout</a>
    <button class="link-btn" id="continue-shopping" type="button">Continue shopping</button>`;
}

/* ------------------------------------------------------------- search */

function initSearch() {
  const overlay = document.getElementById("search-overlay");
  const input = document.getElementById("search-input");
  const results = document.getElementById("search-results");

  const open = () => {
    overlay.hidden = false;
    document.body.classList.add("no-scroll");
    input.value = "";
    results.innerHTML = "";
    input.focus();
  };
  const close = () => {
    overlay.hidden = true;
    document.body.classList.remove("no-scroll");
  };

  document.getElementById("search-toggle").addEventListener("click", open);
  document.getElementById("search-close").addEventListener("click", close);
  overlay.addEventListener("click", (e) => e.target === overlay && close());

  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase();
    if (!q) return (results.innerHTML = "");
    const hits = PRODUCTS.filter((p) =>
      [p.name, p.category, p.colour].some((f) => f.toLowerCase().includes(q))
    );
    results.innerHTML = hits.length
      ? hits
          .map(
            (p) => `<li><a href="product.html?id=${p.id}">
              <span class="swatch-dot" style="--sw:${COLOURWAYS[p.colour]}"></span>
              <span>${p.name}</span><span class="search-price">${formatPrice(p.price)}</span></a></li>`
          )
          .join("")
      : `<li class="search-none">Nothing matches “${input.value.trim()}”. Try “jersey”, “polo” or “rose”.</li>`;
  });

  return { close };
}

/* --------------------------------------------------------------- init */

export function initShell() {
  buildShell();

  const search = initSearch();

  cart.subscribe((lines) => {
    renderDrawer(lines);
    const badge = document.getElementById("cart-count");
    const n = cart.count();
    badge.textContent = n;
    badge.classList.toggle("is-empty", n === 0);
    document.getElementById("cart-toggle").setAttribute(
      "aria-label",
      n === 0 ? "Open cart, empty" : `Open cart, ${n} item${n === 1 ? "" : "s"}`
    );
  });

  document.getElementById("cart-toggle").addEventListener("click", openCart);
  document.getElementById("cart-close").addEventListener("click", closeCart);
  document.getElementById("drawer-scrim").addEventListener("click", closeCart);

  document.querySelectorAll("[data-theme-toggle]").forEach((btn) =>
    btn.addEventListener("click", () => toggleTheme())
  );

  // Delegated: the drawer re-renders on every cart change, so binding per
  // node would mean rebinding on every change.
  document.getElementById("cart-drawer").addEventListener("click", (e) => {
    const step = e.target.closest("[data-step]");
    if (step) {
      const i = +step.parentElement.dataset.line;
      cart.setQty(i, cart.getLines()[i].qty + +step.dataset.step);
      return;
    }
    const rm = e.target.closest("[data-remove]");
    if (rm) return cart.setQty(+rm.dataset.remove, 0);
    if (e.target.closest("#continue-shopping")) closeCart();
  });

  const menuBtn = document.getElementById("menu-toggle");
  const mobileNav = document.getElementById("mobile-nav");
  const closeMenu = () => {
    mobileNav.hidden = true;
    menuBtn.setAttribute("aria-expanded", "false");
    document.body.classList.remove("no-scroll");
  };
  menuBtn.addEventListener("click", () => {
    const opening = mobileNav.hidden;
    mobileNav.hidden = !opening;
    menuBtn.setAttribute("aria-expanded", String(opening));
    document.body.classList.toggle("no-scroll", opening);
  });
  mobileNav.addEventListener("click", (e) => e.target.tagName === "A" && closeMenu());

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    search.close();
    closeCart();
    closeMenu();
  });

  // Newsletter lives in the footer (persistent) — bind once.
  document.addEventListener("submit", async (e) => {
    const form = e.target.closest("[data-newsletter]");
    if (!form) return;
    e.preventDefault();
    const email = form.querySelector('input[type="email"]');
    const { toast } = await import("./toast.js");
    toast(`You're on the list — Drop 02 goes to ${email.value} first.`);
    form.reset();
  });

  const header = document.getElementById("site-header");
  const topBtn = document.getElementById("scroll-top");
  const onScroll = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 8);
    // Appears once you're a viewport down — before that it's just clutter.
    topBtn.hidden = window.scrollY < window.innerHeight * 0.8;
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  topBtn.addEventListener("click", () => scrollToTop(false));
}

/**
 * Mark the active nav link. Re-run on every Taxi navigation.
 *
 * Compares the path plus the only query param that changes what's rendered
 * (`collection`) — never the raw query string. Most traffic arrives from
 * Instagram and TikTok with tracking params appended (utm_source, fbclid),
 * and those must not count as a different page. A PDP lives under Shop.
 */
export function syncNav(page) {
  const here = new URL(location.href);
  const hereCollection = here.searchParams.get("collection") ?? "";

  document.querySelectorAll(".main-nav a, .mobile-nav a").forEach((a) => {
    const url = new URL(a.getAttribute("href"), location.origin);
    const isCurrent =
      (url.pathname === here.pathname &&
        (url.searchParams.get("collection") ?? "") === hereCollection) ||
      (page === "product" && url.pathname.endsWith("/shop.html") && !url.search);

    isCurrent ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
  });
}
