// ═══════════════════════════════════════════════════════════════
//  REVEAL.JS  —  Page 3: The Reveal
// ═══════════════════════════════════════════════════════════════

const REVEAL_DAY_PAIRS = [
  { sleepKey: 'sun_sleep', wakeKey: 'mon_wake', moodIdx: 1 },
  { sleepKey: 'mon_sleep', wakeKey: 'tue_wake', moodIdx: 2 },
  { sleepKey: 'tue_sleep', wakeKey: 'wed_wake', moodIdx: 3 },
  { sleepKey: 'wed_sleep', wakeKey: 'thu_wake', moodIdx: 4 },
  { sleepKey: 'thu_sleep', wakeKey: 'fri_wake', moodIdx: 5 },
  { sleepKey: 'fri_sleep', wakeKey: 'sat_wake', moodIdx: 6 },
  { sleepKey: 'sat_sleep', wakeKey: 'sun_wake', moodIdx: 0 },
];

const NEGATIVE_WAKE_MOODS = new Set(
  ['exhausted','stressed','dead','anxious','late (panik)','groggy','sick']
);

const MAJOR_GROUPS = {
  '6-1':'Course 6',  '6-3':'Course 6',  '6-4':'Course 6',
  '6-5':'Course 6',  '6-7':'Course 6',  '6-9':'Course 6', '6-14':'Course 6',
  '20':'Course 20',
  '10':'Course 10',  '10-B':'Course 10',
  '18':'Course 18',  '18-C':'Course 18',
  '16':'Course 16',  '16-ENG':'Course 16',
  '2':'Course 2',    '2-A':'Course 2',  '2-OE':'Course 2',
  '4':'Course 4',    '4-B':'Course 4',
  '8':'Course 8',
};

const MAJOR_SHORT = {
  '4':     'Architecture (Course 4)',
  '4-B':   'Art & Design (Course 4-B)',
  '16':    'Aerospace Eng. (Course 16)',
  '16-ENG':'Aerospace Eng. (Course 16)',
  '1':     'Civil & Env. Eng. (Course 1)',
  '1-ENG': 'Civil & Env. Eng. (Course 1)',
  '2':     'Mechanical Eng. (Course 2)',
  '2-A':   'Mechanical Eng. (Course 2)',
  '2-OE':  'Mech. & Ocean Eng. (Course 2)',
  '5':     'Chemistry (Course 5)',
  '6-1':   'Electrical Eng. & CS (Course 6-1)',
  '6-3':   'Computer Science (Course 6-3)',
  '6-4':   'AI & Decision Making (Course 6-4)',
  '6-5':   'Electrical Eng. (Course 6-5)',
  '6-7':   'CS & Molecular Bio (Course 6-7)',
  '6-9':   'Computation & Cognition (Course 6-9)',
  '6-14':  'CS, Econ & Data Science (Course 6-14)',
  '7':     'Biology (Course 7)',
  '8':     'Physics (Course 8)',
  '9':     'Brain & Cog Sci (Course 9)',
  '10':    'Chemical Eng. (Course 10)',
  '10-B':  'Chem-Bio Eng. (Course 10-B)',
  '11':    'Urban Planning (Course 11)',
  '12':    'Earth & Planetary Sci. (Course 12)',
  '14-1':  'Economics (Course 14-1)',
  '14-2':  'Mathematical Econ. (Course 14-2)',
  '15-1':  'Management (Course 15-1)',
  '15-2':  'Business Analytics (Course 15-2)',
  '18':    'Mathematics (Course 18)',
  '18-C':  'Math with CS (Course 18-C)',
  '20':    'Biological Eng. (Course 20)',
  '21E':   'Humanities & Eng. (Course 21E)',
  '21H':   'History (Course 21H)',
  'CMS':   'Comparative Media Studies',
  '3':     'Materials Science (Course 3)',
  '3-A':   'Materials Science (Course 3-A)',
};

function getMajorShort(student) {
  const code = student.major ? student.major.trim() : '';
  if (MAJOR_SHORT[code]) return MAJOR_SHORT[code];
  const raw = student.major_raw || '';
  return raw.length > 42 ? raw.slice(0, 40) + '...' : raw;
}

function getMinorClean(minor) {
  if (!minor || minor.trim() === '' || minor.toLowerCase() === 'other') return null;
  return minor.replace(/\s+\d[\d\-A-Z]*$/, '').trim();
}

