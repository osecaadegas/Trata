export default [{
  files: ['api/pedregais-inquiry.js', 'api/_utils/crm-lead-alerts.js', 'api/_templates/web-lead-alert.js', 'src/crm/lib/qualification.mjs', 'tests/web-lead-hydration.test.mjs'],
  languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { process: 'readonly', console: 'readonly', fetch: 'readonly', Response: 'readonly', Request: 'readonly', URL: 'readonly', AbortSignal: 'readonly', globalThis: 'readonly', setTimeout: 'readonly' } },
  rules: { 'no-unused-vars': ['error', { argsIgnorePattern: '^_' }], 'no-constant-condition': 'error', 'no-unreachable': 'error', 'no-undef': 'error', 'valid-typeof': 'error' },
}];
