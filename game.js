(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const hud = document.getElementById("hud");
  const hudSignals = document.getElementById("hud-signals");
  const hudBatteryFill = document.getElementById("hud-battery-fill");
  const hudNoiseFill = document.getElementById("hud-noise-fill");
  const hudStatus = document.getElementById("hud-status");

  const controls = document.getElementById("controls");
  const btnTune = document.getElementById("btn-tune");
  const btnLight = document.getElementById("btn-light");
  const btnMute = document.getElementById("btn-mute");

  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const overlaySubtitle = document.getElementById("overlay-subtitle");
  const btnStart = document.getElementById("btn-start");

  const W = canvas.width;
  const H = canvas.height;

  // Player / camera origin (seated at the radio desk at the bottom center)
  const PLAYER = { x: W / 2, y: H - 105 };

  // Spawn points where "The Listener" can emerge in the basement
  const SPAWNS = [
    { name: "LEFT VENT", x: 145, y: 245 },
    { name: "STAIRS", x: 640, y: 205 },
    { name: "RIGHT HALL", x: 1135, y: 245 },
    { name: "PIPE ALCOVE", x: 350, y: 265 },
    { name: "BREAKER CORNER", x: 930, y: 265 }
  ];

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

  // --- Game State ---
  let state = "menu"; // menu | playing | won | lost
  let lastTime = 0;

  let mouseX = W / 2;
  let mouseY = H / 2 - 120;
  let flashlightOn = true;
  let tuning = false;
  let keyTune = false;
  let btnTuneDown = false;

  let battery = 100;
  let signalsLocked = 0;
  const SIGNALS_TARGET = 3;
  let signalProgress = 0; // 0..100
  let noiseLevel = 0; // 0..100

  let bulbFlicker = 1;
  let screenShake = 0;
  let flashRed = 0;
  let time = 0;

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

  function resetGame() {
    state = "playing";
    flashlightOn = true;
    tuning = false;
    keyTune = false;
    btnTuneDown = false;
    battery = 100;
    signalsLocked = 0;
    signalProgress = 0;
    noiseLevel = 0;
    screenShake = 0;
    flashRed = 0;
    bulbFlicker = 1;

    entity.active = false;
    entity.progress = 0;
    entity.exposure = 0;
    entity.stunTimer = 0;
    entity.nextSpawnTimer = 3.2;

    hud.classList.remove("hidden");
    controls.classList.remove("hidden");
    overlay.classList.add("hidden");
    hudStatus.textContent = "HOLD [E] OR [TUNE] TO LOCK SIGNAL";
    updateHud();
  }

  function endGame(won) {
    state = won ? "won" : "lost";
    audio.setStatic(0);
    if (won) {
      audio.playPing();
      overlayTitle.textContent = "SIGNAL RECEIVED";
      overlaySubtitle.innerHTML =
        "The broadcast broke through. Upstairs, the steel door unlocks.";
      btnStart.textContent = "PLAY AGAIN";
    } else {
      audio.playScream();
      flashRed = 1;
      screenShake = 22;
      overlayTitle.textContent = "SIGNAL LOST";
      overlaySubtitle.innerHTML =
        "It followed the static into the dark. Keep the beam on it next time.";
      btnStart.textContent = "TRY AGAIN";
    }
    hud.classList.add("hidden");
    controls.classList.add("hidden");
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

    // Subtle overhead bulb flicker
    if (Math.random() < 0.03) {
      bulbFlicker = 0.35 + Math.random() * 0.65;
    } else {
      bulbFlicker += (1 - bulbFlicker) * Math.min(1, dt * 6);
    }

    if (state !== "playing") return;

    tuning = keyTune || btnTuneDown;
    btnTune.classList.toggle("active", tuning);
    btnLight.classList.toggle("active", flashlightOn);

    // Battery logic
    if (flashlightOn) {
      battery -= dt * 7.2;
      if (battery <= 0) {
        battery = 0;
        flashlightOn = false;
        audio.playClick();
      }
    } else {
      battery = Math.min(100, battery + dt * 11.5);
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

    // Entity AI
    if (!entity.active) {
      const spawnDrain = dt * (1 + (noiseLevel / 100) * 1.8 + signalsLocked * 0.25);
      entity.nextSpawnTimer -= spawnDrain;
      if (entity.nextSpawnTimer <= 0) {
        spawnEntity();
      }
    } else {
      // Move entity visually closer from spawn point toward desk
      const sp = SPAWNS[entity.spawnIndex];
      entity.x = sp.x + (PLAYER.x - sp.x) * (entity.progress * 0.72);
      entity.y = sp.y + (PLAYER.y - 60 - sp.y) * (entity.progress * 0.72);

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
        const speed = 0.085 + signalsLocked * 0.025 + (tuning ? 0.06 : 0);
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
    hudSignals.textContent = `${signalsLocked} / ${SIGNALS_TARGET}`;
    hudBatteryFill.style.width = `${battery.toFixed(0)}%`;
    hudBatteryFill.style.backgroundColor = battery < 25 ? "#d94a38" : "#9ee0b0";
    hudNoiseFill.style.width = `${noiseLevel.toFixed(0)}%`;
  }

  // --- Rendering ---
  function drawBasement() {
    // Back concrete wall
    const wallGrad = ctx.createLinearGradient(0, 0, 0, 340);
    wallGrad.addColorStop(0, "#121617");
    wallGrad.addColorStop(1, "#1e2426");
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, W, 340);

    // Subtle concrete seams
    ctx.strokeStyle = "rgba(0,0,0,0.45)";
    ctx.lineWidth = 2;
    for (let x = 160; x < W; x += 160) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 340);
      ctx.stroke();
    }
    for (let y = 85; y < 340; y += 85) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Floor with perspective
    const floorGrad = ctx.createLinearGradient(0, 340, 0, H);
    floorGrad.addColorStop(0, "#171c1e");
    floorGrad.addColorStop(1, "#090b0c");
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, 340, W, H - 340);

    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = 1.5;
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(W / 2 + i * 110, 340);
      ctx.lineTo(W / 2 + i * 240, H);
      ctx.stroke();
    }

    // Pipes along ceiling
    ctx.fillStyle = "#262c2e";
    ctx.fillRect(0, 48, W, 16);
    ctx.fillStyle = "#181d1f";
    ctx.fillRect(0, 62, W, 6);

    // Water drips
    ctx.fillStyle = "rgba(160, 200, 195, 0.45)";
    for (const d of drips) {
      ctx.fillRect(d.x, d.y, 2, 10);
    }

    // Left vent
    ctx.fillStyle = "#0a0c0d";
    ctx.fillRect(90, 160, 110, 120);
    ctx.strokeStyle = "#313a3d";
    ctx.lineWidth = 3;
    ctx.strokeRect(90, 160, 110, 120);
    for (let y = 178; y < 275; y += 16) {
      ctx.beginPath();
      ctx.moveTo(96, y);
      ctx.lineTo(194, y);
      ctx.stroke();
    }

    // Center basement doorway / stairs
    ctx.fillStyle = "#0b0e0f";
    ctx.fillRect(545, 110, 190, 230);
    ctx.strokeStyle = "#2d3538";
    ctx.lineWidth = 6;
    ctx.strokeRect(545, 110, 190, 230);
    // Faint stairs
    for (let s = 0; s < 5; s++) {
      ctx.fillStyle = `rgba(38, 46, 48, ${0.45 - s * 0.06})`;
      ctx.fillRect(558 + s * 6, 300 - s * 28, 164 - s * 12, 16);
    }

    // Right hallway recess
    ctx.fillStyle = "#0a0d0e";
    ctx.fillRect(1080, 130, 120, 210);
    ctx.strokeStyle = "#2c3437";
    ctx.lineWidth = 4;
    ctx.strokeRect(1080, 130, 120, 210);

    // Breaker box on right-center wall
    ctx.fillStyle = "#242a2c";
    ctx.fillRect(890, 175, 76, 105);
    ctx.strokeStyle = "#394346";
    ctx.lineWidth = 2;
    ctx.strokeRect(890, 175, 76, 105);
    ctx.fillStyle = bulbFlicker > 0.5 ? "#d94a38" : "#401814";
    ctx.fillRect(922, 192, 10, 6);

    // Overhead hanging bulb
    ctx.strokeStyle = "#1b2021";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W / 2, 0);
    ctx.lineTo(W / 2, 74);
    ctx.stroke();

    ctx.fillStyle = `rgba(255, 225, 165, ${0.25 + bulbFlicker * 0.7})`;
    ctx.beginPath();
    ctx.arc(W / 2, 82, 8, 0, Math.PI * 2);
    ctx.fill();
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
    // Desk surface
    ctx.fillStyle = "#161918";
    ctx.fillRect(W / 2 - 260, H - 125, 520, 125);
    ctx.fillStyle = "#262c2b";
    ctx.fillRect(W / 2 - 260, H - 125, 520, 10);

    // Radio transceiver box
    const rx = W / 2 - 150;
    const ry = H - 160;
    ctx.fillStyle = "#1d2221";
    ctx.fillRect(rx, ry, 300, 95);
    ctx.strokeStyle = "#3a4542";
    ctx.lineWidth = 2;
    ctx.strokeRect(rx, ry, 300, 95);

    // Oscilloscope / tuning screen
    const sx = rx + 20;
    const sy = ry + 18;
    const sw = 180;
    const sh = 56;
    ctx.fillStyle = "#08120c";
    ctx.fillRect(sx, sy, sw, sh);

    // Signal wave
    ctx.strokeStyle = tuning ? "#9ee0b0" : "#3a6e4c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= sw; i += 4) {
      const amp = tuning ? 16 + (signalProgress / 100) * 6 : 4;
      const freq = tuning ? 0.14 : 0.06;
      const y =
        sy +
        sh / 2 +
        Math.sin(i * freq + time * 14) * amp +
        (Math.random() - 0.5) * (tuning ? 6 : 2);
      if (i === 0) ctx.moveTo(sx + i, y);
      else ctx.lineTo(sx + i, y);
    }
    ctx.stroke();

    // Signal progress bar under screen
    ctx.fillStyle = "#102016";
    ctx.fillRect(sx, sy + sh + 6, sw, 6);
    ctx.fillStyle = "#9ee0b0";
    ctx.fillRect(sx, sy + sh + 6, (sw * signalProgress) / 100, 6);

    // Tuning indicator LEDs
    for (let i = 0; i < SIGNALS_TARGET; i++) {
      const lx = rx + 226 + i * 22;
      const ly = ry + 32;
      ctx.fillStyle = i < signalsLocked ? "#9ee0b0" : "#2b3330";
      ctx.beginPath();
      ctx.arc(lx, ly, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dial knob
    ctx.fillStyle = "#323b39";
    ctx.beginPath();
    ctx.arc(rx + 248, ry + 66, 14, 0, Math.PI * 2);
    ctx.fill();
    const knobAngle = tuning ? time * 5 : 0.8;
    ctx.strokeStyle = "#d8dcd6";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rx + 248, ry + 66);
    ctx.lineTo(
      rx + 248 + Math.cos(knobAngle) * 11,
      ry + 66 + Math.sin(knobAngle) * 11
    );
    ctx.stroke();
  }

  function drawLighting() {
    // Soft darkness layer
    ctx.save();
    ctx.fillStyle = `rgba(2, 4, 5, ${0.84 - bulbFlicker * 0.14})`;
    ctx.fillRect(0, 0, W, H);

    // Carve out dim ambient around overhead bulb
    ctx.globalCompositeOperation = "destination-out";
    const bulbGrad = ctx.createRadialGradient(W / 2, 120, 10, W / 2, 180, 360);
    bulbGrad.addColorStop(0, `rgba(255,255,255,${0.32 * bulbFlicker})`);
    bulbGrad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = bulbGrad;
    ctx.beginPath();
    ctx.arc(W / 2, 180, 360, 0, Math.PI * 2);
    ctx.fill();

    // Carve out dim glow around radio desk
    const deskGrad = ctx.createRadialGradient(
      W / 2,
      H - 110,
      20,
      W / 2,
      H - 110,
      250
    );
    deskGrad.addColorStop(0, "rgba(255,255,255,0.55)");
    deskGrad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = deskGrad;
    ctx.beginPath();
    ctx.arc(W / 2, H - 110, 250, 0, Math.PI * 2);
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
      tint.addColorStop(0, "rgba(255, 240, 200, 0.12)");
      tint.addColorStop(1, "rgba(255, 240, 200, 0)");
      ctx.fillStyle = tint;
      ctx.beginPath();
      ctx.moveTo(PLAYER.x, PLAYER.y);
      ctx.arc(PLAYER.x, PLAYER.y, 520, angle - spread, angle + spread);
      ctx.closePath();
      ctx.fill();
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
    if (k === "e") {
      keyTune = true;
    } else if (k === "f" || e.code === "Space") {
      e.preventDefault();
      if (!e.repeat) toggleFlashlight();
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.key.toLowerCase() === "e") {
      keyTune = false;
    }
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
  btnMute.addEventListener("click", () => {
    audio.init();
    const next = !audio.muted;
    audio.setMuted(next);
    btnMute.textContent = next ? "AUDIO: OFF" : "AUDIO: ON";
  });

  btnStart.addEventListener("click", () => {
    audio.init();
    resetGame();
  });

  requestAnimationFrame(loop);
})();
