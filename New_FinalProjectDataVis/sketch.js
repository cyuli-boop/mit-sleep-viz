// ═══════════════════════════════════════════════════════════════
//  SKETCH.JS  —  Main entry point
//  Pages: 1=home, 2=guess, 3=reveal, 4=gallery
// ═══════════════════════════════════════════════════════════════

const ASSETS = {
  bg:         'assets/HP_0019_background.png',
  texts:      'assets/HP_0007_texts.png',
  beaver:     'assets/HP_0008_beaver.png',
  leftF1:     'assets/HP_0004_leftscribbleframe1.png',
  leftF2:     'assets/HP_0001_leftscribbleframe2.png',
  rightF1:    'assets/HP_0002_rightscribbleframe2.png',
  rightF2:    'assets/HP_0003_rightscribbleframe1.png',
  starthere:  'assets/HP_0005_start-here.png',
  moon:       'assets/HP_0006_moon.png',
  sparkle:    'assets/HP_0009_sparkle-star.png',
  tinystar1:  'assets/HP_0013_tinystar-1.png',
  tinystar2:  'assets/HP_0012_tinystar-2.png',
  tinystar3:  'assets/HP_0011_tinystar-3.png',
  tinystar4:  'assets/HP_0010_tinystar-4.png',
  star1:      'assets/HP_0018_star-1.png',
  star2:      'assets/HP_0017_star-2.png',
  star3:      'assets/HP_0016_star-3.png',
  star4:      'assets/HP_0015_star-4.png',
  star5:      'assets/HP_0014_star-5.png',
  // ── Reveal page hand-drawn banners
  youre:      'assets/GamePageDraft_0000_you_re.png',
  correct:    'assets/GamePageDraft_0002_correct.png',
  incorrect:  'assets/GamePageDraft_0001_incorrect.png',
  //beaver
  lonelymajor: 'assets/cuteGraphic_0000_Layer-19.png',
};

const ITEM_DEFS = [
  { key:'star1',     x:0.0876, y:0.75,   nativeW:98,  nativeH:99,  displayScale:0.052, growFactor:1.25, clickable:false },
  { key:'star2',     x:0.34,   y:0.08,   nativeW:95,  nativeH:96,  displayScale:0.045, growFactor:1.25, clickable:false },
  { key:'star3',     x:0.7500, y:0.0400, nativeW:82,  nativeH:59,  displayScale:0.040, growFactor:1.25, clickable:false },
  { key:'star4',     x:0.880,  y:0.350,  nativeW:119, nativeH:118, displayScale:0.050, growFactor:1.25, clickable:false },
  { key:'star5',     x:0.460,  y:0.87,   nativeW:126, nativeH:116, displayScale:0.055, growFactor:1.25, clickable:false },
  { key:'tinystar1', x:0.23,   y:0.034,  nativeW:24,  nativeH:21,  displayScale:0.018, growFactor:1.50, clickable:false },
  { key:'tinystar2', x:0.05,   y:0.4,    nativeW:28,  nativeH:28,  displayScale:0.014, growFactor:1.50, clickable:false },
  { key:'tinystar3', x:0.520,  y:0.0260, nativeW:23,  nativeH:25,  displayScale:0.018, growFactor:1.50, clickable:false },
  { key:'tinystar4', x:0.95,   y:0.67,   nativeW:24,  nativeH:25,  displayScale:0.018, growFactor:1.50, clickable:false },
  { key:'sparkle',   x:0.390,  y:0.410,  nativeW:42,  nativeH:130, displayScale:0.020, growFactor:1.30, clickable:false },
  { key:'moon',      x:0.850,  y:0.820,  nativeW:199, nativeH:234, displayScale:0.1,   growFactor:1.15, clickable:false },
  { key:'starthere', x:0.660,  y:0.840,  nativeW:327, nativeH:174, displayScale:0.150, growFactor:1.12, clickable:true  },
];

const FRAME_INTERVAL_MS = 3000;

let imgs        = {};
let items       = [];
let frameIndex  = 0;
let lastFlipMs  = 0;
let sleepTable  = null;
let currentPage = 1;

// ─────────────────────────────────────────────────────────────────
//  p5 LIFECYCLE
// ─────────────────────────────────────────────────────────────────
function preload() {
  for (const [key, path] of Object.entries(ASSETS)) {
    imgs[key] = loadImage(path);
  }
  sleepTable = loadJSON('assets/sleep_data.json');
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  imageMode(CENTER);
  buildItems();
  lastFlipMs = millis();
  initGame(sleepTable);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  buildItems();
}

