// ═══════════════════════════════════════════════════════════════
//  GAME.JS  —  Page 2: The Guessing Game
// ═══════════════════════════════════════════════════════════════

const MAJOR_OPTIONS = [
  { label: 'Architecture (4)',         courses: ['4'] },
  { label: 'Art & Design (4-B)',       courses: ['4-B'] },
  { label: 'Aero/Astro (16)',          courses: ['16', '16-ENG'] },
  { label: 'Civil & Env. Eng. (1)',    courses: ['1', '1-ENG'] },
  { label: 'Mech. Eng. (2)',           courses: ['2', '2-A', '2-OE'] },
  { label: 'Chemistry (5)',            courses: ['5'] },
  { label: 'EECS / CS (6)',            courses: ['6-1', '6-3', '6-4', '6-5', '6-7', '6-9', '6-14'] },
  { label: 'Biology (7)',              courses: ['7'] },
  { label: 'Brain & Cog Sci (9)',      courses: ['9'] },
  { label: 'Chem-Bio Eng. (10)',       courses: ['10', '10-B'] },
  { label: 'Earth & Planetary (12)',   courses: ['12'] },
  { label: 'Economics (14)',           courses: ['14-1', '14-2'] },
  { label: 'Management (15)',          courses: ['15-1', '15-2'] },
  { label: 'Math (18)',                courses: ['18', '18-C'] },
  { label: 'Bio Eng. (20)',            courses: ['20'] },
  { label: 'Humanities & Eng. (21E)',  courses: ['21E', '21H'] },
  { label: 'Comp. Media Studies (CMS)',courses: ['CMS'] },
  { label: 'Materials Sci. (3)',       courses: ['3', '3-A'] },
  { label: 'Urban Planning (11)',      courses: ['11'] },
  { label: 'Physics (8)',              courses: ['8'] },
];

const MAJORS_DEDUPED = MAJOR_OPTIONS.filter((m, i, arr) =>
  arr.findIndex(x => x.label === m.label) === i
);

const MOOD_COLORS = {
  happy:          { r: 255, g: 220, b: 80,  a: 200 },
  calm:           { r: 200, g: 230, b: 120, a: 200 },
  excited:        { r: 255, g: 200, b: 40,  a: 200 },
  exhausted:      { r: 100, g: 160, b: 220, a: 200 },
  stressed:       { r: 80,  g: 130, b: 210, a: 200 },
  dead:           { r: 50,  g: 80,  b: 180, a: 200 },
  anxious:        { r: 140, g: 100, b: 200, a: 200 },
  sick:           { r: 150, g: 190, b: 210, a: 200 },
  'late (panik)': { r: 60,  g: 200, b: 230, a: 200 },
  refreshed:      { r: 220, g: 240, b: 100, a: 200 },
  groggy:         { r: 110, g: 150, b: 200, a: 200 },
};
const MOOD_DEFAULT = { r: 160, g: 160, b: 200, a: 150 };

const Y_START = 18;
const Y_END   = 42;

const DAY_PAIRS = [
  { day: 'Mon', sleepKey: 'sun_sleep', wakeKey: 'mon_wake', moodIdx: 1 },
  { day: 'Tue', sleepKey: 'mon_sleep', wakeKey: 'tue_wake', moodIdx: 2 },
  { day: 'Wed', sleepKey: 'tue_sleep', wakeKey: 'wed_wake', moodIdx: 3 },
  { day: 'Thu', sleepKey: 'wed_sleep', wakeKey: 'thu_wake', moodIdx: 4 },
  { day: 'Fri', sleepKey: 'thu_sleep', wakeKey: 'fri_wake', moodIdx: 5 },
  { day: 'Sat', sleepKey: 'fri_sleep', wakeKey: 'sat_wake', moodIdx: 6 },
  { day: 'Sun', sleepKey: 'sat_sleep', wakeKey: 'sun_wake', moodIdx: 0 },
];

let gameStudents  = [];
let gameIndex     = 0;
let selectedMajor = -1;
let gamePhase     = 'guess';

let leftArrowHover  = false;
let rightArrowHover = false;
let confirmHover    = false;
let majorHovers     = [];

let GL = {};

let majorScrollY      = 0;
let majorScrollTarget = 0;

