// A stand-in text caret for recordings.
//
// The recorder slows the page's clock (timers, rAF, CSS/WAAPI animations) and
// re-times the frames afterwards. The browser's own caret blinks on a system
// timer the page clock doesn't reach, so in the finished video it blinked
// about 1/slow times too fast. This hides the native caret and draws one that
// blinks with a CSS animation, which runs on the slowed clock and so comes out
// at a natural rate (on for 0.5s, off for 0.5s). Like the native caret it stays
// solid while text changes, then starts blinking again.
//
// Passed to context.addInitScript, so it must be self-contained.
export function standInCaret() {
  const setup = () => {
    const style = document.createElement("style");
    style.textContent = `
      input, textarea { caret-color: transparent !important; }
      @keyframes __capture_blink { 0%, 49.99% { opacity: 1 } 50%, 100% { opacity: 0 } }
      #__capture_caret { position: fixed; left: 0; top: 0; pointer-events: none; z-index: 2147483647;
        display: none; animation: __capture_blink 1s steps(1, end) infinite; }`;
    document.head.appendChild(style);

    const caret = document.createElement("div");
    caret.id = "__capture_caret";
    const mirror = document.createElement("div");
    mirror.style.cssText = "position:fixed;left:-99999px;top:0;visibility:hidden;white-space:pre;";
    const marker = document.createElement("span");
    document.body.append(caret, mirror);

    const TEXTY = /^(text|search|email|password|tel|url|number)$/;
    const FONT = ["fontFamily", "fontSize", "fontWeight", "fontStyle", "letterSpacing", "wordSpacing", "textTransform", "fontFeatureSettings", "fontVariantNumeric"];
    let last = "";

    const place = () => {
      const el = document.activeElement;
      const isInput = el?.tagName === "INPUT" && TEXTY.test(el.type);
      const isArea = el?.tagName === "TEXTAREA";
      if (!isInput && !isArea) return false;
      const s = el.selectionStart;
      if (s == null || s !== el.selectionEnd) return false;
      const rect = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (!rect.width || cs.visibility === "hidden") return false;
      // Fields that hide their own caret and draw one (the identity card) keep theirs.
      if (parseFloat(cs.opacity) === 0 || el.style.caretColor === "transparent") return false;

      // Scale of any transform between the field and the viewport.
      const k = rect.width / el.offsetWidth || 1;
      for (const p of FONT) mirror.style[p] = cs[p];
      const value = el.type === "password" ? "•".repeat(el.value.length) : el.value;
      const fs = parseFloat(cs.fontSize);
      const lh = cs.lineHeight === "normal" ? fs * 1.2 : parseFloat(cs.lineHeight);
      const h = Math.min(lh, fs * 1.25);
      const padL = parseFloat(cs.paddingLeft);
      const padT = parseFloat(cs.paddingTop);
      const bL = parseFloat(cs.borderLeftWidth);
      const bT = parseFloat(cs.borderTopWidth);
      let x;
      let y;
      if (isInput) {
        mirror.style.whiteSpace = "pre";
        mirror.style.width = "auto";
        mirror.style.padding = "0";
        mirror.textContent = value.slice(0, s);
        const before = mirror.getBoundingClientRect().width;
        mirror.textContent = value;
        const full = mirror.getBoundingClientRect().width;
        const inner = el.clientWidth - padL - parseFloat(cs.paddingRight);
        const align = cs.textAlign === "center" ? Math.max(0, (inner - full) / 2) : cs.textAlign === "right" || cs.textAlign === "end" ? Math.max(0, inner - full) : 0;
        x = bL + padL + align + before - el.scrollLeft;
        y = (el.offsetHeight - h) / 2;
      } else {
        mirror.style.whiteSpace = "pre-wrap";
        mirror.style.overflowWrap = "break-word";
        mirror.style.width = `${el.clientWidth}px`;
        mirror.style.padding = cs.padding;
        mirror.style.lineHeight = cs.lineHeight;
        mirror.style.boxSizing = "border-box";
        mirror.textContent = value.slice(0, s);
        marker.textContent = "​";
        mirror.appendChild(marker);
        x = bL + marker.offsetLeft - el.scrollLeft;
        y = bT + marker.offsetTop + (lh - h) / 2 - el.scrollTop;
        if (y < bT + padT - lh) return false;
      }
      caret.style.width = `${Math.max(1, k)}px`;
      caret.style.height = `${h * k}px`;
      caret.style.background = cs.color;
      caret.style.transform = `translate(${rect.left + x * k}px, ${rect.top + y * k}px)`;

      // Solid while the text or caret moves, like the native caret.
      const key = `${el.name}|${el.placeholder}|${value}|${s}`;
      if (key !== last) {
        last = key;
        caret.style.animation = "none";
        void caret.offsetWidth;
        caret.style.animation = "";
      }
      return true;
    };

    const tick = () => {
      let shown = false;
      try {
        shown = place();
      } catch {
        shown = false;
      }
      caret.style.display = shown ? "block" : "none";
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setup);
  else setup();
}
