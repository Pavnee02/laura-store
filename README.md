# LAURA: t-shirt store

A concept online store for a small Sri Lankan clothing label, built as a portfolio project. Prices are in LKR, the catalogue is static, and checkout is a front-end demo: no real orders or payments.

**[Live demo](https://pavnee02.github.io/laura-store/)**

![LAURA home page](docs/screenshot.jpg)

## Features

- **WebGL liquid hero:** a custom shader over the home page video
- **Design your own:** pick a blank, colour and print size, and preview the print on the garment
- **Cart:** fly-to-cart animation, free-shipping progress, saved in `localStorage`
- **Checkout:** form validation with inline errors
- **Smooth page transitions** between pages, and scroll animations
- **Light and dark theme**, following your system setting by default
- **Respects reduced motion:** animations switch off when the system asks for less motion

## Built with

HTML · CSS · JavaScript (ES modules, no build step) · WebGL · [GSAP](https://gsap.com) · [Lenis](https://lenis.dev) · [Taxi.js](https://taxi.js.org)

## Run it locally

```bash
python3 -m http.server 4173
```

Then open http://localhost:4173.

## Project structure

```
index.html, shop.html, product.html, customise.html, checkout.html, ...
css/styles.css     all styles
js/main.js         page router and transitions
js/data.js         product catalogue and prices
js/custom.js       design-your-own sizes and print rules
js/cart.js         cart state
js/pages/          one script per page
js/fx/             WebGL hero, smooth scroll, fly-to-cart, theme
js/ui/             shared pieces: header, product cards, forms, toasts
assets/            images, video, icons
```
