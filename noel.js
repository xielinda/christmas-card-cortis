const recipient = "you"; // 在这里换成对方的名字

const canvas = document.querySelector("#tree");
const ctx = canvas.getContext("2d");
const greeting = document.querySelector("#greeting");
const code = document.querySelector("#code");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

document.querySelector("#recipient").textContent =
  recipient ? `for ${recipient}` : "";

const random = (min, max) => min + Math.random() * (max - min);
const clamp = value => Math.max(0, Math.min(1, value));
const mix = (a, b, fraction) => a + (b - a) * fraction;
const colors = ["#ff559f", "#ff92cd", "#ffd7ec", "#fff4fa"];
const particles = [];

function addParticle(x, y, color, delay = 0) {
  const angle = random(0, Math.PI * 2);
  const distance = random(130, 390);

  particles.push({
    x,
    y,
    color,
    delay: delay + random(0, 0.4),
    fromX: 320 + Math.cos(angle) * distance,
    fromY: 285 + Math.sin(angle) * distance,
    size: random(0.65, 2.4),
    phase: random(0, Math.PI * 2)
  });
}

// 五层枝叶。
for (let tier = 0; tier < 5; tier++) {
  for (let i = 0; i < 275; i++) {
    const depth = Math.sqrt(Math.random());
    const width = depth * (72 + tier * 27);

    addParticle(
      320 + random(-width, width),
      105 + tier * 66 + 125 * depth,
      colors[i % colors.length],
      tier * 0.055
    );
  }
}

// 树干。
for (let i = 0; i < 85; i++) {
  addParticle(random(299, 341), random(456, 519), "#ffc0dc");
}

// 发光丝带。
for (let i = 0; i < 420; i++) {
  const depth = i / 419;
  const x = 320 + Math.sin(depth * Math.PI * 8.5) * (22 + depth * 146);

  addParticle(
    x + random(-3, 3),
    131 + depth * 311 + random(-3, 3),
    i % 3 ? "#ff9bd3" : "#fff6d4",
    0.6 + depth * 0.63
  );
}

// 树顶的五角星。
for (let i = 0; i < 110; i++) {
  const edge = i / 11;
  const corner = Math.floor(edge);
  const a = corner * Math.PI / 5 - Math.PI / 2;
  const b = a + Math.PI / 5;
  const outer = corner % 2 === 0;
  const r1 = outer ? 37 : 15;
  const r2 = outer ? 15 : 37;

  addParticle(
    320 + mix(Math.cos(a) * r1, Math.cos(b) * r2, edge % 1),
    75 + mix(Math.sin(a) * r1, Math.sin(b) * r2, edge % 1),
    "#fff0b9",
    0.8
  );
}

// 每种颜色只画一次光晕，之后每一帧重复使用。
const sprites = new Map();

function glowSprite(color) {
  if (!sprites.has(color)) {
    const sprite = document.createElement("canvas");
    sprite.width = 48;
    sprite.height = 48;

    const pen = sprite.getContext("2d");
    const glow = pen.createRadialGradient(24, 24, 0, 24, 24, 24);
    glow.addColorStop(0, "#fffaf3");
    glow.addColorStop(0.17, color);
    glow.addColorStop(0.4, color + "50");
    glow.addColorStop(1, color + "00");

    pen.fillStyle = glow;
    pen.fillRect(0, 0, 48, 48);
    sprites.set(color, sprite);
  }

  return sprites.get(color);
}

const stars = Array.from({ length: 95 }, () => ({
  x: random(0, 640),
  y: random(0, 560),
  phase: random(0, Math.PI * 2)
}));

const message = recipient ? `Merry Christmas, ${recipient}!` : "Merry Christmas!";
const characters = [...[
  "// Christmas Eve",
  "const tree = new Pine();",
  "tree.formFrom(stardust);",
  `write(${JSON.stringify(message)});`
].join("\n")];

let start;
let previousCount = -1;

function animate(now) {
  start ??= now;
  const t = reduceMotion ? 100 : (now - start) / 1000;

  ctx.clearRect(0, 0, 640, 560);
  ctx.globalCompositeOperation = "lighter";

  for (const star of stars) {
    ctx.globalAlpha = 0.19 + 0.16 * Math.sin(star.phase + t * 1.25);
    ctx.drawImage(glowSprite("#fdb3e5"), star.x - 4, star.y - 4, 8, 8);
  }

  for (const point of particles) {
    const progress = clamp((t - point.delay) / 2.15);
    if (progress === 0) continue;

    const ease = 1 - (1 - progress) ** 3;
    const swirl = Math.sin(progress * Math.PI) * 56;
    const x = mix(point.fromX, point.x, ease) + Math.cos(point.phase) * swirl;
    const y = mix(point.fromY, point.y, ease) + Math.sin(point.phase) * swirl;
    const twinkle = (0.5 + 0.5 * Math.sin(point.phase + t * 2.8)) ** 3;
    const size = point.size * (4.5 + 4 * twinkle);

    ctx.globalAlpha = (0.52 + 0.46 * twinkle) * clamp(progress * 5);
    ctx.drawImage(glowSprite(point.color), x - size / 2, y - size / 2, size, size);
  }

  if (t >= 3.55) greeting.classList.add("reveal");

  const count = Math.min(
    characters.length,
    Math.floor(Math.max(0, t - 5.85) * 30)
  );

  if (count !== previousCount) {
    code.textContent = characters.slice(0, count).join("");
    previousCount = count;
  }

  if (!reduceMotion) requestAnimationFrame(animate);
}

const player = document.querySelector("#song");
const status = document.querySelector("#audio-status");
const openCard = document.querySelector("#open-card");
let started = false;

function startCard() {
  if (started) return;

  started = true;
  openCard.hidden = true;
  player.hidden = false;
  requestAnimationFrame(animate);
}

async function tryOpeningCard(fromClick = false) {
  openCard.disabled = true;

  try {
    await player.play();
  } catch (error) {
    if (!fromClick && error.name === "NotAllowedError") {
      openCard.hidden = false;
      openCard.disabled = false;
      return;
    }

    status.textContent = "音乐暂时无法播放。你可以按播放键重试。";
  }

  startCard();
}

openCard.addEventListener("click", () => tryOpeningCard(true));
tryOpeningCard();