function getMajorGroup(student) {
  return MAJOR_GROUPS[student.major] || null;
}

// ── State
let revealAnimT     = 0;
let revealEntered   = false;
let revealBackHover = false;
let revealNextHover = false;
let _revealStats    = null;
let _allStats       = null;
let _mitAvgs        = null;
let _patientNum     = 1;
let notepadScrollY      = 0;
let notepadScrollTarget = 0;

// ═══════════════════════════════════════════════════════════════
//  ENTRY POINT
// ═══════════════════════════════════════════════════════════════
function drawRevealPage() {
  background(13, 27, 138);
  const g = window._gameGuess;
  if (!g) { currentPage = 2; return; }

  if (!_revealStats || _revealStats.id !== g.student.id) {
    _allStats    = computeAllStats();
    _mitAvgs     = computeMITAverages(_allStats);
    _revealStats = computeStudentStats(g.student);
    _patientNum  = gameIndex + 1;
  }

  if (!revealEntered) { revealAnimT = 0; revealEntered = true; }
  revealAnimT = min(revealAnimT + deltaTime * 0.0018, 1);
  const t = easeOut(revealAnimT);

  updateRevealHovers();
  drawRevealBanner(g, t);
  drawNotepad(g.student, t);
  drawPercentileBars(_revealStats, t);
  drawGuessLine(g, t);
  drawRevealButtons(t);
}

function easeOut(t) {
  return 1 - Math.pow(1 - t, 3);
}

// ═══════════════════════════════════════════════════════════════
//  STATS
// ═══════════════════════════════════════════════════════════════
function studentDayStats(student) {
  const beds = [], durs = [], wakes = [];
  let negWake = 0, totalWake = 0;
  for (const d of student.days) {
    if (d.sleepRaw === null || d.wakeRaw === null) continue;
    let sh = d.sleepRaw < 18 ? d.sleepRaw + 24 : d.sleepRaw;
    let wh = d.wakeRaw  < 18 ? d.wakeRaw  + 24 : d.wakeRaw;
    if (wh <= sh) wh += 24;
    beds.push(sh); durs.push(wh - sh);
    wakes.push(d.wakeRaw < 18 ? d.wakeRaw + 24 : d.wakeRaw);
    if (d.wakeMood) {
      totalWake++;
      if (NEGATIVE_WAKE_MOODS.has(d.wakeMood)) negWake++;
    }
  }
  if (!beds.length) return null;
  const avg = arr => arr.reduce((a, b) => a + b, 0) / arr.length;
  return { avgBed: avg(beds), avgDur: avg(durs), avgWake: avg(wakes),
           negPct: totalWake ? negWake / totalWake : 0 };
}

function computeAllStats() {
  return gameStudents.map(s => {
    const st = studentDayStats(s);
    return st ? { ...st, id: s.id, major: s.major } : null;
  }).filter(Boolean);
}

function computeMITAverages(allStats) {
  const avg = key => allStats.reduce((a, s) => a + s[key], 0) / allStats.length;
  return { avgBed: avg('avgBed'), avgDur: avg('avgDur'),
           avgWake: avg('avgWake'), negPct: avg('negPct') };
}

