const prefersStill = matchMedia("(prefers-reduced-motion: reduce)");
const motionAllowed = () => !prefersStill.matches && document.documentElement.dataset.motion !== "off";
function animateIn(element, distance = 12) {
  if (motionAllowed() && element.animate) {
    element.animate([{opacity:.2,transform:"translateY("+distance+"px)"},{opacity:1,transform:"none"}],
      {duration:320,easing:"cubic-bezier(.18,.7,.25,1)"});
  }
}

for (const button of document.querySelectorAll("button[data-stage]")) {
  button.addEventListener("click",() => {
    for (const choice of document.querySelectorAll("button[data-stage]")) {
      const active = button === choice;
      const panel = document.getElementById(choice.dataset.stage+"-view");
      panel.hidden = !active;
      choice.setAttribute("aria-pressed",String(active));
      if (active) animateIn(panel,8);
    }
  });
}
for (const button of document.querySelectorAll("button[data-layout]")) {
  button.addEventListener("click",() => {
    const gallery = document.querySelector(".projects-grid");
    if (gallery.dataset.layout === button.dataset.layout) return;
    gallery.dataset.layout = button.dataset.layout;
    document.querySelectorAll("button[data-layout]").forEach(item => {
      item.setAttribute("aria-pressed",String(item===button));
    });
    gallery.querySelectorAll(".project").forEach(item => animateIn(item));
  });
}
for (const button of document.querySelectorAll("[data-filter]")) {
  button.addEventListener("click",() => {
    document.querySelectorAll("[data-filter]").forEach(b => b.setAttribute("aria-pressed",String(b===button)));
    for (const item of document.querySelectorAll(".resources li")) {
      item.hidden=button.dataset.filter!=="all" && item.dataset.type!==button.dataset.filter;
      if (!item.hidden) animateIn(item);
    }
  });
}
const composer = document.querySelector(".composer");
composer?.addEventListener("submit",event => {
  event.preventDefault();
  const input = composer.querySelector("input");
  const message = input.value.trim();
  if (!message) { input.focus(); return; }
  for (const screen of document.querySelectorAll(".messages")) {
    const bubble = document.createElement("span");
    bubble.className="sent";
    bubble.textContent=message;
    screen.append(bubble);
    screen.scrollTop=screen.scrollHeight;
    animateIn(bubble,18);
  }
  input.value="";
  input.focus();
});
const results = document.querySelector("#results");
if (results) {
  const models=JSON.parse(results.textContent);
  const controls=[...document.querySelectorAll(".selectors select")];
  const chart=document.querySelector(".bars");
  function updateChart() {
    const model=models.find(item => controls.every(field => String(item[field.name])===field.value));
    const previous=new Map([...chart.children].map(row => [row.firstElementChild.textContent,row.getBoundingClientRect().top]));
    model.scores.forEach(([word,score],i) => {
      const row=chart.children[i];
      row.firstElementChild.textContent=word;
      row.querySelector("i").style.setProperty("--value",score*100+"%");
      row.querySelector("output").textContent=score.toLocaleString(document.documentElement.lang,{minimumFractionDigits:3,maximumFractionDigits:3});
      const last=previous.get(word);
      animateIn(row,last===undefined ? 13 : last-row.getBoundingClientRect().top);
    });
  }
  controls.forEach(control => control.addEventListener("change",updateChart));
  updateChart();
}
document.querySelector(".print")?.addEventListener("click",() => window.print());

// The alternate language opens the same section when it has a stable anchor.
const language=document.querySelector(".language");
if(language) {
  const alternate=language.getAttribute("href");
  function updateLanguageLink(){language.href=alternate+location.hash;}
  updateLanguageLink();window.addEventListener("hashchange",updateLanguageLink);
}
