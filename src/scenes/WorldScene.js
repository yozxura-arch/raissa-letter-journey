/**
 * WorldScene: The continuous horizontal 2D romantic side-scrolling journey for Raissa Felia.
 */
window.RaissaGame = window.RaissaGame || {};

window.RaissaGame.WorldScene = class WorldScene extends Phaser.Scene {
  constructor() {
    super({ key: "WorldScene" });
  }

  create() {
    const { WORLD_CONFIG, AREAS, LETTERS } = window.RaissaGame;
    this.worldCfg = WORLD_CONFIG;
    this.areas = AREAS;
    this.lettersData = LETTERS;

    this.soundMgr = window.RaissaGame.soundManager;
    this.ui = window.RaissaGame.uiController;

    // Load saved progress
    const saved = this.ui.loadProgress();
    this.readLetterIds = new Set(saved.readIds || []);
    this.finalCompleted = Boolean(saved.finalCompleted);
    this.ui.updateLetterCounter(Array.from(this.readLetterIds));

    this.journeyStarted = false;
    this.isReading = false;
    this.inCutscene = false;
    this.cutsceneStage = null;
    this.prince = null;
    this.coupleSprite = null;
    this.cutsceneCamTarget = null;
    this.currentAreaId = 0;
    this.nearbyLetter = null;
    this.lastNearId = null;
    this.lastSavedX = saved.playerX || this.worldCfg.startX;
    this.saveTimer = 0;

    // Configure world & camera bounds (tall upper sky for cutscene pan)
    this.cameras.main.setBounds(0, -960, this.worldCfg.width, 1900);

    this._createSkyAndCelestials();
    this._createParallaxScenery();
    this._createGroundAndAreas();
    this._createButterflies();
    this._createAmbientParticles();
    this._createLetters();
    this._createRaissa(saved.playerX || this.worldCfg.startX);
    this._createWorldPrompt();
    this._setupInput();
    this._setupUICallbacks();

    // Responsive camera zoom & resize handling
    this._updateCameraViewport();
    this.scale.on("resize", this._updateCameraViewport, this);

    // Center camera immediately on Raissa
    this.cameras.main.startFollow(this.raissa, true, 0.08, 0.08, 0, 52);
  }

  _lerpColor(c1, c2, t) {
    const clamped = Phaser.Math.Clamp(t, 0, 1);
    const r1 = (c1 >> 16) & 255;
    const g1 = (c1 >> 8) & 255;
    const b1 = c1 & 255;
    const r2 = (c2 >> 16) & 255;
    const g2 = (c2 >> 8) & 255;
    const b2 = c2 & 255;
    const r = Math.round(r1 + (r2 - r1) * clamped);
    const g = Math.round(g1 + (g2 - g1) * clamped);
    const b = Math.round(b1 + (b2 - b1) * clamped);
    return (r << 16) | (g << 8) | b;
  }

  _createSkyAndCelestials() {
    this.skyGfx = this.add.graphics().setScrollFactor(0).setDepth(-100);

    // Soft glowing sun / sunset orb
    this.sunGlow = this.add.image(0, 145, "glow_gold").setScrollFactor(0).setDepth(-92).setScale(4.2).setAlpha(0.55);
    this.sunDisc = this.add.circle(0, 145, 32, 0xfff5d1, 0.85).setScrollFactor(0).setDepth(-91);

    // Luminous moon for Area 3-4
    this.moonGlow = this.add.image(0, 118, "glow_gold").setScrollFactor(0).setDepth(-89).setScale(2.8).setAlpha(0);
    this.moonSprite = this.add.image(0, 118, "moon").setScrollFactor(0).setDepth(-88).setScale(1.75).setAlpha(0);

    // Twinkling stars (world-relative with low scrollFactor so they cover night & high-sky cutscene pan)
    this.stars = [];
    for (let i = 0; i < 180; i++) {
      const sx = Phaser.Math.Between(-250, 2400);
      const sy = Phaser.Math.Between(-420, 340);
      const star = this.add.image(sx, sy, "particle_sparkle")
        .setScrollFactor(0.08)
        .setDepth(-95)
        .setScale(Phaser.Math.FloatBetween(0.7, 1.9))
        .setAlpha(0);
      star.basePhase = Math.random() * Math.PI * 2;
      star.baseSpeed = Phaser.Math.FloatBetween(1.4, 3.4);
      this.stars.push(star);
    }

    // Slow drifting clouds
    this.clouds = [];
    for (let i = 0; i < 18; i++) {
      const key = i % 2 === 0 ? "cloud_1" : "cloud_2";
      const cx = i * 260 + Phaser.Math.Between(-40, 60);
      const cy = Phaser.Math.Between(35, 195);
      const cloud = this.add.image(cx, cy, key)
        .setScrollFactor(0.22)
        .setDepth(-85)
        .setScale(Phaser.Math.FloatBetween(1.8, 2.7))
        .setAlpha(0.78);
      cloud.driftSpeed = Phaser.Math.FloatBetween(4, 11);
      this.clouds.push(cloud);
    }
  }

  _createParallaxScenery() {
    // Far rolling pastel hills (scrollFactor 0.35)
    const farHills = this.add.graphics().setScrollFactor(0.35).setDepth(-70);
    for (let x = -200; x < 3400; x += 180) {
      const h = 95 + Math.sin(x * 0.004) * 34;
      const col = x < 1100 ? 0xf7c5da : (x < 2100 ? 0xc8b4e3 : 0x7b649c);
      farHills.fillStyle(col, 0.55);
      farHills.fillEllipse(x, this.worldCfg.groundY - 12, 340, h * 2);
    }

    // Mid hills (scrollFactor 0.55)
    const midHills = this.add.graphics().setScrollFactor(0.55).setDepth(-60);
    for (let x = -200; x < 4600; x += 150) {
      const h = 62 + Math.cos(x * 0.005) * 22;
      const col = x < 1600 ? 0xb7dfaa : (x < 2900 ? 0x8db8a8 : 0x625385);
      midHills.fillStyle(col, 0.72);
      midHills.fillEllipse(x, this.worldCfg.groundY + 4, 290, h * 2);
    }

    // Romantic distant castle in Area 5 (scrollFactor 0.48, placed so it sits majestically in Area 5 view)
    this.castle = this.add.image(3420, this.worldCfg.groundY - 76, "castle_distant")
      .setScrollFactor(0.48)
      .setDepth(-65)
      .setScale(1.65)
      .setAlpha(0.92);
  }

  _createGroundAndAreas() {
    const gY = this.worldCfg.groundY;
    const groundGfx = this.add.graphics().setDepth(-10);

    // Draw smooth segmented ground across all 5 areas
    const step = 8;
    for (let x = 0; x < this.worldCfg.width; x += step) {
      const { topCol, soilCol } = this._getGroundColorsAt(x);
      // Grassy surface strip
      groundGfx.fillStyle(topCol, 1);
      groundGfx.fillRect(x, gY, step + 1, 20);
      // Soft grass-to-earth transition lip
      groundGfx.fillStyle(this._lerpColor(topCol, soilCol, 0.45), 1);
      groundGfx.fillRect(x, gY + 20, step + 1, 10);
      // Upper warm soil
      groundGfx.fillStyle(soilCol, 1);
      groundGfx.fillRect(x, gY + 30, step + 1, 64);
      // Subtle deeper earth layer extending far down for tall mobile portrait screens
      groundGfx.fillStyle(this._lerpColor(soilCol, 0x3b2633, 0.22), 1);
      groundGfx.fillRect(x, gY + 94, step + 1, 560);
    }

    // Subtle decorative pebbles & fallen blossom speckles along the ground
    for (let x = 24; x < this.worldCfg.width - 24; x += 48) {
      const { soilCol } = this._getGroundColorsAt(x);
      groundGfx.fillStyle(this._lerpColor(soilCol, 0xffffff, 0.14), 0.55);
      groundGfx.fillRect(x + (x % 13), gY + 42 + (x % 17), 6, 4);
      groundGfx.fillStyle(this._lerpColor(soilCol, 0x2b1b24, 0.28), 0.35);
      groundGfx.fillRect(x + 22, gY + 68 + (x % 19), 8, 4);
    }

    // Area 1: Peaceful Pink Meadow (0 - 1440)
    this._populateTrees(140, 1340, 260, "tree_meadow", "tree_blossom_1");
    this._populateFlowers(60, 1400, 38, ["flower_pink", "flower_cream", "flower_gold"]);

    // Area 2: Cherry Blossom Garden (1440 - 2880)
    this._populateTrees(1540, 2820, 200, "tree_blossom_1", "tree_blossom_2");
    this._populateFlowers(1480, 2840, 32, ["flower_pink", "flower_cream", "flower_lavender"]);

    // Area 3: Peaceful Lake (2880 - 4320)
    this._createPeacefulLake(3040, 4180, gY);
    this._populateTrees(2920, 3020, 180, "tree_blossom_2", "tree_meadow");
    this._populateTrees(4180, 4300, 180, "tree_blossom_1", "tree_night");
    this._populateFlowers(2900, 4300, 46, ["flower_lavender", "flower_cream", "flower_pink"]);

    // Area 4: Dreamy Night Garden (4320 - 5760)
    this._populateTrees(4420, 5660, 235, "tree_night", "tree_blossom_2");
    this._populateFlowers(4380, 5720, 42, ["flower_lavender", "flower_cream"]);
    for (let lx = 4480; lx <= 5620; lx += 280) {
      this._placeLantern(lx, gY);
    }

    // Area 5: Forever Begins With You — Sunset Flower Field & Final Destination (5760 - 7200)
    this._populateTrees(5820, 6660, 240, "tree_blossom_1", "tree_blossom_2");
    this._populateFlowers(5780, 7120, 24, ["flower_pink", "flower_gold", "flower_cream", "flower_lavender"]);

    // Glowing pathway stones leading to the final destination arch
    const pathGfx = this.add.graphics().setDepth(-6);
    for (let px = 6560; px <= 7020; px += 38) {
      pathGfx.fillStyle(0xffe6ba, 0.55);
      pathGfx.fillRoundedRect(px, gY + 3, 24, 9, 4);
      pathGfx.fillStyle(0xffc9dc, 0.7);
      pathGfx.fillRoundedRect(px + 3, gY + 5, 18, 5, 3);
    }

    // Final floral arch & lanterns framing the final letter at x = 6920
    this.add.image(6920, gY - 122, "floral_arch").setDepth(-12).setScale(2.6);
    this.add.image(6920, gY - 72, "glow_gold").setDepth(-13).setScale(3.8).setAlpha(0.5);
    this._placeLantern(6760, gY);
    this._placeLantern(7080, gY);
  }

  _getGroundColorsAt(x) {
    const idx = Math.min(this.areas.length - 1, Math.floor(x / 1440));
    const area = this.areas[idx];
    const next = this.areas[Math.min(this.areas.length - 1, idx + 1)];
    const localX = x - area.startX;
    const blendZone = 260;
    if (localX > 1440 - blendZone && idx < this.areas.length - 1) {
      const t = (localX - (1440 - blendZone)) / blendZone;
      return {
        topCol: this._lerpColor(area.groundTop, next.groundTop, t),
        soilCol: this._lerpColor(area.groundSoil, next.groundSoil, t)
      };
    }
    return { topCol: area.groundTop, soilCol: area.groundSoil };
  }

  _populateTrees(startX, endX, step, keyA, keyB) {
    let toggle = 0;
    for (let x = startX; x <= endX; x += step) {
      const jitter = Phaser.Math.Between(-28, 28);
      const key = toggle % 2 === 0 ? keyA : keyB;
      const scale = Phaser.Math.FloatBetween(2.2, 2.75);
      this.add.image(x + jitter, this.worldCfg.groundY + 4, key)
        .setOrigin(0.5, 1)
        .setScale(scale)
        .setDepth(-15);
      if (toggle % 2 === 0) {
        this.add.image(x + jitter + 58, this.worldCfg.groundY + 4, "bush_floral")
          .setOrigin(0.5, 1)
          .setScale(2.1)
          .setDepth(-11);
      }
      toggle++;
    }
  }

  _populateFlowers(startX, endX, step, keys) {
    for (let x = startX; x <= endX; x += step) {
      const fx = x + Phaser.Math.Between(-10, 10);
      const key = keys[Math.floor(Math.random() * keys.length)];
      const yOffset = Phaser.Math.Between(0, 6);
      this.add.image(fx, this.worldCfg.groundY + yOffset, key)
        .setOrigin(0.5, 1)
        .setScale(Phaser.Math.FloatBetween(1.8, 2.3))
        .setDepth(-5);

      if (Math.random() > 0.45) {
        this.add.image(fx + 14, this.worldCfg.groundY + 3, "grass_tuft")
          .setOrigin(0.5, 1)
          .setScale(2)
          .setDepth(-6);
      }
    }
  }

  _placeLantern(x, groundY) {
    this.add.image(x, groundY - 62, "glow_gold").setScale(1.8).setAlpha(0.65).setDepth(-9);
    this.add.image(x, groundY + 3, "lantern").setOrigin(0.5, 1).setScale(2.5).setDepth(-8);
  }

  _createPeacefulLake(startX, endX, groundY) {
    const lakeW = endX - startX;
    const lakeGfx = this.add.graphics().setDepth(-28);

    // Lake water expanse sitting right behind the lakeside flower path
    lakeGfx.fillStyle(0x6b8cb8, 0.85);
    lakeGfx.fillRect(startX, groundY - 56, lakeW, 58);
    lakeGfx.fillStyle(0xa89cd6, 0.45);
    lakeGfx.fillRect(startX, groundY - 56, lakeW, 20);
    // Soft stone/wooden lakeside rim
    lakeGfx.fillStyle(0xba9e99, 1);
    lakeGfx.fillRect(startX - 10, groundY - 4, lakeW + 20, 6);

    // Animated shimmering water ripples
    this.lakeRipples = [];
    for (let rx = startX + 30; rx < endX - 30; rx += 54) {
      const ry = groundY - Phaser.Math.Between(12, 46);
      const ripple = this.add.rectangle(rx, ry, Phaser.Math.Between(16, 30), 2, 0xffe4f0, 0.55)
        .setDepth(-26);
      ripple.baseX = rx;
      ripple.phase = Math.random() * Math.PI * 2;
      this.lakeRipples.push(ripple);
    }

    // Floating lilypads & lotus blossoms
    for (let lx = startX + 70; lx < endX - 70; lx += 145) {
      this.add.image(lx, groundY - Phaser.Math.Between(14, 34), "lilypad")
        .setScale(2.1)
        .setDepth(-24);
    }
  }

  _createButterflies() {
    this.butterflies = [];
    const keys = ["butterfly_pink", "butterfly_lavender", "butterfly_blue"];
    const zones = [
      [180, 1380],
      [1520, 2820],
      [2960, 4120],
      [5840, 7040]
    ];

    zones.forEach(([minX, maxX]) => {
      for (let i = 0; i < 6; i++) {
        const key = keys[i % keys.length];
        const bx = Phaser.Math.Between(minX, maxX);
        const by = this.worldCfg.groundY - Phaser.Math.Between(48, 125);
        const b = this.add.sprite(bx, by, key).setScale(2.1).setDepth(15);
        b.play(key + "_fly");
        b.originX = bx;
        b.originY = by;
        b.phase = Math.random() * Math.PI * 2;
        b.speed = Phaser.Math.FloatBetween(0.9, 1.7);
        this.butterflies.push(b);
      }
    });
  }

  _createAmbientParticles() {
    // Area 1 & 2 & 5 gentle floating hearts & sparkles
    this.add.particles(0, 0, "particle_heart", {
      x: { min: 100, max: 7100 },
      y: { min: 220, max: 400 },
      lifespan: 4800,
      speedY: { min: -18, max: -8 },
      speedX: { min: -8, max: 8 },
      scale: { start: 1.5, end: 0.8 },
      alpha: { start: 0.45, end: 0 },
      frequency: 520,
      quantity: 1
    }).setDepth(18);

    // Area 2 Cherry Blossom falling petals
    this.add.particles(0, 0, "particle_petal", {
      x: { min: 1380, max: 2940 },
      y: -20,
      lifespan: 7600,
      speedY: { min: 28, max: 52 },
      speedX: { min: -28, max: -6 },
      rotate: { min: 0, max: 360 },
      scale: { start: 2.2, end: 1.5 },
      alpha: { start: 0.9, end: 0 },
      frequency: 130,
      quantity: 1
    }).setDepth(22);

    // Area 5 Final Sunset falling cherry blossom petals
    this.add.particles(0, 0, "particle_petal", {
      x: { min: 5760, max: 7200 },
      y: -20,
      lifespan: 8200,
      speedY: { min: 22, max: 42 },
      speedX: { min: -24, max: -6 },
      rotate: { min: 0, max: 360 },
      scale: { start: 2.3, end: 1.6 },
      alpha: { start: 0.92, end: 0 },
      frequency: 140,
      quantity: 1
    }).setDepth(22);

    // Area 3 & 4 Glowing Fireflies
    this.add.particles(0, 0, "particle_firefly", {
      x: { min: 2920, max: 5820 },
      y: { min: 240, max: 424 },
      lifespan: 4200,
      speedY: { min: -14, max: 10 },
      speedX: { min: -16, max: 16 },
      scale: { start: 1.8, end: 0.6 },
      alpha: { start: 0.9, end: 0 },
      frequency: 150,
      quantity: 1
    }).setDepth(20);

    // Area 5 Golden rising lights near destination
    this.add.particles(0, 0, "particle_sparkle", {
      x: { min: 6500, max: 7140 },
      y: { min: 320, max: 430 },
      lifespan: 3800,
      speedY: { min: -24, max: -10 },
      speedX: { min: -6, max: 6 },
      scale: { start: 1.8, end: 0.4 },
      alpha: { start: 0.85, end: 0 },
      frequency: 210,
      quantity: 1
    }).setDepth(20);
  }

  _createLetters() {
    this.letterNodes = [];

    this.lettersData.forEach((data) => {
      const y = this.worldCfg.groundY + data.yOffset;
      const glowKey = data.isFinal ? "glow_gold" : "glow_pink";
      const spriteKey = data.isFinal ? "envelope_final" : "envelope";
      const animKey = data.isFinal ? "envelope_final_shimmer" : "envelope_shimmer";

      const glow = this.add.image(data.x, y, glowKey)
        .setScale(data.isFinal ? 2.4 : 1.7)
        .setAlpha(0.75)
        .setDepth(8);

      const sprite = this.add.sprite(data.x, y, spriteKey)
        .setScale(data.isFinal ? 2.7 : 2.4)
        .setDepth(10)
        .setInteractive({ useHandCursor: true });
      sprite.play(animKey);

      sprite.on("pointerdown", () => {
        if (!this.journeyStarted || this.isReading) return;
        const dist = Math.abs(this.raissa.x - data.x);
        if (dist <= this.worldCfg.interactDistance + 45) {
          this._openLetter(data);
        }
      });

      // Tiny heart particles around each floating letter
      const emitter = this.add.particles(data.x, y, "particle_heart", {
        x: { min: -18, max: 18 },
        y: { min: -8, max: 8 },
        lifespan: 1900,
        speedY: { min: -22, max: -10 },
        speedX: { min: -6, max: 6 },
        scale: { start: 1.35, end: 0.4 },
        alpha: { start: 0.85, end: 0 },
        frequency: data.isFinal ? 240 : 420,
        quantity: 1
      }).setDepth(9);

      // Small checkmark / read ribbon indicator
      const readBadge = this.add.text(data.x, y - 36, "♡ Read", {
        fontFamily: "Quicksand, sans-serif",
        fontSize: "13px",
        color: "#fff8f4",
        backgroundColor: "rgba(216, 108, 152, 0.72)",
        padding: { x: 6, y: 2 }
      }).setOrigin(0.5).setDepth(12).setVisible(this.readLetterIds.has(data.id));

      this.letterNodes.push({
        data,
        baseY: y,
        glow,
        sprite,
        emitter,
        readBadge,
        phase: Math.random() * Math.PI * 2
      });
    });
  }

  _createRaissa(startX) {
    this.raissa = this.add.sprite(startX, this.worldCfg.groundY + 2, "raissa")
      .setOrigin(0.5, 1)
      .setScale(2.7)
      .setDepth(14);
    this.raissa.play("raissa_idle");
  }

  _createWorldPrompt() {
    this.worldPrompt = this.add.text(0, 0, "A little letter for you ♡", {
      fontFamily: "Quicksand, sans-serif",
      fontSize: "15px",
      fontStyle: "bold",
      color: "#6b324b",
      backgroundColor: "rgba(255, 248, 243, 0.92)",
      padding: { x: 10, y: 5 }
    }).setOrigin(0.5).setDepth(30).setVisible(false);
  }

  _setupInput() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.keyE = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.keyEnter = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    this.keyEsc = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    this.keyE.on("down", () => {
      if (!this.journeyStarted || this.isReading) return;
      if (this.nearbyLetter) {
        this._openLetter(this.nearbyLetter);
      }
    });

    this.keyEsc.on("down", () => {
      if (this.isReading && this.ui.endingScreen.classList.contains("hidden")) {
        this.ui.closeLetterModal();
      }
    });

    this.keyEnter.on("down", () => {
      if (this.isReading && !this.ui.isTyping && !this.ui.letterModal.classList.contains("hidden")) {
        this.ui.closeLetterModal();
      }
    });
  }

  _setupUICallbacks() {
    this.ui.onStartJourney = () => {
      this.journeyStarted = true;
      this._checkAreaTransition(true);
    };

    this.ui.onInteractRequest = () => {
      if (!this.journeyStarted || this.isReading || this.inCutscene) return;
      if (this.nearbyLetter) {
        this._openLetter(this.nearbyLetter);
      }
    };

    this.ui.onCloseLetter = () => {
      this.isReading = false;
      this.raissa.play("raissa_idle", true);
    };

    this.ui.onStartCutscene = () => {
      this._startPrinceCutscene();
    };

    this.ui.onCutsceneAdvance = () => {
      this._handleCutsceneAdvance();
    };

    this.ui.onCutsceneChoice = (choice) => {
      this._handleCutsceneChoice(choice);
    };

    this.ui.onRestartJourney = () => {
      this._cleanupCutsceneSprites();
      this.readLetterIds.clear();
      this.finalCompleted = false;
      this.isReading = false;
      this.inCutscene = false;
      this.cutsceneStage = null;
      this.nearbyLetter = null;
      this.lastNearId = null;
      this.currentAreaId = 0;

      this.raissa.setVisible(true);
      this.raissa.setX(this.worldCfg.startX);
      this.raissa.setFlipX(false);
      this.raissa.play("raissa_idle", true);
      this.cameras.main.startFollow(this.raissa, true, 0.08, 0.08, 0, 52);

      this.letterNodes.forEach((n) => {
        n.sprite.setVisible(true);
        n.glow.setVisible(true);
        n.readBadge.setVisible(false);
        n.glow.setAlpha(0.75);
      });

      this.ui.updateLetterCounter([]);
      this.ui.setNearbyLetter(null);
      this.journeyStarted = true;
      this._checkAreaTransition(true);
    };
  }

  _cleanupCutsceneSprites() {
    this.tweens.killAll();
    if (this.prince) {
      this.prince.destroy();
      this.prince = null;
    }
    if (this.coupleSprite) {
      this.coupleSprite.destroy();
      this.coupleSprite = null;
    }
    if (this.cutsceneCamTarget) {
      this.cutsceneCamTarget.destroy();
      this.cutsceneCamTarget = null;
    }
  }

  _startPrinceCutscene() {
    this._cleanupCutsceneSprites();
    this.inCutscene = true;
    this.isReading = false;
    this.cutsceneStage = "intro";
    this.worldPrompt.setVisible(false);

    // Hide final envelope so Raissa & Prince stand cleanly beneath the floral arch
    const finalNode = this.letterNodes.find((n) => n.data.isFinal);
    if (finalNode) {
      finalNode.sprite.setVisible(false);
      finalNode.glow.setVisible(false);
      finalNode.readBadge.setVisible(false);
    }

    const gY = this.worldCfg.groundY;
    this.raissa.setVisible(true);
    this.raissa.setPosition(6892, gY + 2);
    this.raissa.setFlipX(false);
    this.raissa.play("raissa_idle", true);

    this.prince = this.add.sprite(7120, gY + 2, "prince")
      .setOrigin(0.5, 1)
      .setScale(2.7)
      .setDepth(14);
    this.prince.play("prince_walk");

    this.cutsceneCamTarget = this.add.zone(6924, gY - 52, 4, 4);
    this.cameras.main.startFollow(this.cutsceneCamTarget, true, 0.08, 0.08, 0, 0);

    this.ui.enterCutsceneMode();

    // Prince walks gently to Raissa and holds her hand
    this.tweens.add({
      targets: this.prince,
      x: 6956,
      duration: 1500,
      ease: "Sine.easeOut",
      onComplete: () => {
        if (!this.inCutscene) return;
        this.raissa.setVisible(false);
        this.prince.setVisible(false);

        this.coupleSprite = this.add.sprite(6924, gY + 2, "couple_hold")
          .setOrigin(0.5, 1)
          .setScale(2.7)
          .setDepth(15);
        this.coupleSprite.play("couple_hold_anim");

        this.soundMgr.playNearbySparkle();
        this.cutsceneStage = "line1";
        this.ui.showCutsceneDialogue(
          "Your Prince ♡",
          "May I say something I've never said before?"
        );
      }
    });
  }

  _handleCutsceneAdvance() {
    if (!this.inCutscene) return;

    if (this.cutsceneStage === "line1") {
      this.cutsceneStage = "question";
      this.ui.showCutsceneDialogue(
        "Your Prince ♡",
        "Do you wanna be mine... sayang?",
        { showChoices: true }
      );
    } else if (this.cutsceneStage === "yes_1") {
      this.cutsceneStage = "yes_2";
      this.ui.showCutsceneDialogue(
        "Your Prince ♡",
        "Another yearss of loving you... and I'd choose you all over again..."
      );
    } else if (this.cutsceneStage === "yes_2") {
      this.cutsceneStage = "yes_sky";
      this.ui.hideCutsceneDialogue();
      this.soundMgr.playSkySong();
      this._panCameraToSky(() => {
        if (this.inCutscene) {
          this.ui.startMovingPhotoGallery();
        }
      });
    } else if (this.cutsceneStage === "no_1") {
      this.cutsceneStage = "no_sky";
      this.ui.hideCutsceneDialogue();
      this._panCameraToSky(() => {
        if (this.inCutscene) {
          this.ui.showSadRetry();
        }
      });
    }
  }

  _handleCutsceneChoice(choice) {
    if (!this.inCutscene) return;
    const gY = this.worldCfg.groundY;

    if (choice === "yes") {
      this.soundMgr.playHugWarmth();
      if (this.coupleSprite) {
        this.coupleSprite.setTexture("couple_hug");
        this.coupleSprite.play("couple_hug_anim");
      }

      // Warm celebratory heart burst around the embracing couple
      this.add.particles(6924, gY - 78, "particle_heart", {
        speed: { min: 25, max: 75 },
        angle: { min: 210, max: 330 },
        lifespan: 1800,
        scale: { start: 1.9, end: 0.4 },
        alpha: { start: 0.95, end: 0 },
        quantity: 14,
        emitting: false
      }).setDepth(24).explode(14);

      this.cutsceneStage = "yes_1";
      this.ui.showCutsceneDialogue(
        "Your Prince ♡",
        "I lovee you to the moon and backk... raisini... <3"
      );
    } else {
      this.soundMgr.playCutsceneSadChord();
      if (this.coupleSprite) {
        this.coupleSprite.setVisible(false);
      }
      this.raissa.setVisible(true);
      this.raissa.setPosition(6892, gY + 2);
      this.raissa.setFlipX(false);
      this.raissa.play("raissa_idle", true);

      if (this.prince) {
        this.prince.setVisible(true);
        this.prince.setPosition(6968, gY + 2);
        this.prince.play("prince_sad", true);
      }

      this.cutsceneStage = "no_1";
      this.ui.showCutsceneDialogue(
        "Your Prince ♡",
        "So... I will always loving you... even in the other universe... Raissa."
      );
    }
  }

  _panCameraToSky(onComplete) {
    if (!this.cutsceneCamTarget) return;
    this.tweens.add({
      targets: this.cutsceneCamTarget,
      y: -520,
      duration: 3600,
      ease: "Sine.easeInOut",
      onComplete
    });
  }

  _openLetter(letterData) {
    this.isReading = true;
    this.raissa.play("raissa_read", true);
    this.worldPrompt.setVisible(false);

    // Face the envelope warmly
    this.raissa.setFlipX(letterData.x < this.raissa.x);

    this.readLetterIds.add(letterData.id);
    if (letterData.isFinal) {
      this.finalCompleted = true;
    }

    const node = this.letterNodes.find((n) => n.data.id === letterData.id);
    if (node) {
      node.readBadge.setVisible(true);
      node.glow.setAlpha(0.45);
    }

    const readArr = Array.from(this.readLetterIds);
    this.ui.updateLetterCounter(readArr);
    this.ui.saveProgress({
      playerX: this.raissa.x,
      readIds: readArr,
      finalCompleted: this.finalCompleted
    });

    this.ui.openLetter(letterData);
  }

  _updateCameraViewport() {
    const w = this.scale.width;
    const h = this.scale.height;
    // Keeps vertical framing consistent on desktop/landscape while adapting comfortably on mobile portrait
    const zoom = Phaser.Math.Clamp(Math.min(h / 540, w / 380), 0.72, 1.85);
    this.cameras.main.setZoom(zoom);
  }

  update(time, delta) {
    const dt = delta / 1000;

    this._updateSkyAndEnvironment(time, dt);
    this._updateLettersAndButterflies(time);

    if (!this.journeyStarted || this.isReading || this.inCutscene) {
      return;
    }

    // Movement input (Keyboard + Touch)
    const moveLeft = this.cursors.left.isDown || this.keyA.isDown || this.ui.touchState.left;
    const moveRight = this.cursors.right.isDown || this.keyD.isDown || this.ui.touchState.right;

    let vx = 0;
    if (moveLeft && !moveRight) vx = -1;
    else if (moveRight && !moveLeft) vx = 1;

    if (vx !== 0) {
      const nextX = Phaser.Math.Clamp(
        this.raissa.x + vx * this.worldCfg.moveSpeed * dt,
        52,
        this.worldCfg.width - 52
      );
      this.raissa.setX(nextX);
      this.raissa.setFlipX(vx < 0);
      this.raissa.play("raissa_walk", true);
      this.soundMgr.playFootstep();
    } else if (this.nearbyLetter) {
      this.raissa.play("raissa_near", true);
    } else {
      this.raissa.play("raissa_idle", true);
    }

    this._updateNearbyLetter(time);
    this._checkAreaTransition(false);

    // Periodically save player X
    this.saveTimer += dt;
    if (this.saveTimer >= 1.2) {
      this.saveTimer = 0;
      if (Math.abs(this.raissa.x - this.lastSavedX) > 20) {
        this.lastSavedX = this.raissa.x;
        this.ui.saveProgress({ playerX: this.raissa.x });
      }
    }
  }

  _updateNearbyLetter(time) {
    let closest = null;
    let bestDist = Infinity;

    for (const node of this.letterNodes) {
      const d = Math.abs(this.raissa.x - node.data.x);
      if (d <= this.worldCfg.interactDistance && d < bestDist) {
        bestDist = d;
        closest = node;
      }
    }

    if (closest) {
      this.nearbyLetter = closest.data;
      this.worldPrompt.setPosition(
        closest.data.x,
        closest.baseY - 58 + Math.sin(time * 0.004) * 3
      );
      this.worldPrompt.setVisible(true);
      this.ui.setNearbyLetter(closest.data);

      if (this.lastNearId !== closest.data.id) {
        this.lastNearId = closest.data.id;
        this.soundMgr.playNearbySparkle();
      }
    } else {
      this.nearbyLetter = null;
      this.lastNearId = null;
      this.worldPrompt.setVisible(false);
      this.ui.setNearbyLetter(null);
    }
  }

  _checkAreaTransition(forceShow) {
    const px = this.raissa ? this.raissa.x : this.worldCfg.startX;
    let found = this.areas[0];
    for (const area of this.areas) {
      if (px >= area.startX && px < area.endX) {
        found = area;
        break;
      }
    }

    if (found.id !== this.currentAreaId || forceShow) {
      this.currentAreaId = found.id;
      this.soundMgr.setArea(found.id);
      this.ui.showAreaBanner(found);
    }
  }

  _updateSkyAndEnvironment(time, dt) {
    const cam = this.cameras.main;
    const w = this.scale.width;
    const h = this.scale.height;

    // Sample sky gradient based on Raissa's world position
    const refX = this.raissa ? this.raissa.x : this.worldCfg.startX;
    const areaLen = 1440;
    const idx = Phaser.Math.Clamp(Math.floor(refX / areaLen), 0, this.areas.length - 1);
    const nextIdx = Math.min(this.areas.length - 1, idx + 1);
    const localProgress = (refX - idx * areaLen) / areaLen;
    const blend = localProgress > 0.65 ? (localProgress - 0.65) / 0.35 : 0;

    let topCol = this._lerpColor(this.areas[idx].skyTop, this.areas[nextIdx].skyTop, blend);
    let botCol = this._lerpColor(this.areas[idx].skyBottom, this.areas[nextIdx].skyBottom, blend);

    // Smoothly deepen sky into a dreamy starry twilight when panning upward in cutscene
    const skyPanT = this.inCutscene ? Phaser.Math.Clamp(-cam.scrollY / 620, 0, 1) : 0;
    if (skyPanT > 0) {
      const targetTop = this.cutsceneStage === "no_sky" ? 0x1a1533 : 0x2a1f4d;
      const targetBot = this.cutsceneStage === "no_sky" ? 0x4b3a66 : 0xc77fb0;
      topCol = this._lerpColor(topCol, targetTop, skyPanT);
      botCol = this._lerpColor(botCol, targetBot, skyPanT);
    }

    // Redraw smooth multi-band gradient sky covering exact zoomed viewport (scrollFactor 0)
    const visW = w / cam.zoom;
    const visH = h / cam.zoom;
    const leftX = w * 0.5 - visW * 0.5 - 24;
    const topY = h * 0.5 - visH * 0.5 - 24;
    const drawW = visW + 48;
    const drawH = visH + 48;

    this.skyGfx.clear();
    const bands = 16;
    const bandH = Math.ceil(drawH / bands) + 2;
    for (let i = 0; i < bands; i++) {
      const col = this._lerpColor(topCol, botCol, i / (bands - 1));
      this.skyGfx.fillStyle(col, 1);
      this.skyGfx.fillRect(leftX, topY + i * (drawH / bands), drawW, bandH);
    }

    // Position sun nicely in screen-space & fade out in night garden (Area 4), returning warm rose-gold in Area 5
    const sunX = w * 0.5 + visW * 0.23;
    const sunY = h * 0.5 - visH * 0.24 + (refX > 5600 ? 38 : 0);
    let sunAlpha = 0.85;
    if (refX >= 3600 && refX < 5600) {
      sunAlpha = Math.max(0, 1 - (refX - 3600) / 700) * 0.85;
    } else if (refX >= 5600) {
      sunAlpha = Math.min(1, (refX - 5600) / 600) * 0.85;
    }
    const sunCol = refX > 5500 ? 0xffbf9e : 0xfff5d1;
    const finalSunAlpha = sunAlpha * (1 - skyPanT);
    this.sunDisc.setPosition(sunX, sunY).setFillStyle(sunCol, finalSunAlpha);
    this.sunGlow.setPosition(sunX, sunY).setAlpha(finalSunAlpha * 0.65);

    // Moon visibility in Area 3-4, framed cleanly for both desktop & mobile portrait
    let moonAlpha = 0;
    if (refX > 3100 && refX < 5900) {
      if (refX < 4100) moonAlpha = (refX - 3100) / 1000;
      else if (refX > 5200) moonAlpha = Math.max(0, 1 - (refX - 5200) / 700);
      else moonAlpha = 1;
    }
    const moonX = w * 0.5 - visW * 0.2 + (4600 - refX) * 0.018;
    const moonY = h * 0.5 - visH * 0.25;
    this.moonSprite.setPosition(moonX, moonY).setAlpha(moonAlpha);
    this.moonGlow.setPosition(moonX, moonY).setAlpha(moonAlpha * 0.55);

    // Stars visibility: brighten in Area 3-4, reappear at finale, and shine brightly during sky pan
    let starVis = 0;
    if (refX > 3000 && refX < 5900) {
      starVis = refX < 4100 ? (refX - 3000) / 1100 : (refX > 5400 ? 1 - (refX - 5400) / 500 : 1);
    } else if (refX >= 6350) {
      starVis = Math.min(0.9, (refX - 6350) / 600);
    }
    starVis = Math.max(starVis, skyPanT);

    const tSec = time * 0.001;
    for (const star of this.stars) {
      const twinkle = 0.45 + 0.55 * Math.sin(tSec * star.baseSpeed + star.basePhase);
      star.setAlpha(starVis * twinkle);
    }

    // Drift clouds gently
    for (const cloud of this.clouds) {
      cloud.x -= cloud.driftSpeed * dt;
      if (cloud.x < -180) cloud.x = 4500;
      cloud.setAlpha(refX > 4200 && refX < 5650 ? 0.32 : 0.78);
    }

    // Shimmer lake ripples
    if (this.lakeRipples) {
      for (const r of this.lakeRipples) {
        r.x = r.baseX + Math.sin(tSec * 1.4 + r.phase) * 5;
        r.alpha = 0.28 + 0.4 * (0.5 + 0.5 * Math.sin(tSec * 2.2 + r.phase));
      }
    }
  }

  _updateLettersAndButterflies(time) {
    const t = time * 0.0022;
    for (const node of this.letterNodes) {
      const bob = Math.sin(t + node.phase) * 6;
      node.sprite.y = node.baseY + bob;
      node.glow.y = node.baseY + bob;
      node.readBadge.y = node.baseY - 38 + bob;

      const pulse = (this.readLetterIds.has(node.data.id) ? 0.4 : 0.72) + Math.sin(t * 1.5 + node.phase) * 0.14;
      node.glow.setAlpha(pulse);
    }

    for (const b of this.butterflies) {
      const bt = time * 0.0018 * b.speed + b.phase;
      const nextX = b.originX + Math.sin(bt) * 44;
      b.setFlipX(nextX < b.x);
      b.x = nextX;
      b.y = b.originY + Math.sin(bt * 2.3) * 14;
    }
  }
};