function computeStudentStats(student) {
  const st = studentDayStats(student);
  if (!st) return null;
  const { avgBed, avgDur, avgWake, negPct } = st;

  const pctLaterBed    = _allStats.filter(s => s.avgBed  < avgBed).length  / _allStats.length;
  const pctLessSleep   = _allStats.filter(s => s.avgDur  > avgDur).length  / _allStats.length;
  const pctEarlierWake = _allStats.filter(s => s.avgWake > avgWake).length / _allStats.length;
  const pctMoreNegWake = _allStats.filter(s => s.negPct  < negPct).length  / _allStats.length;

  let peerData = null;
  const group = getMajorGroup(student);
  const peers = _allStats.filter(s =>
    (MAJOR_GROUPS[s.major] || s.major) === (group || student.major) &&
    s.id !== student.id
  );

  if (peers.length >= 2) {
    const peerAvgBed  = peers.reduce((a, s) => a + s.avgBed,  0) / peers.length;
    const peerAvgDur  = peers.reduce((a, s) => a + s.avgDur,  0) / peers.length;
    const peerAvgWake = peers.reduce((a, s) => a + s.avgWake, 0) / peers.length;
    const peerAvgNeg  = peers.reduce((a, s) => a + s.negPct,  0) / peers.length;

    // Tick positions = where peer avg falls on the full-dataset percentile scale
    const peerBedPct  = _allStats.filter(s => s.avgBed  < peerAvgBed).length  / _allStats.length;
    const peerDurPct  = _allStats.filter(s => s.avgDur  > peerAvgDur).length  / _allStats.length;
    const peerWakePct = _allStats.filter(s => s.avgWake > peerAvgWake).length / _allStats.length;
    const peerNegPct  = _allStats.filter(s => s.negPct  < peerAvgNeg).length  / _allStats.length;

    peerData = {
      groupName:      group || student.major,
      n:              peers.length + 1,
      pctLaterBed:    peers.filter(s => s.avgBed  < avgBed).length  / peers.length,
      pctLessSleep:   peers.filter(s => s.avgDur  > avgDur).length  / peers.length,
      pctEarlierWake: peers.filter(s => s.avgWake > avgWake).length / peers.length,
      pctMoreNeg:     peers.filter(s => s.negPct  < negPct).length  / peers.length,
      avgBedLabel:    fmtRevealHour(peerAvgBed % 24),
      avgDurLabel:    fmtDuration(peerAvgDur),
      avgWakeLabel:   fmtRevealHour(peerAvgWake % 24),
      avgNegLabel:    Math.round(peerAvgNeg * 100) + '%',
      bedTickPct:     peerBedPct,
      durTickPct:     peerDurPct,
      wakeTickPct:    peerWakePct,
      negTickPct:     peerNegPct,
    };
  }

  return { id: student.id, avgBed, avgDur, avgWake, negPct,
           pctLaterBed, pctLessSleep, pctEarlierWake, pctMoreNegWake, peerData };
}

// ═══════════════════════════════════════════════════════════════
//  BANNER
// ═══════════════════════════════════════════════════════════════
function drawRevealBanner(g, t) {
  const W = width, H = height;

  // Banner drops in first
  const bannerImg = g.isCorrect ? (imgs.correct || null) : (imgs.incorrect || null);
  const dropT     = easeOut(constrain(t * 1.6, 0, 1));
  const dropY     = (1 - dropT) * -H * 0.40;
  const bannerW   = W * 0.44;

  if (bannerImg) {
    const bannerH = bannerW * (bannerImg.height / bannerImg.width);
    imageMode(CORNER);
    image(bannerImg, W * 0.08, H * 0.003 + dropY, bannerW, bannerH);
    imageMode(CENTER);
  } else {
    // Fallback colored rectangle
    const bannerCol = g.isCorrect ? [40, 160, 80] : [160, 45, 55];
    noStroke();
    fill(...bannerCol, 220);
    rect(W * 0.10, H * 0.003 + dropY, bannerW, H * 0.14, 10);
    fill(255, 255, 255, 255);
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(min(W, H) * 0.065);
    text(g.isCorrect ? 'CORRECT!!' : 'INCORRECT!!',
      W * 0.10 + bannerW * 0.5, H * 0.003 + H * 0.07 + dropY);
  }

  // "You're" drawn on top of banner
  if (imgs.youre) {
    const youreW = W * 0.16;
    const youreH = youreW * (imgs.youre.height / imgs.youre.width);
    imageMode(CORNER);
    tint(255, min(255, t * 800));
    image(imgs.youre, W * 0.02, H * 0.03, youreW, youreH);
    noTint();
    imageMode(CENTER);
  }
}

