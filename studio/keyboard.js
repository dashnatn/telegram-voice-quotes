const kb = document.createElement("div");
kb.id = "keyboard";
const icons = {
  shift: '<path d="M2 13 12 3l10 10h-5.3v8H7.3v-8Z"/>',
  delete:
    '<path d="M2 12 9 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H9Z M11 9l6 6m0-6-6 6"/>',
  emoji:
    '<circle cx="12" cy="12" r="10"/><path d="M7.5 14.5q4.5 5.3 9 0M9 8.5v1M15 8.5v1"/>',
  enter: '<path d="M21 5v6q0 3-3 3H3m6-6-6 6 6 6"/>',
  globe:
    '<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.3" ry="10"/><path d="M2 12h20M4 6.5q8 2 16 0M4 17.5q8-2 16 0"/>',
  mic: '<rect x="8.5" y="1.5" width="7" height="13" rx="3.5"/><path d="M5 10.5a7 7 0 0 0 14 0M12 18v4M9 22h6"/>',
};
const svg = (name) => '<svg viewBox="0 0 24 24">' + icons[name] + "</svg>";
kb.innerHTML =
  '<div class="predict"><b></b><b></b><b></b></div><div class="rows"></div><div class="base">' +
  svg("globe") +
  svg("mic") +
  '</div><div class="pop"></div>';
document.querySelector("main").append(kb);
const layout = kb.querySelector(".rows"),
  pop = kb.querySelector(".pop");
let mode;
function swap(symbols) {
  mode = symbols;
  layout.replaceChildren();
  const rows = symbols
    ? [
        [..."1234567890"],
        [...'-/:;()$&@"'],
        ["#+=", ".", ",", "?", "!", "'", "delete"],
        ["ABC", "emoji", "space", "enter"],
      ]
    : [
        [..."qwertyuiop"],
        [..."asdfghjkl"],
        ["shift", ..."zxcvbnm", "delete"],
        ["123", "emoji", "space", "enter"],
      ];
  rows.forEach((row, n) => {
    const line = document.createElement("div");
    line.className = "line r" + n;
    row.forEach((symbol) => {
      const key = document.createElement("i");
      key.dataset.key = symbol.trim();
      if (icons[symbol]) key.innerHTML = svg(symbol);
      else key.textContent = symbol === "space" ? "" : symbol.trim();
      line.append(key);
    });
    layout.append(line);
  });
}
function suggestions(s) {
  const dict = {
    "": ["I", "The", "Yes"],
    W: ["“W”", "What", "Was"],
    Wa: ["“Wa”", "Was", "Wait"],
    Was: ["“Was”", "Was", "Wasn’t"],
    "Was ": ["it", "that", "the"],
    t: ["“t”", "the", "that"],
    th: ["“th”", "that", "the"],
    tha: ["“tha”", "that", "thanks"],
    that: ["“that”", "that", "that’s"],
    "Was that ": ["a", "your", "the"],
    a: ["“a”", "a", "an"],
    "Was that a ": ["bird", "dog", "frog"],
    b: ["“b”", "bird", "boat"],
    bi: ["“bi”", "bird", "big"],
    bir: ["“bir”", "bird", "birth"],
    bird: ["“bird”", "bird", "birds"],
  };
  return dict[s] || dict[s.split(" ").pop()] || ["I", "The", "Yes"];
}
const measure = document.createElement("canvas").getContext("2d");
measure.font = "16px Inter";
measure.letterSpacing = "0px";
window.drawKeyboard = (n, letter, phase, symbols, typed, closing) => {
  if (mode !== symbols) swap(symbols);
  kb.classList.toggle("caps", !typed || (typed === "W" && phase < 1));
  kb.classList.toggle("numbers", symbols);
  kb.style.transform = "translate3d(0," + (1 - n) * kb.offsetHeight + "px,0)";
  const bar = document.querySelector("#bar");
  bar.style.marginBottom = n * kb.offsetHeight + "px";
  bar.style.paddingBottom = 27 - 21 * n + "px";
  bar.style.setProperty("--home", 1 - Math.min(1, n * 5));
  bar.style.setProperty(
    "--caret",
    15 + measure.measureText(typed).width + "px",
  );
  bar.classList.toggle("raised", n > 0.25 && !closing);
  const draft = document.querySelector("#draft");
  draft.style.height = closing ? "0px" : n * 61 + "px";
  draft.style.opacity = Math.min(1, 2 * n);
  const chat = document.querySelector("#chat");
  chat.scrollTop = chat.scrollHeight;
  const choices = suggestions(typed);
  kb.querySelectorAll("b").forEach((el, i) => (el.textContent = choices[i]));
  pop.style.opacity = 0;
  kb.querySelectorAll("i").forEach((el) => {
    const hit =
      el.dataset.key === letter.toLowerCase() && phase >= 0 && phase < 1;
    el.classList.toggle("hit", hit);
    if (!hit || letter.length !== 1) return;
    const k = el.getBoundingClientRect(),
      r = kb.getBoundingClientRect();
    pop.textContent = letter;
    pop.style.left =
      Math.max(2, Math.min(r.width - 58, k.x - r.x + k.width / 2 - 28)) + "px";
    pop.style.top = k.y - r.y - 68 + "px";
    const p = Math.min(1, phase * 4, (1 - phase) * 3);
    pop.style.opacity = Math.min(1, p * 2);
    pop.style.transform =
      "translateY(" + (1 - p) * 10 + "px) scale(" + (0.76 + 0.24 * p) + ")";
  });
};