function buildItems() {
  items = ITEM_DEFS.map(def => {
    const baseW = def.displayScale * width;
    const baseH = baseW * (def.nativeH / def.nativeW);
    return { ...def, baseW, baseH, curW: baseW, curH: baseH };
  });
}

// ─────────────────────────────────────────────────────────────────
//  DRAW
// ─────────────────────────────────────────────────────────────────
function draw() {
  if      (currentPage === 1) drawHomePage();
  else if (currentPage === 2) drawGamePage();
  else if (currentPage === 3) drawRevealPage();
  else if (currentPage === 4) drawGalleryPage();
  else                        drawGalleryPage();
}

// ─────────────────────────────────────────────────────────────────
//  PAGE 1 — HOME
// ─────────────────────────────────────────────────────────────────
function drawHomePage() {
  imageMode(CORNER);
  image(imgs.bg, 0, 0, width, height);

  const beaverH = height * 0.9;
  const beaverW = beaverH * (imgs.beaver.width / imgs.beaver.height);
  imageMode(CENTER);
  image(imgs.beaver, width * 0.22, height * 0.5, beaverW, beaverH);

  const textsW = width * 0.6;
  const textsH = textsW * (imgs.texts.height / imgs.texts.width);
  image(imgs.texts, width * 0.65, height * 0.44, textsW, textsH);

  drawFrames();
  imageMode(CENTER);
  drawHoverItems();
}

function drawFrames() {
  const t = millis();
  if (t - lastFlipMs > FRAME_INTERVAL_MS) {
    frameIndex = 1 - frameIndex;
    lastFlipMs = t;
  }
  const lCur = frameIndex === 0 ? imgs.leftF1 : imgs.leftF2;
  const rCur = frameIndex === 0 ? imgs.rightF1 : imgs.rightF2;
  const lw   = height * (lCur.width / lCur.height);
  const rw   = height * (rCur.width / rCur.height);
  imageMode(CORNER);
  image(lCur, 0, 0, lw, height);
  image(rCur, width - rw, 0, rw, height);
}

function drawHoverItems() {
  for (const item of items) {
    const px = item.x * width;
    const py = item.y * height;
    const hover = dist(mouseX, mouseY, px, py) < item.curW * 0.85;
    const tW = hover ? item.baseW * item.growFactor : item.baseW;
    const tH = hover ? item.baseH * item.growFactor : item.baseH;
    item.curW = lerp(item.curW, tW, 0.12);
    item.curH = lerp(item.curH, tH, 0.12);
    image(imgs[item.key], px, py, item.curW, item.curH);
  }
}

// ─────────────────────────────────────────────────────────────────
//  CLICK HANDLER
// ─────────────────────────────────────────────────────────────────
function mousePressed() {
  if (currentPage === 1) {
    for (const item of items) {
      if (!item.clickable) continue;
      const px = item.x * width;
      const py = item.y * height;
      if (dist(mouseX, mouseY, px, py) < item.curW * 0.85) {
        currentPage = 2;
        break;
      }
    }
  } else if (currentPage === 2) {
    handleGameClick();
  } else if (currentPage === 3) {
    handleRevealClick();
  } else if (currentPage === 4) {
    handleGalleryClick();
  }
}

// ─────────────────────────────────────────────────────────────────
//  MOUSE WHEEL
// ─────────────────────────────────────────────────────────────────
function mouseWheel(event) {
  if (currentPage === 2) {
    // Page 2 major list scroll
    if (mouseX < GL.panelX || mouseX > GL.panelX + GL.panelW) return;
    if (mouseY < GL.panelY || mouseY > GL.confirmY) return;
    const btnH       = min(GL.panelH * 0.048, 32);
    const btnGap     = min(GL.panelH * 0.012, 8);
    const listStartY = GL.panelY + 70;
    const listH      = GL.confirmY - GL.confirmH * 0.5 - listStartY - 12;
    const totalH     = MAJORS_DEDUPED.length * (btnH + btnGap);
    const maxScroll  = max(0, totalH - listH);
    majorScrollTarget = constrain(majorScrollTarget + event.delta * 0.5, 0, maxScroll);
    return false;
  }
  if (currentPage === 3) {
    // Notepad scroll
    if (mouseX > width*0.04 && mouseX < width*0.40 &&
        mouseY > height*0.34 && mouseY < height*0.86) {
      notepadScrollTarget = constrain(notepadScrollTarget + event.delta * 0.4, 0, 600);
      return false;
    }
  }
  if (currentPage === 4) {
    return handleGalleryWheel(event);
  }
}

// ─────────────────────────────────────────────────────────────────
//  KEYBOARD
// ─────────────────────────────────────────────────────────────────
function keyPressed() {
  if (currentPage === 2) handleGameKey();
}