// ═══════════════════════════════════════════════════════════════
//  INIT
// ═══════════════════════════════════════════════════════════════
function initGame(data) {
  gameStudents = [];
  const rows = Array.isArray(data) ? data : Object.values(data);

  for (const r of rows) {
    const g = (key) => (r[key] !== undefined && r[key] !== null)
                       ? r[key].toString().trim() : '';

    const hasSleep = DAY_PAIRS.some(dp => {
      const v = g(dp.sleepKey);
      return v !== '' && !isNaN(parseFloat(v));
    });
    if (!hasSleep) continue;

    const student = {
      id:        g('id'),
      major_raw: g('major_raw'),
      major:     g('major'),
      minor:     g('minor'),
      context:   g('context'),
      cause:     g('latest_night_cause'),
      classes:   g('num_classes'),
      caffeine:  g('caffeine'),
      napper:    g('napper'),
      pre_bed:   g('pre_bed_activity'),
      melatonin: g('melatonin'),

      days: DAY_PAIRS.map(dp => {
        const sv = parseFloat(g(dp.sleepKey));
        const wv = parseFloat(g(dp.wakeKey));
        const bedMood  = g(`bed_d${dp.moodIdx}`).toLowerCase();
        const wakeMood = g(`wake_d${dp.moodIdx}`).toLowerCase();
        return {
          day:      dp.day,
          sleepRaw: isNaN(sv) ? null : sv,
          wakeRaw:  isNaN(wv) ? null : wv,
          bedMood,
          wakeMood,
        };
      }),
    };

    gameStudents.push(student);
  }

  gameIndex     = Math.floor(Math.random() * gameStudents.length);
  selectedMajor = -1;
  gamePhase     = 'guess';
  majorHovers   = new Array(MAJORS_DEDUPED.length).fill(false);

  console.log(`initGame: loaded ${gameStudents.length} students, starting at index ${gameIndex}`);
}

// ═══════════════════════════════════════════════════════════════
//  MAIN DRAW
// ═══════════════════════════════════════════════════════════════
function drawGamePage() {
  background(13, 27, 138);

  if (gameStudents.length === 0) {
    drawLoadingMessage();
    return;
  }

  buildLayout();
  updateHoverStates();

  const student = gameStudents[gameIndex];
  drawChartArea(student);
  drawMajorOptions();
  drawNavArrows();
  drawConfirmButton();
  drawDisclaimer();
}

// ═══════════════════════════════════════════════════════════════
//  LAYOUT
// ═══════════════════════════════════════════════════════════════
function buildLayout() {
  const W = width, H = height;

  GL.chartX      = W * 0.07;
  GL.chartY      = H * 0.14;
  GL.chartW      = W * 0.64;
  GL.chartH      = H * 0.80;

  GL.panelX      = W * 0.74;
  GL.panelY      = H * 0.08;
  GL.panelW      = W * 0.20;
  GL.panelH      = H * 0.84;

  GL.arrowY      = H * 0.1;
  GL.leftArrowX  = W * 0.62;
  GL.rightArrowX = W * 0.7;
  GL.arrowSize   = min(W, H) * 0.038;

  GL.confirmX    = GL.panelX + GL.panelW * 0.5;
  GL.confirmY    = H * 0.91;
  GL.confirmW    = GL.panelW * 0.72;
  GL.confirmH    = H * 0.065;
}

// ═══════════════════════════════════════════════════════════════
//  CHART
// ═══════════════════════════════════════════════════════════════
function fmtBarHour(h) {
  let norm = ((h % 24) + 24) % 24;
  const hr   = Math.floor(norm);
  const mn   = Math.round((norm - hr) * 60);
  const ampm = hr < 12 ? 'AM' : 'PM';
  const hr12 = hr === 0 ? 12 : hr > 12 ? hr - 12 : hr;
  return mn > 0
    ? `${hr12}:${mn.toString().padStart(2,'0')} ${ampm}`
    : `${hr12}:00 ${ampm}`;
}

