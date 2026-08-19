const nextJest = require('next/jest');

// Informa ao Next.js onde está o diretório raiz para carregar o next.config.js e o .env.local
const createJestConfig = nextJest({
  dir: './',
});

// Configurações customizadas do Jest
/** @type {import('jest').Config} */
const customJestConfig = {
  // Define o ambiente de teste como o JSDOM (simula o navegador para o React)
  testEnvironment: 'jest-environment-jsdom',
  
  // (Opcional) Se você for usar funções como "toBeInTheDocument()", você pode criar
  // um arquivo jest.setup.js depois e descomentar a linha abaixo:
  // setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
};

// Exporta a configuração combinando as regras do Next.js (que resolvem o TypeScript) com as suas
module.exports = createJestConfig(customJestConfig);