// ═══════════════════════════════════════════════════════════════
//  NOTEPAD
// ═══════════════════════════════════════════════════════════════
function drawNotepad(student, t) {
  const W = width, H = height;
  const nx = W * 0.04, ny = H * 0.34;
  const nw = W * 0.40, nh = H * 0.52;
  const slideT = min(t * 1.5, 1);
  const alpha  = min(255, slideT * 255);

  noStroke();
  fill(240, 238, 220, alpha);
  rect(nx, ny, nw, nh, 6);

  for (let i = 0; i < 10; i++) {
    const hy = ny + 20 + i * (nh - 32) / 9;
    fill(175, 168, 148, alpha * 0.85);
    ellipse(nx + 15, hy, 11, 11);
    fill(205, 198, 178, alpha * 0.85);
    ellipse(nx + 15, hy, 6, 6);
  }

  stroke(210, 90, 90, alpha * 0.55);
  strokeWeight(1.5);
  line(nx + 30, ny + 10, nx + 30, ny + nh - 10);

  noStroke();
  fill(80, 55, 35, alpha);
  textAlign(LEFT, TOP);
  textStyle(BOLD);
  textSize(min(W, H) * 0.020);
  text('About Patient #' + _patientNum, nx + 38, ny + 12);

  const bullets     = buildBullets(student);
  const fontSize    = min(W, H) * 0.020;
  const lineSpacing = fontSize * 1.6;
  const indentX     = nx + 38;
  const wrapX       = nx + 54;
  const wrapW       = nw - 64;
  const ruleRight   = nx + nw - 10;
// Smooth scroll
  notepadScrollY = lerp(notepadScrollY, notepadScrollTarget, 0.12);

  // Clip to notepad interior so text doesn't escape
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(nx + 30, ny + 40, nw - 40, nh - 50);
  drawingContext.clip();

  textStyle(NORMAL);
  textSize(fontSize);
  let curY = ny + 44 - notepadScrollY;  // offset by scroll

  for (let i = 0; i < bullets.length; i++) {
    // Don't skip — let clip handle visibility
    const isHeader = bullets[i].startsWith('__HEADER__');
    if (isHeader) {
      const label = bullets[i].replace('__HEADER__', '');
      noStroke();
      fill(120, 80, 50, alpha * 0.7);
      textStyle(BOLD);
      textSize(fontSize * 0.88);
      text(label, indentX, curY);
      textStyle(NORMAL);
      textSize(fontSize);
      curY += lineSpacing * 0.8;
      continue;
    }

    fill(55, 40, 25, alpha);
    textAlign(LEFT, TOP);
    text('→', indentX, curY);
    text(bullets[i], wrapX, curY, wrapW, nh);

    const charsPerLine   = Math.floor(wrapW / (fontSize * 0.52));
    const estimatedLines = Math.max(1, Math.ceil(bullets[i].length / charsPerLine));
    const blockH         = estimatedLines * lineSpacing + 4;

    stroke(175, 168, 148, alpha * 0.35);
    strokeWeight(0.7);
    line(nx + 32, curY + blockH, ruleRight, curY + blockH);
    noStroke();
    curY += blockH + 3;
  }

  drawingContext.restore();

  // Scrollbar indicator
  const totalContentH = curY - (ny + 44 - notepadScrollY) + notepadScrollY;
  const maxScroll = max(0, totalContentH - nh + 50);
  notepadScrollTarget = constrain(notepadScrollTarget, 0, maxScroll);
  if (maxScroll > 0) {
    const trackX = nx + nw - 6;
    const thumbH = max((nh / (totalContentH + nh)) * (nh - 50), 24);
    const thumbY = ny + 44 + (notepadScrollY / maxScroll) * (nh - 50 - thumbH);
    noStroke();
    fill(175, 168, 148, alpha * 0.3);
    rect(trackX, ny + 40, 3, nh - 50, 2);
    fill(175, 168, 148, alpha * 0.7);
    rect(trackX, thumbY, 3, thumbH, 2);
  }
}

function buildBullets(student) {
  const lines = [];
  lines.push('__HEADER__Major & Program');
  lines.push(getMajorShort(student));
  const minor = getMinorClean(student.minor);
  if (minor) lines.push('Minor: ' + minor);
  lines.push('__HEADER__This week');
  if (student.cause)   lines.push('Latest night: ' + student.cause);
  if (student.classes) lines.push('Taking ' + student.classes + ' classes');
  if (student.caffeine && student.caffeine.toLowerCase() !== 'no')
    lines.push('Caffeine: ' + student.caffeine);
  if (student.melatonin && student.melatonin.toLowerCase() !== 'no')
    lines.push('Melatonin: yes');
  if (student.napper && student.napper.toLowerCase() !== 'no')
    lines.push('Napper: ' + student.napper);
  if (student.pre_bed)
    lines.push('Before bed: ' + student.pre_bed);
  if (student.context && student.context !== '0')
    lines.push('"' + student.context + '"');
  return lines;
}