function drawChartArea(student) {
  const { chartX, chartY, chartW, chartH } = GL;

  noStroke();
  fill(255, 255, 255, 10);
  rect(chartX, chartY, chartW, chartH, 12);

  const hourLabels = [18, 20, 22, 0, 2, 4, 6, 8, 10, 12, 14, 16, 18];
  const labelTexts = ['6 PM','8 PM','10 PM','midnight','2 AM','4 AM',
                      '6 AM','8 AM','10 AM','12 PM','2 PM','4 PM','6 PM'];

  textAlign(RIGHT, CENTER);
  textSize(min(width, height) * 0.018);

  for (let i = 0; i < hourLabels.length; i++) {
    let h     = hourLabels[i];
    let hNorm = h < 18 ? h + 24 : h;
    let y     = chartY + chartH * (hNorm - Y_START) / (Y_END - Y_START);
    let isMidnight = h === 0;

    stroke(255, 255, 255, isMidnight ? 120 : 35);
    strokeWeight(isMidnight ? 1.5 : 0.8);
    line(chartX, y, chartX + chartW, y);

    noStroke();
    if (isMidnight) {
      fill(255, 230, 100, 200);
      textStyle(BOLD);
    } else {
      fill(255, 255, 255, 130);
      textStyle(NORMAL);
    }
    text(labelTexts[i], chartX - 8, y);
  }

  const nDays   = DAY_PAIRS.length;
  const barW    = chartW / nDays * 0.62;
  const spacing = chartW / nDays;

  // Font sizes for bar labels — scaled to bar width
  const timeFontSz  = min(barW * 0.13, min(width, height) * 0.014);
  const moodFontSz  = min(barW * 0.11, min(width, height) * 0.012);
  const durFontSz   = min(barW * 0.12, min(width, height) * 0.013);

  for (let d = 0; d < nDays; d++) {
    const dayData = student.days[d];
    const barCX   = chartX + spacing * (d + 0.5);

    // Day label below chart
    noStroke();
    fill(255, 255, 255, 180);
    textAlign(CENTER, TOP);
    textStyle(NORMAL);
    textSize(min(width, height) * 0.020);
    text(DAY_PAIRS[d].day, barCX, chartY + chartH + 8);

    if (dayData.sleepRaw === null || dayData.wakeRaw === null) continue;

    let sleepH = dayData.sleepRaw < 18 ? dayData.sleepRaw + 24 : dayData.sleepRaw;
    let wakeH  = dayData.wakeRaw  < 18 ? dayData.wakeRaw  + 24 : dayData.wakeRaw;
    if (wakeH <= sleepH) wakeH += 24;
    sleepH = constrain(sleepH, Y_START, Y_END);
    wakeH  = constrain(wakeH,  Y_START, Y_END);

    const y1 = chartY + chartH * (sleepH - Y_START) / (Y_END - Y_START);
    const y2 = chartY + chartH * (wakeH  - Y_START) / (Y_END - Y_START);
    const bh = max(y2 - y1, 4);

    const col = MOOD_COLORS[dayData.bedMood] || MOOD_DEFAULT;

    // Shadow
    noStroke();
    fill(0, 0, 0, 40);
    rect(barCX - barW * 0.5 + 3, y1 + 3, barW, bh, 8);

    // Main bar
    fill(col.r, col.g, col.b, col.a);
    rect(barCX - barW * 0.5, y1, barW, bh, 8);

    // Wake mood stripe at bottom
    const wCol    = MOOD_COLORS[dayData.wakeMood] || MOOD_DEFAULT;
    const stripeH = min(bh * 0.25, 18);
    const isPositiveWake = ['happy','calm','excited','refreshed'].includes(dayData.wakeMood);
    fill(wCol.r, wCol.g, wCol.b, isPositiveWake ? 130 : wCol.a * 0.9);
    rect(barCX - barW * 0.5, y1 + bh - stripeH, barW, stripeH, 0, 0, 8, 8);

    // Inner glow
    fill(255, 255, 255, 30);
    rect(barCX - barW * 0.5 + 2, y1 + 2, barW - 4, min(bh * 0.3, 20), 6);

    // ── Clip labels to bar bounds so they never escape
    drawingContext.save();
    drawingContext.beginPath();
    drawingContext.rect(barCX - barW * 0.5, y1, barW, bh);
    drawingContext.clip();

    noStroke();
    textAlign(CENTER, TOP);
    textStyle(NORMAL);

    // Sleep time at the TOP of the bar
    fill(255, 255, 255, 220);
    textSize(timeFontSz);
    text(fmtBarHour(dayData.sleepRaw), barCX, y1 + 4);

    // Bed mood just below sleep time
    fill(255, 255, 255, 160);
    textSize(moodFontSz);
    text(dayData.bedMood, barCX, y1 + timeFontSz + 6);

    // Duration in the middle of the bar if tall enough
    const dur = wakeH - sleepH;
    const durH_ = Math.floor(dur);
    const durM_ = Math.round((dur - durH_) * 60);
    const durStr = durM_ > 0 ? `${durH_}h${durM_}m` : `${durH_}h`;
    if (bh > timeFontSz * 5) {
      fill(255, 255, 255, 180);
      textSize(durFontSz);
      textAlign(CENTER, CENTER);
      text(durStr, barCX, y1 + bh * 0.5);
    }

    // Wake mood just above wake time (inside bottom of bar)
    textAlign(CENTER, BOTTOM);
    textSize(moodFontSz);
    fill(255, 255, 255, 160);
    text(dayData.wakeMood, barCX, y2 - timeFontSz - 12);

    // Wake time at the BOTTOM of the bar
    fill(255, 255, 255, 220);
    textSize(timeFontSz);
    text(fmtBarHour(dayData.wakeRaw), barCX, y2 - timeFontSz - 2 + moodFontSz);

    drawingContext.restore();
  }

  // Chart header
  noStroke();
  textAlign(LEFT, BOTTOM);
  textSize(min(width, height) * 0.018);
  textStyle(NORMAL);
  fill(255, 200, 80, 180);
  text('Week of Apr 21-27, 2026', chartX, chartY - 38);

  textSize(min(width, height) * 0.032);
  textStyle(BOLD);
  fill(255, 255, 255, 220);
  text('Patient #' + (gameIndex + 1) + '\'s Sleep Schedule', chartX, chartY - 10);

  // drawMoodLegend();
}

