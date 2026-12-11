/**
 * Technical garment flats, drawn to scale from real measurements.
 *
 * These are deliberately drawings, not photographs. We have no blank
 * photography, and faking one would misrepresent a garment nobody has printed
 * yet — a spec drawing is what a print job actually gets approved from.
 *
 * Every coordinate derives from the blank's chest/length in cm, so the print
 * rectangle on screen is the same rectangle in the real print file.
 */
import { BLANKS, PRINT_SIZES, PLACEMENTS, fitToBox } from "../custom.js";

const UPC = 6; // SVG units per real centimetre
const PAD_X = 14; // cm of clearance each side — the sleeves reach past the body
const PAD_TOP = 5;
const PAD_BOTTOM = 6;

/* Sleeve geometry, in cm, measured the way a pattern is:
   shoulder seam sits inboard of the chest; the sleeve then reaches out past it. */
const SLEEVE = {
  shoulderInset: 3, // each side: shoulder-to-shoulder is 6cm narrower than chest
  reach: 15, // horizontal distance from shoulder point to sleeve end
  capDrop: 11, // sleeve outer top, below the shoulder line
  cuffDrop: 20, // sleeve outer hem
  cuffRise: 3, // cuff is angled: its inner edge sits this much inboard
  armpitDrop: 22,
};

/** Neck depth in cm — where a print's "top" is measured from. */
const NECK = {
  tee: { halfW: 9, drop: 3, base: 4.5 },
  jersey: { halfW: 9.5, drop: 9, base: 10 },
  polo: { halfW: 8.5, drop: 3, base: 9.5 },
};

export function geometry(blankId) {
  const blank = BLANKS[blankId];
  const { chestCm, lengthCm } = blank;

  const vbW = (chestCm + PAD_X * 2) * UPC;
  const vbH = (lengthCm + PAD_TOP + PAD_BOTTOM) * UPC;
  const cx = vbW / 2;
  const bodyX0 = PAD_X * UPC;
  const bodyX1 = (PAD_X + chestCm) * UPC;
  const shoulderY = PAD_TOP * UPC;
  const hemY = (PAD_TOP + lengthCm) * UPC;
  const neckBaseY = shoulderY + NECK[blankId].base * UPC;

  return { blank, UPC, vbW, vbH, cx, bodyX0, bodyX1, shoulderY, hemY, neckBaseY };
}

/** The print rectangle, in SVG units, for a placement + size. */
export function printBox(blankId, placementId, printSizeId) {
  const g = geometry(blankId);
  const pl = PLACEMENTS[placementId];
  const size = PRINT_SIZES[printSizeId];
  const w = size.w * UPC;
  const h = size.h * UPC;
  return {
    x: g.cx + pl.cx * UPC - w / 2,
    y: g.neckBaseY + pl.top * UPC,
    w,
    h,
  };
}

function bodyPath(g) {
  const { cx, bodyX0, bodyX1, shoulderY, hemY, blank } = g;
  const nk = NECK[blank.id];
  const neckHalf = nk.halfW * UPC;

  // Shoulder points sit inboard of the chest; sleeves reach out past both.
  const shoulderHalf = (blank.chestCm / 2 - SLEEVE.shoulderInset) * UPC;
  const sleeveHalf = shoulderHalf + SLEEVE.reach * UPC;
  const shY = shoulderY + 1 * UPC;
  const capY = shoulderY + SLEEVE.capDrop * UPC;
  const cuffY = shoulderY + SLEEVE.cuffDrop * UPC;
  const cuffIn = SLEEVE.cuffRise * UPC;
  const armpitY = shoulderY + SLEEVE.armpitDrop * UPC;
  const r = 2 * UPC; // hem corner radius

  const shoulderX = (dir) => cx + dir * shoulderHalf;
  const endX = (dir) => cx + dir * sleeveHalf;
  const capQ = (dir) => `${shoulderX(dir) + dir * SLEEVE.reach * 0.55 * UPC} ${shoulderY + 2 * UPC}`;

  // Traced clockwise from the left of the neck: down the left sleeve, round
  // the hem, back up the right sleeve, then the neck scoop closes it.
  return [
    `M ${cx - neckHalf} ${shoulderY}`,
    `L ${shoulderX(-1)} ${shY}`,
    `Q ${capQ(-1)}, ${endX(-1)} ${capY}`,
    `L ${endX(-1) + cuffIn} ${cuffY}`,
    `L ${bodyX0} ${armpitY}`,
    `L ${bodyX0} ${hemY - r}`,
    `Q ${bodyX0} ${hemY}, ${bodyX0 + r} ${hemY}`,
    `L ${bodyX1 - r} ${hemY}`,
    `Q ${bodyX1} ${hemY}, ${bodyX1} ${hemY - r}`,
    `L ${bodyX1} ${armpitY}`,
    `L ${endX(1) - cuffIn} ${cuffY}`,
    `L ${endX(1)} ${capY}`,
    `Q ${capQ(1)}, ${shoulderX(1)} ${shY}`,
    `L ${cx + neckHalf} ${shoulderY}`,
    "Z",
  ].join(" ");
}

