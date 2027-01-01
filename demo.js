const $ = (id) => document.getElementById(id);
const ctx = new AudioContext(),
  time = (t) => {
    const n = Math.round(t * 10);
    return (
      Math.floor(n / 600) +
      ":" +
      String(Math.floor(n / 10) % 60).padStart(2, "0") +
      (n % 10 ? "." + (n % 10) : "")
    );
  };
let source, a, b, d, reply, active, drag;
const clamp = (x, min, max) => Math.max(min, Math.min(x, max));
function bars(el, n, start, end) {
  el.replaceChildren(
    ...source.peaks(n, start, end).map((x) => {
      const bar = document.createElement("span");
      bar.style.height = 10 + 90 * x + "%";
      return bar;
    }),
  );
}
function paint(el, lo, hi) {
  Array.from(el.children).forEach((bar, i) =>
    bar.classList.toggle(
      "on",
      i >= lo * el.childElementCount && i < hi * el.childElementCount,
    ),
  );
}
function icon(button, on = false) {
  button.innerHTML =
    '<svg width="20" height="20" viewBox="0 0 20 20"><path fill="currentColor" d="' +
    (on
      ? "M4 3h4v14H4zm8 0h4v14h-4z"
      : "M5 2Q5 1 7 2L18 9Q19 10 18 11L7 18Q5 19 5 18Z") +
    '"/></svg>';
}
async function load(data) {
  const buffer = await ctx.decodeAudioData(data);
  if (buffer.duration < 0.5) throw Error("Choose a longer audio file");
  source?.stop();
  source = new VoiceSource(ctx, buffer, Date.now());
  d = source.duration;
  $("duration").textContent = time(d);
  bars($("wave"), 29);
  bars($("large"), 70);
  icon($("listen"));
  icon($("preview"));
  $("chat")
    .querySelectorAll(".new")
    .forEach((x) => x.remove());
  clearDraft();
}
function play(btn, el, clip) {
  if (active === btn) return source.stop();
  source.play(
    clip,
    (p) => {
      paint(el, 0, el === $("large") ? (a + p * (b - a)) / d : p);
      if (el === $("wave")) $("duration").textContent = time(p * d);
    },
    () => {
      active = null;
      icon(btn);
      paint(el, 0, 0);
      if (el === $("large")) update();
      $("duration").textContent = time(d);
    },
  );
  active = btn;
  icon(btn, true);
}
function update() {
  $("range").style.left = (a / d) * 100 + "%";
  $("range").style.width = ((b - a) / d) * 100 + "%";
  $("times").textContent =
    time(a) + " – " + time(b) + "  ·  " + Number((b - a).toFixed(2)) + " s";
  paint($("large"), a / d, b / d);
}
function openEditor() {
  if (!source) return;
  source.stop();
  a = reply?.start ?? 0;
  b = reply?.end ?? d;
  update();
  $("edit").show();
  $("chat").inert = $("bar").inert = true;
  const from = $("note").getBoundingClientRect(),
    to = $("edit").getBoundingClientRect();
  $("edit").animate(
    [
      {
        transform: `translate(${from.left + from.width / 2 - to.left - to.width / 2}px,${from.top + from.height / 2 - to.top - to.height / 2}px) scale(.57,.34)`,
        opacity: 0.1,
      },
      { transform: "translateY(-3px) scale(1.015)", opacity: 1, offset: 0.77 },
      { transform: "none", opacity: 1 },
    ],
    { duration: 420, easing: "cubic-bezier(.22,.74,.28,1)" },
  );
}
$("quote").onclick = $("wave").onclick = openEditor;
$("listen").onclick = () =>
  source && play($("listen"), $("wave"), source.interval(0, d));
$("preview").onclick = () =>
  play($("preview"), $("large"), source.interval(a, b));