function drawMoodLegend() {
  const lx = GL.chartX;
  const ly = GL.chartY + GL.chartH + 50;
  const sz = min(width, height) * 0.016;
  const sw = min(width, height) * 0.015;

  textSize(sw);
  textStyle(NORMAL);
  textAlign(LEFT, CENTER);

  const legendItems = [
    { label: 'happy / calm / excited', col: MOOD_COLORS.happy },
    { label: 'exhausted / stressed',   col: MOOD_COLORS.exhausted },
    { label: 'dead / anxious',         col: MOOD_COLORS.dead },
    { label: 'late (panik)!',          col: MOOD_COLORS['late (panik)'] },
  ];

  let lxi = lx;
  for (const item of legendItems) {
    noStroke();
    fill(item.col.r, item.col.g, item.col.b, 220);
    rect(lxi, ly - sz * 0.5, sz, sz, 3);
    fill(255, 255, 255, 160);
    text(item.label, lxi + sz + 5, ly);
    lxi += sz + textWidth(item.label) + 24;
    if (lxi > GL.chartX + GL.chartW) break;
  }

  fill(255, 255, 255, 100);
  textAlign(LEFT, TOP);
  text('top of bar = how they felt going to bed   |   bottom stripe = how they felt waking up',
    lx, ly + sz + 7);
}

