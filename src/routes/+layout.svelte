<script lang="ts">
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';
	import unbounded from '@fontsource-variable/unbounded/files/unbounded-latin-wght-normal.woff2?url';
	import figtree from '@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2?url';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	{#each [unbounded, figtree] as font (font)}
		<link rel="preload" href={font} as="font" type="font/woff2" crossorigin="anonymous" />
	{/each}
</svelte:head>
{@render children()}
