/**
 * BootScene: generates all procedural pixel-art assets and starts WorldScene.
 */
window.RaissaGame = window.RaissaGame || {};

window.RaissaGame.BootScene = class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: "BootScene" });
  }

  create() {
    window.RaissaGame.PixelArtGenerator.generateAll(this);
    this.scene.start("WorldScene");
  }
};
