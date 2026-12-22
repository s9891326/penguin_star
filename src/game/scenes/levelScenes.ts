import { FinalShooterScene } from './FinalShooterScene'
import { LevelScene } from './LevelScene'

/** 玩關卡用的場景（第一個會自動啟動；流星射擊戰由 LevelScene 切換過去）。 */
export const LEVEL_SCENES = [LevelScene, FinalShooterScene]
