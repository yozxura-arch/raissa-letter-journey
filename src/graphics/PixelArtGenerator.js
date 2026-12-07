/**
 * Procedural 2D pixel-art sprite and environment texture generator.
 * Uses integer-aligned canvas pixels with NEAREST filtering for crisp pixel art.
 */
window.RaissaGame = window.RaissaGame || {};

window.RaissaGame.PixelArtGenerator = {
  generateAll(scene) {
    if (scene.textures.exists("raissa")) return;

    this._createRaissaSpritesheet(scene);
    this._createPrinceSpritesheet(scene);
    this._createCoupleSpritesheets(scene);
    this._createEnvelopeSpritesheets(scene);
    this._createParticles(scene);
    this._createButterflies(scene);
    this._createClouds(scene);
    this._createTrees(scene);
    this._createFlora(scene);
    this._createLandmarks(scene);
    this._createGlows(scene);
  },

  _makeCanvas(w, h) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    return { canvas, ctx };
  },

  _px(ctx, x, y, color, w = 1, h = 1) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
  },

  _registerSpriteSheet(scene, key, canvas, frameWidth, frameHeight) {
    scene.textures.addSpriteSheet(key, canvas, { frameWidth, frameHeight });
    const tex = scene.textures.get(key);
    if (tex) tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  },

  _registerImage(scene, key, canvas) {
    scene.textures.addCanvas(key, canvas);
    const tex = scene.textures.get(key);
    if (tex) tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  },

  _createRaissaSpritesheet(scene) {
    const fw = 32;
    const fh = 48;
    const totalFrames = 15;
    const { canvas, ctx } = this._makeCanvas(fw * totalFrames, fh);

    for (let i = 0; i < totalFrames; i++) {
      let pose = "idle";
      let sub = i;
      if (i >= 4 && i <= 9) {
        pose = "walk";
        sub = i - 4;
      } else if (i >= 10 && i <= 11) {
        pose = "near";
        sub = i - 10;
      } else if (i >= 12) {
        pose = "read";
        sub = i - 12;
      }
      this._drawRaissaFrame(ctx, i * fw, 0, pose, sub);
    }

    this._registerSpriteSheet(scene, "raissa", canvas, fw, fh);

    // Register Phaser animations
    scene.anims.create({
      key: "raissa_idle",
      frames: scene.anims.generateFrameNumbers("raissa", { frames: [0, 1, 2, 3, 0, 1] }),
      frameRate: 4,
      repeat: -1
    });
    scene.anims.create({
      key: "raissa_walk",
      frames: scene.anims.generateFrameNumbers("raissa", { start: 4, end: 9 }),
      frameRate: 9,
      repeat: -1
    });
    scene.anims.create({
      key: "raissa_near",
      frames: scene.anims.generateFrameNumbers("raissa", { start: 10, end: 11 }),
      frameRate: 3,
      repeat: -1
    });
    scene.anims.create({
      key: "raissa_read",
      frames: scene.anims.generateFrameNumbers("raissa", { start: 12, end: 14 }),
      frameRate: 3,
      repeat: -1
    });
  },

  _drawRaissaFrame(ctx, ox, oy, pose, sub) {
    const P = {
      hairDark: "#3a2232",
      hairMid: "#5b354b",
      hairLight: "#87536e",
      skin: "#ffe4d6",
      skinShade: "#f3c0ab",
      blush: "#ff9ab1",
      eye: "#2a182b",
      eyeShine: "#ffffff",
      ribbonDark: "#d64d82",
      ribbon: "#ff74a6",
      ribbonLight: "#ffc1d8",
      cream: "#fff8f2",
      creamShade: "#ead6ca",
      pinkDress: "#ff9fc3",
      pinkMid: "#f079a6",
      pinkShade: "#cc5684",
      shoe: "#5a3245",
      outline: "#4a2a3b"
    };

    const p = (x, y, c, w = 1, h = 1) => this._px(ctx, ox + x, oy + y, c, w, h);

    // Subtle vertical bob
    let bob = 0;
    if (pose === "idle" && (sub === 1 || sub === 3)) bob = 1;
    if (pose === "walk" && (sub === 1 || sub === 4)) bob = -1;
    if (pose === "read" && sub === 1) bob = 1;

    const headY = 8 + bob;
    const bodyY = 20 + bob;

    // Hair back layer (long flowing chestnut hair)
    const hairSway = pose === "walk" ? (sub % 2 === 0 ? -1 : -2) : (sub % 2 === 1 ? -1 : 0);
    p(10 + hairSway, headY + 3, P.hairDark, 10, 22);
    p(9 + hairSway, headY + 6, P.hairMid, 11, 18);
    p(8 + hairSway, headY + 12, P.hairDark, 4, 13);
    p(11 + hairSway, headY + 8, P.hairLight, 2, 12);
    // Flowing tips
    p(8 + hairSway, headY + 24, P.hairMid, 3, 3);
    p(12 + hairSway, headY + 25, P.hairDark, 4, 2);

    // Legs & Shoes (drawn below skirt)
    let leftLegX = 13;
    let rightLegX = 17;
    let leftFootY = 43;
    let rightFootY = 43;

    if (pose === "walk") {
      const strides = [
        { lx: 11, rx: 18, ly: 42, ry: 43 },
        { lx: 12, rx: 17, ly: 43, ry: 42 },
        { lx: 14, rx: 15, ly: 43, ry: 43 },
        { lx: 18, rx: 12, ly: 43, ry: 42 },
        { lx: 17, rx: 13, ly: 42, ry: 43 },
        { lx: 15, rx: 15, ly: 43, ry: 43 }
      ][sub];
      leftLegX = strides.lx;
      rightLegX = strides.rx;
      leftFootY = strides.ly;
      rightFootY = strides.ry;
    }

    // Back leg
    p(leftLegX, 35, P.skinShade, 2, leftFootY - 35);
    p(leftLegX, leftFootY - 2, P.creamShade, 2, 2);
    p(leftLegX, leftFootY, P.shoe, 3, 2);

    // Front leg
    p(rightLegX, 35, P.skin, 2, rightFootY - 35);
    p(rightLegX, rightFootY - 2, P.cream, 2, 2);
    p(rightLegX, rightFootY, P.shoe, 3, 2);

    // Dress skirt (elegant flared pastel pink & cream hem)
    const skirtShift = pose === "walk" ? (sub % 2 === 0 ? -1 : 0) : 0;
    p(11, bodyY + 6, P.pinkMid, 10, 3);
    p(10 + skirtShift, bodyY + 9, P.pinkDress, 12, 4);
    p(9 + skirtShift, bodyY + 13, P.pinkDress, 14, 3);
    // Shading pleats on skirt
    p(12 + skirtShift, bodyY + 9, P.pinkShade, 2, 6);
    p(17 + skirtShift, bodyY + 10, P.pinkMid, 2, 5);
    // Cream lace hem
    p(9 + skirtShift, bodyY + 16, P.cream, 14, 1);
    p(10 + skirtShift, bodyY + 16, P.creamShade, 1, 1);
    p(14 + skirtShift, bodyY + 16, P.creamShade, 1, 1);
    p(18 + skirtShift, bodyY + 16, P.creamShade, 1, 1);

    // Torso (cream blouse + pink bodice/sash)
    p(12, bodyY, P.cream, 8, 6);
    p(13, bodyY + 2, P.pinkDress, 6, 4);
    p(13, bodyY + 5, P.pinkShade, 6, 1);
    // Cute collar detail
    p(14, bodyY, P.creamShade, 4, 1);
    p(15, bodyY + 1, P.ribbon, 2, 1);

    // Head base (facing right by default)
    p(11, headY + 2, P.skin, 10, 9);
    p(12, headY + 11, P.skin, 8, 1);
    p(11, headY + 9, P.skinShade, 2, 2); // gentle cheek shadow

    // Eyes & expression
    const blink = pose === "idle" && sub === 2;
    const lookDown = pose === "read";
    if (blink || lookDown) {
      p(14, headY + 7, P.eye, 2, 1);
      p(18, headY + 7, P.eye, 2, 1);
    } else {
      // Left eye
      p(14, headY + 6, P.eye, 2, 3);
      p(14, headY + 6, P.eyeShine, 1, 1);
      // Right eye
      p(18, headY + 6, P.eye, 2, 3);
      p(18, headY + 6, P.eyeShine, 1, 1);
    }
    // Rosy cheeks
    p(13, headY + 9, P.blush, 2, 1);
    p(19, headY + 9, P.blush, 2, 1);

    // Hair front & crown
    p(11, headY, P.hairDark, 10, 3);
    p(10, headY + 2, P.hairMid, 11, 3);
    p(12, headY + 1, P.hairLight, 7, 1);
    // Cute bangs
    p(12, headY + 4, P.hairMid, 3, 2);
    p(16, headY + 4, P.hairDark, 2, 2);
    p(19, headY + 4, P.hairMid, 2, 3);
    // Side hair framing face
    p(10, headY + 4, P.hairDark, 2, 8);
    p(11, headY + 5, P.hairMid, 1, 7);

    // Signature pink satin hair ribbon (left-back of crown)
    p(8, headY + 1, P.ribbonDark, 3, 3);
    p(9, headY + 1, P.ribbon, 2, 2);
    p(11, headY + 2, P.ribbonLight, 1, 1);
    p(7, headY + 4, P.ribbon, 2, 3);
    p(9, headY + 4, P.ribbonDark, 1, 2);

    // Arms & Reading Pose
    if (pose === "read") {
      // Arms raised forward holding an open cream letter
      p(15, bodyY + 2, P.cream, 3, 2);
      p(17, bodyY + 3, P.skin, 3, 2);
      // Tiny letter held in hands
      p(19, bodyY, P.cream, 6, 5);
      p(19, bodyY, P.creamShade, 6, 1);
      p(21, bodyY + 2, P.ribbon, 2, 2);
    } else {
      let armOffset = 0;
      if (pose === "walk") {
        armOffset = [1, 1, 0, -1, -1, 0][sub];
      }
      // Front arm
      p(12 + armOffset, bodyY + 1, P.cream, 2, 3);
      p(12 + armOffset, bodyY + 4, P.skin, 2, 4);
    }

    // Little happy sparkle when near a letter
    if (pose === "near" && sub === 1) {
      p(23, headY - 2, "#ffe59e", 1, 3);
      p(22, headY - 1, "#ffe59e", 3, 1);
    }
  },

  _createPrinceSpritesheet(scene) {
    const fw = 32;
    const fh = 48;
    const totalFrames = 13;
    const { canvas, ctx } = this._makeCanvas(fw * totalFrames, fh);

    for (let i = 0; i < totalFrames; i++) {
      let pose = "idle";
      let sub = i;
      if (i >= 4 && i <= 9) {
        pose = "walk";
        sub = i - 4;
      } else if (i >= 10) {
        pose = "sad";
        sub = i - 10;
      }
      this._drawPrinceFrame(ctx, i * fw, 0, pose, sub);
    }

    this._registerSpriteSheet(scene, "prince", canvas, fw, fh);

    scene.anims.create({
      key: "prince_idle",
      frames: scene.anims.generateFrameNumbers("prince", { frames: [0, 1, 2, 3, 0, 1] }),
      frameRate: 4,
      repeat: -1
    });
    scene.anims.create({
      key: "prince_walk",
      frames: scene.anims.generateFrameNumbers("prince", { start: 4, end: 9 }),
      frameRate: 9,
      repeat: -1
    });
    scene.anims.create({
      key: "prince_sad",
      frames: scene.anims.generateFrameNumbers("prince", { start: 10, end: 12 }),
      frameRate: 3,
      repeat: -1
    });
  },

  _drawPrinceFrame(ctx, ox, oy, pose, sub) {
    const P = {
      hairDark: "#242236",
      hairMid: "#393654",
      hairLight: "#59557a",
      skin: "#ffe4d4",
      skinShade: "#efbca4",
      blush: "#ff9cb0",
      eye: "#1e1b2b",
      eyeShine: "#ffffff",
      tear: "#8ad4ff",
      gold: "#ffd970",
      goldShade: "#d9a941",
      blueLight: "#82b8ff",
      blueMid: "#4d84d6",
      blueDark: "#2f579e",
      cape: "#29467d",
      cream: "#fff8f2",
      pants: "#2b3856",
      boot: "#3d2a2e"
    };

    const p = (x, y, c, w = 1, h = 1) => this._px(ctx, ox + x, oy + y, c, w, h);

    let bob = 0;
    if (pose === "idle" && (sub === 1 || sub === 3)) bob = 1;
    if (pose === "walk" && (sub === 1 || sub === 4)) bob = -1;
    if (pose === "sad") bob = 1 + (sub === 1 ? 1 : 0);

    const headY = 7 + bob;
    const bodyY = 19 + bob;

    // Royal blue shoulder cape fluttering behind
    const capeSway = pose === "walk" ? (sub % 2 === 0 ? 1 : 2) : 0;
    p(17 + capeSway, bodyY + 1, P.cape, 5, 16);
    p(18 + capeSway, bodyY + 3, P.blueDark, 3, 13);

    // Legs & Boots
    let leftLegX = 13;
    let rightLegX = 17;
    let leftFootY = 43;
    let rightFootY = 43;

    if (pose === "walk") {
      const strides = [
        { lx: 11, rx: 18, ly: 42, ry: 43 },
        { lx: 12, rx: 17, ly: 43, ry: 42 },
        { lx: 14, rx: 15, ly: 43, ry: 43 },
        { lx: 18, rx: 12, ly: 43, ry: 42 },
        { lx: 17, rx: 13, ly: 42, ry: 43 },
        { lx: 15, rx: 15, ly: 43, ry: 43 }
      ][sub];
      leftLegX = strides.lx;
      rightLegX = strides.rx;
      leftFootY = strides.ly;
      rightFootY = strides.ry;
    }

    p(leftLegX, 33, P.pants, 3, leftFootY - 33);
    p(leftLegX - 1, leftFootY, P.boot, 4, 2);
    p(rightLegX, 33, P.pants, 3, rightFootY - 33);
    p(rightLegX - 1, rightFootY, P.boot, 4, 2);

    // Royal Blue Prince Tunic
    p(11, bodyY, P.blueMid, 10, 13);
    p(12, bodyY + 1, P.blueLight, 6, 6);
    p(11, bodyY + 11, P.blueDark, 10, 3);
    // Cream collar & golden trim/sash
    p(13, bodyY, P.cream, 6, 2);
    p(11, bodyY + 9, P.gold, 10, 2);
    p(15, bodyY + 9, P.goldShade, 2, 2);
    // Gold buttons
    p(15, bodyY + 3, P.gold, 1, 1);
    p(15, bodyY + 6, P.gold, 1, 1);
    // Gold epaulettes
    p(10, bodyY, P.gold, 2, 2);
    p(20, bodyY, P.gold, 2, 2);

    // Head (facing left by default toward Raissa)
    p(11, headY + 2, P.skin, 10, 9);
    p(12, headY + 11, P.skin, 8, 1);
    p(19, headY + 9, P.skinShade, 2, 2);

    // Eyes & expression
    const blink = pose === "idle" && sub === 2;
    if (pose === "sad") {
      p(12, headY + 7, P.eye, 2, 1);
      p(16, headY + 7, P.eye, 2, 1);
      // Soft glistening tear pixel
      p(12, headY + 8 + (sub % 2), P.tear, 1, 2);
    } else if (blink) {
      p(12, headY + 7, P.eye, 2, 1);
      p(16, headY + 7, P.eye, 2, 1);
    } else {
      p(12, headY + 6, P.eye, 2, 3);
      p(12, headY + 6, P.eyeShine, 1, 1);
      p(16, headY + 6, P.eye, 2, 3);
      p(16, headY + 6, P.eyeShine, 1, 1);
    }
    p(11, headY + 9, P.blush, 1, 1);
    p(17, headY + 9, P.blush, 2, 1);

    // Neat prince hair
    p(11, headY, P.hairDark, 10, 3);
    p(11, headY + 2, P.hairMid, 11, 3);
    p(13, headY + 1, P.hairLight, 6, 1);
    p(11, headY + 4, P.hairMid, 2, 2);
    p(14, headY + 4, P.hairDark, 2, 2);
    p(19, headY + 4, P.hairDark, 3, 6);

    // Small golden prince crown
    p(13, headY - 2, P.goldShade, 6, 2);
    p(13, headY - 3, P.gold, 1, 1);
    p(15, headY - 4, P.gold, 2, 2);
    p(18, headY - 3, P.gold, 1, 1);
    p(15, headY - 2, "#73b8ff", 2, 1);

    // Arms
    let armOffset = 0;
    if (pose === "walk") {
      armOffset = [1, 1, 0, -1, -1, 0][sub];
    }
    p(17 + armOffset, bodyY + 1, P.blueLight, 2, 5);
    p(17 + armOffset, bodyY + 6, P.skin, 2, 3);
  },

  _createCoupleSpritesheets(scene) {
    // 1. Holding Hands Pose (44x48, 4 frames)
    {
      const fw = 44, fh = 48;
      const { canvas, ctx } = this._makeCanvas(fw * 4, fh);
      for (let f = 0; f < 4; f++) {
        const ox = f * fw;
        const bob = f % 2 === 1 ? 1 : 0;
        // Draw Raissa on left (facing right)
        this._drawRaissaFrame(ctx, ox - 2, 0, "idle", f);
        // Draw Prince on right (facing left)
        this._drawPrinceFrame(ctx, ox + 14, 0, "idle", f);

        // Joined hands warmly reaching across the middle!
        this._px(ctx, ox + 17, 23 + bob, "#ff9fc3", 3, 2);
        this._px(ctx, ox + 24, 22 + bob, "#82b8ff", 3, 2);
        this._px(ctx, ox + 19, 23 + bob, "#ffe4d6", 6, 2);

        // Little floating heart between them
        const hy = 11 - (f % 3);
        this._px(ctx, ox + 20, hy, "#ff78a6", 2, 1);
        this._px(ctx, ox + 23, hy, "#ff78a6", 2, 1);
        this._px(ctx, ox + 20, hy + 1, "#ff78a6", 5, 2);
        this._px(ctx, ox + 21, hy + 3, "#ff78a6", 3, 1);
        this._px(ctx, ox + 22, hy + 4, "#ff78a6", 1, 1);
      }
      this._registerSpriteSheet(scene, "couple_hold", canvas, fw, fh);
      scene.anims.create({
        key: "couple_hold_anim",
        frames: scene.anims.generateFrameNumbers("couple_hold", { start: 0, end: 3 }),
        frameRate: 3,
        repeat: -1
      });
    }

    // 2. Hugging Pose (38x48, 4 frames)
    {
      const fw = 38, fh = 48;
      const { canvas, ctx } = this._makeCanvas(fw * 4, fh);
      for (let f = 0; f < 4; f++) {
        const ox = f * fw;
        const bob = f % 2 === 1 ? 1 : 0;
        // Raissa and Prince standing very close in an embrace
        this._drawRaissaFrame(ctx, ox - 2, 0, "idle", 2); // happy closed-eye smile
        this._drawPrinceFrame(ctx, ox + 8, 0, "idle", 2);

        // Prince's arm gently wrapped around Raissa's shoulder/back
        this._px(ctx, ox + 14, 21 + bob, "#4d84d6", 6, 3);
        this._px(ctx, ox + 12, 22 + bob, "#ffe4d4", 3, 2);
        // Raissa's arm holding onto his blue tunic
        this._px(ctx, ox + 17, 25 + bob, "#fff8f2", 4, 2);
        this._px(ctx, ox + 20, 25 + bob, "#ffe4d6", 3, 2);

        // Warm glowing heart above them
        const hy = 4 - (f % 2);
        this._px(ctx, ox + 16, hy, "#ff689b", 2, 1);
        this._px(ctx, ox + 19, hy, "#ff689b", 2, 1);
        this._px(ctx, ox + 16, hy + 1, "#ff689b", 5, 2);
        this._px(ctx, ox + 17, hy + 3, "#ff689b", 3, 1);
        this._px(ctx, ox + 18, hy + 4, "#ff689b", 1, 1);
      }
      this._registerSpriteSheet(scene, "couple_hug", canvas, fw, fh);
      scene.anims.create({
        key: "couple_hug_anim",
        frames: scene.anims.generateFrameNumbers("couple_hug", { start: 0, end: 3 }),
        frameRate: 3,
        repeat: -1
      });
    }
  },

  _createEnvelopeSpritesheets(scene) {
    // Standard floating letter (24x20, 4 frames)
    {
      const fw = 24, fh = 20;
      const { canvas, ctx } = this._makeCanvas(fw * 4, fh);
      for (let f = 0; f < 4; f++) {
        this._drawEnvelope(ctx, f * fw, 0, f, false);
      }
      this._registerSpriteSheet(scene, "envelope", canvas, fw, fh);
      scene.anims.create({
        key: "envelope_shimmer",
        frames: scene.anims.generateFrameNumbers("envelope", { start: 0, end: 3 }),
        frameRate: 4,
        repeat: -1
      });
    }

    // Final golden-pink glowing envelope (28x24, 4 frames)
    {
      const fw = 28, fh = 24;
      const { canvas, ctx } = this._makeCanvas(fw * 4, fh);
      for (let f = 0; f < 4; f++) {
        this._drawEnvelope(ctx, f * fw, 0, f, true);
      }
      this._registerSpriteSheet(scene, "envelope_final", canvas, fw, fh);
      scene.anims.create({
        key: "envelope_final_shimmer",
        frames: scene.anims.generateFrameNumbers("envelope_final", { start: 0, end: 3 }),
        frameRate: 5,
        repeat: -1
      });
    }
  },

  _drawEnvelope(ctx, ox, oy, frame, isFinal) {
    const p = (x, y, c, w = 1, h = 1) => this._px(ctx, ox + x, oy + y, c, w, h);
    const dx = isFinal ? 2 : 0;
    const dy = isFinal ? 2 : 0;

    const border = isFinal ? "#c98b55" : "#9c677c";
    const paper = "#fff8f2";
    const fold = isFinal ? "#ffe6ba" : "#ffd6e6";
    const inner = isFinal ? "#fff0d1" : "#ffebf3";
    const seal = isFinal ? "#ff4d84" : "#ff6596";
    const sealHighlight = "#ffc9dc";

    // Outer border
    p(3 + dx, 4 + dy, border, 18, 12);
    p(4 + dx, 5 + dy, paper, 16, 10);

    // Flap lines
    p(4 + dx, 5 + dy, inner, 16, 4);
    for (let i = 0; i < 6; i++) {
      p(5 + dx + i, 5 + dy + i, fold, 1, 1);
      p(18 + dx - i, 5 + dy + i, fold, 1, 1);
      p(5 + dx + i, 14 + dy - Math.floor(i * 0.6), fold, 1, 1);
      p(18 + dx - i, 14 + dy - Math.floor(i * 0.6), fold, 1, 1);
    }

    // Heart wax seal in center
    p(10 + dx, 8 + dy, seal, 4, 3);
    p(10 + dx, 8 + dy, sealHighlight, 1, 1);
    p(11 + dx, 11 + dy, seal, 2, 1);

    // Animated corner sparkles
    const sparkColor = isFinal ? "#ffe27a" : "#ffb5d6";
    if (frame === 0 || frame === 2) {
      p(1 + dx, 2 + dy, sparkColor, 1, 3);
      p(0 + dx, 3 + dy, sparkColor, 3, 1);
    }
    if (frame === 1 || frame === 3) {
      p(21 + dx, 1 + dy, sparkColor, 1, 3);
      p(20 + dx, 2 + dy, sparkColor, 3, 1);
    }
    if (isFinal && (frame === 1 || frame === 2)) {
      p(24, 18, "#fff2a8", 1, 3);
      p(23, 19, "#fff2a8", 3, 1);
    }
  },

  _createParticles(scene) {
    // Heart particle (7x6)
    {
      const { canvas, ctx } = this._makeCanvas(7, 6);
      const heart = [
        ".XX.XX.",
        "XXXXXXX",
        "XXXXXXX",
        ".XXXXX.",
        "..XXX..",
        "...X..."
      ];
      heart.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
          if (row[x] === "X") {
            this._px(ctx, x, y, y === 1 && x === 1 ? "#ffdce9" : "#ff7ca8");
          }
        }
      });
      this._registerImage(scene, "particle_heart", canvas);
    }

    // Sakura petal (5x4)
    {
      const { canvas, ctx } = this._makeCanvas(5, 4);
      this._px(ctx, 1, 0, "#ffd4e6", 3, 1);
      this._px(ctx, 0, 1, "#ffb8d5", 4, 2);
      this._px(ctx, 1, 3, "#ff9ec5", 2, 1);
      this._registerImage(scene, "particle_petal", canvas);
    }

    // Star / sparkle (5x5)
    {
      const { canvas, ctx } = this._makeCanvas(5, 5);
      this._px(ctx, 2, 0, "#fff8d6", 1, 5);
      this._px(ctx, 0, 2, "#fff8d6", 5, 1);
      this._px(ctx, 2, 2, "#ffffff", 1, 1);
      this._registerImage(scene, "particle_sparkle", canvas);
    }

    // Firefly (4x4)
    {
      const { canvas, ctx } = this._makeCanvas(4, 4);
      this._px(ctx, 1, 0, "rgba(255,235,148,0.55)", 2, 4);
      this._px(ctx, 0, 1, "rgba(255,235,148,0.55)", 4, 2);
      this._px(ctx, 1, 1, "#fff6b3", 2, 2);
      this._registerImage(scene, "particle_firefly", canvas);
    }
  },

  _createButterflies(scene) {
    const palettes = [
      { key: "butterfly_pink", main: "#ff8ab8", light: "#ffd4e7", body: "#593446" },
      { key: "butterfly_lavender", main: "#c49cf5", light: "#ebd9ff", body: "#453359" },
      { key: "butterfly_blue", main: "#8fd4ff", light: "#d6f0ff", body: "#354b5e" }
    ];

    palettes.forEach((pal) => {
      const fw = 12, fh = 10;
      const { canvas, ctx } = this._makeCanvas(fw * 2, fh);

      // Frame 0: wings open
      this._px(ctx, 1, 1, pal.main, 4, 4);
      this._px(ctx, 2, 2, pal.light, 2, 2);
      this._px(ctx, 7, 1, pal.main, 4, 4);
      this._px(ctx, 8, 2, pal.light, 2, 2);
      this._px(ctx, 2, 5, pal.main, 3, 3);
      this._px(ctx, 7, 5, pal.main, 3, 3);
      this._px(ctx, 5, 2, pal.body, 2, 6);

      // Frame 1: wings lifted
      this._px(ctx, 12 + 3, 1, pal.main, 2, 5);
      this._px(ctx, 12 + 7, 1, pal.main, 2, 5);
      this._px(ctx, 12 + 4, 2, pal.light, 1, 3);
      this._px(ctx, 12 + 7, 2, pal.light, 1, 3);
      this._px(ctx, 12 + 5, 3, pal.body, 2, 5);

      this._registerSpriteSheet(scene, pal.key, canvas, fw, fh);
      scene.anims.create({
        key: pal.key + "_fly",
        frames: scene.anims.generateFrameNumbers(pal.key, { start: 0, end: 1 }),
        frameRate: 7,
        repeat: -1
      });
    });
  },

  _createClouds(scene) {
    const specs = [
      { key: "cloud_1", w: 72, h: 28, puffs: [[14, 14, 12], [28, 10, 14], [44, 12, 13], [56, 16, 9]] },
      { key: "cloud_2", w: 56, h: 22, puffs: [[12, 12, 9], [24, 9, 11], [38, 11, 10], [46, 14, 7]] }
    ];

    specs.forEach((s) => {
      const { canvas, ctx } = this._makeCanvas(s.w, s.h);
      s.puffs.forEach(([cx, cy, r]) => {
        for (let y = -r; y <= r; y++) {
          for (let x = -r; x <= r; x++) {
            if (x * x + y * y <= r * r && cy + y < s.h - 2) {
              const shade = y > r * 0.35 ? "#ffdbe8" : "#fffaf6";
              this._px(ctx, cx + x, cy + y, shade);
            }
          }
        }
      });
      this._registerImage(scene, s.key, canvas);
    });
  },

  _createTrees(scene) {
    // Cherry blossom tree 1 & 2, meadow tree, night blossom tree
    const configs = [
      { key: "tree_blossom_1", trunk: "#6d4851", trunkHi: "#8c616a", c1: "#ff8ab7", c2: "#ffb5d4", c3: "#ffe1ef", style: 1 },
      { key: "tree_blossom_2", trunk: "#6d4851", trunkHi: "#8c616a", c1: "#f585b4", c2: "#ffc2dc", c3: "#fff0f7", style: 2 },
      { key: "tree_meadow", trunk: "#755248", trunkHi: "#946c5f", c1: "#74b87d", c2: "#9ad694", c3: "#c9edb8", style: 1 },
      { key: "tree_night", trunk: "#453959", trunkHi: "#61517a", c1: "#7b65ad", c2: "#a88cd6", c3: "#e5c9ff", style: 2 }
    ];

    configs.forEach((cfg) => {
      const w = 88, h = 104;
      const { canvas, ctx } = this._makeCanvas(w, h);
      const p = (x, y, c, pw = 1, ph = 1) => this._px(ctx, x, y, c, pw, ph);

      // Trunk & roots
      p(40, 52, cfg.trunk, 8, 50);
      p(42, 54, cfg.trunkHi, 3, 46);
      p(36, 98, cfg.trunk, 16, 4);
      p(34, 100, cfg.trunk, 20, 4);
      // Branches
      p(28, 44, cfg.trunk, 14, 4);
      p(46, 40, cfg.trunk, 14, 4);
      p(38, 32, cfg.trunk, 6, 22);

      // Canopy blobs
      const blobs = cfg.style === 1
        ? [[44, 24, 18], [26, 36, 15], [62, 36, 15], [34, 20, 14], [54, 22, 14], [44, 38, 16]]
        : [[44, 22, 17], [24, 34, 16], [64, 32, 16], [36, 16, 13], [54, 18, 13], [44, 36, 15]];

      blobs.forEach(([cx, cy, r]) => {
        for (let y = -r; y <= r; y++) {
          for (let x = -r; x <= r; x++) {
            const dist = x * x + y * y;
            if (dist <= r * r) {
              let col = cfg.c2;
              if (y > r * 0.28) col = cfg.c1;
              else if (y < -r * 0.25 && x > -r * 0.4) col = cfg.c3;
              p(cx + x, cy + y, col);
            }
          }
        }
      });

      // Scattered blossom highlight pixels
      for (let i = 0; i < 24; i++) {
        const sx = 16 + ((i * 19) % 56);
        const sy = 10 + ((i * 13) % 34);
        p(sx, sy, cfg.c3, 2, 1);
      }

      this._registerImage(scene, cfg.key, canvas);
    });
  },

  _createFlora(scene) {
    // Flower sprites (10x12)
    const flowerColors = [
      { key: "flower_pink", petal: "#ff8ab8", center: "#ffe88c" },
      { key: "flower_cream", petal: "#fff6eb", center: "#ffd573" },
      { key: "flower_lavender", petal: "#cfa8ff", center: "#fff3a8" },
      { key: "flower_gold", petal: "#ffd778", center: "#fff8db" }
    ];

    flowerColors.forEach((fc) => {
      const { canvas, ctx } = this._makeCanvas(10, 12);
      // Stem & leaves
      this._px(ctx, 4, 6, "#66a86d", 2, 6);
      this._px(ctx, 2, 8, "#7ec482", 2, 2);
      this._px(ctx, 6, 9, "#7ec482", 2, 2);
      // Petals
      this._px(ctx, 3, 1, fc.petal, 4, 5);
      this._px(ctx, 2, 2, fc.petal, 6, 3);
      this._px(ctx, 4, 3, fc.center, 2, 2);
      this._registerImage(scene, fc.key, canvas);
    });

    // Grass tuft (12x8)
    {
      const { canvas, ctx } = this._makeCanvas(12, 8);
      this._px(ctx, 2, 4, "#79b874", 2, 4);
      this._px(ctx, 5, 2, "#8fd186", 2, 6);
      this._px(ctx, 8, 3, "#79b874", 2, 5);
      this._px(ctx, 1, 6, "#669e63", 10, 2);
      this._registerImage(scene, "grass_tuft", canvas);
    }

    // Floral bush (32x20)
    {
      const { canvas, ctx } = this._makeCanvas(32, 20);
      const puffs = [[10, 12, 8], [17, 9, 9], [23, 12, 7]];
      puffs.forEach(([cx, cy, r]) => {
        for (let y = -r; y <= r; y++) {
          for (let x = -r; x <= r; x++) {
            if (x * x + y * y <= r * r && cy + y < 20) {
              this._px(ctx, cx + x, cy + y, y > 2 ? "#6aa872" : "#89cc8a");
            }
          }
        }
      });
      // Tiny blossoms on bush
      [[8, 9], [15, 6], [21, 9], [12, 13], [24, 13]].forEach(([bx, by]) => {
        this._px(ctx, bx, by, "#ffb8d5", 2, 2);
      });
      this._registerImage(scene, "bush_floral", canvas);
    }

    // Lilypad (20x8)
    {
      const { canvas, ctx } = this._makeCanvas(20, 8);
      this._px(ctx, 2, 3, "#6db583", 16, 4);
      this._px(ctx, 4, 2, "#86cf98", 12, 4);
      this._px(ctx, 12, 2, "#3c6980", 3, 2); // notch
      this._px(ctx, 7, 1, "#ffd4e6", 4, 2);  // lotus blossom
      this._px(ctx, 8, 0, "#fff4f8", 2, 2);
      this._registerImage(scene, "lilypad", canvas);
    }
  },

  _createLandmarks(scene) {
    // Luminous crescent/full moon (48x48)
    {
      const { canvas, ctx } = this._makeCanvas(48, 48);
      const cx = 24, cy = 24, r = 17;
      for (let y = -r; y <= r; y++) {
        for (let x = -r; x <= r; x++) {
          const d = x * x + y * y;
          if (d <= r * r) {
            const col = (x < -4 || y < -5) ? "#fffbe8" : "#ffe9b8";
            this._px(ctx, cx + x, cy + y, col);
          }
        }
      }
      // Gentle craters
      this._px(ctx, 28, 20, "#f5d99d", 4, 3);
      this._px(ctx, 19, 28, "#f5d99d", 3, 3);
      this._px(ctx, 26, 30, "#f5d99d", 2, 2);
      this._registerImage(scene, "moon", canvas);
    }

    // Romantic distant castle (140x110)
    {
      const { canvas, ctx } = this._makeCanvas(140, 110);
      const p = (x, y, c, w = 1, h = 1) => this._px(ctx, x, y, c, w, h);
      const wall = "#7c679c";
      const wallDark = "#635082";
      const roof = "#d47da8";
      const roofLight = "#eb9ec4";
      const win = "#ffe699";

      // Main keep
      p(36, 54, wall, 68, 56);
      p(36, 54, wallDark, 10, 56);
      // Left & right towers
      p(20, 44, wall, 20, 66);
      p(100, 44, wall, 20, 66);
      // Central tall spire tower
      p(56, 26, wall, 28, 84);
      p(56, 26, wallDark, 6, 84);

      // Conical roofs
      const drawRoof = (cx, topY, halfW, height) => {
        for (let i = 0; i < height; i++) {
          const w = Math.max(2, Math.floor((i / height) * halfW * 2));
          p(cx - Math.floor(w / 2), topY + i, i % 3 === 0 ? roofLight : roof, w, 1);
        }
      };
      drawRoof(30, 26, 12, 18);
      drawRoof(110, 26, 12, 18);
      drawRoof(70, 4, 16, 22);

      // Flag / heart spire
      p(70, 0, "#ffe59e", 1, 4);
      p(71, 1, "#ff8ab8", 3, 2);

      // Warm lit windows
      [[28, 56], [28, 72], [108, 56], [108, 72], [68, 38], [68, 54], [50, 68], [86, 68]].forEach(([wx, wy]) => {
        p(wx, wy, win, 4, 6);
      });
      // Arched doorway glow
      p(65, 88, "#ffd98c", 10, 22);
      p(67, 86, "#ffd98c", 6, 2);

      this._registerImage(scene, "castle_distant", canvas);
    }

    // Garden lantern (14x28)
    {
      const { canvas, ctx } = this._makeCanvas(14, 28);
      this._px(ctx, 6, 10, "#4d3d4f", 2, 18);
      this._px(ctx, 4, 26, "#4d3d4f", 6, 2);
      this._px(ctx, 3, 2, "#634e66", 8, 2);
      this._px(ctx, 5, 1, "#634e66", 4, 1);
      this._px(ctx, 4, 4, "#ffe79e", 6, 6);
      this._px(ctx, 5, 5, "#fffbe0", 4, 4);
      this._px(ctx, 3, 10, "#634e66", 8, 2);
      this._registerImage(scene, "lantern", canvas);
    }

    // Romantic floral arch for final destination (88x96)
    {
      const { canvas, ctx } = this._makeCanvas(88, 96);
      const wood = "#7d555e";
      const woodHi = "#9c6d76";
      // Pillars
      this._px(ctx, 10, 24, wood, 6, 72);
      this._px(ctx, 11, 24, woodHi, 2, 72);
      this._px(ctx, 72, 24, wood, 6, 72);
      this._px(ctx, 73, 24, woodHi, 2, 72);
      // Arch top
      for (let x = 10; x < 78; x++) {
        const norm = (x - 44) / 34;
        const y = Math.floor(8 + norm * norm * 18);
        this._px(ctx, x, y, wood, 1, 6);
        this._px(ctx, x, y + 1, woodHi, 1, 2);
      }
      // Roses & cherry blossoms along arch
      const clusters = [
        [13, 28], [16, 19], [25, 13], [35, 9], [44, 8], [53, 9], [63, 13], [72, 19], [75, 28],
        [12, 46], [74, 46], [12, 66], [74, 66]
      ];
      clusters.forEach(([cx, cy]) => {
        this._px(ctx, cx - 4, cy - 3, "#6eb377", 8, 6);
        this._px(ctx, cx - 3, cy - 4, "#ff8eb9", 6, 6);
        this._px(ctx, cx - 2, cy - 3, "#ffd4e6", 3, 3);
        this._px(ctx, cx, cy - 2, "#fff5f9", 1, 1);
      });
      this._registerImage(scene, "floral_arch", canvas);
    }
  },

  _createGlows(scene) {
    const makeGlow = (key, rgb) => {
      const size = 64;
      const { canvas, ctx } = this._makeCanvas(size, size);
      const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
      grad.addColorStop(0, `rgba(${rgb}, 0.72)`);
      grad.addColorStop(0.45, `rgba(${rgb}, 0.28)`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      scene.textures.addCanvas(key, canvas);
    };

    makeGlow("glow_pink", "255, 168, 209");
    makeGlow("glow_gold", "255, 224, 145");
  }
};