// ═══════════════════════════════════════════════════════════════
//  PERCENTILE BARS — single set, two tick marks per bar
// ═══════════════════════════════════════════════════════════════
function drawPercentileBars(stats, t) {
  if (!stats || !_mitAvgs) return;
  const W = width, H = height;

  const barsX  = W * 0.46;
  const barsW  = W * 0.48;
  const barsY  = H * 0.36;

  const labelH     = min(W, H) * 0.024;
  const barH       = H * 0.040;
  const tickLabelH = min(W, H) * 0.015;
  const descH      = min(W, H) * 0.016;
  const blockH     = labelH + H*0.006 + barH + tickLabelH + H*0.012 + descH + H*0.028;

  const pd = stats.peerData;

  // ── Header
  noStroke();
  fill(255, 255, 255, min(220, t * 300));
  textAlign(LEFT, BOTTOM);
  textStyle(BOLD);
  textSize(min(W, H) * 0.026);
  text('By the numbers...', barsX, barsY - 24);

  // ── Legend — MIT tick ALWAYS shown, peer tick only when peer data exists
  const legendY   = barsY - 8;
  const legendSz  = min(W, H) * 0.014;
  const legendAlpha = min(200, t * 260);

  // MIT legend (always visible)
  stroke(255, 255, 255, legendAlpha);
  strokeWeight(2);
  line(barsX + 2, legendY - legendSz*0.9, barsX + 2, legendY + legendSz*0.1);
  noStroke();
  fill(255, 255, 255, legendAlpha);
  textAlign(LEFT, BOTTOM);
  textStyle(NORMAL);
  textSize(legendSz);
  text(' MIT avg', barsX + 6, legendY);

  // Peer legend (only when peer data available)
  if (pd) {
    const peerLegX = barsX + W * 0.12;
    stroke(245, 200, 66, legendAlpha);
    strokeWeight(2);
    line(peerLegX + 2, legendY - legendSz*0.9, peerLegX + 2, legendY + legendSz*0.1);
    noStroke();
    fill(245, 200, 66, legendAlpha);
    textAlign(LEFT, BOTTOM);
    textSize(legendSz);
    text(' ' + pd.groupName + ' avg', peerLegX + 6, legendY);
  }

  // ── Bar definitions — includes rough mornings peer data
  const barDefs = [
    {
      label:       'Patient average bedtime',
      value:       fmtRevealHour(stats.avgBed % 24),
      pct:         stats.pctLaterBed,
      mitLabel:    fmtRevealHour(_mitAvgs.avgBed % 24),
      peerLabel:   pd ? pd.avgBedLabel  : null,
      peerTickPct: pd ? pd.bedTickPct   : null,
      desc:        pd
        ? `later than ${Math.round(stats.pctLaterBed*100)}% of MIT · ${Math.round(pd.pctLaterBed*100)}% of ${pd.groupName}`
        : `falls asleep later than ${Math.round(stats.pctLaterBed*100)}% of MIT respondents`,
      col: [100, 160, 220],
    },
    {
      label:       'Patient average sleep duration',
      value:       fmtDuration(stats.avgDur),
      pct:         stats.pctLessSleep,
      mitLabel:    fmtDuration(_mitAvgs.avgDur),
      peerLabel:   pd ? pd.avgDurLabel  : null,
      peerTickPct: pd ? pd.durTickPct   : null,
      desc:        pd
        ? `less sleep than ${Math.round(stats.pctLessSleep*100)}% of MIT · ${Math.round(pd.pctLessSleep*100)}% of ${pd.groupName}`
        : `gets less sleep than ${Math.round(stats.pctLessSleep*100)}% of MIT respondents`,
      col: [80, 130, 210],
    },
    {
      label:       'Patient average wake time',
      value:       fmtRevealHour(stats.avgWake % 24),
      pct:         stats.pctEarlierWake,
      mitLabel:    fmtRevealHour(_mitAvgs.avgWake % 24),
      peerLabel:   pd ? pd.avgWakeLabel : null,
      peerTickPct: pd ? pd.wakeTickPct  : null,
      desc:        pd
        ? `wakes earlier than ${Math.round(stats.pctEarlierWake*100)}% of MIT · ${Math.round(pd.pctEarlierWake*100)}% of ${pd.groupName}`
        : `wakes up earlier than ${Math.round(stats.pctEarlierWake*100)}% of MIT respondents`,
      col: [245, 200, 66],
    },
    {
      label:       'Rough mornings',
      value:       Math.round(stats.negPct * 100) + '%',
      pct:         stats.pctMoreNegWake,
      mitLabel:    Math.round(_mitAvgs.negPct * 100) + '%',
      peerLabel:   pd ? pd.avgNegLabel  : null,
      peerTickPct: pd ? pd.negTickPct   : null,
      desc:        pd
        ? `more negative wake moods than ${Math.round(stats.pctMoreNegWake*100)}% of MIT · ${Math.round(pd.pctMoreNeg*100)}% of ${pd.groupName}`
        : `more negative wake moods than ${Math.round(stats.pctMoreNegWake*100)}% of MIT respondents`,
      col: [140, 100, 200],
    },
  ];

  for (let i = 0; i < barDefs.length; i++) {
    const bd  = barDefs[i];
    const by  = barsY + i * blockH;
    const bt  = easeOut(constrain((t - i * 0.07) * 1.6, 0, 1));

    // Label + value
    noStroke();
    fill(255, 255, 255, min(220, bt * 300));
    textAlign(LEFT, TOP);
    textStyle(BOLD);
    textSize(labelH);
    text(bd.label, barsX, by);

    fill(245, 200, 66, min(220, bt * 300));
    textAlign(RIGHT, TOP);
    text(bd.value, barsX + barsW, by);

    // Track background
    const trackY = by + labelH + H * 0.006;
    noStroke();
    fill(255, 255, 255, 18);
    rect(barsX, trackY, barsW, barH, barH * 0.5);

    // Student fill bar
    const fillW = barsW * bd.pct * bt;
    if (fillW > 2) {
      fill(bd.col[0], bd.col[1], bd.col[2], 190);
      rect(barsX, trackY, fillW, barH, barH * 0.5);
    }

    // MIT tick — white, full bar height
    const mitX = barsX + barsW * 0.5;
    stroke(255, 255, 255, 200);
    strokeWeight(2);
    line(mitX, trackY - 2, mitX, trackY + barH + 2);

    // Peer tick — gold, slightly shorter
    let peerX = null;
    if (bd.peerTickPct !== null && bt > 0.2) {
      peerX = barsX + barsW * bd.peerTickPct * bt;
      stroke(245, 200, 66, 200);
      strokeWeight(2);
      line(peerX, trackY + 2, peerX, trackY + barH - 2);
    }

    // Tick labels below bar
    noStroke();
    textStyle(NORMAL);
    textSize(tickLabelH);
    const tickLabelY = trackY + barH + 4;

    fill(255, 255, 255, 200);
    textAlign(CENTER, TOP);
    text(bd.mitLabel, mitX, tickLabelY);

    if (peerX !== null && bd.peerLabel) {
      fill(245, 200, 66, 190);
      textAlign(CENTER, TOP);
      // Offset vertically if ticks are too close to avoid overlap
      const tooClose = abs(peerX - mitX) < barsW * 0.18;
      text(bd.peerLabel, peerX, tooClose ? tickLabelY + tickLabelH + 4 : tickLabelY);
    }

    // Description
    const descY = tickLabelY + tickLabelH + H * 0.011;
    noStroke();
    fill(190, 205, 255, min(160, bt * 190));
    textAlign(LEFT, TOP);
    textStyle(NORMAL);
    textSize(descH);
    text(bd.desc, barsX, descY);
  }

  // ── Lonely-major text — fixed near bottom, only when no peer data
  if (!pd) {
    const textY = H * 0.92;
    noStroke();
    fill(255, 200, 120, min(200, t * 280));
    textAlign(LEFT, TOP);
    textStyle(BOLD);
    textSize(min(W, H) * 0.018);
    const group = getMajorGroup(window._gameGuess.student);
    text(`Among ${group || window._gameGuess.student.major} students...`, barsX, textY);
    fill(200, 215, 255, min(180, t * 220));
    textStyle(NORMAL);
    textSize(min(W, H) * 0.015);
    text('Only one respondent — not enough data for a comparison!',
      barsX, textY + min(W,H)*0.024);
  }

  // ── Beaver — always visible, fixed position independent of bars
  if (imgs.lonelymajor) {
    const beavW = W * 0.3;
    const beavH = beavW * (imgs.lonelymajor.height / imgs.lonelymajor.width);
    const beavX = W * 0.60;   // left side, under notepad
    const beavY = H * 0.01;   // tune this number to move up/down
    imageMode(CORNER);
    tint(255, min(255, t * 400));
    image(imgs.lonelymajor, beavX, beavY, beavW, beavH);
    noTint();
    imageMode(CENTER);
  }
}