// ═══════════════════════════════════════════════════════════════
//  MAJOR OPTIONS PANEL
// ═══════════════════════════════════════════════════════════════
function drawMajorOptions() {
  const { panelX, panelY, panelW, panelH } = GL;
  const btnH       = min(panelH * 0.048, 32);
  const btnGap     = min(panelH * 0.012, 8);
  const btnW       = panelW * 0.88;
  const btnX       = panelX + panelW * 0.06;
  const listStartY = panelY + 70;
  const listH      = GL.confirmY - GL.confirmH * 0.5 - listStartY - 12;

  majorScrollY = lerp(majorScrollY, majorScrollTarget, 0.15);

  noStroke();
  fill(255, 255, 255, 12);
  rect(panelX, panelY, panelW, GL.confirmY + GL.confirmH * 0.5 - panelY + 12, 12);

  fill(255, 255, 255, 220);
  textAlign(CENTER, TOP);
  textStyle(BOLD);
  textSize(min(width, height) * 0.026);
  text('Guess Their Major!', panelX + panelW * 0.5, panelY + 14);

  fill(255, 255, 200, 140);
  textStyle(NORMAL);
  textSize(min(width, height) * 0.014);
  text('(options simplified from actual responses)', panelX + panelW * 0.5, panelY + 42);

  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(panelX, listStartY, panelW, listH);
  drawingContext.clip();

  for (let i = 0; i < MAJORS_DEDUPED.length; i++) {
    const by      = listStartY + i * (btnH + btnGap) - majorScrollY;
    const hover   = majorHovers[i];
    const selected = selectedMajor === i;

    if (by + btnH < listStartY || by > listStartY + listH) continue;

    noStroke();
    if (selected)     fill(245, 200, 66, 230);
    else if (hover)   fill(255, 255, 255, 45);
    else              fill(255, 255, 255, 18);
    rect(btnX, by, btnW, btnH, 6);

    if (selected) fill(20, 20, 60, 255);
    else          fill(255, 255, 255, 210);
    textAlign(LEFT, CENTER);
    textStyle(selected ? BOLD : NORMAL);
    textSize(min(width, height) * 0.017);
    text(MAJORS_DEDUPED[i].label, btnX + 12, by + btnH * 0.5);
  }

  drawingContext.restore();

  const totalH    = MAJORS_DEDUPED.length * (btnH + btnGap);
  const maxScroll = max(0, totalH - listH);
  if (maxScroll > 0) {
    const trackX = panelX + panelW - 8;
    const thumbH = max(listH * (listH / totalH), 30);
    const thumbY = listStartY + (majorScrollY / maxScroll) * (listH - thumbH);
    noStroke();
    fill(255, 255, 255, 30);
    rect(trackX, listStartY, 4, listH, 2);
    fill(255, 255, 255, 100);
    rect(trackX, thumbY, 4, thumbH, 2);
  }
}

// ═══════════════════════════════════════════════════════════════
//  NAV ARROWS
// ═══════════════════════════════════════════════════════════════
function drawNavArrows() {
  const { leftArrowX, rightArrowX, arrowY, arrowSize } = GL;

  noStroke();
  fill(255, 255, 255, leftArrowHover ? 220 : 140);
  drawArrowButton(leftArrowX, arrowY, arrowSize, 'left');

  fill(255, 255, 255, rightArrowHover ? 220 : 140);
  drawArrowButton(rightArrowX, arrowY, arrowSize, 'right');

  fill(255, 255, 255, 160);
  textAlign(CENTER, CENTER);
  textStyle(NORMAL);
  textSize(min(width, height) * 0.018);
  text(`${gameIndex + 1} / ${gameStudents.length}`,
    (leftArrowX + rightArrowX) * 0.5, arrowY - GL.arrowSize * 0.1);
}

function drawArrowButton(cx, cy, size, dir) {
  push();
  translate(cx, cy);
  if (dir === 'left') scale(-1, 1);
  beginShape();
  vertex(-size * 0.5, -size * 0.35);
  vertex(size * 0.1,  -size * 0.35);
  vertex(size * 0.1,  -size * 0.6);
  vertex(size * 0.5,  0);
  vertex(size * 0.1,   size * 0.6);
  vertex(size * 0.1,   size * 0.35);
  vertex(-size * 0.5,  size * 0.35);
  endShape(CLOSE);
  pop();
}

// ═══════════════════════════════════════════════════════════════
//  CONFIRM BUTTON
// ═══════════════════════════════════════════════════════════════
function drawConfirmButton() {
  const { confirmX, confirmY, confirmW, confirmH } = GL;
  const canConfirm = selectedMajor >= 0;
  const hw = confirmW * 0.5, hh = confirmH * 0.5;

  noStroke();
  if (!canConfirm)       fill(255, 255, 255, 30);
  else if (confirmHover) fill(245, 200, 66, 240);
  else                   fill(245, 200, 66, 190);
  rect(confirmX - hw, confirmY - hh, confirmW, confirmH, 8);

  if (!canConfirm) fill(255, 255, 255, 80);
  else             fill(20, 20, 60, 255);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(min(width, height) * 0.022);
  text(canConfirm ? 'Confirm Guess →' : 'Select a major first', confirmX, confirmY);
}

// ═══════════════════════════════════════════════════════════════
//  DISCLAIMER
// ═══════════════════════════════════════════════════════════════
function drawDisclaimer() {
  noStroke();
  fill(255, 255, 255, 80);
  textAlign(LEFT, BOTTOM);
  textStyle(NORMAL);
  textSize(min(width, height) * 0.02);
  text('browse patients', GL.chartX + 700, height * 0.07);
}