/** Collar / neckline detail, drawn on top of the body. */
function neckDetail(g, view) {
  const { cx, shoulderY, blank } = g;
  const nk = NECK[blank.id];
  const half = nk.halfW * UPC;
  const drop = nk.drop * UPC;
  const ink = "var(--flat-line)";

  if (blank.id === "jersey") {
    // V-neck: a shallow V on the front, a plain curve on the back.
    return view === "back"
      ? `<path d="M ${cx - half} ${shoulderY} Q ${cx} ${shoulderY + 3 * UPC}, ${cx + half} ${shoulderY}" fill="none" stroke="${ink}" stroke-width="2"/>`
      : `<path d="M ${cx - half} ${shoulderY} L ${cx} ${shoulderY + drop} L ${cx + half} ${shoulderY}" fill="none" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>
         <path d="M ${cx - half + 5} ${shoulderY} L ${cx} ${shoulderY + drop - 7} L ${cx + half - 5} ${shoulderY}" fill="none" stroke="${ink}" stroke-width="1.2" opacity="0.5" stroke-linejoin="round"/>`;
  }

  if (blank.id === "polo") {
    if (view === "back") {
      return `<path d="M ${cx - half} ${shoulderY} Q ${cx} ${shoulderY + 3 * UPC}, ${cx + half} ${shoulderY}" fill="none" stroke="${ink}" stroke-width="2"/>
              <path d="M ${cx - half - 6} ${shoulderY + 2} Q ${cx} ${shoulderY + 5 * UPC}, ${cx + half + 6} ${shoulderY + 2}" fill="none" stroke="${ink}" stroke-width="2"/>`;
    }
    // Collar flaps + placket with two buttons.
    const cy = shoulderY + 4.5 * UPC;
    return `
      <path d="M ${cx - half - 8} ${shoulderY} L ${cx - 10} ${cy + 10} L ${cx - half + 4} ${cy - 4} Z" fill="var(--flat-collar)" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M ${cx + half + 8} ${shoulderY} L ${cx + 10} ${cy + 10} L ${cx + half - 4} ${cy - 4} Z" fill="var(--flat-collar)" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M ${cx - 9} ${cy + 8} L ${cx - 9} ${cy + 9 * UPC} M ${cx + 9} ${cy + 8} L ${cx + 9} ${cy + 9 * UPC}" stroke="${ink}" stroke-width="1.4"/>
      <circle cx="${cx}" cy="${cy + 3 * UPC}" r="3" fill="none" stroke="${ink}" stroke-width="1.4"/>
      <circle cx="${cx}" cy="${cy + 6.5 * UPC}" r="3" fill="none" stroke="${ink}" stroke-width="1.4"/>`;
  }

  // Tee: ribbed crew.
  const d =
    view === "back"
      ? `M ${cx - half} ${shoulderY} Q ${cx} ${shoulderY + 2 * UPC}, ${cx + half} ${shoulderY}`
      : `M ${cx - half} ${shoulderY} Q ${cx} ${shoulderY + drop + 8}, ${cx + half} ${shoulderY}`;
  return `<path d="${d}" fill="none" stroke="${ink}" stroke-width="2.5"/>
          <path d="${d}" fill="none" stroke="${ink}" stroke-width="1" opacity="0.45" transform="translate(0 7)"/>`;
}

