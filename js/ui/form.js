/**
 * Field validation shared by the contact and checkout forms.
 * Errors name what to do, in the interface's voice — never an apology.
 */

const MESSAGES = {
  valueMissing: "This field is required.",
  typeMismatch: "Enter a valid email address.",
  patternMismatch: "Check the format and try again.",
  tooShort: "That looks too short.",
};

function messageFor(input) {
  for (const key of Object.keys(MESSAGES)) {
    if (input.validity[key]) return input.customError || MESSAGES[key];
  }
  return "Check this field.";
}

function setError(input, message) {
  const field = input.closest(".form-field");
  field.querySelector(".field-error")?.remove();
  field.classList.add("has-error");
  input.setAttribute("aria-invalid", "true");

  const id = `${input.id}-error`;
  input.setAttribute("aria-describedby", id);
  field.insertAdjacentHTML("beforeend", `<p class="field-error" id="${id}">${message}</p>`);
}

function clearError(input) {
  const field = input.closest(".form-field");
  field.querySelector(".field-error")?.remove();
  field.classList.remove("has-error");
  input.removeAttribute("aria-invalid");
  input.removeAttribute("aria-describedby");
}

/**
 * @returns {boolean} whether every required control passed
 */
export function validate(form) {
  const controls = [...form.querySelectorAll("input[required], textarea[required], select[required]")];
  let firstBad = null;

  for (const input of controls) {
    if (input.checkValidity()) {
      clearError(input);
    } else {
      setError(input, messageFor(input));
      firstBad ??= input;
    }
  }

  firstBad?.focus();
  return !firstBad;
}

/** Clear a field's error as soon as it becomes valid — don't nag while typing. */
export function liveClear(form) {
  form.addEventListener("input", (e) => {
    const el = e.target;
    if (el.matches("input, textarea, select") && el.checkValidity()) clearError(el);
  });
}
