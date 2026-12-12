<script setup>
const features = [
	{
		icon: '⚡',
		title: 'Add in seconds',
		text: 'Amount, title, category — tap the plus button and the expense is saved.',
	},
	{
		icon: '🌍',
		title: 'Any currency',
		text: 'Spend in euros, pay in yen. Everything is converted automatically at fresh exchange rates.',
	},
	{
		icon: '📅',
		title: 'Daily feed',
		text: 'Expenses grouped by day with a running total, so you always know where today went.',
	},
	{
		icon: '🔥',
		title: 'Week heatmap',
		text: 'See at a glance which days of the week hit your wallet the hardest.',
	},
	{
		icon: '🗓️',
		title: 'Calendar view',
		text: 'Every day of every month, shaded by spending. Scroll back in time and spot the patterns.',
	},
	{
		icon: '🏷️',
		title: 'Your categories',
		text: 'Create and edit categories that match how you actually spend.',
	},
]
</script>

<template>
	<div class="space-y-16 py-4">
		<!-- Hero -->
		<section class="text-center space-y-6 pt-6">
			<img src="/favicon.svg" alt="" class="mx-auto size-16 rounded-2xl" />
			<h1 class="text-4xl font-bold text-white leading-tight">
				Know where your money goes.
			</h1>
			<p class="text-lg text-gray-400 max-w-md mx-auto">
				Cost Notes is a minimal expense tracker for your phone. Log spending in seconds and
				see your habits on a heatmap.
			</p>
			<div class="flex flex-col sm:flex-row gap-3 justify-center">
				<RouterLink
					to="/auth"
					class="rounded-xl bg-[#008CCC] px-6 py-3 font-semibold text-white hover:bg-[#0079b0] transition-colors"
				>
					Get started — it's free
				</RouterLink>
				<a
					href="#features"
					class="rounded-xl bg-zinc-700 px-6 py-3 font-semibold text-gray-200 hover:bg-zinc-600 transition-colors"
				>
					See features
				</a>
			</div>

			<!-- App screenshot in a phone frame -->
			<figure class="relative isolate mx-auto w-64 sm:w-72 pt-4">
				<div
					class="absolute inset-x-0 top-1/4 -z-10 h-1/2 rounded-full bg-[#008CCC]/30 blur-3xl"
					aria-hidden="true"
				/>
				<div class="rounded-[2.5rem] border-[6px] border-zinc-700 bg-zinc-900 p-1 shadow-2xl">
					<img
						src="/landing/app-home.png"
						alt="Cost Notes home screen: a week heatmap above expenses grouped by day with daily totals"
						width="390"
						height="844"
						class="block w-full rounded-[2rem]"
					/>
				</div>
				<figcaption class="mt-4 text-sm text-gray-500">
					Your week at a glance, every expense by day.
				</figcaption>
			</figure>
		</section>

		<!-- Features -->
		<section id="features" class="space-y-6 scroll-mt-8">
			<h2 class="text-2xl font-bold text-white text-center">Everything you need, nothing you don't</h2>
			<div class="grid gap-4 sm:grid-cols-2">
				<div
					v-for="feature in features"
					:key="feature.title"
					class="rounded-2xl bg-zinc-900/60 p-5 space-y-2"
				>
					<div class="text-2xl" aria-hidden="true">{{ feature.icon }}</div>
					<h3 class="font-semibold text-white">{{ feature.title }}</h3>
					<p class="text-sm text-gray-400">{{ feature.text }}</p>
				</div>
			</div>
		</section>

		<!-- Install / CTA -->
		<section class="rounded-2xl bg-zinc-900/60 p-6 text-center space-y-4">
			<h2 class="text-xl font-bold text-white">Works like an app</h2>
			<p class="text-sm text-gray-400 max-w-sm mx-auto">
				Open Cost Notes in your phone's browser and choose “Add to Home Screen” — it launches
				full-screen, just like a native app.
			</p>
			<RouterLink
				to="/auth"
				class="inline-block rounded-xl bg-[#008CCC] px-6 py-3 font-semibold text-white hover:bg-[#0079b0] transition-colors"
			>
				Start tracking
			</RouterLink>
		</section>

		<footer class="text-center text-xs text-gray-500">
			© {{ new Date().getFullYear() }} Cost Notes
		</footer>
	</div>
</template>
