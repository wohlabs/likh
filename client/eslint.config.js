// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
	expoConfig,
	{
		ignores: ['dist/*'],
		rules: {
			'brace-style': ['error', 'allman', { allowSingleLine: true }],
			'indent': ['error', 'tab']
		},
	},
	{
		// about 690 KB on the web: components/motion has a small web version of what likh uses
		files: ['app/**', 'components/**'],
		ignores: ['components/motion/index.tsx'],
		rules: { 'no-restricted-imports': ['error', { name: 'react-native-reanimated', message: 'Import from @/components/motion instead.' }] },
	},
]);
