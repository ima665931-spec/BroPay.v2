import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'expo-app/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
