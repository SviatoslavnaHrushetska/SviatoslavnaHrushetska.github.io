"use strict";
const menu = document.querySelector("#navigation");
const toggle = document.querySelector(".menu-toggle");
const note = document.querySelector(".nav-note");
toggle.addEventListener("click", () => {
  note.textContent = "";
  menu.showModal();
  requestAnimationFrame(() =>
    requestAnimationFrame(() => menu.classList.add("is-visible")),
  );
  toggle.setAttribute("aria-expanded", "true");
  menu.querySelector(".close").focus();
});
function closeMenu() {
  menu.classList.remove("is-visible");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    menu.close();
    return;
  }
  setTimeout(() => {
    if (!menu.classList.contains("is-visible") && menu.open) menu.close();
  }, 390);
}
menu.querySelector(".close").addEventListener("click", closeMenu);
menu.addEventListener("cancel", (e) => {
  e.preventDefault();
  closeMenu();
});
menu.addEventListener("click", (e) => {
  if (e.target === menu) {
    const r = menu.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right) closeMenu();
  }
});

menu.addEventListener("close", () => {
  menu.classList.remove("is-visible");
  toggle.setAttribute("aria-expanded", "false");
  toggle.focus();
});

// Shared ambient video playback, including newly added sections.
const backgroundVideos = document.querySelectorAll(".ambient-image");
function startVideo() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  backgroundVideos.forEach((video) => {
    video.muted = true;
    video.defaultMuted = true;
    video.play().catch(() => {});
  });
}
backgroundVideos.forEach((video) => {
  video.addEventListener("playing", () => video.classList.add("is-playing"));
  video.addEventListener("error", () => video.classList.remove("is-playing"));
});
window.addEventListener("pageshow", startVideo);
document.addEventListener("pointerdown", startVideo, { passive: true });
startVideo();

const loader = document.querySelector(".preloader");
const minimum = new Promise((resolve) => setTimeout(resolve, 2700));
// Request both Latin and Cyrillic glyphs before the first screen is revealed.
const fontSample = [...new Set(document.body.textContent)].join("");
const fontsReady = document.fonts
  ? Promise.race([
      Promise.allSettled([
        ...[300, 400, 500, 600, 700].map((weight) =>
          document.fonts.load(`${weight} 16px Montserrat`, fontSample),
        ),
        document.fonts.load('500 32px "Cormorant Garamond"', fontSample),
        document.fonts.load('italic 500 32px "Cormorant Garamond"', fontSample),
        document.fonts.load('400 32px "Instrument Serif"', fontSample),
        document.fonts.load('italic 400 32px "Instrument Serif"', fontSample),
      ]),
      new Promise((resolve) => setTimeout(resolve, 4000)),
    ])
  : Promise.resolve();
const ready = Promise.race([
  new Promise((resolve) => {
    if (document.readyState === "complete") resolve();
    else window.addEventListener("load", resolve, { once: true });
  }),
  new Promise((resolve) => setTimeout(resolve, 2400)),
]);
Promise.all([minimum, ready, fontsReady]).then(() => {
  loader.classList.add("is-done");
  setTimeout(() => {
    loader.hidden = true;
  }, 450);
});

// Shared modal controller: native focus trapping and Escape handling.
document.addEventListener("click", (event) => {
  const trigger = event.target.closest("[data-modal-open]");
  if (trigger) {
    const dialog = document.getElementById(trigger.dataset.modalOpen);
    if (dialog instanceof HTMLDialogElement && !dialog.open) dialog.showModal();
  }
  const closer = event.target.closest("[data-modal-close]");
  if (closer) closer.closest("dialog")?.close();
});
document.querySelectorAll(".modal").forEach((dialog) => {
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      dialog.close();
  });
});
menu.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    menu.addEventListener(
      "close",
      () => {
        const target = document.querySelector(link.hash);
        if (!target) return;
        history.pushState(null, "", link.hash);
        target.scrollIntoView();
        target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      },
      { once: true },
    );
    closeMenu();
  });
});

// Reveal signatures and timelines once when they enter the viewport.
if (
  "IntersectionObserver" in window &&
  !matchMedia("(prefers-reduced-motion: reduce)").matches
) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        target.classList.replace("is-pending", "is-revealed");
        observer.unobserve(target);
      });
    },
    { threshold: 0, rootMargin: "0px 0px -20px 0px" },
  );
  document
    .querySelectorAll("[data-scroll-signature], [data-scroll-reveal]")
    .forEach((element) => {
      element.classList.add("is-pending");
      observer.observe(element);
    });
}

