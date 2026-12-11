import { validate, liveClear } from "../ui/form.js";

export function initContact(view) {
  const form = view.querySelector("#contact-form");
  liveClear(form);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validate(form)) return;

    // v1 has no backend: hand off to a form service or mailto here.
    form.closest(".contact-grid").innerHTML = `
      <div class="form-success">
        <div class="care-label">
          <span class="care-hole" aria-hidden="true"></span>
          <p class="care-eyebrow">LAURA</p>
          <p class="care-big">Message sent</p>
        </div>
        <p>We reply within one working day — usually much sooner.</p>
        <a href="shop.html" class="btn btn-secondary">Back to the drop</a>
      </div>`;
  });
}
