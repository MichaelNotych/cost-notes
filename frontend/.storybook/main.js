// Storybook merges the app's vite.config.js (Vue, Tailwind, the @ alias) into its own build.
// These plugins only make sense for the real app (service worker, devtools overlay), so they go.
const APP_ONLY_PLUGINS = /^vite-plugin-(pwa|inspect|vue-devtools|vue-inspector)/

/** @type { import('@storybook/vue3-vite').StorybookConfig } */
const config = {
	stories: ['../src/**/*.stories.js'],
	addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
	framework: '@storybook/vue3-vite',
	staticDirs: ['../public'],
	core: {
		disableTelemetry: true,
	},
	async viteFinal(config) {
		config.plugins = (config.plugins ?? [])
			.flat(Infinity)
			.filter((plugin) => !APP_ONLY_PLUGINS.test(plugin?.name ?? ''))
		return config
	},
}

export default config