// ═══════════════════════════════════════════════════════════════
//  GUESS LINE
// ═══════════════════════════════════════════════════════════════
function drawGuessLine(g, t) {
  const W = width, H = height;
  const fadeT = min(t * 2, 1);
  const sz = min(W, H) * 0.020;

  noStroke();
  textStyle(NORMAL);
  textSize(sz);

  if (g.isCorrect) {
    fill(150, 235, 150, min(220, fadeT * 240));
    textAlign(LEFT, BOTTOM);
    text(`You guessed "${g.guessedMajor.label}" — correct!`, W * 0.20, H * 0.94);
  } else {
    fill(255, 175, 175, min(220, fadeT * 240));
    textAlign(LEFT, BOTTOM);
    text(`You guessed: "${g.guessedMajor.label}"`, W * 0.18, H * 0.94);
    fill(255, 255, 255, min(200, fadeT * 220));
    textSize(sz * 0.94);
    text(`Actual major: ${getMajorShort(g.student)}`, W * 0.18, H * 0.97);
  }
}

// ═══════════════════════════════════════════════════════════════
//  BUTTONS
// ═══════════════════════════════════════════════════════════════
function drawRevealButtons(t) {
  const W = width, H = height;
  const fadeT = min(t * 2, 1);
  const btnW  = W * 0.13, btnH = H * 0.065;
  const backX = W * 0.04, nextX = W * 0.80;
  const btnY  = H * 0.910;

  const backLabel = (typeof revealReturnPage !== 'undefined' && revealReturnPage === 4)
    ? '← Gallery' : '← Try again';

  noStroke();
  fill(255, 255, 255, revealBackHover ? 55 : 28);
  rect(backX, btnY, btnW, btnH, 8);
  fill(255, 255, 255, min(210, fadeT * 230));
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(min(W, H) * 0.018);
  text(backLabel, backX + btnW*0.5, btnY + btnH*0.5);

  noStroke();
  fill(245, 200, 66, revealNextHover ? 230 : 170);
  rect(nextX, btnY, btnW, btnH, 8);
  fill(20, 20, 60, min(240, fadeT * 240));
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(min(W, H) * 0.018);
  text('Continue →', nextX + btnW*0.5, btnY + btnH*0.5);
}

