// ═══════════════════════════════════════════════════════════════
//  GALLERY.JS  —  Page 4: Browse All Patients
//  Call drawGalleryPage() from your main draw() loop.
//  Clicking a mini chart sets gameIndex and goes to page 2.
// ═══════════════════════════════════════════════════════════════

// ── Scroll state
let galleryScrollY      = 0;
let galleryScrollTarget = 0;

// ── Hover state
let galleryHoveredIdx = -1;

// ── Layout constants (rebuilt each frame)
let GAL = {};

// ── Track where "back" on page 3 should return to
//    Set to 4 when entering from gallery, 2 when entering from game
let revealReturnPage = 2;

// ═══════════════════════════════════════════════════════════════
//  ENTRY POINT
// ═══════════════════════════════════════════════════════════════
function drawGalleryPage() {
  background(13, 27, 138);

  if (gameStudents.length === 0) {
    fill(255); textAlign(CENTER, CENTER); textSize(24);
    text('Loading...', width / 2, height / 2);
    return;
  }

  buildGalleryLayout();

  // Smooth scroll
  galleryScrollY = lerp(galleryScrollY, galleryScrollTarget, 0.12);

  drawGalleryHeader();
  drawGalleryGrid();
  drawGalleryScrollbar();
}

// ═══════════════════════════════════════════════════════════════
//  LAYOUT
// ═══════════════════════════════════════════════════════════════
function buildGalleryLayout() {
  const W = width, H = height;

  GAL.cols      = 6;
  GAL.padX      = W * 0.03;   // left/right page margin
  GAL.headerH   = H * 0.12;   // space for header at top
  GAL.gapX      = W * 0.012;  // horizontal gap between charts
  GAL.gapY      = H * 0.022;  // vertical gap between charts
  GAL.cellW     = (W - GAL.padX * 2 - GAL.gapX * (GAL.cols - 1)) / GAL.cols;
  GAL.cellH     = GAL.cellW * 0.72;  // aspect ratio
  GAL.gridTop   = GAL.headerH;

  // Total grid height
  const rows    = Math.ceil(gameStudents.length / GAL.cols);
  GAL.totalH    = rows * (GAL.cellH + GAL.gapY);
  GAL.maxScroll = max(0, GAL.totalH - (H - GAL.gridTop - H * 0.02));
}

// ═══════════════════════════════════════════════════════════════
//  HEADER
// ═══════════════════════════════════════════════════════════════
function drawGalleryHeader() {
  const W = width, H = height;

  noStroke();
  fill(255, 255, 255, 220);
  textAlign(LEFT, CENTER);
  textStyle(BOLD);
  textSize(min(W, H) * 0.034);
  text('Browse all patients!', GAL.padX, GAL.headerH * 0.38);

  fill(200, 215, 255, 170);
  textStyle(NORMAL);
  textSize(min(W, H) * 0.018);
  text('Click one to guess their major.  Scroll to see all ' + gameStudents.length + ' patients.',
    GAL.padX, GAL.headerH * 0.72);

  // Subtle separator line
  stroke(255, 255, 255, 30);
  strokeWeight(1);
  line(GAL.padX, GAL.headerH - 4, W - GAL.padX, GAL.headerH - 4);
}

// ═══════════════════════════════════════════════════════════════
//  GRID
// ═══════════════════════════════════════════════════════════════
function drawGalleryGrid() {
  const W = width, H = height;

  // Clip to grid area so charts don't draw over header
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(0, GAL.gridTop, W, H - GAL.gridTop);
  drawingContext.clip();

  galleryHoveredIdx = -1;

  for (let i = 0; i < gameStudents.length; i++) {
    const col = i % GAL.cols;
    const row = Math.floor(i / GAL.cols);

    const cx = GAL.padX + col * (GAL.cellW + GAL.gapX);
    const cy = GAL.gridTop + row * (GAL.cellH + GAL.gapY) - galleryScrollY;

    // Skip if completely off screen
    if (cy + GAL.cellH < GAL.gridTop || cy > H) continue;

    const hovered = mouseX > cx && mouseX < cx + GAL.cellW &&
                    mouseY > max(cy, GAL.gridTop) &&
                    mouseY < cy + GAL.cellH &&
                    mouseY > GAL.gridTop;

    if (hovered) galleryHoveredIdx = i;

    drawMiniChart(gameStudents[i], cx, cy, GAL.cellW, GAL.cellH, hovered, i + 1);
  }

  drawingContext.restore();
}

