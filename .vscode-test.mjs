import { defineConfig } from '@vscode/test-cli';

export default defineConfig({
	files: 'test/**/*.test.js',
	extensionDevelopmentPath: process.cwd(),
	download: {
		timeout: 120000,
	},
	mocha: {
		timeout: 10000,
	},
});
