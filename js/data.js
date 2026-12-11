/**
 * LAURA — catalogue data.
 * Static source of truth for v1; no backend. Swap for an API later by
 * keeping the same shape and making getProduct/getAll async.
 */

/* Colourway swatches. Each product ships in exactly one colourway because
   every card shows a real photograph of that garment — offering swatches we
   have no photography for would be a lie the UI can't back up. */
export const COLOURWAYS = {
  Rose: "#ee6983",
  Blush: "#ffc4c4",
  White: "#f4f1ec",
  Forest: "#1f3d2b",
  Sand: "#c7baa5",
};

export const CURRENCY = "Rs";

/** Sri Lankan rupee formatting: `Rs 5,900/=` */
export function formatPrice(value) {
  return `${CURRENCY} ${value.toLocaleString("en-LK")}/=`;
}

export const FREE_SHIPPING_THRESHOLD = 10000;
export const SHIPPING_FLAT = 450;

export const PRODUCTS = [
  {
    id: "rose-19",
    name: "Rose 19 Mesh Jersey",
    price: 5900,
    category: "Jersey",
    colour: "Rose",
    collections: ["new", "featured", "best"],
    badge: "New",
    img: "rose-19",
    alt: "Rose pink mesh football jersey with a white number 19, laid flat on slate",
    sizes: { XS: true, S: true, M: true, L: true, XL: true, XXL: false },
    drop: { no: 1, made: 120, left: 44 },
    blurb:
      "A cropped mesh jersey in soft rose, cut boxy through the body with a drop shoulder. Breathable enough for Colombo humidity, heavy enough to hold its shape.",
    fabric:
      "100% polyester athletic mesh, 145 gsm. Twill-stitched numbers, ribbed V-neck. Machine wash cold, hang dry in shade.",
  },
  {
    id: "varsity-23",
    name: "Varsity 23 Jersey",
    price: 6500,
    oldPrice: 7900,
    category: "Jersey",
    colour: "Rose",
    collections: ["featured", "best"],
    badge: "Sale",
    img: "varsity-23",
    alt: "Pink and white varsity football jersey with number 23 and script lettering",
    sizes: { XS: true, S: true, M: true, L: true, XL: true, XXL: true },
    drop: { no: 1, made: 150, left: 18 },
    blurb:
      "The full varsity cut — contrast side panels, star-taped sleeves, chain-stitch script across the chest. Oversized on purpose.",
    fabric:
      "92% polyester / 8% elastane interlock, 180 gsm. Appliqué numbering. Machine wash cold, hang dry in shade.",
  },
  {
    id: "court-white",
    name: "Court Whites Jersey",
    price: 7200,
    category: "Jersey",
    colour: "White",
    collections: ["new", "featured"],
    badge: "New",
    img: "court-white",
    alt: "White collared jersey with black and bronze panelling and embroidered crest",
    sizes: { XS: false, S: true, M: true, L: true, XL: true, XXL: true },
    drop: { no: 1, made: 100, left: 63 },
    blurb:
      "Open-collar jersey in optic white with bronze shoulder panels and an embroidered crest. The dressiest thing you can wear to a match.",
    fabric:
      "100% recycled polyester piqué, 200 gsm. Embroidered crest, tipped collar. Machine wash cold, hang dry in shade.",
  },
  {
    id: "racer-23",
    name: "Racer 23 Tee",
    price: 4800,
    category: "Tee",
    colour: "White",
    collections: ["new", "best"],
    badge: null,
    img: "racer-23",
    alt: "White oversized tee with pink number 23, star graphics and striped sleeves",
    sizes: { XS: true, S: true, M: true, L: true, XL: true, XXL: true },
    drop: { no: 1, made: 200, left: 137 },
    blurb:
      "Our softest everyday tee, dropped-shoulder and washed twice before it reaches you. Rose racing graphics, ringer collar.",
    fabric:
      "100% combed cotton, 190 gsm. Water-based print, ribbed ringer collar. Machine wash cold, tumble low.",
  },
  {
    id: "field-green",
    name: "Field Green Polo",
    price: 8900,
    category: "Polo",
    colour: "Forest",
    collections: ["featured", "best"],
    badge: "Limited",
    img: "field-green",
    alt: "Deep forest green rugby polo with a white collar and chest crest, worn by a model",
    sizes: { XS: true, S: true, M: true, L: true, XL: false, XXL: false },
    drop: { no: 1, made: 80, left: 9 },
    blurb:
      "Heavyweight rugby polo in deep field green with a crisp white collar. Eighty made, and we won't cut it again.",
    fabric:
      "100% cotton piqué, 260 gsm. Twill-taped shoulders, rubber buttons. Machine wash cold, hang dry in shade.",
  },
];

export const CATEGORIES = ["Jersey", "Tee", "Polo"];
export const SIZES = ["XS", "S", "M", "L", "XL", "XXL"];

export function getProduct(id) {
  return PRODUCTS.find((p) => p.id === id);
}

/**
 * Responsive <picture> for a product. WebP first, JPEG fallback.
 * `sizes` should describe the rendered width so the browser can pick.
 */
export function productPicture(product, { sizes = "(max-width: 768px) 50vw, 300px", eager = false, className = "" } = {}) {
  const { img, alt } = product;
  return `<picture>
    <source type="image/webp" sizes="${sizes}"
      srcset="assets/img/${img}-sm.webp 480w, assets/img/${img}-lg.webp 900w">
    <img src="assets/img/${img}-lg.jpg" alt="${alt}"
      sizes="${sizes}" srcset="assets/img/${img}-sm.jpg 480w, assets/img/${img}-lg.jpg 900w"
      width="900" height="1125" class="${className}"
      loading="${eager ? "eager" : "lazy"}" decoding="async"
      ${eager ? 'fetchpriority="high"' : ""}>
  </picture>`;
}
