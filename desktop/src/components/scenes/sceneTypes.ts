import {
  ColorScheme,
  MascotAccessory,
  MascotFlameColor,
  MascotHeatTierId,
  MascotStageId,
} from '@pixel-focus/shared';
import { MascotMicroScene, MascotMood } from '../mascot/flameTypes';

export interface SceneMascotConfig {
  name: string;
  stageId: MascotStageId;
  heatTier: MascotHeatTierId;
  flameColor: MascotFlameColor;
  accessory: MascotAccessory;
  mood: MascotMood;
  microScene: MascotMicroScene;
  speechText?: string | null;
  pokeTick?: number;
  onPoke?: () => void;
}

export interface SceneProps {
  colorScheme: ColorScheme;
  isActive: boolean;
  compact?: boolean;
  mascot?: SceneMascotConfig;
}
