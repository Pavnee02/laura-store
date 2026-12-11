import {
  BLANKS, BLANK_COLOURS, PRINT_SIZES, PLACEMENTS,
  ACCEPTED_TYPES, MAX_FILE_BYTES, MIN_DPI,
  unitPrice, resolutionFor, sizesFor,
} from "../custom.js";
import { formatPrice, SIZES } from "../data.js";
import { garmentSVG } from "../ui/garments.js";
import * as cart from "../cart.js";
import { flyToCart } from "../fx/fly.js";
import { toast } from "../ui/toast.js";

/** Artwork lives in memory at full resolution; only a thumbnail is persisted. */
const THUMB_PX = 200;

export function initCustomise(view) {
  const state = {
    garment: "tee",
    colour: "Cream",
    placement: "front",
    printSize: "a4",
    size: null,
    qty: 1,
    art: null, // { url, w, h, name, bytes, thumb }
  };

  const $ = (sel) => view.querySelector(sel);
  const teardown = [];

  /* ---------------------------------------------------------- rendering */

  function renderPreview() {
    $("#flat-stage").innerHTML = garmentSVG({
      garment: state.garment,
      colour: BLANK_COLOURS[state.colour],
      placement: state.placement,
      printSize: state.printSize,
      artUrl: state.art?.url ?? null,
      art: state.art ? { w: state.art.w, h: state.art.h } : null,
    });
    $("#view-label").textContent =
      PLACEMENTS[state.placement].view === "back" ? "Back view" : "Front view";
  }

  function renderGarments() {
    $("#garment-options").innerHTML = Object.values(BLANKS)
      .map(
        (b) => `<button type="button" class="chip${b.id === state.garment ? " is-active" : ""}"
          data-garment="${b.id}" aria-pressed="${b.id === state.garment}">
          ${b.name.replace("Custom ", "")}<small>${formatPrice(b.base)}</small></button>`
      )
      .join("");
  }

  function renderColours() {
    $("#colour-name").textContent = state.colour;
    $("#colour-options").innerHTML = Object.entries(BLANK_COLOURS)
      .map(
        ([name, hex]) => `<button type="button" class="swatch-btn${name === state.colour ? " is-active" : ""}"
          data-colour="${name}" aria-pressed="${name === state.colour}" aria-label="${name}" title="${name}">
          <span style="background:${hex}"></span></button>`
      )
      .join("");
  }

  function renderPlacements() {
    $("#placement-options").innerHTML = Object.values(PLACEMENTS)
      .map(
        (p) => `<button type="button" class="chip${p.id === state.placement ? " is-active" : ""}"
          data-placement="${p.id}" aria-pressed="${p.id === state.placement}">${p.label}</button>`
      )
      .join("");
  }

  /* Only sizes that physically fit the chosen placement are offered — an A3
     on a left chest isn't a disabled option, it's not an option. */
  function renderSizes() {
    const allowed = sizesFor(state.placement);
    if (!allowed.some((s) => s.id === state.printSize)) state.printSize = allowed[0].id;

    $("#printsize-options").innerHTML = allowed
      .map((s) => {
        const res = state.art ? resolutionFor(state.art, s.id) : null;
        const warn = res && !res.ok;
        return `<button type="button" class="chip chip-size${s.id === state.printSize ? " is-active" : ""}${warn ? " is-warn" : ""}"
          data-printsize="${s.id}" aria-pressed="${s.id === state.printSize}">
          ${s.label}<small>${s.w}×${s.h} cm · +${formatPrice(s.price)}</small>
          ${warn ? `<span class="chip-flag" title="Below ${MIN_DPI} DPI at this size">low res</span>` : ""}
        </button>`;
      })
      .join("");
  }

  function renderGarmentSizes() {
    $("#size-options").innerHTML = SIZES.map(
      (s) => `<button type="button" data-size="${s}" class="${s === state.size ? "is-active" : ""}"
        aria-pressed="${s === state.size}">${s}</button>`
    ).join("");
  }

  /** The resolution report — the part that stops a bad print being sold. */
  function renderArtInfo() {
    const el = $("#art-report");
    if (!state.art) {
      el.innerHTML = "";
      el.hidden = true;
      return;
    }
    el.hidden = false;

    const r = resolutionFor(state.art, state.printSize);
    const status = r.excellent ? "is-great" : r.ok ? "is-ok" : "is-bad";
    const verdict = r.excellent
      ? "Print-ready — sharp at this size."
      : r.ok
      ? "Good to print at this size."
      : `Too low for ${PRINT_SIZES[state.printSize].label}.`;

    const advice = r.ok
      ? ""
      : r.bestSize
      ? `<p class="art-advice">This file holds ${MIN_DPI} DPI up to
           ${r.maxWCm.toFixed(1)} × ${r.maxHCm.toFixed(1)} cm, so
           <strong>${r.bestSize.label}</strong> is the largest size we'd print it at.
           <button type="button" class="link-inline" data-use-best="${r.bestSize.id}">Use ${r.bestSize.label}</button>
           — or send a bigger file.</p>`
      : `<p class="art-advice">Even at our smallest size this file would print soft.
           Try an export at least ${Math.ceil((PRINT_SIZES.pocket.w / 2.54) * MIN_DPI)} px wide.</p>`;

    // We won't block the sale — but we won't let it happen silently either.
    const ack = r.ok
      ? ""
      : `<label class="ack"><input type="checkbox" id="lowres-ack">
           <span>Print it anyway at ${r.dpi} DPI. I've seen how it will look.</span></label>`;

    el.innerHTML = `
      <div class="art-report ${status}">
        <div class="art-thumb"><img src="${state.art.thumb}" alt=""></div>
        <div class="art-facts">
          <p class="art-name" title="${state.art.name}">${state.art.name}</p>
          <p class="art-dims">${state.art.w} × ${state.art.h} px · ${(state.art.bytes / 1024 / 1024).toFixed(1)} MB</p>
          <p class="art-dpi"><strong>${r.dpi} DPI</strong> — prints at ${r.fitted.w.toFixed(1)} × ${r.fitted.h.toFixed(1)} cm</p>
          <p class="art-verdict">${verdict}</p>
        </div>
        <button type="button" class="icon-btn art-remove" id="art-remove" aria-label="Remove artwork">✕</button>
      </div>
      ${advice}
      ${ack}`;
  }

  function renderPrice() {
    const unit = unitPrice(state);
    $("#custom-price").innerHTML = `
      <span class="custom-total">${formatPrice(unit * state.qty)}</span>
      <span class="custom-breakdown">${BLANKS[state.garment].name} ${formatPrice(BLANKS[state.garment].base)}
        + ${PRINT_SIZES[state.printSize].label} print ${formatPrice(PRINT_SIZES[state.printSize].price)}${
      state.qty > 1 ? ` × ${state.qty}` : ""
    }</span>`;
    $("#custom-fabric").textContent = BLANKS[state.garment].fabric;
  }

  function renderAll() {
    renderGarments();
    renderColours();
    renderPlacements();
    renderSizes();
    renderArtInfo();
    renderPreview();
    renderPrice();
  }

  /* ------------------------------------------------------------ artwork */

  function makeThumb(img) {
    const scale = Math.min(THUMB_PX / img.naturalWidth, THUMB_PX / img.naturalHeight, 1);
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * scale));
    c.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.72);
  }

  async function acceptFile(file) {
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type)) {
      toast("Upload a PNG, JPG or WebP. For vector files, email hello@laura.lk.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      toast(`That file is ${(file.size / 1024 / 1024).toFixed(1)} MB — the limit is 12 MB.`);
      return;
    }

    const url = URL.createObjectURL(file);
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
    } catch {
      URL.revokeObjectURL(url);
      toast("That file didn't open as an image. Try re-exporting it.");
      return;
    }

    if (state.art) URL.revokeObjectURL(state.art.url); // don't leak the old one
    state.art = {
      url,
      w: img.naturalWidth,
      h: img.naturalHeight,
      name: file.name,
      bytes: file.size,
      thumb: makeThumb(img),
    };
    $("#dropzone").classList.add("has-art");
    renderSizes();
    renderArtInfo();
    renderPreview();
  }

  function clearArt() {
    if (state.art) URL.revokeObjectURL(state.art.url);
    state.art = null;
    $("#dropzone").classList.remove("has-art");
    $("#art-file").value = "";
    renderSizes();
    renderArtInfo();
    renderPreview();
  }

  /* ------------------------------------------------------------- events */

  $("#art-file").addEventListener("change", (e) => acceptFile(e.target.files[0]));

  const dz = $("#dropzone");
  const stop = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };
  ["dragenter", "dragover"].forEach((ev) =>
    dz.addEventListener(ev, (e) => {
      stop(e);
      dz.classList.add("is-over");
    })
  );
  ["dragleave", "drop"].forEach((ev) =>
    dz.addEventListener(ev, (e) => {
      stop(e);
      dz.classList.remove("is-over");
    })
  );
  dz.addEventListener("drop", (e) => acceptFile(e.dataTransfer.files[0]));

  // Delegated: these controls are re-rendered on every change.
  view.addEventListener("click", (e) => {
    const pick = (attr, key, after) => {
      const btn = e.target.closest(`[data-${attr}]`);
      if (!btn) return false;
      state[key] = btn.dataset[attr];
      after();
      return true;
    };

    if (pick("garment", "garment", renderAll)) return;
    if (pick("colour", "colour", () => (renderColours(), renderPreview()))) return;
    if (pick("placement", "placement", () => (renderPlacements(), renderSizes(), renderArtInfo(), renderPreview(), renderPrice()))) return;
    if (pick("printsize", "printSize", () => (renderSizes(), renderArtInfo(), renderPreview(), renderPrice()))) return;

    const best = e.target.closest("[data-use-best]");
    if (best) {
      state.printSize = best.dataset.useBest;
      renderSizes();
      renderArtInfo();
      renderPreview();
      renderPrice();
      return;
    }

    const sizeBtn = e.target.closest("#size-options [data-size]");
    if (sizeBtn) {
      state.size = sizeBtn.dataset.size;
      renderGarmentSizes();
      view.querySelector("#custom-error")?.remove();
      return;
    }

    if (e.target.closest("#art-remove")) clearArt();
  });

  $("#qty-dec").addEventListener("click", () => {
    state.qty = Math.max(1, state.qty - 1);
    $("#qty-val").textContent = state.qty;
    renderPrice();
  });
  $("#qty-inc").addEventListener("click", () => {
    state.qty = Math.min(20, state.qty + 1);
    $("#qty-val").textContent = state.qty;
    renderPrice();
  });

  /* -------------------------------------------------------- add to cart */

  const fail = (msg, focusSel) => {
    view.querySelector("#custom-error")?.remove();
    $("#add-custom").insertAdjacentHTML("beforebegin", `<p class="field-error" id="custom-error">${msg}</p>`);
    view.querySelector(focusSel)?.focus();
  };

  $("#add-custom").addEventListener("click", () => {
    if (!state.art) return fail("Upload your design first.", "#art-file");
    if (!state.size) return fail("Choose a garment size.", "#size-options button");

    const res = resolutionFor(state.art, state.printSize);
    if (!res.ok && !$("#lowres-ack")?.checked) {
      return fail(
        `This design is ${res.dpi} DPI at ${PRINT_SIZES[state.printSize].label} — below our ${MIN_DPI} DPI minimum. Pick a smaller print size, or tick the box to order it anyway.`,
        "#lowres-ack"
      );
    }

    view.querySelector("#custom-error")?.remove();
    cart.addCustom(
      {
        garment: state.garment,
        colour: state.colour,
        colourHex: BLANK_COLOURS[state.colour],
        placement: state.placement,
        printSize: state.printSize,
        artName: state.art.name,
        dpi: res.dpi,
        thumb: state.art.thumb,
      },
      state.size,
      state.qty
    );
    flyToCart($("#flat-stage"));
    toast(`${BLANKS[state.garment].name} · ${PRINT_SIZES[state.printSize].label} print added`);
  });

  /* Acknowledgement only appears when it's actually needed. */
  view.addEventListener("change", (e) => {
    if (e.target.id === "lowres-ack") view.querySelector("#custom-error")?.remove();
  });

  renderAll();
  renderGarmentSizes();

  teardown.push(() => state.art && URL.revokeObjectURL(state.art.url));
  return () => teardown.forEach((fn) => fn());
}
