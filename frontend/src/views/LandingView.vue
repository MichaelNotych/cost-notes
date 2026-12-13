<script setup>
// Top features, shown with an app screenshot in a phone frame
const showcase = [
	{
		icon: '⚡',
		title: 'Add in seconds',
		text: 'Amount, title, category — tap the plus button and the expense is saved.',
		image: '/landing/app-add.png',
		alt: 'Cost Notes add-expense sheet with amount, title and category fields',
	},
	{
		icon: '🌍',
		title: 'Any currency',
		text: 'Spend in euros, pay in yen. Everything is converted automatically at fresh exchange rates.',
		image: '/landing/app-currency.png',
		alt: 'Cost Notes currency picker while adding an expense',
	},
	{
		icon: '🗓️',
		title: 'Calendar view',
		text: 'Every day of every month, shaded by spending. Scroll back in time and spot the patterns.',
		image: '/landing/app-calendar.png',
		alt: 'Cost Notes calendar with each day shaded by how much was spent',
	},
]

const features = [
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

			<div class="space-y-12 sm:space-y-16 py-4">
				<div
					v-for="(feature, i) in showcase"
					:key="feature.title"
					class="flex flex-col items-center gap-6 sm:flex-row sm:gap-10"
					:class="{ 'sm:flex-row-reverse': i % 2 === 1 }"
				>
					<div class="space-y-2 text-center sm:flex-1 sm:text-left">
						<div class="text-3xl" aria-hidden="true">{{ feature.icon }}</div>
						<h3 class="text-xl font-semibold text-white">{{ feature.title }}</h3>
						<p class="text-gray-400">{{ feature.text }}</p>
					</div>
					<figure class="relative isolate w-52 shrink-0 sm:w-56">
						<div
							class="absolute inset-x-0 top-1/4 -z-10 h-1/2 rounded-full bg-[#008CCC]/20 blur-3xl"
							aria-hidden="true"
						/>
						<div class="rounded-[2.25rem] border-[6px] border-zinc-700 bg-zinc-900 p-1 shadow-2xl">
							<img
								:src="feature.image"
								:alt="feature.alt"
								width="390"
								height="844"
								loading="lazy"
								class="block w-full rounded-[1.75rem]"
							/>
						</div>
					</figure>
				</div>
			</div>

			<div class="grid gap-4 sm:grid-cols-3">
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
			© {{ new Date().getFullYear() }} Cost Notes · Made by
			<a
				href="https://notych.dev"
				target="_blank"
				rel="noopener"
				class="text-gray-400 underline underline-offset-2 hover:text-white transition-colors"
			>
				Michael Notych
			</a>
		</footer>
	</div>
</template>
