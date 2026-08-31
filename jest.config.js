/** @type {import('jest').Config} */
module.exports = {
  projects: [
    '<rootDir>/backend/jest.config.js',
    '<rootDir>/packages/sdk/jest.config.js',
  ],
  collectCoverageFrom: [
    'backend/src/**/*.ts',
    '!backend/src/server.ts',
    '!backend/src/config/env.config.ts',
    '!backend/src/**/*.d.ts',
    'packages/sdk/src/**/*.ts',
    '!packages/sdk/src/**/*.d.ts',
  ],
  coverageThreshold: {
    global: {
      statements: 70,
      lines: 70,
      functions: 70,
      branches: 50,
    },
  },
  coverageReporters: ['text', 'lcov', 'clover'],
};
