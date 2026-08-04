import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'web/**/*', 'apps/**/*', 'packages/**/*']
  },
  firebaseRulesPlugin.configs['flat/recommended']
];
