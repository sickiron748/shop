import * as Phaser from 'phaser'

/** 공통 에셋을 불러온 뒤 타이틀로 넘어간다. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot')
  }

  preload(): void {
    this.load.image('placeholder', 'assets/placeholder.png')
  }

  create(): void {
    this.scene.start('Title')
  }
}
