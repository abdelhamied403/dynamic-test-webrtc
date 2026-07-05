/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_WSS_URL?: string;
  readonly VITE_SIP_HOST?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
