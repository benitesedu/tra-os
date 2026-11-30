declare module 'hunspell-asm' {
  type Hunspell = { spell: (word: string) => boolean; suggest: (word: string) => string[]; dispose: () => void };
  type HunspellFactory = {
    mountBuffer: (contents: ArrayBufferView, fileName?: string) => string;
    create: (affPath: string, dictPath: string) => Hunspell;
  };
  export function loadModule(options?: { timeout?: number }): Promise<HunspellFactory>;
}
