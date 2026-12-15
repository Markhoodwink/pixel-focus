import {
  ColorScheme,
  InterfaceStyle,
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
  interfaceStyle?: InterfaceStyle;
  isActive: boolean;
  compact?: boolean;
  embedded?: boolean;
  mascot?: SceneMascotConfig;
}
