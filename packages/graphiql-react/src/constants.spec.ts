/* eslint-disable no-bitwise */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { KeyCode, KeyMod } from './utility/monaco-ssr';

async function loadKeyMap(userAgent: string) {
  vi.stubGlobal('navigator', { userAgent });
  vi.resetModules();
  const { KEY_MAP } = await import('./constants.js');
  return KEY_MAP;
}

describe('KEY_MAP', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // `KeyMod.WinCtrl` is Ctrl on macOS and the Windows/Super key elsewhere,
  // while `KeyMod.CtrlCmd` is Cmd on macOS and Ctrl elsewhere.
  it.each([
    [
      'macOS',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      KeyMod.WinCtrl,
    ],
    ['Windows', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', KeyMod.CtrlCmd],
    ['Linux', 'Mozilla/5.0 (X11; Linux x86_64)', KeyMod.CtrlCmd],
  ])(
    'binds prettify, merge and copy to Shift+Ctrl on %s',
    async (_os, userAgent, ctrl) => {
      const KEY_MAP = await loadKeyMap(userAgent);
      expect(KEY_MAP.prettify.keybindings).toEqual([
        KeyMod.Shift | ctrl | KeyCode.KeyP,
      ]);
      expect(KEY_MAP.mergeFragments.keybindings).toEqual([
        KeyMod.Shift | ctrl | KeyCode.KeyM,
      ]);
      expect(KEY_MAP.copyQuery.keybindings).toEqual([
        KeyMod.Shift | ctrl | KeyCode.KeyC,
      ]);
    },
  );
});
