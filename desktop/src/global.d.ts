import type { PixelFocusBridge } from '../electron/ipcChannels';

declare global {
  interface Window {
    pixelFocus?: PixelFocusBridge;
  }
}

export {};
