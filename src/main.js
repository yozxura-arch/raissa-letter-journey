/**
 * Entry point: initializes SoundManager, UIController, and Phaser 3 game instance.
 */
window.addEventListener("DOMContentLoaded", () => {
  window.RaissaGame = window.RaissaGame || {};

  const soundManager = new window.RaissaGame.SoundManager();
  const uiController = new window.RaissaGame.UIController(soundManager);

  window.RaissaGame.soundManager = soundManager;
  window.RaissaGame.uiController = uiController;

  const config = {
    type: Phaser.AUTO,
    parent: "game-container",
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: "#ffd7e8",
    pixelArt: true,
    roundPixels: true,
    antialias: false,
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH
    },
    scene: [window.RaissaGame.BootScene, window.RaissaGame.WorldScene]
  };

  window.RaissaGame.game = new Phaser.Game(config);
});
