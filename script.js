/*
  Copyright (c) 2026 Bintangps01
  All rights reserved.

  This script may not be copied, modified, or redistributed
  without explicit permission from the author.

  Permission is granted to execute this script as part of the
  publicly deployed website.

  Disclaimer: This is a fan-made project and is not affiliated with,
  endorsed by, or sponsored by Mine in Abyss or Mojang/Microsoft.
*/

const OFFSETS = {
  x: 65536,
  y: 1920,
};

function parseRequiredInt(value) {
  const trimmed = String(value ?? "").trim();
  if (trimmed.length === 0) return null;

  const n = Number(trimmed);
  if (!Number.isFinite(n)) return null;

  return Math.trunc(n);
}

function convertVanillaToMia(vanilla) {
  return {
    x: vanilla.x - OFFSETS.x,
    y: vanilla.y - OFFSETS.y,
    z: vanilla.z,
  };
}

function convertMiaToVanilla(mia) {
  return {
    x: mia.x + OFFSETS.x,
    y: mia.y + OFFSETS.y,
    z: mia.z,
  };
}

function setText(el, text) {
  el.textContent = String(text);
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  textarea.style.top = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  document.body.removeChild(textarea);
}

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("converterForm");
  const errorEl = document.getElementById("error");
  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  if (!reduceMotion) {
    const rootStyle = document.documentElement.style;
    const maxShiftPx = 45;
    let rafId = null;
    let lastClientX = null;
    let lastClientY = null;

    function setShift(x, y) {
      rootStyle.setProperty("--bg-x", `${x}px`);
      rootStyle.setProperty("--bg-y", `${y}px`);
    }

    function handleMove(clientX, clientY) {
      lastClientX = clientX;
      lastClientY = clientY;
      schedule();
    }

    function schedule() {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        if (lastClientX === null || lastClientY === null) return;

        const nx = lastClientX / window.innerWidth - 0.5;
        const ny = lastClientY / window.innerHeight - 0.5;

        const shiftX = Math.round(nx * maxShiftPx);
        const shiftY = Math.round(ny * maxShiftPx);

        setShift(shiftX, shiftY);
      });
    }

    document.addEventListener(
      "pointermove",
      (e) => {
        handleMove(e.clientX, e.clientY);
      },
      { passive: true, capture: true }
    );

    document.addEventListener(
      "mousemove",
      (e) => {
        handleMove(e.clientX, e.clientY);
      },
      { passive: true, capture: true }
    );

    document.addEventListener(
      "touchmove",
      (e) => {
        const t = e.touches && e.touches[0];
        if (!t) return;
        handleMove(t.clientX, t.clientY);
      },
      { passive: true, capture: true }
    );

    function reset() {
      lastClientX = null;
      lastClientY = null;
      setShift(0, 0);
    }

    document.addEventListener("mouseleave", reset, { passive: true });
    window.addEventListener("blur", reset, { passive: true });
  }

  const direction = document.getElementById("direction");

  const inLabelX = document.getElementById("inLabelX");
  const inLabelY = document.getElementById("inLabelY");
  const inLabelZ = document.getElementById("inLabelZ");

  const inX = document.getElementById("inX");
  const inY = document.getElementById("inY");
  const inZ = document.getElementById("inZ");

  const outTitle = document.getElementById("outTitle");
  const formulaText = document.getElementById("formulaText");

  const outX = document.getElementById("outX");
  const outY = document.getElementById("outY");
  const outZ = document.getElementById("outZ");

  const copyBtn = document.getElementById("copyBtn");
  let lastConverted = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = String(message);
    toastEl.classList.add("show");
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove("show");
    }, 1500);
  }

  function setCopyEnabled(enabled) {
    if (!copyBtn) return;
    copyBtn.disabled = !enabled;
  }

  function applyDirectionUI() {
    const mode = direction.value;

    if (mode === "miaToVanilla") {
      setText(inLabelX, "MIA X");
      setText(inLabelY, "MIA Y");
      setText(inLabelZ, "MIA Z");
      setText(outTitle, "Vanilla Coordinates");
      if (formulaText) {
        formulaText.innerHTML =
          'Formula used: <code>X\' = X + 65536</code>, <code>Y\' = Y + 1920</code>, <code>Z\' = Z</code>';
      }
    } else {
      setText(inLabelX, "Vanilla X");
      setText(inLabelY, "Vanilla Y");
      setText(inLabelZ, "Vanilla Z");
      setText(outTitle, "Mine in Abyss Coordinates");
      if (formulaText) {
        formulaText.innerHTML =
          'Formula used: <code>X\' = X − 65536</code>, <code>Y\' = Y − 1920</code>, <code>Z\' = Z</code>';
      }
    }
  }

  function tryDistributeTriplet(text) {
    const matches = String(text ?? "").match(/-?\d+(?:\.\d+)?/g);
    if (!matches || matches.length < 3) return false;

    const x = parseRequiredInt(matches[0]);
    const y = parseRequiredInt(matches[1]);
    const z = parseRequiredInt(matches[2]);

    if (x === null || y === null || z === null) return false;

    inX.value = String(x);
    inY.value = String(y);
    inZ.value = String(z);
    return true;
  }

  direction.addEventListener("change", () => {
    applyDirectionUI();
    setText(errorEl, "");
    setText(outX, "—");
    setText(outY, "—");
    setText(outZ, "—");
    lastConverted = null;
    setCopyEnabled(false);
  });

  applyDirectionUI();
  setCopyEnabled(false);

  inX.addEventListener("paste", (e) => {
    const text = e.clipboardData?.getData("text") ?? "";
    if (tryDistributeTriplet(text)) {
      e.preventDefault();
    }
  });

  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      setText(errorEl, "");

      if (!lastConverted) {
        setText(errorEl, "Convert coordinates first, then copy.");
        return;
      }

      const formatted = `${lastConverted.x}, ${lastConverted.y}, ${lastConverted.z}`;

      try {
        await copyTextToClipboard(formatted);
        showToast("Coordinates copied");
      } catch {
        setText(errorEl, "Could not copy to clipboard.");
      }
    });
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    setText(errorEl, "");

    const x = parseRequiredInt(inX.value);
    const y = parseRequiredInt(inY.value);
    const z = parseRequiredInt(inZ.value);

    if (x === null || y === null || z === null) {
      setText(errorEl, "Please enter valid numeric X, Y, and Z values.");
      return;
    }

    const mode = direction.value;
    const converted =
      mode === "miaToVanilla"
        ? convertMiaToVanilla({ x, y, z })
        : convertVanillaToMia({ x, y, z });

    lastConverted = converted;
    setCopyEnabled(true);
    setText(outX, converted.x);
    setText(outY, converted.y);
    setText(outZ, converted.z);
  });
});
