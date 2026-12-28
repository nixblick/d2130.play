/// <reference types="svelte" />
/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_RUECKMELDUNG?: string;
  readonly VITE_ZETTEL?: string;
}
/** Welche Fassung gebaut wurde, siehe vite.config.ts */
declare const __STAND__: string;