const sel = $("selection");
sel.onpointerdown = (e) => {
  source.stop();
  const box = sel.getBoundingClientRect(),
    x = ((e.clientX - box.left) / box.width) * d;
  const side =
    Math.abs(x - a) < d * 0.06
      ? "left"
      : Math.abs(x - b) < d * 0.06
        ? "right"
        : x < a
          ? "left"
          : x > b
            ? "right"
            : "move";
  drag = { side, x, a, b, box };
  sel.setPointerCapture(e.pointerId);
};
sel.onpointermove = (e) => {
  if (!drag) return;
  const x = ((e.clientX - drag.box.left) / drag.box.width) * d;
  const snap = (v) => Math.round(v * 10) / 10;
  if (drag.side === "left") a = clamp(snap(x), 0, b - 0.5);
  else if (drag.side === "right") b = clamp(snap(x), a + 0.5, d);
  else {
    const delta = clamp(snap(x - drag.x), -drag.a, d - drag.b);
    a = Math.max(0, drag.a + delta);
    b = Math.min(d, drag.b + delta);
  }
  update();
};
sel.onlostpointercapture = () => (drag = null);
$("edit").onclose = () => {
  $("chat").inert = $("bar").inert = false;
  source.stop();
};
$("veil").onclick = () => $("edit").close();
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && $("edit").open) $("edit").close();
});
$("cancel").onclick = () => $("edit").close();
function snippet(clip) {
  const btn = document.createElement("button");
  btn.className = "snip";
  btn.innerHTML =
    "<i></i><div>Maya · " +
    time(clip.start) +
    " – " +
    time(clip.end) +
    '<div class="clip"></div></div>';
  const el = btn.querySelector(".clip"),
    control = btn.firstChild;
  icon(control);
  bars(el, 32, clip.start, clip.end);
  btn.onclick = () => play(control, el, clip);
  return btn;
}
function clearDraft() {
  reply = null;
  $("draft").replaceChildren();
}
$("done").onclick = () => {
  reply = source.interval(a, b);
  $("edit").close();
  const cancel = document.createElement("button");
  cancel.textContent = "×";
  cancel.onclick = clearDraft;
  $("draft").replaceChildren(snippet(reply), cancel);
  $("bar").inert = false;
  $("msg").focus({ preventScroll: true });
};
const input = $("msg"),
  send = $("send");
input.oninput = () => (send.disabled = !input.value.trim());
input.oninput();
input.onkeydown = (e) => {
  if (e.key === "Enter" && !e.isComposing) send.click();
};
send.onclick = () => {
  source?.stop();
  const bubble = document.createElement("article");
  bubble.className = "mine new";
  if (reply) bubble.append(snippet(reply));
  bubble.append(input.value.trim());
  bubble.insertAdjacentHTML("beforeend", "<small>9:41 <em>✓✓</em></small>");
  $("chat").append(bubble);
  clearDraft();
  input.value = "";
  input.oninput();
  $("chat").scrollTop = $("chat").scrollHeight;
};
$("file").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    await load(await file.arrayBuffer());
  } catch {
    alert("Choose a playable audio file of at least 0.5 seconds.");
  }
};
load(Uint8Array.from(atob(window.noteData), (x) => x.charCodeAt(0)).buffer);

