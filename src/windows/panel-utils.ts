import { BrowserWindow, screen } from 'electron';
import type { IPanelSize } from './panel-controller';

export type TaskbarPositionsEnum = 'LEFT' | 'TOP' | 'RIGHT' | 'BOTTOM';
export interface ITaskbarPosition {
  position: TaskbarPositionsEnum,
  gap: number
}

export function taskbarPosition(display: Electron.Display): ITaskbarPosition {
  const { bounds } = display;
  const { workArea } = display;
  let gap = 0;
  let position: TaskbarPositionsEnum = 'BOTTOM';
  if (bounds.x < workArea.x) {
    position = 'LEFT';
    gap = bounds.width - workArea.width;
  } else if (bounds.y < workArea.y) {
    position = 'TOP';
    gap = bounds.height - workArea.height;
  } else if (bounds.width > workArea.width) {
    position = 'RIGHT';
    gap = bounds.width - workArea.width;
  } else {
    position = 'BOTTOM';
    gap = bounds.height - workArea.height;
  }

  return { position, gap };
}

export function repositionPanel(window: BrowserWindow, panelSize: IPanelSize, display?: Electron.Display) {
  try {
    // Position relative to the display the panel should appear on (the one the
    // tray icon was clicked on), not always the primary display. Otherwise the
    // panel is placed on the primary monitor, e.g. behind a fullscreen game,
    // when the taskbar/tray lives on a secondary monitor.
    const targetDisplay = display ?? screen.getPrimaryDisplay();
    const taskbar = taskbarPosition(targetDisplay);

    if (window) {
      if (taskbar.position === 'LEFT') {
        window.setBounds({
          width: panelSize.width,
          height: panelSize.height,
          x: targetDisplay.bounds.x + taskbar.gap,
          y: targetDisplay.bounds.y + targetDisplay.workArea.height - panelSize.height,
        });
      } else if (taskbar.position === 'TOP') {
        window.setBounds({
          width: panelSize.width,
          height: panelSize.height,
          x: targetDisplay.bounds.x + targetDisplay.workArea.width - panelSize.width,
          y: targetDisplay.bounds.y + taskbar.gap,
        });
      } else {
        window.setBounds({
          width: panelSize.width,
          height: panelSize.height,
          x: targetDisplay.bounds.x + targetDisplay.workArea.width - panelSize.width,
          y: targetDisplay.bounds.y + targetDisplay.bounds.height - panelSize.height - taskbar.gap,
        });
      }
    }
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn("Couldn't reposition panel", e);
  }
}
