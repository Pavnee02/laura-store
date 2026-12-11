/**
 * LAURA — made-to-order print configuration.
 *
 * Everything here is expressed in real centimetres. The preview derives its
 * geometry from these numbers rather than the other way round, so what the
 * customer drags onto a garment is the same rectangle the printer works to.
 */

/** Blank garments. Cut to order, so every size is available. */
export const BLANKS = {
  tee: {
    id: "tee",
    name: "Custom Tee",
    base: 3200,
    chestCm: 52,
    lengthCm: 71,
    fabric: "100% combed cotton, 190 gsm. Pre-washed, ringer collar.",
  },
  jersey: {
    id: "jersey",
    name: "Custom Jersey",
    base: 3800,
    chestCm: 56,
    lengthCm: 73,
    fabric: "100% polyester athletic mesh, 145 gsm. Ribbed V-neck, drop shoulder.",
  },
  polo: {
    id: "polo",
    name: "Custom Polo",
    base: 4500,
    chestCm: 54,
    lengthCm: 72,
    fabric: "100% cotton piqué, 260 gsm. Tipped collar, rubber buttons.",
  },
};

/** Garment colours available as blanks — the LAURA palette plus neutrals. */
export const BLANK_COLOURS = {
  Cream: "#fff5e4",
  Blush: "#ffc4c4",
  Rose: "#ee6983",
  Sand: "#c7baa5",
  Cocoa: "#76410e",
  Wine: "#850e35",
  Ink: "#2a0a14",
};

/** Print sizes, in real cm. Named after the paper sizes people already know. */
export const PRINT_SIZES = {
  pocket: { id: "pocket", label: "Pocket", w: 8, h: 8, price: 600 },
  a5: { id: "a5", label: "A5", w: 14.8, h: 21, price: 900 },
  a4: { id: "a4", label: "A4", w: 21, h: 29.7, price: 1400 },
  a3: { id: "a3", label: "A3", w: 29.7, h: 42, price: 1900 },
};

/**
 * Where a print can sit, and which sizes physically fit there.
 * `cx` is offset from the garment's centre line; `top` is measured down from
 * the base of the neckline. Both in cm.
 *
 * Left chest is cx: +13 — on a garment laid flat and viewed from the front,
 * the wearer's left chest sits on the viewer's right.
 */
export const PLACEMENTS = {
  "left-chest": { id: "left-chest", label: "Left chest", allow: ["pocket"], cx: 13, top: 6, view: "front" },
  front: { id: "front", label: "Front centre", allow: ["a5", "a4", "a3"], cx: 0, top: 8, view: "front" },
  back: { id: "back", label: "Full back", allow: ["a4", "a3"], cx: 0, top: 6, view: "back" },
};

/** Below this, DTG print starts to show pixels. */
export const MIN_DPI = 150;
export const GOOD_DPI = 300;

export const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp"];
export const MAX_FILE_BYTES = 12 * 1024 * 1024;

export const unitPrice = ({ garment, printSize }) => BLANKS[garment].base + PRINT_SIZES[printSize].price;

/**
 * Fit artwork inside a print box without distorting it — the same "contain"
 * the preview and the printer both apply. Returns the real printed size.
 */
export function fitToBox(artW, artH, box) {
  const scale = Math.min(box.w / artW, box.h / artH);
  return { w: artW * scale, h: artH * scale };
}

/**
 * Resolution report for a given file at a given print size.
 * DPI is computed from the *fitted* size, not the box, because a square logo
 * in an A4 box prints at 21×21cm — not 21×29.7.
 */
export function resolutionFor(art, printSizeId) {
  const box = PRINT_SIZES[printSizeId];
  const fitted = fitToBox(art.w, art.h, box);
  const dpi = Math.round(art.w / (fitted.w / 2.54));

  // The largest this file can go while still hitting our minimum.
  const maxWCm = (art.w / MIN_DPI) * 2.54;
  const maxHCm = (art.h / MIN_DPI) * 2.54;

  return {
    fitted,
    dpi,
    ok: dpi >= MIN_DPI,
    excellent: dpi >= GOOD_DPI,
    maxWCm,
    maxHCm,
    /** Largest named size this file can hold at >= MIN_DPI, or null. */
    bestSize:
      Object.values(PRINT_SIZES)
        .filter((s) => {
          const f = fitToBox(art.w, art.h, s);
          return Math.round(art.w / (f.w / 2.54)) >= MIN_DPI;
        })
        .sort((a, b) => b.w * b.h - a.w * a.h)[0] ?? null,
  };
}

/** Valid sizes for a placement, as PRINT_SIZES objects. */
export const sizesFor = (placementId) => PLACEMENTS[placementId].allow.map((id) => PRINT_SIZES[id]);

/** Human summary used on cart lines and the order. */
export function describe(custom) {
  const p = PRINT_SIZES[custom.printSize];
  return `${PLACEMENTS[custom.placement].label} · ${p.label} (${p.w}×${p.h}cm)`;
}
