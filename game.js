(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const hud = document.getElementById("hud");
  const hudLevel = document.getElementById("hud-level");
  const hudTime = document.getElementById("hud-time");
  const hudScore = document.getElementById("hud-score");
  const hudSignals = document.getElementById("hud-signals");
  const hudStrengthFill = document.getElementById("hud-strength-fill");
  const hudStrengthText = document.getElementById("hud-strength-text");
  const hudBatteryFill = document.getElementById("hud-battery-fill");
  const hudBatteryPct = document.getElementById("hud-battery-pct");
  const hudNoiseFill = document.getElementById("hud-noise-fill");
  const hudStatus = document.getElementById("hud-status");

  const tutorialBar = document.getElementById("tutorial-bar");
  const tutorialStepEl = document.getElementById("tutorial-step");
  const tutorialTextEl = document.getElementById("tutorial-text");

  const controls = document.getElementById("controls");
  const btnTune = document.getElementById("btn-tune");
  const btnLight = document.getElementById("btn-light");
  const btnRestart = document.getElementById("btn-restart");
  const btnMute = document.getElementById("btn-mute");

  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const overlaySubtitle = document.getElementById("overlay-subtitle");
  const btnStart = document.getElementById("btn-start");
  const btnSecondary = document.getElementById("btn-secondary");

  const W = canvas.width;
  const H = canvas.height;

  // Player / operator position (starts in the Radio Room in front of the desk)
  const PLAYER = {
    x: W / 2,
    y: H - 170,
    vx: 0,
    vy: 0,
    radius: 13,
    maxSpeed: 235,
    accel: 1850,
    friction: 1500
  };

  // Fixed radio desk position inside the Radio Room
  const DESK = { x: W / 2, y: H - 120 };

  // Current level (1 = guided tutorial, 2 = Sub-Level B)
  let currentLevel = 1;

  // Distress signal source hidden inside the basement (player tracks & interacts)
  const SIGNAL_SOURCE = {
    x: 1070,
    y: 155,
    room: "BOILER ROOM"
  };

  // Level 1 floor clue trail guiding the player gradually through the basement
  const LEVEL1_CLUE_TRAIL = [
    { x: 640, y: 465 },
    { x: 640, y: 385 },
    { x: 540, y: 360 },
    { x: 430, y: 360 },
    { x: 640, y: 358 },
    { x: 760, y: 358 },
    { x: 890, y: 358 },
    { x: 1010, y: 358 },
    { x: 1035, y: 315 },
    { x: 1045, y: 245 },
    { x: 1060, y: 195 }
  ];

  // Top-down basement floorplan bounds (fits fully on 1280x720 screen)
  const MAP = { x: 80, y: 74, w: 1120, h: 572 };

  // Connected rooms and corridors
  const ROOMS = [
    { id: "generator", label: "GENERATOR ROOM", x: 80, y: 74, w: 330, h: 220, floor: "#141819" },
    { id: "stairwell", label: "STAIRWELL [LOCKED]", x: 410, y: 74, w: 460, h: 170, floor: "#121617" },
    { id: "boiler", label: "BOILER ROOM", x: 870, y: 74, w: 330, h: 220, floor: "#171413" },
    { id: "corridor", label: "CENTRAL CORRIDOR", x: 80, y: 294, w: 1120, h: 130, floor: "#191e20" },
    { id: "storage", label: "STORAGE", x: 80, y: 424, w: 330, h: 222, floor: "#151716" },
    { id: "radio", label: "RADIO ROOM", x: 410, y: 424, w: 460, h: 222, floor: "#131918" },
    { id: "utility", label: "UTILITY / BREAKER", x: 870, y: 424, w: 330, h: 222, floor: "#15181a" }
  ];

  // Interior walls (with doorway gaps) as thick concrete segments
  const WALL_T = 14;
  const WALLS = [
    // Outer perimeter
    { x: 80, y: 74, w: 1120, h: WALL_T },
    { x: 80, y: 632, w: 1120, h: WALL_T },
    { x: 80, y: 74, w: WALL_T, h: 572 },
    { x: 1186, y: 74, w: WALL_T, h: 572 },

    // Vertical dividers in top section
    { x: 403, y: 74, w: WALL_T, h: 220 },
    { x: 863, y: 74, w: WALL_T, h: 220 },

    // Stairwell bottom wall (doorway at x: 595..685)
    { x: 403, y: 238, w: 192, h: WALL_T },
    { x: 685, y: 238, w: 192, h: WALL_T },

    // Top corridor wall (doorways into Generator x:205..285 and Boiler x:995..1075)
    { x: 80, y: 287, w: 125, h: WALL_T },
    { x: 285, y: 287, w: 132, h: WALL_T },
    { x: 863, y: 287, w: 132, h: WALL_T },
    { x: 1075, y: 287, w: 125, h: WALL_T },

    // Bottom corridor wall (doorways into Storage x:205..285, Radio x:595..685, Utility x:995..1075)
    { x: 80, y: 417, w: 125, h: WALL_T },
    { x: 285, y: 417, w: 310, h: WALL_T },
    { x: 685, y: 417, w: 310, h: WALL_T },
    { x: 1075, y: 417, w: 125, h: WALL_T },

    // Vertical dividers in bottom section
    { x: 403, y: 417, w: WALL_T, h: 229 },
    { x: 863, y: 417, w: WALL_T, h: 229 }
  ];

  // Doors (x, y, width, height, open angle, locked/closed state)
  const DOORS = [
    // Locked steel exit door at top of stairwell (solid collider)
    { x: 595, y: 74, w: 90, h: 12, color: "#6d322b", locked: true, closed: true },
    // Interior hinged doors (slightly ajar visually; passable when not closed/locked)
    { x: 205, y: 291, w: 80, h: 6, color: "#5c4c38", open: 0.45, closed: false },
    { x: 595, y: 242, w: 90, h: 6, color: "#4d595c", open: -0.35, closed: false },
    { x: 995, y: 291, w: 80, h: 6, color: "#5c4c38", open: 0.35, closed: false },
    { x: 205, y: 421, w: 80, h: 6, color: "#5c4c38", open: -0.4, closed: false },
    { x: 595, y: 421, w: 90, h: 6, color: "#506459", open: 0.65, closed: false },
    { x: 995, y: 421, w: 80, h: 6, color: "#5c4c38", open: -0.3, closed: false }
  ];

  // Solid radio desk collider in the Radio Room
  const SOLID_OBJECTS = [
    { id: "radio-desk", x: DESK.x - 110, y: DESK.y - 28, w: 220, h: 56 }
  ];

  // --- Reusable Collision Helpers (for walls, closed doors, objects & hazards) ---
  function circleIntersectsRect(cx, cy, r, rect) {
    const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < r * r;
  }

  function circleIntersectsCircle(ax, ay, ar, bx, by, br) {
    const dx = ax - bx;
    const dy = ay - by;
    const sum = ar + br;
    return dx * dx + dy * dy < sum * sum;
  }

  function pointInRect(px, py, rect) {
    return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
  }

  function getSolidColliders(extra = []) {
    const closedDoors = DOORS.filter((d) => d.locked || d.closed);
    return [...WALLS, ...closedDoors, ...SOLID_OBJECTS, ...extra];
  }

  function resolveCircleRect(ent, rect) {
    if (!circleIntersectsRect(ent.x, ent.y, ent.radius, rect)) return false;

    const closestX = Math.max(rect.x, Math.min(ent.x, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(ent.y, rect.y + rect.h));
    const dx = ent.x - closestX;
    const dy = ent.y - closestY;
    const dist = Math.hypot(dx, dy);

    if (dist > 0.0001) {
      const overlap = ent.radius - dist;
      const nx = dx / dist;
      const ny = dy / dist;
      ent.x += nx * overlap;
      ent.y += ny * overlap;
      // Remove velocity component pushing into the collider
      if (typeof ent.vx === "number" && typeof ent.vy === "number") {
        const vn = ent.vx * nx + ent.vy * ny;
        if (vn < 0) {
          ent.vx -= vn * nx;
          ent.vy -= vn * ny;
        }
      }
    } else {
      // Fallback if center is strictly inside the rect: push out along nearest edge
      const left = Math.abs(ent.x - rect.x);
      const right = Math.abs(rect.x + rect.w - ent.x);
      const top = Math.abs(ent.y - rect.y);
      const bottom = Math.abs(rect.y + rect.h - ent.y);
      const m = Math.min(left, right, top, bottom);
      if (m === left) ent.x = rect.x - ent.radius;
      else if (m === right) ent.x = rect.x + rect.w + ent.radius;
      else if (m === top) ent.y = rect.y - ent.radius;
      else ent.y = rect.y + rect.h + ent.radius;
    }
    return true;
  }

  function resolveEntityCollisions(ent, colliders) {
    // Two passes prevent corner-catching when sliding between adjacent walls/doors
    for (let pass = 0; pass < 2; pass++) {
      for (const rect of colliders) {
        resolveCircleRect(ent, rect);
      }
    }
  }

  // Spawn points where "The Listener" can emerge inside connected rooms
  const SPAWNS = [
    { name: "GENERATOR ROOM", x: 245, y: 185 },
    { name: "STAIRWELL", x: 640, y: 165 },
    { name: "BOILER ROOM", x: 1035, y: 185 },
    { name: "WEST CORRIDOR", x: 180, y: 358 },
    { name: "EAST CORRIDOR", x: 1100, y: 358 }
  ];

  // Level 1 floorplan data snapshots (declared after ROOMS, WALLS, DOORS, SPAWNS)
  const LEVEL1_ROOMS = [...ROOMS];
  const LEVEL1_WALLS = [...WALLS];
  const LEVEL1_DOORS = [...DOORS];
  const LEVEL1_SPAWNS = [...SPAWNS];

  // Level 2 environmental switches state
  const L2_STATE = {
    lightsOn: false,
    pumpOn: false,
    coreDoorUnlocked: false
  };

  // Level 2 floorplan: Sub-Level B (9 connected rooms, winding route, additional rooms)
  const LEVEL2_ROOMS = [
    { id: "archive", label: "ARCHIVE", x: 80, y: 74, w: 340, h: 175, floor: "#14161a" },
    { id: "elevator", label: "ELEVATOR [LOCKED]", x: 420, y: 74, w: 440, h: 175, floor: "#111417" },
    { id: "flooded", label: "FLOODED WING", x: 860, y: 74, w: 340, h: 175, floor: "#10171a" },
    { id: "westhall", label: "WEST HALL", x: 80, y: 249, w: 340, h: 175, floor: "#171a1c" },
    { id: "junction", label: "JUNCTION ROOM", x: 420, y: 249, w: 440, h: 175, floor: "#1a1718" },
    { id: "easthall", label: "EAST HALL", x: 860, y: 249, w: 340, h: 175, floor: "#16191b" },
    { id: "containment", label: "CONTAINMENT", x: 80, y: 424, w: 340, h: 222, floor: "#191415" },
    { id: "entry", label: "ENTRY STAIRS", x: 420, y: 424, w: 440, h: 222, floor: "#131819" },
    { id: "core", label: "BACKUP CORE", x: 860, y: 424, w: 340, h: 222, floor: "#131a16" }
  ];

  const LEVEL2_WALLS = [
    // Outer perimeter
    { x: 80, y: 74, w: 1120, h: WALL_T },
    { x: 80, y: 632, w: 1120, h: WALL_T },
    { x: 80, y: 74, w: WALL_T, h: 572 },
    { x: 1186, y: 74, w: WALL_T, h: 572 },

    // Horizontal divider 1 (y: 242)
    { x: 80, y: 242, w: 110, h: WALL_T },
    { x: 270, y: 242, w: 330, h: WALL_T },
    { x: 680, y: 242, w: 310, h: WALL_T },
    { x: 1070, y: 242, w: 130, h: WALL_T },

    // Horizontal divider 2 (y: 417)
    { x: 80, y: 417, w: 110, h: WALL_T },
    { x: 270, y: 417, w: 330, h: WALL_T },
    { x: 680, y: 417, w: 390, h: WALL_T },
    { x: 1150, y: 417, w: 50, h: WALL_T },

    // Vertical divider left (x: 413)
    { x: 413, y: 74, w: WALL_T, h: 46 },
    { x: 413, y: 200, w: WALL_T, h: 95 },
    { x: 413, y: 375, w: WALL_T, h: 271 },

    // Vertical divider right (x: 853) — doorway only in top row
    { x: 853, y: 74, w: WALL_T, h: 46 },
    { x: 853, y: 200, w: WALL_T, h: 446 }
  ];

  const LEVEL2_DOORS = [
    { x: 595, y: 74, w: 90, h: 12, color: "#6d322b", locked: true, closed: true },
    { x: 190, y: 246, w: 80, h: 6, color: "#5c4c38", open: 0.4, closed: false },
    { x: 600, y: 246, w: 80, h: 6, color: "#4d595c", open: -0.35, closed: false },
    { x: 990, y: 246, w: 80, h: 6, color: "#4d595c", open: 0.45, closed: false },
    { x: 190, y: 421, w: 80, h: 6, color: "#5c4c38", open: -0.35, closed: false },
    { x: 600, y: 421, w: 80, h: 6, color: "#506459", open: 0.6, closed: false },
    // Backup Core blast door (starts sealed in Level 2 — unseal via Containment switch!)
    { x: 1070, y: 421, w: 80, h: 6, color: "#6d322b", open: 0, closed: true }
  ];

  const LEVEL2_SPAWNS = [
    { name: "ARCHIVE", x: 245, y: 155 },
    { name: "JUNCTION ROOM", x: 640, y: 335 },
    { name: "FLOODED WING", x: 1030, y: 155 },
    { name: "CONTAINMENT", x: 245, y: 530 },
    { name: "EAST HALL", x: 1030, y: 335 }
  ];

  function applyLevelLayout(level) {
    ROOMS.splice(0, ROOMS.length, ...(level === 1 ? LEVEL1_ROOMS : LEVEL2_ROOMS));
    WALLS.splice(0, WALLS.length, ...(level === 1 ? LEVEL1_WALLS : LEVEL2_WALLS));
    DOORS.splice(0, DOORS.length, ...(level === 1 ? LEVEL1_DOORS : LEVEL2_DOORS));
    SPAWNS.splice(0, SPAWNS.length, ...(level === 1 ? LEVEL1_SPAWNS : LEVEL2_SPAWNS));
    INTERACTABLES.splice(
      0,
      INTERACTABLES.length,
      ...(level === 1 ? LEVEL1_INTERACTABLES : LEVEL2_INTERACTABLES)
    );
    if (level === 2) {
      L2_STATE.lightsOn = false;
      L2_STATE.pumpOn = false;
      L2_STATE.coreDoorUnlocked = false;
      const coreDoor = DOORS[DOORS.length - 1];
      if (coreDoor) {
        coreDoor.closed = true;
        coreDoor.open = 0;
        coreDoor.color = "#6d322b";
      }
    }
  }

  // --- Audio (Web Audio API procedural horror soundscape) ---
  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.initialized = false;
      this.staticGain = null;
      this.humGain = null;
      this.heartbeatTimer = 0;
    }

    init() {
      if (this.initialized) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      // Basement drone hum
      const humOsc = this.ctx.createOscillator();
      humOsc.type = "sawtooth";
      humOsc.frequency.value = 46;
      const humFilter = this.ctx.createBiquadFilter();
      humFilter.type = "lowpass";
      humFilter.frequency.value = 110;
      this.humGain = this.ctx.createGain();
      this.humGain.gain.value = 0.04;
      humOsc.connect(humFilter).connect(this.humGain).connect(this.ctx.destination);
      humOsc.start();

      // Radio static buffer
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }
      const whiteNoise = this.ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      const bandpass = this.ctx.createBiquadFilter();
      bandpass.type = "bandpass";
      bandpass.frequency.value = 1350;
      bandpass.Q.value = 0.9;

      this.staticGain = this.ctx.createGain();
      this.staticGain.gain.value = 0;
      whiteNoise.connect(bandpass).connect(this.staticGain).connect(this.ctx.destination);
      whiteNoise.start();

      this.initialized = true;
    }

    setMuted(m) {
      this.muted = m;
      if (this.humGain) this.humGain.gain.value = m ? 0 : 0.04;
      if (this.staticGain && m) this.staticGain.gain.value = 0;
    }

    setStatic(level) {
      if (!this.initialized || this.muted || !this.staticGain) return;
      this.staticGain.gain.setTargetAtTime(level * 0.09, this.ctx.currentTime, 0.06);
    }

    playClick() {
      if (!this.initialized || this.muted) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(620, t);
      osc.frequency.exponentialRampToValueAtTime(140, t + 0.04);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.05);
    }

    playPing() {
      if (!this.initialized || this.muted) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, t);
      osc.frequency.exponentialRampToValueAtTime(440, t + 0.45);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.55);
    }

    playDistressPulse(signalsLocked = 0, strength = 0.5) {
      if (!this.initialized || this.muted) return;
      const t = this.ctx.currentTime;
      const baseFreq = 460 + signalsLocked * 50 + strength * 220;
      const vol = 0.025 + strength * 0.075;
      // Subtle repeating sonar blip scaling with proximity strength
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(baseFreq, t);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.92, t + 0.18);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    }

    playHeartbeat(intensity) {
      if (!this.initialized || this.muted) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(64, t);
      osc.frequency.exponentialRampToValueAtTime(34, t + 0.12);
      gain.gain.setValueAtTime(0.16 * intensity, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    }

    playRecoil() {
      if (!this.initialized || this.muted) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(75, t + 0.25);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    }

    playScream() {
      if (!this.initialized || this.muted) return;
      const t = this.ctx.currentTime;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc1.type = "sawtooth";
      osc2.type = "square";
      osc1.frequency.setValueAtTime(160, t);
      osc1.frequency.exponentialRampToValueAtTime(720, t + 0.35);
      osc2.frequency.setValueAtTime(195, t);
      osc2.frequency.exponentialRampToValueAtTime(480, t + 0.35);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(this.ctx.destination);
      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + 0.7);
      osc2.stop(t + 0.7);
    }
  }

  const audio = new AudioEngine();

  // Interactable props & machinery across connected rooms
  const LEVEL1_INTERACTABLES = [
    {
      id: "breaker-switch",
      kind: "switch",
      x: 1124,
      y: 535,
      prompt: "[E] SWITCH",
      active: false
    },
    {
      id: "storage-note",
      kind: "note",
      x: 345,
      y: 550,
      prompt: "[E] READ",
      text: "NOTE: \"It follows the static. Keep the beam on its eyes.\""
    },
    {
      id: "generator",
      kind: "machinery",
      x: 175,
      y: 156,
      prompt: "[E] INSPECT",
      active: false
    },
    {
      id: "boiler",
      kind: "machinery",
      x: 975,
      y: 155,
      prompt: "[E] INSPECT",
      active: false
    }
  ];

  // Level 2 environmental switches (lights, doors, machinery) with visible effects
  const LEVEL2_INTERACTABLES = [
    {
      id: "l2-light-switch",
      kind: "l2-lights",
      x: 165,
      y: 155,
      prompt: "[E] LIGHTS",
      active: false
    },
    {
      id: "l2-door-switch",
      kind: "l2-door",
      x: 245,
      y: 535,
      prompt: "[E] DOOR LOCK",
      active: false
    },
    {
      id: "l2-pump-switch",
      kind: "l2-pump",
      x: 1030,
      y: 155,
      prompt: "[E] PUMP",
      active: false
    }
  ];

  const INTERACTABLES = [...LEVEL1_INTERACTABLES];

  const INTERACT_RADIUS = 72;
  let nearbyInteractable = null;
  let statusMessage = "";
  let statusMessageTimer = 0;

  // Guided Level 1 Tutorial state
  const tutorial = {
    step: 0, // 0: move, 1: interact, 2: track signal source, 3: done
    movedDist: 0,
    interacted: false
  };

  function updateTutorialHud() {
    if (!tutorialBar) return;
    if (state !== "playing") {
      tutorialBar.classList.add("hidden");
      return;
    }
    tutorialBar.classList.remove("hidden");
    if (currentLevel === 2) {
      tutorialStepEl.textContent = "LEVEL 2 · SUB-LEVEL B";
      tutorialTextEl.textContent = L2_STATE.coreDoorUnlocked
        ? "BACKUP CORE UNSEALED — follow the pulse & conserve battery!"
        : "Conserve battery, unseal BACKUP CORE (Containment switch), then track the signal";
      return;
    }
    if (tutorial.step === 0) {
      tutorialStepEl.textContent = "LEVEL 1 · 1/3 MOVE";
      tutorialTextEl.textContent = "Use [WASD] or [Arrow Keys] to walk out of the Radio Room";
    } else if (tutorial.step === 1) {
      tutorialStepEl.textContent = "LEVEL 1 · 2/3 INTERACT";
      tutorialTextEl.textContent = "Walk near a door, note, or switch and press [E]";
    } else if (tutorial.step === 2) {
      tutorialStepEl.textContent = "LEVEL 1 · 3/3 TRACK SIGNAL";
      tutorialTextEl.textContent = "Follow the clue trail & pulse to the Boiler Room, then press [E]";
    } else {
      tutorialBar.classList.add("hidden");
    }
  }

  function showStatus(msg, duration = 3.2) {
    statusMessage = msg;
    statusMessageTimer = duration;
    hudStatus.textContent = msg;
  }

  function findNearbyInteractable() {
    let best = null;
    let bestDist = INTERACT_RADIUS;

    // Check doors
    for (const d of DOORS) {
      const cx = d.x + d.w / 2;
      const cy = d.y + d.h / 2;
      const dist = Math.hypot(PLAYER.x - cx, PLAYER.y - cy);
      if (dist < bestDist) {
        bestDist = dist;
        best = {
          kind: "door",
          door: d,
          x: cx,
          y: cy,
          prompt: d.locked ? "[E] LOCK" : d.closed ? "[E] OPEN" : "[E] CLOSE"
        };
      }
    }

    // Check distress signal source objective
    {
      const dist = Math.hypot(PLAYER.x - SIGNAL_SOURCE.x, PLAYER.y - SIGNAL_SOURCE.y);
      if (dist < bestDist) {
        bestDist = dist;
        best = {
          kind: "signal-source",
          x: SIGNAL_SOURCE.x,
          y: SIGNAL_SOURCE.y,
          prompt: "[E] INTERACT"
        };
      }
    }

    // Check notes, switches & machinery
    for (const obj of INTERACTABLES) {
      const dist = Math.hypot(PLAYER.x - obj.x, PLAYER.y - obj.y);
      if (dist < bestDist) {
        bestDist = dist;
        best = {
          kind: obj.kind,
          obj,
          x: obj.x,
          y: obj.y,
          prompt: obj.prompt
        };
      }
    }

    return best;
  }

  function triggerInteraction() {
    if (state !== "playing") return;
    const target = findNearbyInteractable();
    if (!target) return;

    audio.playClick();
    interactionFlashes.push({ x: target.x, y: target.y, r: 8, alpha: 0.9 });
    if (target.kind === "signal-source") {
      const gained = awardLevelScore(currentLevel);
      if (currentLevel === 1) {
        signalsLocked = 1;
        showLevel1Complete(gained);
      } else {
        signalsLocked = SIGNALS_TARGET;
        tutorial.step = 3;
        updateTutorialHud();
        endGame(true);
      }
      return;
    }

    if (!tutorial.interacted) {
      tutorial.interacted = true;
      if (tutorial.step === 1) {
        tutorial.step = 2;
        audio.playPing();
        updateTutorialHud();
      }
    }

    if (target.kind === "door") {
      const d = target.door;
      if (d.locked) {
        showStatus(`LOCKED — ${SIGNALS_TARGET - signalsLocked} SIGNAL(S) REMAIN`);
        return;
      }
      d.closed = !d.closed;
      if (d.closed) {
        d.savedOpen = d.open || 0.45;
        d.open = 0;
        showStatus("DOOR CLOSED", 2.0);
      } else {
        d.open = d.savedOpen || 0.45;
        showStatus("DOOR OPENED", 2.0);
      }
    } else if (target.kind === "l2-lights") {
      L2_STATE.lightsOn = !L2_STATE.lightsOn;
      target.obj.active = L2_STATE.lightsOn;
      bulbFlicker = L2_STATE.lightsOn ? 1.35 : 0.4;
      audio.playPing();
      showStatus(
        L2_STATE.lightsOn ? "LIGHTS ON — SUB-LEVEL ILLUMINATED" : "LIGHTS OFF — DARKNESS RETURNED",
        3.0
      );
    } else if (target.kind === "l2-door") {
      L2_STATE.coreDoorUnlocked = !L2_STATE.coreDoorUnlocked;
      target.obj.active = L2_STATE.coreDoorUnlocked;
      const coreDoor = DOORS[DOORS.length - 1];
      if (coreDoor) {
        coreDoor.closed = !L2_STATE.coreDoorUnlocked;
        coreDoor.open = L2_STATE.coreDoorUnlocked ? -0.5 : 0;
        coreDoor.color = L2_STATE.coreDoorUnlocked ? "#506459" : "#6d322b";
      }
      audio.playPing();
      showStatus(
        L2_STATE.coreDoorUnlocked ? "BACKUP CORE DOOR: OPEN" : "BACKUP CORE DOOR: SEALED",
        3.0
      );
    } else if (target.kind === "l2-pump") {
      L2_STATE.pumpOn = !L2_STATE.pumpOn;
      target.obj.active = L2_STATE.pumpOn;
      audio.playPing();
      showStatus(
        L2_STATE.pumpOn ? "DRAIN PUMP: RUNNING — STATIC REDUCED" : "DRAIN PUMP: STOPPED",
        3.0
      );
    } else if (target.kind === "switch") {
      target.obj.active = !target.obj.active;
      bulbFlicker = target.obj.active ? 1.25 : 0.45;
      showStatus(
        target.obj.active ? "BREAKER ON — LIGHTS STABILIZED" : "BREAKER OFF — CORRIDOR DIMMED",
        2.8
      );
    } else if (target.kind === "note") {
      showStatus(target.obj.text, 4.8);
    } else if (target.kind === "machinery") {
      if (target.obj.id === "generator") {
        target.obj.active = !target.obj.active;
        showStatus(
          target.obj.active ? "GENERATOR: HUMMING LOUDLY" : "GENERATOR: IDLE / COLD",
          2.6
        );
      } else {
        showStatus("BOILER: LOW PRESSURE — PIPES DRIPPING", 2.8);
      }
    }
  }

  // --- Game State ---
  let state = "menu"; // menu | playing | won | lost
  let lastTime = 0;

  let mouseX = W / 2;
  let mouseY = H / 2 - 120;
  let flashlightOn = true;
  let tuning = false;
  let keyTune = false;
  let btnTuneDown = false;
  const moveKeys = new Set();

  let battery = 100;
  let signalsLocked = 0;
  const SIGNALS_TARGET = 2;
  let signalProgress = 0; // 0..100
  let noiseLevel = 0; // 0..100
  let elapsedTime = 0;
  let levelStartTime = 0;
  let score = 0;

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  function awardLevelScore(level) {
    const lvlTime = Math.max(1, elapsedTime - levelStartTime);
    const base = level === 1 ? 250 : 500;
    const speedBonus = Math.max(0, Math.round((level === 1 ? 180 : 300) - lvlTime * 2));
    const batteryBonus = Math.round(battery * (level === 1 ? 3 : 5));
    const total = base + speedBonus + batteryBonus;
    score += total;
    return { base, speedBonus, batteryBonus, total };
  }

  let bulbFlicker = 1;
  let screenShake = 0;
  let flashRed = 0;
  let time = 0;

  // Repeating distress signal pulse (visual sonar rings + consistent audio blip)
  const SIGNAL_PULSE_INTERVAL = 2.2;
  let signalPulseTimer = 0.6;
  const signalRings = [];
  const interactionFlashes = []; // visual feedback ripples when interacting (no sound needed)
  let signalStrength = 100; // 0..100 based on proximity to the radio desk source
  const MAX_SIGNAL_DIST = 680;
  const MIN_SIGNAL_DIST = 75;

  const entity = {
    active: false,
    x: 0,
    y: 0,
    spawnIndex: 0,
    progress: 0, // 0 = far away, 1 = reaches desk (death)
    exposure: 0, // time spent under flashlight
    stunTimer: 0,
    nextSpawnTimer: 3.5
  };

  // Ambient dust / water drips
  const drips = Array.from({ length: 6 }, (_, i) => ({
    x: 160 + i * 195 + (i % 2) * 30,
    y: 65 + Math.random() * 400,
    speed: 220 + Math.random() * 140
  }));

  // Floating dust motes for atmospheric depth
  const dust = Array.from({ length: 34 }, () => ({
    x: MAP.x + Math.random() * MAP.w,
    y: MAP.y + Math.random() * MAP.h,
    vx: (Math.random() - 0.5) * 10,
    vy: (Math.random() - 0.5) * 8,
    size: 1 + Math.random() * 1.6,
    alpha: 0.12 + Math.random() * 0.25
  }));

  function startLevel(level) {
    currentLevel = level;
    levelStartTime = elapsedTime;
    applyLevelLayout(level);
    PLAYER.x = W / 2;
    PLAYER.y = H - 170;
    PLAYER.vx = 0;
    PLAYER.vy = 0;
    moveKeys.clear();
    battery = 100;
    signalProgress = 0;
    noiseLevel = 0;
    signalPulseTimer = 0.4;
    signalRings.length = 0;
    entity.active = false;
    entity.progress = 0;
    entity.exposure = 0;
    entity.nextSpawnTimer = level === 1 ? 5.2 : 6.0;

    if (level === 1) {
      SIGNAL_SOURCE.x = 1070;
      SIGNAL_SOURCE.y = 155;
      SIGNAL_SOURCE.room = "BOILER ROOM";
      signalsLocked = 0;
      tutorial.step = 0;
      tutorial.movedDist = 0;
      tutorial.interacted = false;
      showStatus("LEVEL 1: FOLLOW THE CLUE TRAIL", 3.2);
    } else {
      SIGNAL_SOURCE.x = 1045;
      SIGNAL_SOURCE.y = 535;
      SIGNAL_SOURCE.room = "BACKUP CORE";
      signalsLocked = 1;
      bulbFlicker = 0.35;
      audio.playPing();
      showStatus("LEVEL 2: SUB-LEVEL B — REACH THE BACKUP CORE", 4.2);
    }
    updateTutorialHud();
    updateHud();
  }

  function resetGame() {
    state = "playing";
    flashlightOn = true;
    tuning = false;
    keyTune = false;
    btnTuneDown = false;
    screenShake = 0;
    flashRed = 0;
    bulbFlicker = 1;
    elapsedTime = 0;
    levelStartTime = 0;
    score = 0;

    // Reset all switches and machinery across both levels
    for (const obj of LEVEL1_INTERACTABLES) {
      if ("active" in obj) obj.active = false;
    }
    for (const obj of LEVEL2_INTERACTABLES) {
      if ("active" in obj) obj.active = false;
    }
    L2_STATE.lightsOn = false;
    L2_STATE.pumpOn = false;
    L2_STATE.coreDoorUnlocked = false;

    // Reset interior door states
    for (const d of LEVEL1_DOORS) {
      if (!d.locked) {
        d.closed = false;
        if (d.savedOpen !== undefined) d.open = d.savedOpen;
      }
    }
    for (const d of LEVEL2_DOORS) {
      if (!d.locked && d !== LEVEL2_DOORS[LEVEL2_DOORS.length - 1]) {
        d.closed = false;
        if (d.savedOpen !== undefined) d.open = d.savedOpen;
      }
    }

    hud.classList.remove("hidden");
    controls.classList.remove("hidden");
    overlay.classList.add("hidden");
    if (btnSecondary) btnSecondary.classList.add("hidden");
    startLevel(1);
  }

  function showLevel1Complete(gained) {
    state = "level1_complete";
    audio.setStatic(0);
    audio.playPing();
    overlayTitle.textContent = "LEVEL 1 COMPLETED";
    overlaySubtitle.innerHTML =
      `Earned <strong>+${gained.total}</strong> pts (Battery bonus: <strong>+${gained.batteryBonus}</strong>). Move to Level 2 or play Level 1 again?`;
    btnStart.textContent = "NEXT LEVEL";
    if (btnSecondary) {
      btnSecondary.textContent = "PLAY LEVEL 1 AGAIN";
      btnSecondary.classList.remove("hidden");
    }
    hud.classList.add("hidden");
    controls.classList.add("hidden");
    if (tutorialBar) tutorialBar.classList.add("hidden");
    overlay.classList.remove("hidden");
  }

  function endGame(won, reason = "caught") {
    state = won ? "won" : "lost";
    audio.setStatic(0);
    if (btnSecondary) btnSecondary.classList.add("hidden");
    if (won) {
      audio.playPing();
      overlayTitle.textContent = "LEVEL 2 COMPLETED";
      overlaySubtitle.innerHTML =
        `Final Score: <strong>${score}</strong> &middot; Time: <strong>${formatTime(elapsedTime)}</strong> &middot; Battery Left: <strong>${Math.ceil(battery)}%</strong>`;
      btnStart.textContent = "PLAY AGAIN";
    } else if (reason === "battery") {
      audio.playClick();
      flashRed = 0.6;
      overlayTitle.textContent = currentLevel === 2 ? "LEVEL 2 FAILED" : "LEVEL 1 FAILED";
      overlaySubtitle.innerHTML =
        `Your flashlight battery ran out. Score: <strong>${score}</strong> &middot; Time: <strong>${formatTime(elapsedTime)}</strong>`;
      btnStart.textContent = "TRY AGAIN";
    } else {
      audio.playScream();
      flashRed = 1;
      screenShake = 22;
      overlayTitle.textContent = currentLevel === 2 ? "LEVEL 2 FAILED" : "LEVEL 1 FAILED";
      overlaySubtitle.innerHTML =
        `It caught you in the dark. Score: <strong>${score}</strong> &middot; Time: <strong>${formatTime(elapsedTime)}</strong>`;
      btnStart.textContent = "TRY AGAIN";
    }
    hud.classList.add("hidden");
    controls.classList.add("hidden");
    if (tutorialBar) tutorialBar.classList.add("hidden");
    overlay.classList.remove("hidden");
  }

  function toggleFlashlight() {
    if (state !== "playing") return;
    if (!flashlightOn && battery <= 2) return;
    flashlightOn = !flashlightOn;
    audio.playClick();
    btnLight.classList.toggle("active", flashlightOn);
  }

  function isPointInFlashlight(px, py) {
    if (!flashlightOn || battery <= 0) return false;
    const dx = px - PLAYER.x;
    const dy = py - PLAYER.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 640) return false;

    const targetAngle = Math.atan2(mouseY - PLAYER.y, mouseX - PLAYER.x);
    const pointAngle = Math.atan2(dy, dx);
    let diff = pointAngle - targetAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return Math.abs(diff) < 0.28;
  }

  function spawnEntity() {
    const idx = Math.floor(Math.random() * SPAWNS.length);
    const sp = SPAWNS[idx];
    entity.active = true;
    entity.spawnIndex = idx;
    entity.x = sp.x;
    entity.y = sp.y;
    entity.progress = 0;
    entity.exposure = 0;
    entity.stunTimer = 0;
    bulbFlicker = 0.2;
    hudStatus.textContent = "SOMETHING MOVED IN THE DARK — CHECK " + sp.name;
  }

  function update(dt) {
    time += dt;
    if (flashRed > 0) flashRed = Math.max(0, flashRed - dt * 1.4);
    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 28);

    // Drips keep falling in all states for atmosphere
    for (const d of drips) {
      d.y += d.speed * dt;
      if (d.y > H - 140) d.y = 68;
    }

    // Drift dust motes slowly across the basement
    for (const m of dust) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.x < MAP.x) m.x = MAP.x + MAP.w;
      if (m.x > MAP.x + MAP.w) m.x = MAP.x;
      if (m.y < MAP.y) m.y = MAP.y + MAP.h;
      if (m.y > MAP.y + MAP.h) m.y = MAP.y;
    }

    // Subtle overhead bulb flicker
    if (Math.random() < 0.03) {
      bulbFlicker = 0.35 + Math.random() * 0.65;
    } else {
      bulbFlicker += (1 - bulbFlicker) * Math.min(1, dt * 6);
    }

    if (state !== "playing") return;

    elapsedTime += dt;

    if (statusMessageTimer > 0) {
      statusMessageTimer -= dt;
      if (statusMessageTimer <= 0) {
        hudStatus.textContent = "HOLD [E] TO TUNE AT RADIO DESK";
      }
    }

    nearbyInteractable = findNearbyInteractable();

    // --- Smooth WASD / Arrow Key Movement with Wall Collision ---
    let inputX = 0;
    let inputY = 0;
    if (moveKeys.has("w") || moveKeys.has("arrowup")) inputY -= 1;
    if (moveKeys.has("s") || moveKeys.has("arrowdown")) inputY += 1;
    if (moveKeys.has("a") || moveKeys.has("arrowleft")) inputX -= 1;
    if (moveKeys.has("d") || moveKeys.has("arrowright")) inputX += 1;

    if (inputX !== 0 || inputY !== 0) {
      const len = Math.hypot(inputX, inputY);
      inputX /= len;
      inputY /= len;
      PLAYER.vx += inputX * PLAYER.accel * dt;
      PLAYER.vy += inputY * PLAYER.accel * dt;
      const spd = Math.hypot(PLAYER.vx, PLAYER.vy);
      if (spd > PLAYER.maxSpeed) {
        PLAYER.vx = (PLAYER.vx / spd) * PLAYER.maxSpeed;
        PLAYER.vy = (PLAYER.vy / spd) * PLAYER.maxSpeed;
      }
    } else {
      const spd = Math.hypot(PLAYER.vx, PLAYER.vy);
      if (spd > 0) {
        const drop = PLAYER.friction * dt;
        const nextSpd = Math.max(0, spd - drop);
        PLAYER.vx = (PLAYER.vx / spd) * nextSpd;
        PLAYER.vy = (PLAYER.vy / spd) * nextSpd;
      }
    }

    // Move player then resolve collisions against walls, closed/locked doors & solid objects
    const prevX = PLAYER.x;
    const prevY = PLAYER.y;
    PLAYER.x += PLAYER.vx * dt;
    PLAYER.y += PLAYER.vy * dt;
    resolveEntityCollisions(PLAYER, getSolidColliders());

    // Advance tutorial step 1 once the player moves a bit
    if (tutorial.step === 0) {
      tutorial.movedDist += Math.hypot(PLAYER.x - prevX, PLAYER.y - prevY);
      if (tutorial.movedDist > 55) {
        tutorial.step = tutorial.interacted ? 2 : 1;
        audio.playPing();
        updateTutorialHud();
      }
    }

    // Clamp to outer basement bounds as a safety net
    PLAYER.x = Math.max(MAP.x + WALL_T + PLAYER.radius, Math.min(MAP.x + MAP.w - WALL_T - PLAYER.radius, PLAYER.x));
    PLAYER.y = Math.max(MAP.y + WALL_T + PLAYER.radius, Math.min(MAP.y + MAP.h - WALL_T - PLAYER.radius, PLAYER.y));

    tuning = keyTune || btnTuneDown;
    btnTune.classList.toggle("active", tuning);
    btnLight.classList.toggle("active", flashlightOn);

    // Capped flashlight battery: drains slowly while ON, conserved (holds charge) when OFF
    if (flashlightOn) {
      const prevBat = battery;
      battery -= dt * 2.2;
      if (prevBat >= 25 && battery < 25) {
        showStatus("BATTERY LOW — PRESS [F] TO CONSERVE", 2.8);
      }
      if (battery <= 0) {
        battery = 0;
        flashlightOn = false;
        audio.playClick();
        endGame(false, "battery");
        return;
      }
    }

    // Radio tuning & static noise
    if (tuning) {
      signalProgress += dt * (20 + signalsLocked * 1.2);
      noiseLevel = Math.min(100, noiseLevel + dt * 36);
      if (signalProgress >= 100) {
        signalProgress = 0;
        signalsLocked += 1;
        noiseLevel = Math.min(100, noiseLevel + 18);
        audio.playPing();
        screenShake = 8;
        if (signalsLocked >= SIGNALS_TARGET) {
          endGame(true);
          return;
        }
        hudStatus.textContent = `SIGNAL ${signalsLocked}/${SIGNALS_TARGET} LOCKED — KEEP TUNING`;
      }
    } else {
      signalProgress = Math.max(0, signalProgress - dt * 4);
      noiseLevel = Math.max(0, noiseLevel - dt * 22);
    }

    audio.setStatic(tuning ? 0.55 + Math.random() * 0.25 : noiseLevel / 260);

    // Compute live signal strength from player proximity to the hidden distress signal source
    const sigSrcX = SIGNAL_SOURCE.x;
    const sigSrcY = SIGNAL_SOURCE.y;
    const sigDist = Math.hypot(PLAYER.x - sigSrcX, PLAYER.y - sigSrcY);
    const strength01 = Math.max(
      0,
      Math.min(1, 1 - (sigDist - MIN_SIGNAL_DIST) / (MAX_SIGNAL_DIST - MIN_SIGNAL_DIST))
    );
    signalStrength = strength01 * 100;

    // Repeating distress signal pulse radiating from the radio desk (intensity scales with proximity)
    signalPulseTimer -= dt;
    if (signalPulseTimer <= 0) {
      const interval = tuning
        ? 0.55
        : 2.8 - strength01 * 2.05; // 2.8s far away -> 0.75s right next to the source
      signalPulseTimer = interval;
      signalRings.push({
        x: sigSrcX,
        y: sigSrcY,
        r: 12,
        maxR: tuning ? 260 : 380 + strength01 * 220,
        alpha: 0.3 + strength01 * 0.6,
        lineWidth: 1.5 + strength01 * 2.0
      });
      audio.playDistressPulse(signalsLocked, strength01);
    }
    for (let i = signalRings.length - 1; i >= 0; i--) {
      const ring = signalRings[i];
      ring.r += (tuning ? 240 : 190 + strength01 * 70) * dt;
      ring.alpha = Math.max(0, 1 - ring.r / ring.maxR) * (0.32 + strength01 * 0.58);
      if (ring.r >= ring.maxR) signalRings.splice(i, 1);
    }

    // Update visual interaction feedback ripples
    for (let i = interactionFlashes.length - 1; i >= 0; i--) {
      const f = interactionFlashes[i];
      f.r += 150 * dt;
      f.alpha -= dt * 2.2;
      if (f.alpha <= 0) interactionFlashes.splice(i, 1);
    }

    // Entity AI
    if (!entity.active) {
      const spawnDrain = dt * (1 + (noiseLevel / 100) * 1.8 + signalsLocked * 0.25);
      entity.nextSpawnTimer -= spawnDrain;
      if (entity.nextSpawnTimer <= 0) {
        spawnEntity();
      }
    } else {
      // Move entity visually closer from spawn point toward the player
      const sp = SPAWNS[entity.spawnIndex];
      entity.x = sp.x + (PLAYER.x - sp.x) * (entity.progress * 0.85);
      entity.y = sp.y + (PLAYER.y - sp.y) * (entity.progress * 0.85);

      const lit = isPointInFlashlight(entity.x, entity.y);
      if (lit) {
        entity.exposure += dt;
        entity.progress = Math.max(0, entity.progress - dt * 0.28);
        if (entity.exposure > 0.65) {
          // Scared back into the shadows
          entity.active = false;
          entity.nextSpawnTimer = Math.max(2.6, 6.2 - signalsLocked * 0.8);
          audio.playRecoil();
          bulbFlicker = 0.15;
          hudStatus.textContent = "IT RECOILED INTO THE SHADOWS — TUNE NOW";
        }
      } else {
        entity.exposure = Math.max(0, entity.exposure - dt * 0.5);
        const speed = 0.048 + signalsLocked * 0.015 + (tuning ? 0.03 : 0);
        entity.progress += dt * speed;
      }

      // Heartbeat scales with proximity
      if (entity.active) {
        audio.heartbeatTimer -= dt;
        const interval = Math.max(0.32, 1.05 - entity.progress * 0.7);
        if (audio.heartbeatTimer <= 0) {
          audio.heartbeatTimer = interval;
          audio.playHeartbeat(0.35 + entity.progress * 0.65);
        }
        if (entity.progress > 0.55) {
          screenShake = Math.max(screenShake, (entity.progress - 0.55) * 10);
        }
      }

      if (entity.progress >= 1) {
        endGame(false);
        return;
      }
    }

    updateHud();
  }

  function updateHud() {
    if (hudLevel) hudLevel.textContent = `${currentLevel} / 2`;
    if (hudTime) hudTime.textContent = formatTime(elapsedTime);
    if (hudScore) hudScore.textContent = `${score}`;
    hudSignals.textContent = `${signalsLocked} / ${SIGNALS_TARGET}`;
    if (hudStrengthFill) {
      hudStrengthFill.style.width = `${signalStrength.toFixed(0)}%`;
      hudStrengthFill.style.backgroundColor =
        signalStrength > 75 ? "#c8f7d2" : signalStrength > 35 ? "#9ee0b0" : "#4b7f5d";
    }
    if (hudStrengthText) {
      const pct = Math.round(signalStrength);
      const label = pct >= 80 ? "NEAR" : pct >= 45 ? "MED" : "WEAK";
      hudStrengthText.textContent = `${pct}% ${label}`;
    }
    hudBatteryFill.style.width = `${battery.toFixed(0)}%`;
    hudBatteryFill.style.backgroundColor = battery < 25 ? "#d94a38" : "#9ee0b0";
    if (hudBatteryPct) hudBatteryPct.textContent = `${Math.ceil(battery)}%`;
    hudNoiseFill.style.width = `${noiseLevel.toFixed(0)}%`;
  }

  // --- Rendering ---
  function drawBasement() {
    // Outer void background
    ctx.fillStyle = "#050708";
    ctx.fillRect(0, 0, W, H);

    // Draw room floors and subtle tile grid
    for (const r of ROOMS) {
      ctx.fillStyle = r.floor;
      ctx.fillRect(r.x, r.y, r.w, r.h);

      // Floor tile grid
      ctx.strokeStyle = "rgba(255, 255, 255, 0.035)";
      ctx.lineWidth = 1;
      for (let gx = r.x; gx <= r.x + r.w; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(gx, r.y);
        ctx.lineTo(gx, r.y + r.h);
        ctx.stroke();
      }
      for (let gy = r.y; gy <= r.y + r.h; gy += 40) {
        ctx.beginPath();
        ctx.moveTo(r.x, gy);
        ctx.lineTo(r.x + r.w, gy);
        ctx.stroke();
      }

      // Room stencil label
      ctx.fillStyle = "rgba(180, 195, 188, 0.22)";
      ctx.font = "11px Courier New, monospace";
      ctx.textAlign = "center";
      ctx.fillText(r.label, r.x + r.w / 2, r.y + 30);
    }
    ctx.textAlign = "left";

    // --- Top-down room props ---
    // Generator Room (top-left)
    ctx.fillStyle = "#22292b";
    ctx.fillRect(120, 125, 110, 62);
    ctx.strokeStyle = "#3a4649";
    ctx.lineWidth = 2;
    ctx.strokeRect(120, 125, 110, 62);
    ctx.fillStyle = "#364042";
    ctx.fillRect(132, 137, 26, 38);
    ctx.fillStyle = bulbFlicker > 0.5 ? "#e2b857" : "#4a3f22";
    ctx.fillRect(204, 136, 10, 10);

    // Stairwell steps (top-center)
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = `rgba(48, 56, 60, ${0.42 + i * 0.06})`;
      ctx.fillRect(585, 88 + i * 16, 110, 12);
    }

    // Boiler Room (top-right)
    ctx.fillStyle = "#262220";
    ctx.beginPath();
    ctx.arc(975, 155, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#4a3b34";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#262220";
    ctx.beginPath();
    ctx.arc(1070, 155, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Boiler pipe into corridor wall
    ctx.strokeStyle = "#3f3834";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(975, 191);
    ctx.lineTo(975, 230);
    ctx.lineTo(1120, 230);
    ctx.stroke();

    // Storage Room crates (bottom-left)
    const crates = [
      { x: 112, y: 470, w: 56, h: 48 },
      { x: 176, y: 474, w: 46, h: 42 },
      { x: 116, y: 540, w: 72, h: 52 },
      { x: 318, y: 515, w: 58, h: 80 }
    ];
    for (const c of crates) {
      ctx.fillStyle = "#2b251f";
      ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.strokeStyle = "#473c32";
      ctx.lineWidth = 2;
      ctx.strokeRect(c.x, c.y, c.w, c.h);
    }

    // Utility / Breaker Room (bottom-right)
    ctx.fillStyle = "#202629";
    ctx.fillRect(1090, 480, 68, 110);
    ctx.strokeStyle = "#3c484c";
    ctx.lineWidth = 2;
    ctx.strokeRect(1090, 480, 68, 110);
    ctx.fillStyle = bulbFlicker > 0.5 ? "#d94a38" : "#401814";
    ctx.fillRect(1118, 496, 12, 8);
    // Worktable
    ctx.fillStyle = "#242829";
    ctx.fillRect(905, 540, 115, 54);
    ctx.strokeStyle = "#394143";
    ctx.strokeRect(905, 540, 115, 54);

    // Subtle corridor center guide line
    ctx.strokeStyle = "rgba(158, 224, 176, 0.08)";
    ctx.setLineDash([12, 14]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(110, 359);
    ctx.lineTo(1170, 359);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw concrete walls with soft ambient occlusion drop shadows
    for (const w of WALLS) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
      ctx.fillRect(w.x + 4, w.y + 5, w.w, w.h);
    }
    for (const w of WALLS) {
      ctx.fillStyle = "#283032";
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeStyle = "#101415";
      ctx.lineWidth = 2;
      ctx.strokeRect(w.x, w.y, w.w, w.h);
    }

    // Draw doors
    for (const d of DOORS) {
      ctx.save();
      if (d.locked) {
        ctx.fillStyle = d.color;
        ctx.fillRect(d.x, d.y, d.w, d.h);
        ctx.strokeStyle = "#b55a4c";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(d.x, d.y, d.w, d.h);
      } else {
        ctx.translate(d.x, d.y + d.h / 2);
        ctx.rotate(d.open || 0);
        ctx.fillStyle = d.color;
        ctx.fillRect(0, -d.h / 2, d.w, d.h);
      }
      ctx.restore();
    }

    // Subtle water drips in corridor
    ctx.fillStyle = "rgba(160, 200, 195, 0.35)";
    for (const d of drips) {
      ctx.beginPath();
      ctx.arc(d.x, 315 + ((d.y * 0.15) % 90), 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawEntity() {
    if (!entity.active) return;
    const lit = isPointInFlashlight(entity.x, entity.y);
    const scale = 0.7 + entity.progress * 1.15;
    const jitter = lit ? (Math.random() - 0.5) * 10 : Math.sin(time * 5) * 2;

    ctx.save();
    ctx.translate(entity.x + jitter, entity.y);
    ctx.scale(scale, scale);

    // Tall shadowed silhouette
    ctx.fillStyle = lit ? "#141010" : "#050606";
    ctx.beginPath();
    ctx.ellipse(0, -10, 26, 62, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.beginPath();
    ctx.ellipse(0, -68, 17, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Long arms
    ctx.strokeStyle = lit ? "#1a1414" : "#050606";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-20, -40);
    ctx.lineTo(-34, 48);
    ctx.moveTo(20, -40);
    ctx.lineTo(34, 48);
    ctx.stroke();

    // Glowing eyes
    ctx.fillStyle = lit ? "#ff5b45" : "rgba(235, 90, 68, 0.72)";
    ctx.shadowColor = "#ff4530";
    ctx.shadowBlur = lit ? 16 : 8;
    ctx.beginPath();
    ctx.arc(-6, -70, 2.8, 0, Math.PI * 2);
    ctx.arc(6, -70, 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawRadioDesk() {
    // Fixed top-down radio desk inside the Radio Room
    const dx = DESK.x - 110;
    const dy = DESK.y - 28;
    ctx.fillStyle = "#1b2120";
    ctx.fillRect(dx, dy, 220, 56);
    ctx.strokeStyle = "#374240";
    ctx.lineWidth = 2;
    ctx.strokeRect(dx, dy, 220, 56);

    // Small glowing oscilloscope on the desk
    const sx = dx + 16;
    const sy = dy + 11;
    const sw = 112;
    const sh = 34;
    ctx.fillStyle = "#08120c";
    ctx.fillRect(sx, sy, sw, sh);

    ctx.strokeStyle = tuning ? "#9ee0b0" : "#3a6e4c";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i <= sw; i += 4) {
      const amp = tuning ? 10 + (signalProgress / 100) * 4 : 3;
      const freq = tuning ? 0.16 : 0.08;
      const y =
        sy +
        sh / 2 +
        Math.sin(i * freq + time * 14) * amp +
        (Math.random() - 0.5) * (tuning ? 4 : 1.5);
      if (i === 0) ctx.moveTo(sx + i, y);
      else ctx.lineTo(sx + i, y);
    }
    ctx.stroke();

    // Signal progress bar
    ctx.fillStyle = "#102016";
    ctx.fillRect(sx, sy + sh + 3, sw, 4);
    ctx.fillStyle = "#9ee0b0";
    ctx.fillRect(sx, sy + sh + 3, (sw * signalProgress) / 100, 4);

    // Indicator LEDs
    for (let i = 0; i < SIGNALS_TARGET; i++) {
      ctx.fillStyle = i < signalsLocked ? "#9ee0b0" : "#2b3330";
      ctx.beginPath();
      ctx.arc(dx + 148 + i * 20, dy + 22, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Movable operator top-down marker (shoulders + head) facing the mouse
    const angle = Math.atan2(mouseY - PLAYER.y, mouseX - PLAYER.x);
    ctx.save();
    ctx.translate(PLAYER.x, PLAYER.y);
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillStyle = "#2b3634";
    ctx.beginPath();
    ctx.ellipse(0, 3, 17, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#596a65";
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawLighting() {
    // Deeper moody darkness layer (visibly brightened when Level 2 light switch is ON)
    ctx.save();
    const darknessBase = currentLevel === 2 && L2_STATE.lightsOn ? 0.42 : 0.8;
    ctx.fillStyle = `rgba(3, 5, 7, ${Math.max(0.18, darknessBase - bulbFlicker * 0.14)})`;
    ctx.fillRect(0, 0, W, H);

    // Carve out dim ambient around overhead corridor bulb
    ctx.globalCompositeOperation = "destination-out";
    const bulbGrad = ctx.createRadialGradient(W / 2, 358, 16, W / 2, 358, 410);
    bulbGrad.addColorStop(0, `rgba(255,255,255,${0.44 * bulbFlicker})`);
    bulbGrad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = bulbGrad;
    ctx.beginPath();
    ctx.arc(W / 2, 358, 410, 0, Math.PI * 2);
    ctx.fill();

    // Carve out a soft personal visibility aura around the player so they are always easy to see
    const playerAura = ctx.createRadialGradient(
      PLAYER.x,
      PLAYER.y,
      10,
      PLAYER.x,
      PLAYER.y,
      130
    );
    playerAura.addColorStop(0, "rgba(255,255,255,0.82)");
    playerAura.addColorStop(0.6, "rgba(255,255,255,0.28)");
    playerAura.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = playerAura;
    ctx.beginPath();
    ctx.arc(PLAYER.x, PLAYER.y, 130, 0, Math.PI * 2);
    ctx.fill();

    // Carve out dim glow around radio desk
    const deskGrad = ctx.createRadialGradient(
      DESK.x,
      DESK.y,
      15,
      DESK.x,
      DESK.y,
      230
    );
    deskGrad.addColorStop(0, "rgba(255,255,255,0.68)");
    deskGrad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = deskGrad;
    ctx.beginPath();
    ctx.arc(DESK.x, DESK.y, 230, 0, Math.PI * 2);
    ctx.fill();

    // Flashlight cone
    if (flashlightOn && battery > 0) {
      const angle = Math.atan2(mouseY - PLAYER.y, mouseX - PLAYER.x);
      const spread = 0.28;
      const range = 660;
      const beamGrad = ctx.createRadialGradient(
        PLAYER.x,
        PLAYER.y,
        15,
        PLAYER.x,
        PLAYER.y,
        range
      );
      beamGrad.addColorStop(0, "rgba(255,255,255,0.98)");
      beamGrad.addColorStop(0.65, "rgba(255,255,255,0.75)");
      beamGrad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(PLAYER.x, PLAYER.y);
      ctx.arc(PLAYER.x, PLAYER.y, range, angle - spread, angle + spread);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();

    // Faint warm tungsten tint from central corridor bulb
    const warmCorridor = ctx.createRadialGradient(W / 2, 358, 10, W / 2, 358, 300);
    warmCorridor.addColorStop(0, `rgba(255, 210, 145, ${0.08 * bulbFlicker})`);
    warmCorridor.addColorStop(1, "rgba(255, 210, 145, 0)");
    ctx.fillStyle = warmCorridor;
    ctx.fillRect(0, 0, W, H);

    // Subtle pulsing red emergency glow near locked stairwell exit door
    const emergencyPulse = 0.5 + 0.5 * Math.sin(time * 2.4);
    const exitGlow = ctx.createRadialGradient(640, 82, 4, 640, 82, 120);
    exitGlow.addColorStop(0, `rgba(217, 74, 56, ${0.14 + emergencyPulse * 0.1})`);
    exitGlow.addColorStop(1, "rgba(217, 74, 56, 0)");
    ctx.fillStyle = exitGlow;
    ctx.fillRect(510, 60, 260, 150);

    // Faint warm tint inside flashlight cone
    if (flashlightOn && battery > 0) {
      const angle = Math.atan2(mouseY - PLAYER.y, mouseX - PLAYER.x);
      const spread = 0.28;
      const tint = ctx.createRadialGradient(
        PLAYER.x,
        PLAYER.y,
        10,
        PLAYER.x,
        PLAYER.y,
        520
      );
      tint.addColorStop(0, "rgba(255, 240, 200, 0.13)");
      tint.addColorStop(1, "rgba(255, 240, 200, 0)");
      ctx.fillStyle = tint;
      ctx.beginPath();
      ctx.moveTo(PLAYER.x, PLAYER.y);
      ctx.arc(PLAYER.x, PLAYER.y, 520, angle - spread, angle + spread);
      ctx.closePath();
      ctx.fill();
    }

    // Floating dust motes (brighter inside the flashlight beam)
    for (const m of dust) {
      const lit = isPointInFlashlight(m.x, m.y);
      ctx.fillStyle = `rgba(220, 232, 224, ${lit ? m.alpha * 1.9 : m.alpha * 0.45})`;
      ctx.fillRect(m.x, m.y, m.size, m.size);
    }

    // Subtle film static flecks proportional to radio noise / danger
    const staticIntensity = Math.max(noiseLevel / 100, entity.active ? entity.progress * 0.8 : 0);
    if (staticIntensity > 0.08) {
      const count = Math.floor(staticIntensity * 45);
      ctx.fillStyle = `rgba(235, 242, 236, ${0.06 + staticIntensity * 0.12})`;
      for (let i = 0; i < count; i++) {
        ctx.fillRect(Math.random() * W, Math.random() * H, 2, 2);
      }
    }

    // Subtle heartbeat red edge pulse when entity is dangerously close
    if (entity.active && entity.progress > 0.35) {
      const pulse = (Math.sin(time * (6 + entity.progress * 6)) * 0.5 + 0.5) * (entity.progress - 0.35);
      const edgeGrad = ctx.createRadialGradient(W / 2, H / 2, 240, W / 2, H / 2, 760);
      edgeGrad.addColorStop(0, "rgba(180, 24, 18, 0)");
      edgeGrad.addColorStop(1, `rgba(180, 24, 18, ${pulse * 0.48})`);
      ctx.fillStyle = edgeGrad;
      ctx.fillRect(0, 0, W, H);
    }

    // Crisp player silhouette accent & facing indicator drawn above darkness so player is always readable
    const pAngle = Math.atan2(mouseY - PLAYER.y, mouseX - PLAYER.x);
    ctx.save();
    ctx.translate(PLAYER.x, PLAYER.y);
    ctx.strokeStyle = "rgba(158, 224, 176, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, PLAYER.radius + 3, 0, Math.PI * 2);
    ctx.stroke();
    // Subtle directional nose tick
    ctx.rotate(pAngle);
    ctx.fillStyle = "rgba(158, 224, 176, 0.85)";
    ctx.beginPath();
    ctx.moveTo(PLAYER.radius + 7, 0);
    ctx.lineTo(PLAYER.radius + 1, -3.5);
    ctx.lineTo(PLAYER.radius + 1, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Essential clue: subtle phosphor beacon on the radio desk oscilloscope
    const radioPulse = 0.5 + 0.5 * Math.sin(time * (tuning ? 7 : 2.5));
    const deskHint = ctx.createRadialGradient(DESK.x - 38, DESK.y, 6, DESK.x - 38, DESK.y, 85);
    deskHint.addColorStop(0, `rgba(158, 224, 176, ${0.14 + radioPulse * 0.1})`);
    deskHint.addColorStop(1, "rgba(158, 224, 176, 0)");
    ctx.fillStyle = deskHint;
    ctx.fillRect(DESK.x - 130, DESK.y - 80, 260, 160);

    // Essential clue: repeating distress signal sonar rings radiating from the radio desk
    for (const ring of signalRings) {
      ctx.save();
      ctx.strokeStyle = `rgba(158, 224, 176, ${ring.alpha})`;
      ctx.lineWidth = ring.lineWidth || 2;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Guide dot on player ring pointing directly toward the hidden distress signal source
    const sdx = SIGNAL_SOURCE.x - PLAYER.x;
    const sdy = SIGNAL_SOURCE.y - PLAYER.y;
    const sdist = Math.hypot(sdx, sdy);
    if (sdist > 85) {
      const sa = Math.atan2(sdy, sdx);
      const gx = PLAYER.x + Math.cos(sa) * (PLAYER.radius + 14);
      const gy = PLAYER.y + Math.sin(sa) * (PLAYER.radius + 14);
      ctx.fillStyle = `rgba(158, 224, 176, ${0.45 + radioPulse * 0.45})`;
      ctx.beginPath();
      ctx.arc(gx, gy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Level 1 clue trail: faint sequential phosphor dots guiding player through the corridor to the Boiler Room
    if (currentLevel === 1) {
      for (let i = 0; i < LEVEL1_CLUE_TRAIL.length; i++) {
        const pt = LEVEL1_CLUE_TRAIL[i];
        const wave = 0.5 + 0.5 * Math.sin(time * 3.8 - i * 0.55);
        ctx.fillStyle = `rgba(158, 224, 176, ${0.14 + wave * 0.48})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2.4 + wave * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw the Distress Signal Source beacon inside the basement (glowing transmitter)
    ctx.save();
    ctx.translate(SIGNAL_SOURCE.x, SIGNAL_SOURCE.y);
    const srcGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
    srcGlow.addColorStop(0, `rgba(158, 224, 176, ${0.65 + radioPulse * 0.35})`);
    srcGlow.addColorStop(1, "rgba(158, 224, 176, 0)");
    ctx.fillStyle = srcGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0e1a13";
    ctx.fillRect(-10, -10, 20, 20);
    ctx.strokeStyle = "#9ee0b0";
    ctx.lineWidth = 2;
    ctx.strokeRect(-10, -10, 20, 20);
    ctx.fillStyle = radioPulse > 0.5 ? "#c8f7d2" : "#4b7f5d";
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Essential clue: faint doorway threshold highlights so exits stay legible in the dark
    ctx.fillStyle = "rgba(158, 224, 176, 0.14)";
    for (const d of DOORS) {
      if (d.locked) continue;
      ctx.fillRect(d.x + 8, d.y + 1, d.w - 16, 4);
    }

    // Level 2 environmental switches (visible housing, lever, and glowing LED state)
    if (currentLevel === 2) {
      for (const sw of LEVEL2_INTERACTABLES) {
        ctx.save();
        ctx.translate(sw.x, sw.y);
        const isOn = !!sw.active;
        const ledColor = isOn ? "#9ee0b0" : "#d94a38";
        // Soft aura
        const swGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
        swGlow.addColorStop(0, isOn ? "rgba(158, 224, 176, 0.35)" : "rgba(217, 74, 56, 0.35)");
        swGlow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = swGlow;
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.fill();
        // Switch box
        ctx.fillStyle = "#1c2224";
        ctx.fillRect(-12, -12, 24, 24);
        ctx.strokeStyle = ledColor;
        ctx.lineWidth = 1.8;
        ctx.strokeRect(-12, -12, 24, 24);
        // LED
        ctx.fillStyle = ledColor;
        ctx.beginPath();
        ctx.arc(0, -4, 3.5, 0, Math.PI * 2);
        ctx.fill();
        // Spinning rotor cue on the Flooded Wing drain pump when running
        if (sw.id === "l2-pump-switch" && isOn) {
          ctx.strokeStyle = "rgba(158, 224, 176, 0.7)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 18, time * 5, time * 5 + Math.PI * 1.1);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // Small glowing marker on the Storage room note so players notice it (Level 1)
    if (currentLevel === 1) {
      ctx.fillStyle = "rgba(226, 184, 87, 0.72)";
      ctx.fillRect(339, 544, 12, 14);
      ctx.fillStyle = "#1f1a10";
      ctx.fillRect(341, 547, 8, 2);
      ctx.fillRect(341, 551, 6, 2);
    }

    // Visual interaction confirmation ripples (clear feedback without relying on sound)
    for (const f of interactionFlashes) {
      ctx.save();
      ctx.strokeStyle = `rgba(226, 184, 87, ${Math.max(0, f.alpha)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Short floating interaction prompt above the nearest usable object
    if (state === "playing" && nearbyInteractable) {
      const px = nearbyInteractable.x;
      const py = nearbyInteractable.y - 26;
      ctx.save();
      ctx.font = "bold 11px Courier New, monospace";
      const tw = ctx.measureText(nearbyInteractable.prompt).width;
      const bw = tw + 14;
      const bh = 20;
      ctx.fillStyle = "rgba(5, 8, 9, 0.88)";
      ctx.fillRect(px - bw / 2, py - bh / 2, bw, bh);
      ctx.strokeStyle = "#9ee0b0";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(px - bw / 2, py - bh / 2, bw, bh);
      ctx.fillStyle = "#9ee0b0";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(nearbyInteractable.prompt, px, py + 0.5);
      ctx.restore();
    }

    // Red danger flash on jump scare
    if (flashRed > 0) {
      ctx.fillStyle = `rgba(180, 24, 18, ${flashRed * 0.65})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function render() {
    ctx.save();
    if (screenShake > 0) {
      ctx.translate(
        (Math.random() - 0.5) * screenShake,
        (Math.random() - 0.5) * screenShake
      );
    }

    ctx.clearRect(0, 0, W, H);
    drawBasement();
    drawEntity();
    drawRadioDesk();
    drawLighting();

    ctx.restore();
  }

  function loop(timestamp) {
    const dt = Math.min(0.05, (timestamp - lastTime) / 1000 || 0);
    lastTime = timestamp;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // --- Input Events ---
  canvas.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((e.clientX - rect.left) / rect.width) * W;
    mouseY = ((e.clientY - rect.top) / rect.height) * H;
  });

  canvas.addEventListener("mousedown", (e) => {
    if (e.button === 0 && state === "playing") {
      audio.init();
      toggleFlashlight();
    }
  });

  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (
      k === "w" ||
      k === "a" ||
      k === "s" ||
      k === "d" ||
      k === "arrowup" ||
      k === "arrowdown" ||
      k === "arrowleft" ||
      k === "arrowright"
    ) {
      e.preventDefault();
      moveKeys.add(k);
    } else if (k === "e") {
      if (!e.repeat && nearbyInteractable) {
        triggerInteraction();
      }
      keyTune = true;
    } else if (k === "f" || e.code === "Space") {
      e.preventDefault();
      if (!e.repeat) toggleFlashlight();
    } else if (k === "r" && state === "playing") {
      if (!e.repeat) resetGame();
    }
  });

  window.addEventListener("keyup", (e) => {
    const k = e.key.toLowerCase();
    if (
      k === "w" ||
      k === "a" ||
      k === "s" ||
      k === "d" ||
      k === "arrowup" ||
      k === "arrowdown" ||
      k === "arrowleft" ||
      k === "arrowright"
    ) {
      moveKeys.delete(k);
    } else if (k === "e") {
      keyTune = false;
    }
  });

  window.addEventListener("blur", () => {
    moveKeys.clear();
    keyTune = false;
  });

  btnTune.addEventListener("pointerdown", () => {
    audio.init();
    btnTuneDown = true;
  });
  window.addEventListener("pointerup", () => {
    btnTuneDown = false;
  });
  btnLight.addEventListener("click", () => {
    audio.init();
    toggleFlashlight();
  });
  if (btnRestart) {
    btnRestart.addEventListener("click", () => {
      audio.init();
      resetGame();
    });
  }
  btnMute.addEventListener("click", () => {
    audio.init();
    const next = !audio.muted;
    audio.setMuted(next);
    btnMute.textContent = next ? "AUDIO: OFF" : "AUDIO: ON";
  });

  btnStart.addEventListener("click", () => {
    audio.init();
    if (state === "level1_complete") {
      state = "playing";
      if (btnSecondary) btnSecondary.classList.add("hidden");
      hud.classList.remove("hidden");
      controls.classList.remove("hidden");
      overlay.classList.add("hidden");
      startLevel(2);
    } else {
      resetGame();
    }
  });

  if (btnSecondary) {
    btnSecondary.addEventListener("click", () => {
      audio.init();
      resetGame();
    });
  }

  requestAnimationFrame(loop);
})();