/**
 * Empty-state text, sized to the print box. A pocket print is 8cm across —
 * too narrow for a caption, so below that the dashed box speaks for itself.
 */
function placeholderLabel(box) {
  if (box.w < 60) return "";
  const size = Math.min(12, box.w / 13);
  return `<text x="${box.x + box.w / 2}" y="${box.y + box.h / 2}" text-anchor="middle" dominant-baseline="middle"
    fill="var(--flat-guide)" font-size="${size.toFixed(1)}" font-family="Inter, sans-serif"
    letter-spacing="${(size * 0.09).toFixed(2)}" opacity="0.75">YOUR DESIGN HERE</text>`;
}

/**
 * Render a garment flat.
 * @param {object} o
 * @param {string} o.garment  blank id
 * @param {string} o.colour   hex fill
 * @param {string} [o.placement]
 * @param {string} [o.printSize]
 * @param {string} [o.artUrl] object URL of the customer's artwork
 * @param {{w:number,h:number}} [o.art] natural pixel size, for the fitted outline
 * @param {boolean} [o.guides] draw the print-area guide
 */
export function garmentSVG({ garment, colour, placement = "front", printSize = "a4", artUrl = null, art = null, guides = true }) {
  const g = geometry(garment);
  const view = PLACEMENTS[placement].view;
  const box = printBox(garment, placement, printSize);
  const uid = `g${garment}${view}`;

  // The artwork is contained inside the box; the guide traces where it will
  // actually land, which is usually smaller than the box itself.
  let fittedRect = box;
  if (art) {
    const f = fitToBox(art.w, art.h, { w: box.w, h: box.h });
    fittedRect = { x: box.x + (box.w - f.w) / 2, y: box.y + (box.h - f.h) / 2, w: f.w, h: f.h };
  }

  return `<svg class="flat" viewBox="0 0 ${g.vbW} ${g.vbH}" xmlns="http://www.w3.org/2000/svg"
      role="img" aria-label="${BLANKS[garment].name}, ${view} view, with your artwork placed at ${PLACEMENTS[placement].label}">
    <defs>
      <clipPath id="${uid}-body"><path d="${bodyPath(g)}"/></clipPath>
    </defs>

    <path d="${bodyPath(g)}" fill="${colour}" stroke="var(--flat-line)" stroke-width="2"/>

    <g clip-path="url(#${uid}-body)" opacity="0.5">
      <path d="M ${g.bodyX0} ${g.hemY - 3 * UPC} L ${g.bodyX1} ${g.hemY - 3 * UPC}" stroke="var(--flat-line)" stroke-width="1.2"/>
    </g>

    ${neckDetail(g, view)}

    ${
      guides
        ? `<rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}"
             fill="none" stroke="var(--flat-guide)" stroke-width="1.5" stroke-dasharray="6 5" rx="2"/>`
        : ""
    }

    ${
      artUrl
        ? `<image href="${artUrl}" x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}"
             preserveAspectRatio="xMidYMid meet"/>
           <rect x="${fittedRect.x}" y="${fittedRect.y}" width="${fittedRect.w}" height="${fittedRect.h}"
             fill="none" stroke="var(--flat-guide)" stroke-width="1" opacity="0.6"/>`
        : placeholderLabel(box)
    }
  </svg>`;
}

/** Small non-interactive flat for cart lines and the order summary. */
export function garmentThumb(custom) {
  return garmentSVG({
    garment: custom.garment,
    colour: custom.colourHex,
    placement: custom.placement,
    printSize: custom.printSize,
    artUrl: custom.thumb,
    guides: false,
  });
}
