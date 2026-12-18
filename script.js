/* ==========================================================
   SETTINGS: fill these in before the site goes live
   ========================================================== */
// Free form backend: make a form at https://formspree.io, then paste its URL here,
// e.g. "https://formspree.io/f/abcdwxyz". Left empty, the form opens an email instead.
const FORM_ENDPOINT = "";
// The club's email address (used by the Contact card and the email fallback above).
const CLUB_EMAIL = "helpinghands@example.com";

/* ---------- Nav ---------- */
const nav = document.getElementById("nav");
const navToggle = document.getElementById("navToggle");
const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 40);
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

navToggle.addEventListener("click", () => {
  const open = nav.classList.toggle("is-open");
  navToggle.setAttribute("aria-expanded", open);
  document.body.style.overflow = open ? "hidden" : "";
});
document.querySelectorAll("#navLinks a").forEach((a) =>
  a.addEventListener("click", () => {
    nav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  })
);

/* ---------- Hero parallax ---------- */
const heroBg = document.querySelector(".hero__bg");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (heroBg && !reduceMotion) {
  window.addEventListener("scroll", () => {
    const y = window.scrollY;
    if (y < window.innerHeight) heroBg.style.transform = `translateY(${y * 0.3}px) scale(1.05)`;
  }, { passive: true });
}

/* ---------- Photo strip: duplicate items for a seamless loop ---------- */
const track = document.getElementById("stripTrack");
if (track && !reduceMotion) {
  [...track.children].forEach((item) => {
    const clone = item.cloneNode(true);
    clone.setAttribute("aria-hidden", "true");
    track.appendChild(clone);
  });
}

/* ---------- Lightbox ---------- */
const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightboxImg");
const closeLightbox = () => { lightbox.hidden = true; document.body.style.overflow = ""; };
document.querySelectorAll(".strip__item img, .event__img img, .event__thumbs img").forEach((img) => {
  img.style.cursor = "zoom-in";
  img.addEventListener("click", () => {
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
  });
});
lightbox.addEventListener("click", (e) => { if (e.target !== lightboxImg) closeLightbox(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !lightbox.hidden) closeLightbox(); });

/* ---------- Past events gallery ---------- */
const eventsTrack = document.getElementById("eventsTrack");
if (eventsTrack) {
  const slides = [...eventsTrack.children];
  const prev = document.getElementById("eventsPrev");
  const next = document.getElementById("eventsNext");
  const dotsBox = document.getElementById("eventsDots");
  let current = 0;

  const dots = slides.map((slide, i) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "events__dot";
    dot.setAttribute("aria-label", `Show ${slide.querySelector("h3").textContent}`);
    dot.addEventListener("click", () => goTo(i));
    dotsBox.appendChild(dot);
    return dot;
  });

  const update = (i) => {
    current = i;
    slides.forEach((slide, n) => { slide.inert = n !== i; });
    dots.forEach((dot, n) => dot.setAttribute("aria-current", n === i));
    prev.setAttribute("aria-disabled", i === 0);
    next.setAttribute("aria-disabled", i === slides.length - 1);
  };
  const goTo = (i, smooth = !reduceMotion) => {
    i = Math.max(0, Math.min(slides.length - 1, i));
    update(i);
    eventsTrack.scrollTo({ left: slides[i].offsetLeft, behavior: smooth ? "smooth" : "instant" });
  };

  prev.addEventListener("click", () => goTo(current - 1));
  next.addEventListener("click", () => goTo(current + 1));
  document.getElementById("events").addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); goTo(current - 1); }
    if (e.key === "ArrowRight") { e.preventDefault(); goTo(current + 1); }
  });

  // after a swipe settles, match the dots and arrows to the event on screen
  let settle;
  eventsTrack.addEventListener("scroll", () => {
    clearTimeout(settle);
    settle = setTimeout(() => {
      const step = slides.length > 1 ? slides[1].offsetLeft - slides[0].offsetLeft : 1;
      update(Math.round(eventsTrack.scrollLeft / step));
    }, 120);
  }, { passive: true });
  window.addEventListener("resize", () => goTo(current, false));
  update(0);
}

/* ---------- Scroll reveal ---------- */
const io = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("is-visible");
      io.unobserve(entry.target);
    }
  });
}, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
document.querySelectorAll(".reveal").forEach((el, i) => {
  el.style.transitionDelay = `${(i % 3) * 90}ms`;
  io.observe(el);
});

/* ---------- Volunteer form ---------- */
const form = document.getElementById("volunteerForm");
const typeInput = document.getElementById("signupType");
const status = document.getElementById("formStatus");
const messageLabel = document.getElementById("messageLabel");

document.querySelectorAll(".form__tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    const type = tab.dataset.type;
    typeInput.value = type;
    document.querySelectorAll(".form__tab").forEach((t) => {
      const active = t === tab;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", active);
    });
    document.querySelectorAll(".form__group").forEach((g) => { g.hidden = g.dataset.for !== type; });
    messageLabel.textContent = type === "organization"
      ? "Tell us about the event and what volunteers would do"
      : "Anything else we should know?";
    form.querySelector('[name="organization"]').required = type === "organization";
  });
});

const showStatus = (msg, isError = false) => {
  status.textContent = msg;
  status.classList.toggle("is-error", isError);
};

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  // simple validation of the visible required fields
  let valid = true;
  form.querySelectorAll("input[required]").forEach((input) => {
    const ok = input.checkValidity();
    input.closest(".field").classList.toggle("is-invalid", !ok);
    if (!ok) valid = false;
  });
  if (!valid) return showStatus("Please fill in the highlighted fields.", true);

  // only send fields for the selected tab
  const data = new FormData();
  form.querySelectorAll("input, select, textarea").forEach((el) => {
    if (!el.name || el.closest("[hidden]")) return;
    if (el.type === "checkbox" && !el.checked) return;
    if (el.value) data.append(el.name, el.value);
  });

  if (FORM_ENDPOINT) {
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    showStatus("Sending…");
    try {
      const res = await fetch(FORM_ENDPOINT, { method: "POST", body: data, headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error();
      form.reset();
      document.querySelector('.form__tab[data-type="student"]').click();
      showStatus("Thank you! An officer will reach out soon.");
    } catch {
      showStatus(`Something went wrong. Please DM us on Instagram or email ${CLUB_EMAIL}.`, true);
    } finally {
      btn.disabled = false;
    }
  } else {
    // fallback: open the visitor's email app with the answers filled in
    const lines = [];
    for (const [k, v] of data.entries()) lines.push(`${k.replace(/_/g, " ")}: ${v}`);
    const subject = typeInput.value === "organization" ? "Volunteer request from an organization" : "New volunteer sign-up";
    window.location.href = `mailto:${CLUB_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
    showStatus("Opening your email app to send this…");
  }
});

/* ---------- Club email + year ---------- */
document.querySelectorAll("[data-email]").forEach((a) => (a.href = `mailto:${CLUB_EMAIL}`));
document.querySelectorAll("[data-email-text]").forEach((s) => (s.textContent = CLUB_EMAIL));
document.getElementById("year").textContent = new Date().getFullYear();