// ═══════════════════════════════════════════════════════════════
//  HOVER + CLICK
// ═══════════════════════════════════════════════════════════════
function updateRevealHovers() {
  const W = width, H = height;
  const btnW  = W * 0.13, btnH = H * 0.065;
  const backX = W * 0.04, nextX = W * 0.80;
  const btnY  = H * 0.910;
  revealBackHover = mouseX>backX && mouseX<backX+btnW && mouseY>btnY && mouseY<btnY+btnH;
  revealNextHover = mouseX>nextX && mouseX<nextX+btnW && mouseY>btnY && mouseY<btnY+btnH;
}

function handleRevealClick() {
  if (revealBackHover) {
    currentPage       = (typeof revealReturnPage !== 'undefined') ? revealReturnPage : 2;
    revealReturnPage  = 2;
    selectedMajor     = -1;
    revealEntered     = false;
    _revealStats      = null;
    majorScrollY      = 0;
    majorScrollTarget = 0;
    notepadScrollY      = 0;
    notepadScrollTarget = 0;
  }
  if (revealNextHover) {
    currentPage      = 4;
    revealEntered    = false;
    _revealStats     = null;
    revealReturnPage = 2;
  }
}

// ═══════════════════════════════════════════════════════════════
//  HELPERS
// ═══════════════════════════════════════════════════════════════
function fmtRevealHour(h) {
  let norm = ((h % 24) + 24) % 24;
  const hr   = Math.floor(norm);
  const mn   = Math.round((norm - hr) * 60);
  const ampm = hr < 12 ? 'AM' : 'PM';
  const hr12 = hr === 0 ? 12 : hr > 12 ? hr - 12 : hr;
  return `${hr12}:${mn.toString().padStart(2,'0')} ${ampm}`;
}

function fmtDuration(h) {
  const hrs  = Math.floor(h);
  const mins = Math.round((h - hrs) * 60);
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}