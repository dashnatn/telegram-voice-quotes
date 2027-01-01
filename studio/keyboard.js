const kb = document.createElement("div");
kb.id = "keyboard";
kb.innerHTML = '<div class="predict"><b>I</b><b>The</b><b>Yes</b></div>';
for (const row of ["qwertyuiop", "asdfghjkl", "⇧zxcvbnm⌫"]) {
  const r = document.createElement("div");
  for (const ch of row) {
    const key = document.createElement("i");
    key.textContent = ch;
    key.id = "key" + ch;
    if (ch === "⇧" || ch === "⌫") key.className = "mod";
    r.append(key);
  }
  kb.append(r);
}
kb.insertAdjacentHTML(
  "beforeend",
  '<div><i class="num">123</i><i class="space">space</i><i class="num">return</i></div><div class="base"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M8 14Q12 19 16 14M9 9v1M15 9v1"/></svg><svg viewBox="0 0 24 24"><rect x="8" y="2" width="8" height="13" rx="4"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/></svg></div>',
);
document.querySelector("main").append(kb);
window.drawKeyboard = (n, letter, prediction) => {
  const pad = 284 * n;
  kb.style.transform = "translateY(" + (284 - pad) + "px)";
  document.querySelector("#bar").style.marginBottom = pad + "px";
  document.querySelector("#bar").classList.toggle("raised", n > 0.05);
  const chat = document.querySelector("#chat");
  chat.scrollTop = chat.scrollHeight;
  kb.querySelectorAll("i").forEach((el) =>
    el.classList.toggle("hit", el.textContent === letter),
  );
  kb.querySelectorAll("b").forEach((el, i) => (el.textContent = prediction[i]));
  kb.classList.toggle("caps", !document.querySelector("#msg").value);
};