// Shared editorial scroll motion. Content remains visible without JavaScript.
const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
if ("IntersectionObserver" in window && !motionPreference.matches) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        target.classList.replace("motion-pending", "motion-enter");
        observer.unobserve(target);
      });
    },
    { threshold: 0, rootMargin: "0px 0px -12px 0px" },
  );
  const targets = [];
  document.querySelectorAll("main section").forEach((section) => {
    const elements = section.querySelectorAll(".portrait img, .groups-socials");
    let index = 0;
    elements.forEach((element) => {
      // Timeline has its own staged animation; status messages must stay visible.
      if (element.closest('.timeline, .faq-answer, [role="status"], dialog'))
        return;
      element.dataset.motion = element.matches("h1,h2,h3,h4,h5")
        ? "heading"
        : element.matches("img")
          ? "photo"
          : "text";
      element.style.setProperty("--motion-delay", `${(index++ % 4) * 110}ms`);
      element.classList.add("motion-pending");
      targets.push(element);
    });
  });
  // Start after the preloader so the hero entrance is actually visible.
  Promise.all([minimum, ready, fontsReady]).then(() => {
    setTimeout(
      () =>
        targets.forEach((element) => {
          if (motionPreference.matches)
            element.classList.remove("motion-pending");
          else observer.observe(element);
        }),
      460,
    );
  });
  // Keyboard navigation must never focus invisible content.
  document.addEventListener("focusin", (event) => {
    targets
      .filter((element) => element.contains(event.target))
      .forEach((element) => {
        observer.unobserve(element);
        element.classList.remove("motion-pending", "motion-enter");
      });
  });
  motionPreference.addEventListener("change", (event) => {
    if (!event.matches) return;
    observer.disconnect();
    targets.forEach((element) =>
      element.classList.remove("motion-pending", "motion-enter"),
    );
  });
}

// Certificate gallery: circular navigation, swipe and full-size preview.
const certificateGallery = document.querySelector(".education-gallery");
if (certificateGallery) {
  const slides = [...certificateGallery.querySelectorAll(".certificate-slide")];
  const stage = certificateGallery.querySelector(".certificate-stage");
  const preview = document.querySelector("#certificate-preview");
  let current = 1,
    startX = null,
    startY = null,
    swiped = false;
  function show(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      const active = i === current,
        prev = i === (current + slides.length - 1) % slides.length,
        next = i === (current + 1) % slides.length;
      slide.classList.toggle("is-active", active);
      slide.classList.toggle("is-prev", prev);
      slide.classList.toggle("is-next", next);
      slide.tabIndex = active || prev || next ? 0 : -1;
      slide.setAttribute("aria-hidden", String(!(active || prev || next)));
    });
    certificateGallery.querySelector(".certificate-count").textContent =
      `${String(current + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
    certificateGallery.querySelector(".certificate-caption").textContent =
      slides[current].querySelector("img").alt;
  }
  certificateGallery
    .querySelector("[data-cert-prev]")
    .addEventListener("click", () => show(current - 1));
  certificateGallery
    .querySelector("[data-cert-next]")
    .addEventListener("click", () => show(current + 1));
  slides.forEach((slide, i) =>
    slide.addEventListener("click", () => {
      if (swiped) return;
      if (i !== current) {
        show(i);
        return;
      }
      const source = slide.querySelector("img"),
        target = preview.querySelector("img");
      target.src = source.src;
      target.alt = source.alt;
      preview.showModal();
    }),
  );
  certificateGallery.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      show(current + (e.key === "ArrowLeft" ? -1 : 1));
    }
  });
  stage.addEventListener(
    "touchstart",
    (e) => {
      startX = e.changedTouches[0].clientX;
      startY = e.changedTouches[0].clientY;
      swiped = false;
    },
    { passive: true },
  );
  stage.addEventListener(
    "touchend",
    (e) => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX,
        dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        swiped = true;
        show(current + (dx < 0 ? 1 : -1));
        setTimeout(() => (swiped = false), 350);
      }
      startX = null;
    },
    { passive: true },
  );
  show(current);
}

// Fixed navigation: one passive scroll listener, one update per frame.
const siteHeader = document.querySelector(".header");
const sectionLinks = [
  ...document.querySelectorAll(".desktop-nav a, .nav-layout nav a"),
];
const navSections = [...document.querySelectorAll("main section[id]")];
let navFrame = 0;
function updateNavigation() {
  navFrame = 0;
  siteHeader.classList.toggle("is-scrolled", window.scrollY > 24);
  const line = siteHeader.getBoundingClientRect().bottom + 24;
  const active = navSections.find((section) => {
    const rect = section.getBoundingClientRect();
    return rect.top <= line && rect.bottom > line;
  });
  sectionLinks.forEach((link) => {
    if (
      active &&
      (link.hash === "#" + active.id ||
        (active.id === "hero" && link.hash === "#home"))
    )
      link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}
function scheduleNavigation() {
  if (!navFrame) navFrame = requestAnimationFrame(updateNavigation);
}
window.addEventListener("scroll", scheduleNavigation, { passive: true });
window.addEventListener("resize", scheduleNavigation);
updateNavigation();

// Keep the copyright year current.
const footerYear = document.querySelector("[data-footer-year]");
if (footerYear) footerYear.textContent = new Date().getFullYear();
