/**
 * Manages DOM overlays: Intro screen, HUD, Area chapter banner,
 * Letter opening modal with typewriter poetry, Final ending, and localStorage persistence.
 */
window.RaissaGame = window.RaissaGame || {};

window.RaissaGame.UIController = class UIController {
  constructor(soundManager) {
    this.sound = soundManager;
    this.storageKey = "raissa_letter_journey_v1";

    // Elements
    this.introScreen = document.getElementById("intro-screen");
    this.beginBtn = document.getElementById("begin-btn");
    this.hud = document.getElementById("hud");
    this.musicBtn = document.getElementById("music-toggle");
    this.restartHudBtn = document.getElementById("restart-hud-btn");
    this.letterCounter = document.getElementById("letter-counter");
    this.areaBanner = document.getElementById("area-banner");
    this.areaChapterEl = document.getElementById("area-chapter");
    this.areaTitleEl = document.getElementById("area-title");

    // Nearby prompt & touch controls
    this.interactBar = document.getElementById("interact-prompt-bar");
    this.interactBtn = document.getElementById("interact-btn");
    this.controlsHint = document.getElementById("controls-hint");
    this.touchControls = document.getElementById("touch-controls");
    this.touchLeft = document.getElementById("touch-left");
    this.touchRight = document.getElementById("touch-right");
    this.touchInteract = document.getElementById("touch-interact");

    // Standard Letter Modal
    this.letterModal = document.getElementById("letter-modal");
    this.envelopeAnim = document.getElementById("modal-envelope");
    this.letterPaper = document.getElementById("letter-paper");
    this.letterMeta = document.getElementById("letter-meta");
    this.letterTitle = document.getElementById("letter-title");
    this.letterPoem = document.getElementById("letter-poem");
    this.letterHeart = document.getElementById("letter-heart-anim");
    this.continueBtn = document.getElementById("continue-btn");

    // Final Ending Overlay
    this.endingScreen = document.getElementById("ending-screen");
    this.endingEnvelope = document.getElementById("ending-envelope");
    this.endingPoem = document.getElementById("ending-poem");
    this.endingSkipBtn = document.getElementById("ending-reveal-btn");
    this.endingFinaleBlock = document.getElementById("ending-finale-block");
    this.playAgainBtn = document.getElementById("play-again-btn");

    // Cutscene & Gallery Elements
    this.movieBars = document.getElementById("movie-bars");
    this.cutsceneUI = document.getElementById("cutscene-ui");
    this.cutsceneBox = document.getElementById("cutscene-dialogue-box");
    this.cutsceneSpeaker = document.getElementById("cutscene-speaker");
    this.cutsceneText = document.getElementById("cutscene-text");
    this.cutsceneHint = document.getElementById("cutscene-continue-hint");
    this.cutsceneChoices = document.getElementById("cutscene-choices");
    this.choiceYesBtn = document.getElementById("choice-yes");
    this.choiceNoBtn = document.getElementById("choice-no");

    this.skyGallery = document.getElementById("sky-gallery");
    this.skyPhotosLayer = document.getElementById("sky-photos-layer");
    this.skyFooter = document.getElementById("sky-footer");
    this.skyReplayBtn = document.getElementById("sky-replay-btn");
    this.sadRetryOverlay = document.getElementById("sad-retry-overlay");
    this.retryGameBtn = document.getElementById("retry-game-btn");

    // State
    this.typewriterTimer = null;
    this.currentPoemText = "";
    this.isTyping = false;
    this.isModalOpen = false;
    this.areaBannerTimer = null;
    this.photoAnimRaf = null;
    this.photoItems = [];
    this.canAdvanceCutscene = false;

    // Callbacks connected by WorldScene
    this.onStartJourney = null;
    this.onCloseLetter = null;
    this.onRestartJourney = null;
    this.onInteractRequest = null;
    this.onStartCutscene = null;
    this.onCutsceneAdvance = null;
    this.onCutsceneChoice = null;

    // Touch input state
    this.touchState = { left: false, right: false };

    this._bindEvents();
    this._spawnIntroDecor();
  }

  _bindEvents() {
    this.beginBtn.addEventListener("click", () => {
      this.sound.init();
      this.sound.playLetterChime();
      this.introScreen.classList.add("fade-out");
      setTimeout(() => {
        this.introScreen.classList.add("hidden");
        this.hud.classList.remove("hidden");
        this.controlsHint.classList.remove("hidden");
        if (this._isTouchDevice()) {
          this.touchControls.classList.remove("hidden");
        }
        if (this.onStartJourney) this.onStartJourney();
      }, 750);
    });

    this.musicBtn.addEventListener("click", () => {
      const on = this.sound.toggle();
      this.updateMusicButton(on);
    });

    this.restartHudBtn.addEventListener("click", () => {
      if (this.isModalOpen) return;
      if (window.confirm("Start Raissa's letter journey from the beginning?")) {
        this.resetProgressAndRestart();
      }
    });

    this.interactBtn.addEventListener("click", () => {
      if (this.onInteractRequest) this.onInteractRequest();
    });

    this.touchInteract.addEventListener("click", () => {
      if (this.onInteractRequest) this.onInteractRequest();
    });

    this.continueBtn.addEventListener("click", () => {
      this.closeLetterModal();
    });

    // Clicking the paper while typing gently reveals the whole stanza without rushing
    this.letterPaper.addEventListener("click", (e) => {
      if (e.target === this.continueBtn || this.continueBtn.contains(e.target)) return;
      if (this.isTyping) {
        this._finishTypewriter(this.letterPoem, this.currentPoemText, () => {
          this.letterHeart.classList.add("visible");
          this.continueBtn.classList.add("ready");
        });
      }
    });

    this.endingSkipBtn.addEventListener("click", () => {
      if (this.isTyping) {
        this._finishTypewriter(this.endingPoem, this.currentPoemText, () => {
          this._showEndingFinale();
        });
      }
    });

    this.playAgainBtn.addEventListener("click", () => {
      this.endingScreen.classList.add("hidden");
      this.isModalOpen = false;
      if (this.onStartCutscene) {
        this.onStartCutscene();
      } else {
        this.resetProgressAndRestart();
      }
    });

    this.cutsceneBox.addEventListener("click", () => {
      if (this.isTyping && this.cutsceneOnDone) {
        this._finishTypewriter(this.cutsceneText, this.currentPoemText, this.cutsceneOnDone);
        return;
      }
      if (!this.canAdvanceCutscene) return;
      if (this.onCutsceneAdvance) this.onCutsceneAdvance();
    });

    this.choiceYesBtn.addEventListener("click", () => {
      this.cutsceneChoices.classList.add("hidden");
      if (this.onCutsceneChoice) this.onCutsceneChoice("yes");
    });

    this.choiceNoBtn.addEventListener("click", () => {
      this.cutsceneChoices.classList.add("hidden");
      if (this.onCutsceneChoice) this.onCutsceneChoice("no");
    });

    this.skyReplayBtn.addEventListener("click", () => {
      this.resetProgressAndRestart();
    });

    this.retryGameBtn.addEventListener("click", () => {
      this.resetProgressAndRestart();
    });

    this._bindHoldButton(this.touchLeft, "left");
    this._bindHoldButton(this.touchRight, "right");
  }

  _bindHoldButton(el, dir) {
    const press = (e) => {
      e.preventDefault();
      this.touchControls.classList.remove("hidden");
      this.touchState[dir] = true;
      el.classList.add("active");
    };
    const release = (e) => {
      if (e) e.preventDefault();
      this.touchState[dir] = false;
      el.classList.remove("active");
    };

    el.addEventListener("pointerdown", press);
    el.addEventListener("pointerup", release);
    el.addEventListener("pointercancel", release);
    el.addEventListener("pointerleave", release);
  }

  _isTouchDevice() {
    return (
      "ontouchstart" in window ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia("(pointer: coarse)").matches ||
      window.innerWidth <= 900
    );
  }

  _spawnIntroDecor() {
    const layer = document.getElementById("intro-particles");
    if (!layer) return;

    for (let i = 0; i < 22; i++) {
      const span = document.createElement("span");
      const isHeart = i % 3 === 0;
      span.className = isHeart ? "float-heart" : "fall-petal";
      span.textContent = isHeart ? "♡" : "";
      span.style.left = `${Math.random() * 100}%`;
      span.style.animationDelay = `${(Math.random() * 8).toFixed(2)}s`;
      span.style.animationDuration = `${(6 + Math.random() * 6).toFixed(2)}s`;
      span.style.opacity = `${0.45 + Math.random() * 0.45}`;
      if (isHeart) {
        span.style.fontSize = `${12 + Math.floor(Math.random() * 14)}px`;
      }
      layer.appendChild(span);
    }
  }

  updateMusicButton(enabled) {
    this.musicBtn.textContent = enabled ? "♪ Music On" : "♪ Music Off";
    this.musicBtn.classList.toggle("muted", !enabled);
  }

  updateLetterCounter(readIds) {
    const regularRead = readIds.filter((id) => id !== "letter-final").length;
    this.letterCounter.textContent = `♡ ${regularRead} / 5 Letters`;
  }

  showAreaBanner(area) {
    if (!area) return;
    this.areaChapterEl.textContent = area.subtitle;
    this.areaTitleEl.textContent = area.title;
    this.areaBanner.classList.remove("hidden");
    // Trigger CSS animation restart
    this.areaBanner.classList.remove("show");
    void this.areaBanner.offsetWidth;
    this.areaBanner.classList.add("show");

    clearTimeout(this.areaBannerTimer);
    this.areaBannerTimer = setTimeout(() => {
      this.areaBanner.classList.remove("show");
    }, 3800);
  }

  setNearbyLetter(letter) {
    if (letter && !this.isModalOpen) {
      this.interactBar.classList.remove("hidden");
      this.touchInteract.classList.remove("hidden");
      this.touchInteract.textContent = letter.isFinal ? "Open Final Letter ♡" : "Open Letter ♡";
      this.interactBtn.textContent = letter.isFinal ? "Open Final Letter ♡ (E)" : "Read Letter ♡ (E)";
    } else {
      this.interactBar.classList.add("hidden");
      this.touchInteract.classList.add("hidden");
    }
  }

  openLetter(letter) {
    this.isModalOpen = true;
    this.touchState.left = false;
    this.touchState.right = false;
    this.setNearbyLetter(null);

    if (letter.isFinal) {
      this._openFinalEnding(letter);
      return;
    }

    this.sound.playLetterChime();

    this.letterMeta.textContent = letter.areaLabel;
    this.letterTitle.textContent = letter.title;
    this.letterPoem.textContent = "";
    this.letterHeart.classList.remove("visible");
    this.continueBtn.classList.remove("ready");

    this.envelopeAnim.classList.remove("opened");
    this.letterPaper.classList.remove("risen");
    this.letterModal.classList.remove("hidden");

    // Step 1: Open envelope flap, Step 2: Slide letter paper up, Step 3: Typewrite poem
    setTimeout(() => {
      this.envelopeAnim.classList.add("opened");
    }, 120);

    setTimeout(() => {
      this.letterPaper.classList.add("risen");
      this._startTypewriter(this.letterPoem, letter.poem, 34, () => {
        this.letterHeart.classList.add("visible");
        this.continueBtn.classList.add("ready");
      });
    }, 520);
  }

  closeLetterModal() {
    if (!this.isModalOpen) return;
    clearTimeout(this.typewriterTimer);
    this.isTyping = false;
    this.isModalOpen = false;
    this.letterModal.classList.add("hidden");
    if (this.onCloseLetter) this.onCloseLetter();
  }

  _openFinalEnding(letter) {
    this.sound.playFinalMagic();

    this.endingPoem.textContent = "";
    this.endingFinaleBlock.classList.remove("visible");
    this.endingFinaleBlock.classList.add("hidden");
    this.endingEnvelope.classList.remove("opened");
    this.endingSkipBtn.classList.remove("hidden");
    this.endingScreen.classList.remove("hidden");

    // Populate twinkling stars in ending screen once
    const starsBox = document.getElementById("ending-stars");
    if (starsBox && starsBox.childElementCount === 0) {
      for (let i = 0; i < 45; i++) {
        const star = document.createElement("span");
        star.className = "ending-star";
        star.style.left = `${Math.random() * 100}%`;
        star.style.top = `${Math.random() * 100}%`;
        star.style.animationDelay = `${(Math.random() * 4).toFixed(2)}s`;
        const size = 2 + Math.floor(Math.random() * 3);
        star.style.width = `${size}px`;
        star.style.height = `${size}px`;
        starsBox.appendChild(star);
      }
    }

    setTimeout(() => {
      this.endingEnvelope.classList.add("opened");
    }, 300);

    setTimeout(() => {
      this._startTypewriter(this.endingPoem, letter.poem, 32, () => {
        this._showEndingFinale();
      }, document.getElementById("ending-scroll"));
    }, 850);
  }

  _showEndingFinale() {
    this.endingSkipBtn.classList.add("hidden");
    this.endingFinaleBlock.classList.remove("hidden");
    requestAnimationFrame(() => {
      this.endingFinaleBlock.classList.add("visible");
      const scroller = document.getElementById("ending-scroll");
      if (scroller) {
        scroller.scrollTo({ top: scroller.scrollHeight, behavior: "smooth" });
      }
    });
  }

  _startTypewriter(targetEl, fullText, speedMs, onDone, scrollContainer = null) {
    clearTimeout(this.typewriterTimer);
    this.currentPoemText = fullText;
    this.isTyping = true;
    targetEl.textContent = "";

    let idx = 0;
    const step = () => {
      if (idx >= fullText.length) {
        this.isTyping = false;
        if (onDone) onDone();
        return;
      }

      const ch = fullText[idx];
      targetEl.textContent += ch;
      idx++;

      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }

      let delay = speedMs;
      if (ch === "\n") delay = speedMs * 4.5;
      else if (ch === "." || ch === "," || ch === "!" || ch === "♡") delay = speedMs * 2.6;

      this.typewriterTimer = setTimeout(step, delay);
    };

    step();
  }

  _finishTypewriter(targetEl, fullText, onDone) {
    clearTimeout(this.typewriterTimer);
    this.isTyping = false;
    targetEl.textContent = fullText;
    if (onDone) onDone();
  }

  saveProgress(data) {
    try {
      const existing = this.loadProgress();
      const merged = {
        playerX: typeof data.playerX === "number" ? Math.round(data.playerX) : existing.playerX,
        readIds: Array.isArray(data.readIds) ? data.readIds : existing.readIds,
        finalCompleted: typeof data.finalCompleted === "boolean" ? data.finalCompleted : existing.finalCompleted
      };
      localStorage.setItem(this.storageKey, JSON.stringify(merged));
    } catch (e) {
      // Ignore storage quota / privacy mode errors cleanly
    }
  }

  loadProgress() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          playerX: typeof parsed.playerX === "number" ? parsed.playerX : window.RaissaGame.WORLD_CONFIG.startX,
          readIds: Array.isArray(parsed.readIds) ? parsed.readIds : [],
          finalCompleted: Boolean(parsed.finalCompleted)
        };
      }
    } catch (e) {
      // Ignore malformed storage
    }
    return {
      playerX: window.RaissaGame.WORLD_CONFIG.startX,
      readIds: [],
      finalCompleted: false
    };
  }

  enterCutsceneMode() {
    this.hud.classList.add("hidden");
    this.controlsHint.classList.add("hidden");
    this.touchControls.classList.add("hidden");
    this.interactBar.classList.add("hidden");
    this.areaBanner.classList.remove("show");

    this.movieBars.classList.remove("hidden");
    requestAnimationFrame(() => {
      this.movieBars.classList.add("active");
    });
  }

  showCutsceneDialogue(speaker, text, options = {}) {
    const showChoices = Boolean(options.showChoices);
    const allowClick = options.allowClick !== false && !showChoices;

    this.cutsceneSpeaker.textContent = speaker;
    this.cutsceneUI.classList.remove("hidden");
    this.cutsceneChoices.classList.add("hidden");
    this.cutsceneHint.classList.toggle("hidden", !allowClick);
    this.canAdvanceCutscene = false;

    this.cutsceneOnDone = () => {
      if (showChoices) {
        this.cutsceneChoices.classList.remove("hidden");
      }
      this.canAdvanceCutscene = allowClick;
    };

    this._startTypewriter(this.cutsceneText, text, 28, this.cutsceneOnDone);
  }

  hideCutsceneDialogue() {
    clearTimeout(this.typewriterTimer);
    this.isTyping = false;
    this.canAdvanceCutscene = false;
    this.cutsceneUI.classList.add("hidden");
    this.cutsceneChoices.classList.add("hidden");
  }

  startMovingPhotoGallery() {
    this.stopMovingPhotoGallery();
    this.skyGallery.classList.remove("hidden");
    this.skyFooter.classList.add("hidden");

    const poems = window.RaissaGame.SKY_POEMS || [];
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cols = Math.max(2, Math.ceil(poems.length / 2));
    const slotW = 340;
    const totalSpan = Math.max(vw + 340, cols * slotW);

    poems.forEach((poem, idx) => {
      const card = document.createElement("div");
      card.className = "moving-poetry-card";

      const title = document.createElement("div");
      title.className = "poetry-card-title";
      title.textContent = poem.title;

      const lines = document.createElement("p");
      lines.className = "poetry-card-lines";
      lines.textContent = poem.lines;

      const heart = document.createElement("div");
      heart.className = "poetry-card-heart";
      heart.textContent = "♡";

      card.appendChild(title);
      card.appendChild(lines);
      card.appendChild(heart);
      this.skyPhotosLayer.appendChild(card);

      const row = idx % 2;
      const col = Math.floor(idx / 2);
      const baseX = -280 + col * slotW + (row === 1 ? 140 : 0);
      const baseY = vh * (row === 0 ? 0.13 : 0.45) + ((idx % 3) - 1) * 10;

      this.photoItems.push({
        el: card,
        x: baseX,
        baseY,
        vx: row === 0 ? 28 : -26,
        totalSpan,
        ampY: 10 + (idx % 3) * 4,
        speedY: 0.85 + (idx % 4) * 0.2,
        phase: idx * 1.15,
        baseRot: ((idx % 5) - 2) * 1.8
      });
    });

    let lastT = performance.now();
    const animate = (now) => {
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      const sec = now * 0.001;

      for (const item of this.photoItems) {
        item.x += item.vx * dt;
        if (item.vx > 0 && item.x > item.totalSpan - 290) item.x -= item.totalSpan;
        if (item.vx < 0 && item.x < -290) item.x += item.totalSpan;

        const y = item.baseY + Math.sin(sec * item.speedY + item.phase) * item.ampY;
        const rot = item.baseRot + Math.sin(sec * 0.8 + item.phase) * 2.4;
        item.el.style.transform = `translate3d(${item.x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
      }

      this.photoAnimRaf = requestAnimationFrame(animate);
    };
    this.photoAnimRaf = requestAnimationFrame(animate);

    setTimeout(() => {
      this.skyFooter.classList.remove("hidden");
    }, 2200);
  }

  stopMovingPhotoGallery() {
    if (this.photoAnimRaf) {
      cancelAnimationFrame(this.photoAnimRaf);
      this.photoAnimRaf = null;
    }
    this.photoItems = [];
    if (this.skyPhotosLayer) {
      this.skyPhotosLayer.innerHTML = "";
    }
    if (this.skyGallery) {
      this.skyGallery.classList.add("hidden");
    }
    if (this.skyFooter) {
      this.skyFooter.classList.add("hidden");
    }
  }

  showSadRetry() {
    this.sadRetryOverlay.classList.remove("hidden");
  }

  resetProgressAndRestart() {
    clearTimeout(this.typewriterTimer);
    this.isTyping = false;
    this.isModalOpen = false;
    this.canAdvanceCutscene = false;
    this.letterModal.classList.add("hidden");
    this.endingScreen.classList.add("hidden");
    this.movieBars.classList.remove("active");
    this.movieBars.classList.add("hidden");
    this.hideCutsceneDialogue();
    this.stopMovingPhotoGallery();
    this.sadRetryOverlay.classList.add("hidden");

    this.hud.classList.remove("hidden");
    this.controlsHint.classList.remove("hidden");
    if (this._isTouchDevice()) {
      this.touchControls.classList.remove("hidden");
    }

    this.touchState.left = false;
    this.touchState.right = false;

    try {
      localStorage.removeItem(this.storageKey);
    } catch (e) {}

    this.sound.resetToWorldMusic();
    this.updateLetterCounter([]);
    if (this.onRestartJourney) this.onRestartJourney();
  }
};