// ═══════════════════════════════════════════════════════════════
//  MINI CHART
// ═══════════════════════════════════════════════════════════════
function drawMiniChart(student, x, y, w, h, hovered, patientNum) {
  const Y_START = 18, Y_END = 42;

  // Card background
  noStroke();
  if (hovered) {
    fill(255, 255, 255, 28);
    // Hover outline
    stroke(245, 200, 66, 180);
    strokeWeight(2);
  } else {
    fill(255, 255, 255, 10);
  }
  rect(x, y, w, h, 6);
  noStroke();

  // Chart inner area (leave small padding inside card)
  const px = x + w * 0.10;  // chart left (room for y-axis labels)
  const py = y + h * 0.08;
  const pw = w * 0.86;
  const ph = h * 0.76;

  // Midnight line
  const midnightY = py + ph * (24 - Y_START) / (Y_END - Y_START);
  stroke(255, 230, 100, 60);
  strokeWeight(0.8);
  line(px, midnightY, px + pw, midnightY);
  noStroke();

  // Bars
  const nDays   = DAY_PAIRS.length;
  const barW    = pw / nDays * 0.65;
  const spacing = pw / nDays;

  for (let d = 0; d < nDays; d++) {
    const dayData = student.days[d];
    if (dayData.sleepRaw === null || dayData.wakeRaw === null) continue;

    let sleepH = dayData.sleepRaw < 18 ? dayData.sleepRaw + 24 : dayData.sleepRaw;
    let wakeH  = dayData.wakeRaw  < 18 ? dayData.wakeRaw  + 24 : dayData.wakeRaw;
    if (wakeH <= sleepH) wakeH += 24;
    sleepH = constrain(sleepH, Y_START, Y_END);
    wakeH  = constrain(wakeH,  Y_START, Y_END);

    const barCX = px + spacing * (d + 0.5);
    const y1    = py + ph * (sleepH - Y_START) / (Y_END - Y_START);
    const y2    = py + ph * (wakeH  - Y_START) / (Y_END - Y_START);
    const bh    = max(y2 - y1, 2);

    const col = MOOD_COLORS[dayData.bedMood] || MOOD_DEFAULT;
    noStroke();
    fill(col.r, col.g, col.b, hovered ? 220 : 180);
    rect(barCX - barW * 0.5, y1, barW, bh, 3);
  }

  // Patient number label
  noStroke();
  fill(255, 255, 255, hovered ? 220 : 130);
  textAlign(CENTER, BOTTOM);
  textStyle(hovered ? BOLD : NORMAL);
  textSize(w * 0.085);
  text('#' + patientNum, x + w * 0.5, y + h - 3);

  // Hover: "Click to guess!" overlay text
  if (hovered) {
    fill(245, 200, 66, 200);
    textAlign(CENTER, TOP);
    textStyle(BOLD);
    textSize(w * 0.082);
    text('Click to guess!', x + w * 0.5, y + 5);
  }
}

// ═══════════════════════════════════════════════════════════════
//  SCROLLBAR
// ═══════════════════════════════════════════════════════════════
function drawGalleryScrollbar() {
  if (GAL.maxScroll <= 0) return;

  const W = width, H = height;
  const trackX = W - 10;
  const trackY = GAL.gridTop + 4;
  const trackH = H - GAL.gridTop - 8;
  const thumbH = max(trackH * ((H - GAL.gridTop) / GAL.totalH), 30);
  const thumbY = trackY + (galleryScrollY / GAL.maxScroll) * (trackH - thumbH);

  noStroke();
  fill(255, 255, 255, 20);
  rect(trackX, trackY, 4, trackH, 2);
  fill(255, 255, 255, 80);
  rect(trackX, thumbY, 4, thumbH, 2);
}

// ═══════════════════════════════════════════════════════════════
//  MOUSE WHEEL
// ═══════════════════════════════════════════════════════════════
function handleGalleryWheel(event) {
  if (currentPage !== 4) return;
  galleryScrollTarget = constrain(
    galleryScrollTarget + event.delta * 0.6,
    0, GAL.maxScroll
  );
  return false;
}

// ═══════════════════════════════════════════════════════════════
//  CLICK
// ═══════════════════════════════════════════════════════════════
function handleGalleryClick() {
  if (galleryHoveredIdx < 0) return;

  // Jump to that student on page 2
  gameIndex         = galleryHoveredIdx;
  selectedMajor     = -1;
  majorScrollY      = 0;
  majorScrollTarget = 0;

  // Tell page 3's back button to return here
  revealReturnPage  = 4;

  currentPage = 2;
}
