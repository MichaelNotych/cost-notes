import { defineConfig, devices } from '@playwright/test'
import ports from './e2e/support/ports.cjs'

const { MONGO_PORT, API_PORT, WEB_PORT } = ports
const reuseExistingServer = !process.env.CI

export default defineConfig({
	testDir: './e2e',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 2 : 0,
	workers: process.env.CI ? 2 : undefined,
	reporter: process.env.CI ? 'github' : 'list',
	use: {
		baseURL: `http://localhost:${WEB_PORT}`,
		// Fixed locale and zone so date labels and day boundaries are deterministic
		locale: 'en-US',
		timezoneId: 'UTC',
		trace: 'retain-on-failure',
	},
	projects: [
		{
			name: 'mobile-chromium',
			use: { ...devices['Pixel 7'] },
		},
	],
	webServer: [
		{
			command: `mkdir -p e2e/.mongo-data && mongod --dbpath e2e/.mongo-data --port ${MONGO_PORT} --bind_ip 127.0.0.1 --quiet`,
			port: MONGO_PORT,
			reuseExistingServer,
			stdout: 'ignore',
		},
		{
			command: 'node e2e/support/start-backend.cjs',
			port: API_PORT,
			reuseExistingServer,
		},
		{
			command: `npx vite --port ${WEB_PORT} --strictPort`,
			url: `http://localhost:${WEB_PORT}`,
			// E2E turns off the Vue devtools overlay, which covers buttons at the bottom of the screen
			env: { API_PROXY_TARGET: `http://127.0.0.1:${API_PORT}`, E2E: '1' },
			reuseExistingServer,
		},
	],
})
