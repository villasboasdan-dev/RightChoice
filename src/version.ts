/**
 * Versão do aplicativo — fonte única: campo `version` do `package.json`,
 * injetado em build via `next.config.js` (`NEXT_PUBLIC_APP_VERSION`).
 * Não edite este número aqui; altere em `package.json`.
 */
export const APP_VERSION: string = process.env.NEXT_PUBLIC_APP_VERSION || '0.0.0';