// Rounded-rectangle lens. The normal of the nearest edge displaces the
// backdrop along the outer few pixels, leaving the center optically flat.
function glass(node, id) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.style.cssText = "position:absolute;pointer-events:none;width:0;height:0";
  svg.setAttribute("aria-hidden", "true");
  document.body.append(svg);
  let prev = "";
  new ResizeObserver(() => {
    const w = node.offsetWidth,
      h = node.offsetHeight;
    if (!w || !h || prev === w + "x" + h) return;
    prev = w + "x" + h;
    const r = Math.min(
      w / 2,
      h / 2,
      parseFloat(getComputedStyle(node).borderRadius),
    );
    const canvas = document.createElement("canvas");
    canvas.width = w * 2;
    canvas.height = h * 2;
    const c = canvas.getContext("2d"),
      im = c.createImageData(2 * w, 2 * h);
    for (let i = 0; i < 4 * w * h; i++) {
      const x = ((i % (2 * w)) + 0.5 - w) / 2,
        y = (Math.floor(i / (2 * w)) + 0.5 - h) / 2;
      const dx = Math.sign(x) * Math.max(0, Math.abs(x) - w / 2 + r);
      const dy = Math.sign(y) * Math.max(0, Math.abs(y) - h / 2 + r);
      const l = Math.hypot(dx, dy),
        t = Math.max(0, Math.min(1, (r - l) / Math.min(r * 0.48, 11)));
      const amount = (125 * Math.pow(1 - t, 2)) / (l || 1);
      im.data[4 * i] = 128 - dx * amount;
      im.data[4 * i + 1] = 128 - dy * amount;
      im.data[4 * i + 3] = 255;
    }
    c.putImageData(im, 0, 0);
    svg.innerHTML = `<defs><filter id="lens${id}" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB"><feImage href="${canvas.toDataURL()}" width="${w}" height="${h}" preserveAspectRatio="none" result="normal"/><feDisplacementMap in="SourceGraphic" in2="normal" scale="19" xChannelSelector="R" yChannelSelector="G"/></filter></defs>`;
    if (navigator.userAgent.includes("Chrome"))
      node.style.backdropFilter = `url(#lens${id}) blur(${node.id === "edit" ? 10 : 3.2}px) saturate(1.65) brightness(1.35)`;
  }).observe(node);
}
document
  .querySelectorAll("nav button,nav>div,#field,#bar label,#send,#edit,#quote")
  .forEach(glass);
sel.addEventListener("pointermove", (e) => {
  if (drag)
    $("edit").style.setProperty(
      "--light",
      e.clientX - $("edit").getBoundingClientRect().left + "px",
    );
});

// Safari can pan and shrink the visual viewport while the layout viewport stays put.
const handset = matchMedia(
  "(max-width:479px), (pointer:coarse) and (max-height:500px)",
);
const device = $("device"),
  chat = $("chat");
let scheduledViewport;
function followViewport() {
  cancelAnimationFrame(scheduledViewport);
  scheduledViewport = requestAnimationFrame(() => {
    if (!handset.matches || !window.visualViewport) return;
    const v = window.visualViewport;
    if (Math.abs(v.scale - 1) > 0.02) return;
    const pinned = chat.scrollHeight - chat.scrollTop - chat.clientHeight < 24;
    device.style.setProperty("--visible-top", v.offsetTop + "px");
    device.style.setProperty("--visible-height", v.height + "px");
    device.classList.toggle("ime", innerHeight - v.height > 90);
    device.classList.toggle("short", v.height < 310);
    if (pinned || document.activeElement === input)
      chat.scrollTop = chat.scrollHeight;
  });
}
for (const type of ["scroll", "resize"])
  window.visualViewport?.addEventListener(type, followViewport);
window.addEventListener("resize", followViewport);
input.addEventListener("focus", followViewport);
input.addEventListener("blur", followViewport);
followViewport();
if (handset.matches) chat.scrollTop = chat.scrollHeight;

// A touchscreen uses its own keyboard feedback. Only add clicks for a physical keyboard.
if (
  matchMedia("(pointer:fine)").matches &&
  !navigator.maxTouchPoints &&
  window.keySamples
) {
  const sounds = new Map();
  for (const [name, bytes] of Object.entries(window.keySamples)) {
    ctx
      .decodeAudioData(
        Uint8Array.from(atob(bytes), (c) => c.charCodeAt(0)).buffer,
      )
      .then((buffer) => sounds.set(name, buffer))
      .catch(() => {});
  }
  input.addEventListener("keydown", (event) => {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.isComposing ||
      event.repeat
    )
      return;
    const key = event.key;
    if (key.length !== 1 && key !== "Backspace") return;
    const name =
      key === " "
        ? "space"
        : key === "Backspace"
          ? "mode"
          : Math.random() > 0.5
            ? "tap"
            : "soft";
    if (!sounds.has(name)) return;
    ctx.resume();
    const click = ctx.createBufferSource(),
      level = ctx.createGain();
    click.buffer = sounds.get(name);
    click.playbackRate.value =
      (name === "space" ? 0.79 : 0.92) * (0.92 + Math.random() * 0.12);
    level.gain.value = 0.65;
    click.connect(level).connect(ctx.destination);
    click.start();
  });
}
