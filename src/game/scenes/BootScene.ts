import Phaser from 'phaser'
import { EventBus, Events } from '../../bridge/EventBus'
import { GAME_HEIGHT, GAME_WIDTH, setupCamera } from '../view'

const COLORS = ['#ffffff', '#ffd54a', '#7fd6ff', '#ff8fb1']

export class BootScene extends Phaser.Scene {
  private title!: Phaser.GameObjects.Text
  private colorIndex = 0

  constructor() {
    super('BootScene')
  }

  create() {
    setupCamera(this.cameras.main)
    this.title = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'Penguin Star', {
        fontFamily: 'sans-serif',
        fontSize: '40px',
        color: COLORS[0],
        stroke: '#3a2a20',
        strokeThickness: 6,
      })
      .setOrigin(0.5)

    EventBus.on(Events.ChangeColor, this.onChangeColor, this)
    // game.destroy() 只會觸發 DESTROY，場景重啟才是 SHUTDOWN，兩者都要解除監聽
    const cleanup = () => EventBus.off(Events.ChangeColor, this.onChangeColor, this)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup)
    this.events.once(Phaser.Scenes.Events.DESTROY, cleanup)
  }

  private onChangeColor() {
    this.colorIndex = (this.colorIndex + 1) % COLORS.length
    this.title.setColor(COLORS[this.colorIndex])
    EventBus.emit(Events.ColorChanged, COLORS[this.colorIndex])
  }
}