// ═══════════════════════════════════════════════════════════════
//  HOVER DETECTION
// ═══════════════════════════════════════════════════════════════
function updateHoverStates() {
  const mx = mouseX, my = mouseY;

  leftArrowHover  = dist(mx, my, GL.leftArrowX,  GL.arrowY) < GL.arrowSize * 1.2;
  rightArrowHover = dist(mx, my, GL.rightArrowX, GL.arrowY) < GL.arrowSize * 1.2;

  const { confirmX, confirmY, confirmW, confirmH } = GL;
  confirmHover = mx > confirmX - confirmW * 0.5 &&
                 mx < confirmX + confirmW * 0.5 &&
                 my > confirmY - confirmH * 0.5 &&
                 my < confirmY + confirmH * 0.5;

  const btnH       = min(GL.panelH * 0.048, 32);
  const btnGap     = min(GL.panelH * 0.012, 8);
  const listStartY = GL.panelY + 70;
  const listH      = GL.confirmY - GL.confirmH * 0.5 - listStartY - 12;
  const btnW       = GL.panelW * 0.88;
  const btnX       = GL.panelX + GL.panelW * 0.06;

  for (let i = 0; i < MAJORS_DEDUPED.length; i++) {
    const by      = listStartY + i * (btnH + btnGap) - majorScrollY;
    const visible = by + btnH > listStartY && by < listStartY + listH;
    majorHovers[i] = visible &&
                     mx > btnX && mx < btnX + btnW &&
                     my > by   && my < by + btnH;
  }
}

// ═══════════════════════════════════════════════════════════════
//  MOUSE WHEEL
// ═══════════════════════════════════════════════════════════════
function mouseWheel(event) {
  if (currentPage !== 2) return;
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

// ═══════════════════════════════════════════════════════════════
//  CLICK HANDLER
// ═══════════════════════════════════════════════════════════════
function handleGameClick() {
  if (gameStudents.length === 0) return;

  if (leftArrowHover) {
    gameIndex = (gameIndex - 1 + gameStudents.length) % gameStudents.length;
    selectedMajor = -1; majorScrollY = 0; majorScrollTarget = 0;
    return;
  }
  if (rightArrowHover) {
    gameIndex = (gameIndex + 1) % gameStudents.length;
    selectedMajor = -1; majorScrollY = 0; majorScrollTarget = 0;
    return;
  }
  for (let i = 0; i < MAJORS_DEDUPED.length; i++) {
    if (majorHovers[i]) {
      selectedMajor = (selectedMajor === i) ? -1 : i;
      return;
    }
  }
  if (confirmHover && selectedMajor >= 0) {
    goToRevealPage();
    return;
  }
}

function handleGameKey() {
  if (keyCode === LEFT_ARROW) {
    gameIndex = (gameIndex - 1 + gameStudents.length) % gameStudents.length;
    selectedMajor = -1; majorScrollY = 0; majorScrollTarget = 0;
  } else if (keyCode === RIGHT_ARROW) {
    gameIndex = (gameIndex + 1) % gameStudents.length;
    selectedMajor = -1; majorScrollY = 0; majorScrollTarget = 0;
  }
}

// ═══════════════════════════════════════════════════════════════
//  TRANSITION TO REVEAL
// ═══════════════════════════════════════════════════════════════
function goToRevealPage() {
  window._gameGuess = {
    student:      gameStudents[gameIndex],
    guessedMajor: MAJORS_DEDUPED[selectedMajor],
    isCorrect:    checkGuessCorrect(gameStudents[gameIndex], MAJORS_DEDUPED[selectedMajor]),
  };
  currentPage = 3;
}

function checkGuessCorrect(student, guessedOption) {
  const actual = student.major.toUpperCase();
  return guessedOption.courses.some(c => actual.includes(c.toUpperCase()));
}

// ═══════════════════════════════════════════════════════════════
//  LOADING FALLBACK
// ═══════════════════════════════════════════════════════════════
function drawLoadingMessage() {
  background(13, 27, 138);
  fill(255, 100, 100, 200);
  textAlign(CENTER, CENTER);
  textSize(24);
  text(`Loading... (students: ${gameStudents.length})`, width / 2, height / 2);
  textSize(16);
  fill(255, 255, 255, 150);
  text('If this persists, check DevTools console for errors', width / 2, height / 2 + 40);
}