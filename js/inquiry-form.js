// SOURCE FILE: pages load js/inquiry-form.min.js. After editing, run `sh tools/minify.sh`.
//
// Estimate request form (#inquiryForm on index.html and contact.html):
// - inline validation messages under each field,
// - sends the form to includes/inquiry-form.php without leaving the page,
// - shows a confirmation (or error) card below the form instead of alert().
(() => {
  "use strict";

  const PHONE = { label: "(813) 847-7863", href: "tel:+18138477863" };
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const FIELDS = [
    { name: "name", empty: "Please enter your first name." },
    { name: "lastname", empty: "Please enter your last name." },
    { name: "phone", empty: "Please enter your phone number." },
    { name: "email", empty: "Please enter your email address.", invalid: "Please enter a valid email address." },
    { name: "address", empty: "Please enter the property address." },
    { name: "comments", empty: "Please tell us a little about your project." },
  ];

  const ICONS = {
    success:
      '<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path class="inquiry-card__check" d="M14 25l7 7 13-15"/></svg>',
    error:
      '<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path d="M24 14v13"/><circle cx="24" cy="34" r="1.6"/></svg>',
  };

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Small DOM helper: el("p", "class", child, "text", ...)
  function el(tag, className, ...children) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    children.forEach((child) => node.append(child));
    return node;
  }

  function phoneLink() {
    const link = el("a", "inquiry-card__phone");
    link.href = PHONE.href;
    link.innerHTML = '<i class="fa fa-phone" aria-hidden="true"></i>';
    link.append(" " + PHONE.label);
    return link;
  }

  function initInquiryForm(form) {
    const submitButton = form.querySelector('button[type="submit"]');
    const submitLabel = submitButton.textContent.trim();
    const attachments = form.querySelector('input[type="file"]');
    const attachmentsStatus = document.getElementById("attachmentsStatus");

    // Live region right below the form; created here if the page lacks it.
    let status = document.getElementById("inquiryStatus");
    if (!status) {
      status = el("div", "inquiry-status");
      status.id = "inquiryStatus";
      form.insertAdjacentElement("afterend", status);
    }
    status.setAttribute("aria-live", "polite");

    /* ---------- Field validation ---------- */

    function messageFor(field, input) {
      const value = input.value.trim();
      if (!value) return field.empty;
      if (field.invalid && !EMAIL_PATTERN.test(value)) return field.invalid;
      return "";
    }

    function showFieldError(input, message) {
      const id = "inquiry-" + input.name + "-error";
      let note = document.getElementById(id);
      if (!note) {
        note = el("p", "field-error");
        note.id = id;
        input.parentElement.insertAdjacentElement("afterend", note);
      }
      note.textContent = message;
      input.parentElement.classList.add("is-invalid");
      input.setAttribute("aria-invalid", "true");
      input.setAttribute("aria-describedby", id);
    }

    function clearFieldError(input) {
      const note = document.getElementById("inquiry-" + input.name + "-error");
      if (note) note.remove();
      input.parentElement.classList.remove("is-invalid");
      input.removeAttribute("aria-invalid");
      input.removeAttribute("aria-describedby");
    }

    // Validates every field and returns the first invalid input (or null).
    function validate() {
      let firstInvalid = null;
      FIELDS.forEach((field) => {
        const input = form.elements[field.name];
        if (!input) return;
        const message = messageFor(field, input);
        if (message) {
          showFieldError(input, message);
          firstInvalid = firstInvalid || input;
        } else {
          clearFieldError(input);
        }
      });
      return firstInvalid;
    }

    // While the visitor corrects a field, update or remove its message.
    form.addEventListener("input", (event) => {
      const input = event.target;
      if (input.getAttribute("aria-invalid") !== "true") return;
      const field = FIELDS.find((f) => f.name === input.name);
      const message = field ? messageFor(field, input) : "";
      if (message) showFieldError(input, message);
      else clearFieldError(input);
    });

    /* ---------- Attachments label ---------- */

    function updateAttachmentsStatus() {
      if (!attachmentsStatus) return;
      const files = attachments ? Array.from(attachments.files || []) : [];
      attachmentsStatus.classList.toggle("has-files", files.length > 0);
      if (!files.length) attachmentsStatus.textContent = "No files attached";
      else if (files.length === 1) attachmentsStatus.textContent = "Attached: " + files[0].name;
      else attachmentsStatus.textContent = files.length + " files attached";
    }

    if (attachments) attachments.addEventListener("change", updateAttachmentsStatus);

    /* ---------- Result card ---------- */

    function clearStatus() {
      status.textContent = "";
    }

    function showCard(type, title, text, footer) {
      clearStatus();
      // Errors interrupt the screen reader; confirmations wait their turn.
      status.setAttribute("aria-live", type === "error" ? "assertive" : "polite");

      const icon = el("div", "inquiry-card__icon");
      icon.innerHTML = ICONS[type];

      const close = el("button", "inquiry-card__close", "×");
      close.type = "button";
      close.setAttribute("aria-label", "Dismiss message");

      const card = el(
        "div",
        "inquiry-card inquiry-card--" + type,
        icon,
        el("div", "inquiry-card__body", el("p", "inquiry-card__title", title), text, footer),
        close
      );

      close.addEventListener("click", () => {
        clearStatus();
        submitButton.focus();
      });

      status.append(card);

      // Bring the card into view if it landed below the fold.
      window.requestAnimationFrame(() => {
        card.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "nearest" });
      });
    }

    function showSuccess(values) {
      const strong = (text, className) => el("strong", className || "", text);
      showCard(
        "success",
        "Request received",
        el(
          "p",
          "inquiry-card__text",
          "Thank you, ",
          strong(values.name),
          "! We received your project details and will contact you soon at ",
          strong(values.phone, "inquiry-card__nowrap"),
          " or ",
          strong(values.email),
          " to schedule your free estimate."
        ),
        el("p", "inquiry-card__footer", "Need it sooner? Call us at ", phoneLink())
      );
    }

    function showError(serverMessage) {
      const message =
        serverMessage ||
        "Something went wrong while sending your request. Please check your connection and try again.";
      // Some server messages already include the phone number.
      const footer = /847-7863/.test(message)
        ? el("p", "inquiry-card__footer", "Your information is still in the form, so you can try again.")
        : el(
            "p",
            "inquiry-card__footer",
            "Your information is still in the form. Try again or call us at ",
            phoneLink()
          );
      showCard("error", "We couldn't send your request", el("p", "inquiry-card__text", message), footer);
    }

    /* ---------- Submit ---------- */

    function setLoading(isLoading) {
      form.setAttribute("aria-busy", String(isLoading));
      submitButton.disabled = isLoading;
      submitButton.classList.toggle("is-loading", isLoading);
      submitButton.textContent = isLoading ? "Sending…" : submitLabel;
    }

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (form.getAttribute("aria-busy") === "true") return;

      clearStatus();
      const firstInvalid = validate();
      if (firstInvalid) {
        // Center the field: a plain focus() can leave it under the fixed header.
        firstInvalid.focus({ preventScroll: true });
        firstInvalid.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "center" });
        return;
      }

      if (window.location.protocol === "file:") {
        showError("Open this page from a web server (not as a local file) to send the form.");
        return;
      }

      const values = {
        name: form.elements.name.value.trim(),
        phone: form.elements.phone.value.trim(),
        email: form.elements.email.value.trim(),
      };

      setLoading(true);
      try {
        const response = await fetch(form.getAttribute("action") || "includes/inquiry-form.php", {
          method: "POST",
          body: new FormData(form),
          headers: { Accept: "application/json" },
        });
        let data = null;
        try {
          data = await response.json();
        } catch (parseError) {
          data = null; // e.g. a PHP fatal error page
        }

        if (data && data.type === "success") {
          form.reset();
          updateAttachmentsStatus();
          showSuccess(values);
        } else {
          showError(data && data.message);
        }
      } catch (networkError) {
        showError(null);
      } finally {
        setLoading(false);
      }
    });
  }

  function start() {
    const form = document.getElementById("inquiryForm");
    if (form) initInquiryForm(form);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
