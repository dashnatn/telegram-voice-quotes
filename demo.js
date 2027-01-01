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
  bars($("wave"), 36);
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
  $("edit").showModal();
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
$("edit").onclose = () => source.stop();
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
  $("msg").focus();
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
