import {defineConfig} from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import {fileURLToPath, URL} from 'node:url'

// Dev: proxy /api to a local Vikunja so the app runs on the same origin (no CORS).
const target = process.env.VIKUNJA_URL ?? 'http://localhost:3456'
// The push service (push/), when it runs locally.
const pushTarget = process.env.PUSH_URL ?? 'http://localhost:8090'
const proxy = {'/api': {target, changeOrigin: true}, '/push/': {target: pushTarget}}

export default defineConfig({
	plugins: [vue()],
	resolve: {alias: {'@': fileURLToPath(new URL('./src', import.meta.url))}},
	server: {port: 5174, proxy},
	preview: {port: 4174, proxy},
	test: {include: ['src/**/*.test.ts'], environment: 'happy-dom', globals: false, setupFiles: ['src/test/setup.ts']},
})
