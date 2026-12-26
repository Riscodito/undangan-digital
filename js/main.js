/**
 * Undangan Pernikahan — Mochammad Musa & Dafina Lulu Hafilah
 * Interaksi: nama penerima dari URL, cover, musik, acara, galeri.
 */
(function () {
  "use strict";

  const config = window.INVITATION_CONFIG || {};
  const eventConfig = config.event || {};
  const storyConfig = config.story && typeof config.story === "object" ? config.story : {};
  const rsvpConfig = config.rsvp && typeof config.rsvp === "object" ? config.rsvp : {};
  const giftConfig = config.gift && typeof config.gift === "object" ? config.gift : {};
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const body = document.body;
  const app = $("#app");
  const content = $("#content");
  const cover = $("#cover");
  const openBtn = $("#openInvitation");
  const recipientEl = $("#recipientName");
  const openingSection = $("#opening");
  const musicBtn = $("#musicBtn");
  const audio = $("#bgMusic");
  const lightbox = $("#lightbox");
  const sectionNav = $("#sectionNav");
  const navLinks = $$(".section-nav__item");

  let invitationOpened = false;
  let revealObserver = null;
  let countdownTimer = null;

  /* ---------- Utilitas ---------- */

  function cleanText(value) {
    return typeof value === "string" ? value.replace(/\r\n?/g, "\n").trim() : "";
  }

  function safeHttpUrl(value) {
    const raw = cleanText(value);
    if (!raw) return "";
    // Tautan tanpa skema (mis. "maps.google.com/...") dilengkapi https://;
    // skema lain seperti javascript: atau data: tetap ditolak.
    const candidate = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : "https://" + raw;
    try {
      const url = new URL(candidate);
      return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
    } catch (error) {
      return "";
    }
  }

  function safeImageUrl(value) {
    const raw = cleanText(value);
    if (!raw || raw.startsWith("//")) return "";
    if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) {
      try {
        const url = new URL(raw);
        if (url.protocol === "http:" || url.protocol === "https:") return url.href;
        if (url.protocol === "data:" && /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(raw)) return raw;
      } catch (error) {
        return "";
      }
      return "";
    }
    return raw;
  }

  function normalizeWhatsapp(value) {
    const digits = cleanText(value).replace(/\D/g, "");
    if (!digits) return "";
    let number = digits;
    if (number.startsWith("620")) number = "62" + number.slice(3);
    else if (number.startsWith("0")) number = "62" + number.slice(1);
    else if (number.startsWith("8")) number = "62" + number;
    return /^62[1-9]\d{7,12}$/.test(number) ? number : "";
  }

  function truncateChars(value, max) {
    const chars = Array.from(value);
    return chars.length > max ? chars.slice(0, max).join("").trimEnd() : value;
  }

  /* ---------- Nama penerima dari parameter URL ---------- */

  function getRecipientName() {
    const params = new URLSearchParams(window.location.search);
    const paramName = cleanText(config.recipientParam) || "kepada";
    let name = params.get(paramName);
    if (name === null && paramName !== "to") name = params.get("to");
    name = cleanText(name).replace(/\s+/g, " ");
    if (!name) return "Tamu Undangan";

    const chars = Array.from(name);
    return chars.length > 70 ? chars.slice(0, 69).join("").trimEnd() + "…" : name;
  }

  if (recipientEl) recipientEl.textContent = getRecipientName();

  /* ---------- Musik ---------- */

  let audioUnavailable = false;

  function syncMusicUI(isPlaying) {
    if (!musicBtn || !audio) return;
    const playing = audioUnavailable ? false : typeof isPlaying === "boolean" ? isPlaying : !audio.paused && !audio.ended;
    musicBtn.classList.toggle("is-playing", playing);
    musicBtn.setAttribute("aria-pressed", String(playing));
    const label = audioUnavailable ? "Musik tidak tersedia" : playing ? "Jeda musik" : "Putar musik";
    musicBtn.setAttribute("aria-label", label);
    musicBtn.title = label;
  }

  function markAudioUnavailable() {
    if (audioUnavailable) return;
    audioUnavailable = true;
    if (musicBtn) {
      musicBtn.classList.add("is-unavailable");
      musicBtn.disabled = true;
      musicBtn.hidden = true;
    }
    syncMusicUI(false);
  }

  function playMusic() {
    if (!audio || audioUnavailable) return;
    const promise = audio.play();
    if (promise && typeof promise.catch === "function") {
      promise.catch(() => {
        if (audio.error) markAudioUnavailable();
        else syncMusicUI(false);
      });
    }
  }

  if (audio && musicBtn) {
    audio.addEventListener("play", () => syncMusicUI(true));
    audio.addEventListener("pause", () => syncMusicUI(false));
    audio.addEventListener("ended", () => syncMusicUI(false));
    audio.addEventListener("error", markAudioUnavailable);
    musicBtn.addEventListener("click", () => {
      if (audioUnavailable) return;
      if (audio.paused) playMusic();
      else audio.pause();
    });
    // Bila audio sudah gagal dimuat sebelum skrip berjalan, event error terlewat.
    if (audio.error) markAudioUnavailable();
  }

  /* ---------- Animasi muncul saat digulir ---------- */

  function initReveal() {
    const items = $$(".reveal");
    if (!items.length) return;

    if (reduceMotion || !("IntersectionObserver" in window)) {
      items.forEach((item) => item.classList.add("is-visible"));
      return;
    }

    if (revealObserver) revealObserver.disconnect();
    revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -7% 0px" }
    );
    items.forEach((item) => revealObserver.observe(item));
  }

  /* ---------- Membuka cover ---------- */

  function openInvitation() {
    if (invitationOpened) return;
    invitationOpened = true;
    openBtn.disabled = true;

    playMusic();
    syncMusicUI();

    body.classList.remove("is-locked");
    content.inert = false;
    content.removeAttribute("aria-hidden");
    if (musicBtn) musicBtn.hidden = audioUnavailable;
    if (sectionNav) sectionNav.hidden = false;

    window.scrollTo(0, 0);
    cover.classList.add("is-closed");
    initReveal();
    updateActiveSection();

    window.setTimeout(
      () => {
        cover.hidden = true;
        if (openingSection) openingSection.focus({ preventScroll: true });
      },
      reduceMotion ? 0 : 1020
    );
  }

  if (openBtn) openBtn.addEventListener("click", openInvitation);

  /* ---------- Detail acara ---------- */

  function setEventDetails() {
    const dateValueEl = $("#eventDateLabel");
    const dateLabel = cleanText(eventConfig.dateLabel);
    if (dateValueEl) {
      dateValueEl.textContent = dateLabel || "Segera Diumumkan";
      dateValueEl.classList.toggle("is-placeholder", !dateLabel);
    }

    $$(".event-card").forEach((card) => {
      const key = card.getAttribute("data-event");
      const data = eventConfig[key] && typeof eventConfig[key] === "object" ? eventConfig[key] : {};
      let hasContent = false;

      ["time", "venue", "address"].forEach((field) => {
        const el = card.querySelector('[data-field="' + field + '"]');
        if (!el) return;
        const value = cleanText(data[field]);
        if (value) {
          el.textContent = value;
          el.hidden = false;
          hasContent = true;
        } else {
          el.textContent = "";
          el.hidden = true;
        }
      });

      const mapsEl = card.querySelector('[data-field="maps"]');
      if (mapsEl) {
        const mapsUrl = safeHttpUrl(data.mapsUrl);
        if (mapsUrl) {
          mapsEl.href = mapsUrl;
          mapsEl.hidden = false;
          hasContent = true;
        } else {
          mapsEl.hidden = true;
          mapsEl.removeAttribute("href");
        }
      }

      const pendingEl = card.querySelector('[data-field="pending"]');
      if (pendingEl) pendingEl.hidden = hasContent;
    });

    initCountdown();

    const actions = $("#eventActions");
    const calendarBtn = $("#calendarBtn");
    const calendarUrl = buildCalendarUrl();
    if (actions && calendarBtn) {
      if (calendarUrl) {
        calendarBtn.href = calendarUrl;
        actions.hidden = false;
      } else {
        actions.hidden = true;
        calendarBtn.removeAttribute("href");
      }
    }
  }

  function initCountdown() {
    const countdown = $("#countdown");
    if (!countdown) return;

    if (countdownTimer) {
      window.clearInterval(countdownTimer);
      countdownTimer = null;
    }

    const target = Date.parse(cleanText(eventConfig.countdownTarget));
    const fields = {
      days: $("#cdDays"),
      hours: $("#cdHours"),
      minutes: $("#cdMinutes"),
      seconds: $("#cdSeconds"),
    };

    if (!Number.isFinite(target) || target <= Date.now() || Object.values(fields).some((el) => !el)) {
      countdown.hidden = true;
      return;
    }

    const pad = (value) => String(value).padStart(2, "0");
    const render = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        countdown.hidden = true;
        if (countdownTimer) {
          window.clearInterval(countdownTimer);
          countdownTimer = null;
        }
        return;
      }
      const totalSeconds = Math.floor(diff / 1000);
      fields.days.textContent = pad(Math.floor(totalSeconds / 86400));
      fields.hours.textContent = pad(Math.floor((totalSeconds % 86400) / 3600));
      fields.minutes.textContent = pad(Math.floor((totalSeconds % 3600) / 60));
      fields.seconds.textContent = pad(totalSeconds % 60);
    };

    countdown.hidden = false;
    render();
    if (!countdown.hidden) countdownTimer = window.setInterval(render, 1000);
  }

  function formatCalendarDate(date) {
    return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  }

  function buildLocationText() {
    const parts = [];
    ["akad", "resepsi"].forEach((key) => {
      const data = eventConfig[key] && typeof eventConfig[key] === "object" ? eventConfig[key] : {};
      const segment = [cleanText(data.venue), cleanText(data.address)].filter(Boolean).join(", ");
      if (segment && !parts.includes(segment)) parts.push(segment);
    });
    return parts.join("; ");
  }

  function buildCalendarUrl() {
    const startRaw = cleanText(eventConfig.calendarStart);
    if (!startRaw) return "";
    const start = new Date(startRaw);
    if (Number.isNaN(start.getTime())) return "";

    let end = new Date(cleanText(eventConfig.calendarEnd) || start.getTime() + 2 * 60 * 60 * 1000);
    if (Number.isNaN(end.getTime()) || end.getTime() <= start.getTime()) {
      end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
    }

    const params = new URLSearchParams({
      action: "TEMPLATE",
      text: "Pernikahan Mochammad Musa & Dafina Lulu Hafilah",
      dates: formatCalendarDate(start) + "/" + formatCalendarDate(end),
      details: "Akad Nikah dan Resepsi Pernikahan Mochammad Musa & Dafina Lulu Hafilah.",
    });
    const location = cleanText(eventConfig.calendarLocation) || buildLocationText();
    if (location) params.set("location", location);
    return "https://calendar.google.com/calendar/render?" + params.toString();
  }

  /* ---------- Perjalanan cinta ---------- */

  function initStory() {
    const timeline = $("#storyTimeline");
    const pending = $("#storyPending");
    if (!timeline) return;

    const rawItems = Array.isArray(storyConfig.items) ? storyConfig.items : [];
    const items = rawItems
      .slice(0, 12)
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        return {
          date: cleanText(item.date),
          title: cleanText(item.title),
          text: cleanText(item.text),
        };
      })
      .filter((item) => item && (item.date || item.title || item.text));

    timeline.textContent = "";
    if (!items.length) {
      timeline.hidden = true;
      if (pending) pending.hidden = false;
      return;
    }

    items.forEach((item, index) => {
      const li = document.createElement("li");
      li.className = "timeline__item reveal";
      li.style.setProperty("--reveal-delay", Math.min(index, 5) * 70 + "ms");

      const card = document.createElement("div");
      card.className = "timeline__card";

      if (item.date) {
        const date = document.createElement("span");
        date.className = "timeline__date";
        date.textContent = item.date;
        card.appendChild(date);
      }

      if (item.title) {
        const title = document.createElement("h3");
        title.className = "timeline__title";
        title.textContent = item.title;
        card.appendChild(title);
      }

      if (item.text) {
        const text = document.createElement("p");
        text.className = "timeline__text";
        text.textContent = item.text;
        card.appendChild(text);
      }

      li.appendChild(card);
      timeline.appendChild(li);
    });

    timeline.hidden = false;
    if (pending) pending.hidden = true;
  }

  /* ---------- RSVP via WhatsApp ---------- */

  function initRsvp() {
    const form = $("#rsvpForm");
    const pending = $("#rsvpPending");
    const deadline = $("#rsvpDeadline");
    if (!form) return;

    const nameInput = $("#rsvpName");
    const nameError = $("#rsvpNameError");
    const attendanceInputs = $$('input[name="attendance"]', form);
    const attendanceError = $("#rsvpAttendanceError");
    const guestsField = $("#rsvpGuestsField");
    const guestsSelect = $("#rsvpGuests");
    const messageInput = $("#rsvpMessage");
    const status = $("#rsvpStatus");

    const whatsapp = normalizeWhatsapp(rsvpConfig.whatsapp);
    const deadlineText = cleanText(rsvpConfig.deadlineLabel);

    if (deadline) {
      if (whatsapp && deadlineText) {
        deadline.textContent = deadlineText;
        deadline.hidden = false;
      } else {
        deadline.textContent = "";
        deadline.hidden = true;
      }
    }

    if (!whatsapp) {
      form.hidden = true;
      if (pending) pending.hidden = false;
      return;
    }

    if (pending) pending.hidden = true;
    form.hidden = false;

    const getAttendance = () => {
      const checked = attendanceInputs.find((input) => input.checked);
      return checked ? checked.value : "";
    };

    const syncGuests = () => {
      const attending = getAttendance() === "Hadir";
      if (guestsField) guestsField.hidden = !attending;
      if (guestsSelect) guestsSelect.disabled = !attending;
    };

    const setNameError = (message) => {
      if (nameError) nameError.textContent = message;
      if (nameInput) {
        if (message) nameInput.setAttribute("aria-invalid", "true");
        else nameInput.removeAttribute("aria-invalid");
      }
    };

    const setAttendanceError = (message) => {
      if (attendanceError) attendanceError.textContent = message;
      attendanceInputs.forEach((input) => {
        if (message) input.setAttribute("aria-invalid", "true");
        else input.removeAttribute("aria-invalid");
      });
    };

    const clearStatus = () => {
      if (status) status.textContent = "";
    };

    form.addEventListener("input", clearStatus);
    form.addEventListener("change", clearStatus);

    nameInput.addEventListener("input", () => {
      if (nameInput.value.trim()) setNameError("");
    });

    attendanceInputs.forEach((input) => {
      input.addEventListener("change", () => {
        setAttendanceError("");
        syncGuests();
      });
    });

    syncGuests();

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (status) status.textContent = "";

      const name = truncateChars(cleanText(nameInput.value).replace(/\s+/g, " "), 80);
      const attendance = getAttendance();
      const attending = attendance === "Hadir";
      let firstInvalid = null;

      if (!name) {
        setNameError("Mohon isi nama Anda.");
        firstInvalid = nameInput;
      } else {
        setNameError("");
      }

      if (!attendance) {
        setAttendanceError("Mohon pilih konfirmasi kehadiran Anda.");
        if (!firstInvalid) firstInvalid = attendanceInputs[0] || null;
      } else {
        setAttendanceError("");
      }

      if (firstInvalid) {
        firstInvalid.focus();
        if (status) status.textContent = "Mohon lengkapi data yang ditandai terlebih dahulu.";
        return;
      }

      let guests = 1;
      if (attending) {
        const parsed = parseInt(guestsSelect ? guestsSelect.value : "1", 10);
        guests = Number.isFinite(parsed) ? Math.min(5, Math.max(1, parsed)) : 1;
      }

      const message = truncateChars(cleanText(messageInput ? messageInput.value : ""), 300);
      const lines = [
        "Assalamu'alaikum, Bapak/Ibu.",
        "",
        "Saya " + name + " ingin mengonfirmasi kehadiran pada pernikahan Mochammad Musa & Dafina Lulu Hafilah.",
        "",
        "Kehadiran: " + attendance,
      ];
      if (attending) lines.push("Jumlah tamu: " + guests + " orang");
      if (message) {
        lines.push("", "Ucapan & doa:", message);
      }
      lines.push("", "Terima kasih.");

      const url = "https://wa.me/" + whatsapp + "?text=" + encodeURIComponent(lines.join("\n"));

      let popup = null;
      try {
        popup = window.open(url, "_blank");
      } catch (error) {
        popup = null;
      }
      if (popup) {
        try {
          popup.opener = null;
        } catch (error) {
          // abaikan
        }
      }

      if (!status) return;
      status.textContent = popup
        ? "Membuka WhatsApp… Bila jendela tidak terbuka, "
        : "Jendela WhatsApp tidak dapat dibuka otomatis. ";
      const link = document.createElement("a");
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "buka WhatsApp di sini";
      status.appendChild(link);
      status.appendChild(document.createTextNode("."));
    });
  }

  /* ---------- Amplop digital ---------- */

  function formatAccountNumber(value) {
    const raw = cleanText(value).replace(/\s+/g, " ");
    const compact = raw.replace(/[\s-]/g, "");
    if (/^\d{8,24}$/.test(compact)) {
      return compact.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
    }
    return raw;
  }

  async function copyToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        // lanjut ke cara cadangan di bawah
      }
    }

    const helper = document.createElement("textarea");
    const previousFocus = document.activeElement;
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.setAttribute("aria-hidden", "true");
    helper.style.position = "fixed";
    helper.style.top = "0";
    helper.style.left = "-9999px";
    helper.style.opacity = "0";
    document.body.appendChild(helper);

    const selection = document.getSelection();
    const previousRange = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
    helper.select();
    helper.setSelectionRange(0, helper.value.length);

    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (error) {
      copied = false;
    }

    document.body.removeChild(helper);
    if (previousRange && selection) {
      try {
        selection.removeAllRanges();
        selection.addRange(previousRange);
      } catch (error) {
        // abaikan
      }
    }
    if (previousFocus && typeof previousFocus.focus === "function" && document.contains(previousFocus)) {
      previousFocus.focus({ preventScroll: true });
    }
    return copied;
  }

  function initGift() {
    const accountsEl = $("#giftAccounts");
    const pendingEl = $("#giftPending");
    const statusEl = $("#giftStatus");
    const qrisEl = $("#giftQris");
    const qrisImg = $("#giftQrisImg");
    const qrisCaption = $("#giftQrisCaption");
    if (!accountsEl) return;

    let hasAccounts = false;
    let hasQris = false;
    const updatePending = () => {
      if (pendingEl) pendingEl.hidden = hasAccounts || hasQris;
    };

    const createIcon = (id, extraClass) => {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "icon " + extraClass);
      svg.setAttribute("aria-hidden", "true");
      const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
      use.setAttribute("href", "#" + id);
      svg.appendChild(use);
      return svg;
    };

    const rawAccounts = Array.isArray(giftConfig.accounts) ? giftConfig.accounts : [];
    const accounts = rawAccounts
      .slice(0, 8)
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const number = cleanText(item.number);
        if (!number) return null;
        return {
          label: cleanText(item.label),
          number,
          holder: cleanText(item.holder),
        };
      })
      .filter(Boolean);

    accountsEl.textContent = "";

    accounts.forEach((account, index) => {
      const card = document.createElement("article");
      card.className = "gift-card reveal";
      card.style.setProperty("--reveal-delay", Math.min(index, 4) * 70 + "ms");

      if (account.label) {
        const label = document.createElement("p");
        label.className = "gift-card__label";
        label.textContent = account.label;
        card.appendChild(label);
      }

      const displayed = formatAccountNumber(account.number);
      const numberEl = document.createElement("p");
      numberEl.className = "gift-card__number";
      numberEl.textContent = displayed;
      card.appendChild(numberEl);

      if (account.holder) {
        const holder = document.createElement("p");
        holder.className = "gift-card__holder";
        holder.textContent = "a.n. " + account.holder;
        card.appendChild(holder);
      }

      const copyBtn = document.createElement("button");
      copyBtn.className = "gift-card__copy";
      copyBtn.type = "button";
      copyBtn.appendChild(createIcon("icon-copy", "icon-copy"));
      copyBtn.appendChild(createIcon("icon-check", "icon-check"));
      const copyLabel = document.createElement("span");
      copyLabel.className = "gift-card__copy-label";
      copyLabel.textContent = "Salin Nomor";
      copyBtn.appendChild(copyLabel);
      card.appendChild(copyBtn);

      let resetTimer = null;
      copyBtn.addEventListener("click", async () => {
        const copied = await copyToClipboard(account.number);
        if (resetTimer) window.clearTimeout(resetTimer);

        if (!copied) {
          if (statusEl) {
            statusEl.textContent =
              "Nomor " +
              (account.label ? account.label + " " : "") +
              "tidak dapat disalin otomatis. Silakan salin secara manual: " +
              displayed +
              ".";
          }
          return;
        }

        copyBtn.classList.add("is-copied");
        copyLabel.textContent = "Tersalin";
        if (statusEl) {
          statusEl.textContent =
            "Nomor " + (account.label ? account.label + " " : "") + displayed + " berhasil disalin.";
        }
        resetTimer = window.setTimeout(() => {
          copyBtn.classList.remove("is-copied");
          copyLabel.textContent = "Salin Nomor";
          resetTimer = null;
        }, 2000);
      });

      accountsEl.appendChild(card);
    });

    hasAccounts = accounts.length > 0;
    updatePending();

    const rawQris = giftConfig.qris;
    const qris = rawQris && typeof rawQris === "object" ? rawQris : { image: typeof rawQris === "string" ? rawQris : "" };
    const qrisUrl = safeImageUrl(qris.image);
    const qrisCaptionText = cleanText(qris.caption);

    if (qrisUrl && qrisEl && qrisImg) {
      const probe = new Image();
      let settled = false;

      const showQris = () => {
        if (settled) return;
        settled = true;
        qrisImg.src = qrisUrl;
        qrisImg.alt = qrisCaptionText ? "QRIS " + qrisCaptionText : "QRIS Amplop Digital";
        if (qrisCaption) {
          if (qrisCaptionText) {
            qrisCaption.textContent = qrisCaptionText;
            qrisCaption.hidden = false;
          } else {
            qrisCaption.textContent = "";
            qrisCaption.hidden = true;
          }
        }
        qrisEl.hidden = false;
        hasQris = true;
        updatePending();
      };

      const hideQris = () => {
        if (settled) return;
        settled = true;
        qrisEl.hidden = true;
        hasQris = false;
        updatePending();
      };

      probe.onload = showQris;
      probe.onerror = hideQris;
      probe.src = qrisUrl;
      if (probe.complete && probe.naturalWidth > 0) showQris();
    } else if (qrisEl) {
      qrisEl.hidden = true;
    }
  }

  /* ---------- Lightbox galeri ---------- */

  const lightboxEls = {
    img: $("#lightboxImg"),
    caption: $("#lightboxCaption"),
    close: $("#lightboxClose"),
    prev: $("#lightboxPrev"),
    next: $("#lightboxNext"),
  };
  const galleryButtons = $$(".gallery__item");
  const slides = galleryButtons
    .map((button) => {
      const img = $("img", button);
      return {
        button,
        src: img ? img.getAttribute("src") || "" : "",
        alt: img ? img.getAttribute("alt") || "" : "",
        caption: button.dataset.caption || "",
      };
    })
    .filter((slide) => slide.src);

  let currentSlide = 0;
  let lightboxOpen = false;
  let lightboxCloseTimer = null;
  let lastFocusedElement = null;
  let touchStartX = 0;
  let touchStartY = 0;
  let touchTracking = false;

  function renderSlide(index) {
    if (!slides.length) return;
    currentSlide = (index + slides.length) % slides.length;
    const slide = slides[currentSlide];
    lightboxEls.img.src = slide.src;
    lightboxEls.img.alt = slide.alt;
    const counter = String(currentSlide + 1).padStart(2, "0") + " / " + String(slides.length).padStart(2, "0");
    lightboxEls.caption.textContent = slide.caption ? counter + " — " + slide.caption : counter;
  }

  function openLightbox(index) {
    if (!lightbox || !lightboxEls.img || !slides.length) return;
    if (lightboxCloseTimer) {
      window.clearTimeout(lightboxCloseTimer);
      lightboxCloseTimer = null;
    }
    lastFocusedElement = document.activeElement;
    renderSlide(index);
    lightboxOpen = true;
    lightbox.hidden = false;
    body.classList.add("is-lightbox-open");
    if (app) app.inert = true;
    if (musicBtn) musicBtn.inert = true;
    if (sectionNav) sectionNav.inert = true;
    window.requestAnimationFrame(() => lightbox.classList.add("is-open"));
    lightboxEls.close.focus({ preventScroll: true });
  }

  function closeLightbox() {
    if (!lightbox || !lightboxOpen) return;
    lightboxOpen = false;
    lightbox.classList.remove("is-open");
    body.classList.remove("is-lightbox-open");
    if (app) app.inert = false;
    if (musicBtn) musicBtn.inert = false;
    if (sectionNav) sectionNav.inert = false;

    const finish = () => {
      lightbox.hidden = true;
      lightboxCloseTimer = null;
      if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
        lastFocusedElement.focus({ preventScroll: true });
      }
    };

    if (reduceMotion) finish();
    else lightboxCloseTimer = window.setTimeout(finish, 300);
  }

  function stepLightbox(direction) {
    if (lightboxOpen) renderSlide(currentSlide + direction);
  }

  function trapLightboxFocus(event) {
    const focusable = [lightboxEls.close, lightboxEls.prev, lightboxEls.next].filter(Boolean);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;

    if (event.shiftKey && (active === first || !focusable.includes(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || !focusable.includes(active))) {
      event.preventDefault();
      first.focus();
    }
  }

  if (lightbox) {
    galleryButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const index = slides.findIndex((slide) => slide.button === button);
        if (index >= 0) openLightbox(index);
      });
    });

    if (lightboxEls.close) lightboxEls.close.addEventListener("click", closeLightbox);
    if (lightboxEls.prev) lightboxEls.prev.addEventListener("click", () => stepLightbox(-1));
    if (lightboxEls.next) lightboxEls.next.addEventListener("click", () => stepLightbox(1));

    lightbox.addEventListener("click", (event) => {
      if (event.target === lightbox) closeLightbox();
    });

    lightbox.addEventListener(
      "touchstart",
      (event) => {
        if (!lightboxOpen || event.touches.length !== 1) return;
        touchStartX = event.touches[0].clientX;
        touchStartY = event.touches[0].clientY;
        touchTracking = true;
      },
      { passive: true }
    );

    lightbox.addEventListener(
      "touchend",
      (event) => {
        if (!lightboxOpen || !touchTracking) return;
        touchTracking = false;
        const touch = event.changedTouches[0];
        const dx = touch.clientX - touchStartX;
        const dy = touch.clientY - touchStartY;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          stepLightbox(dx < 0 ? 1 : -1);
        }
      },
      { passive: true }
    );

    document.addEventListener("keydown", (event) => {
      if (!lightboxOpen) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeLightbox();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        stepLightbox(1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        stepLightbox(-1);
      } else if (event.key === "Tab") {
        trapLightboxFocus(event);
      }
    });
  }

  /* ---------- Bar navigasi mobile & section aktif ---------- */

  const pageSections = $$("main > section").filter((section) => section.id);
  pageSections.forEach((section) => {
    if (!section.hasAttribute("tabindex")) section.setAttribute("tabindex", "-1");
  });

  let activeSectionId = "";
  let scrollTicking = false;

  function updateActiveSection() {
    if (!pageSections.length || !navLinks.length) return;
    const line = window.innerHeight * 0.42;
    let current = pageSections[0].id;
    pageSections.forEach((section) => {
      if (section.getBoundingClientRect().top <= line) current = section.id;
    });
    const doc = document.documentElement;
    if (window.innerHeight + window.scrollY >= doc.scrollHeight - 2) {
      current = pageSections[pageSections.length - 1].id;
    }
    if (current === activeSectionId) return;
    activeSectionId = current;
    navLinks.forEach((link) => {
      const isActive = link.getAttribute("data-nav-target") === current;
      link.classList.toggle("is-active", isActive);
      if (isActive) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }

  function navigateToSection(id) {
    const target = document.getElementById(id);
    if (!target) return;
    target.focus({ preventScroll: true });
    try {
      target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    } catch (error) {
      target.scrollIntoView();
    }
  }

  function initSectionNav() {
    if (!sectionNav || !navLinks.length) return;

    navLinks.forEach((link) => {
      link.addEventListener("click", (event) => {
        const id = link.getAttribute("data-nav-target");
        if (!id || !document.getElementById(id)) return;
        event.preventDefault();
        navigateToSection(id);
      });
    });

    const requestActiveUpdate = () => {
      if (scrollTicking || !invitationOpened) return;
      scrollTicking = true;
      window.requestAnimationFrame(() => {
        scrollTicking = false;
        updateActiveSection();
      });
    };
    window.addEventListener("scroll", requestActiveUpdate, { passive: true });
    window.addEventListener("resize", requestActiveUpdate, { passive: true });
  }

  /* ---------- Inisialisasi ---------- */

  initStory();
  initRsvp();
  initGift();
  initSectionNav();
  setEventDetails();
})();
