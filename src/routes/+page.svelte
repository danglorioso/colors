<script lang="ts">
  import { formatHex } from "culori";
  import DistanceInfo from "$lib/DistanceInfo.svelte";
  import { findClosest } from "$lib/color/match";
  import { toOKLCH } from "$lib/color/convert";
  import { isLight, oklchCss, sceneStyle } from "$lib/color/scene";

  const START = "#ff6b4a";

  let input = $state(START);
  // Last valid color: the scene holds on to it while the text is incomplete.
  let color = $state(START);
  let hasError = $state(false);
  let active = $state(0);
  let copied = $state<string | null>(null);

  let target = $derived(toOKLCH(color));
  let results = $derived(findClosest(color, 5));
  let match = $derived(results[active]);
  let family = $derived(match.name.split("-")[0]);
  let shade = $derived(match.name.split("-")[1]);

  function closeness(distance: number) {
    if (distance < 0.002) return "Exact match";
    if (distance < 0.02) return "Nearly identical";
    if (distance < 0.05) return "Close match";
    return "Nearest available";
  }

  function run(value: string) {
    const trimmed = value.trim();
    hasError = false;
    if (!trimmed) return;
    try {
      toOKLCH(trimmed);
      color = trimmed;
      active = 0;
    } catch {
      hasError = true;
    }
  }

  let debounceTimer: ReturnType<typeof setTimeout>;

  function onTextInput(e: Event & { currentTarget: HTMLInputElement }) {
    input = e.currentTarget.value;
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => run(input), 150);
  }

  function onColorPick(e: Event & { currentTarget: HTMLInputElement }) {
    clearTimeout(debounceTimer);
    input = e.currentTarget.value;
    run(input);
  }

  let copyTimer: ReturnType<typeof setTimeout>;

  async function copy(name: string) {
    try {
      await navigator.clipboard.writeText(name);
    } catch {
      return;
    }
    copied = name;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => (copied = null), 1400);
  }
</script>

<svelte:head>
  <title>Tailwind Color Match</title>
  <meta name="description" content="Find the closest Tailwind CSS colors to any input color using perceptual ΔE* distance in OKLab space." />
</svelte:head>

<div class="scene" class:light={isLight(target)} style={sceneStyle(target)}>
  <div class="field" aria-hidden="true">
    <i></i><i></i><i></i><i></i>
  </div>

  <header>
    <h1>Tailwind Color Match</h1>
    <DistanceInfo {color} />
  </header>

  <main>
    <section class="answer">
      <p class="verdict">{closeness(match.distance)}</p>
      <button class="name" onclick={() => copy(match.name)} title="Copy {match.name}">
        <span>{family}</span>
        {#if shade}<span class="shade">{shade}</span>{/if}
      </button>

      <div class="glass entry" class:invalid={hasError}>
        <span class="well" style="background: {oklchCss(target)}">
          <input
            id="picker"
            type="color"
            value={formatHex(color)}
            oninput={onColorPick}
            aria-label="Pick a color"
          />
        </span>
        <input
          id="color"
          type="text"
          value={input}
          oninput={onTextInput}
          placeholder="hex, rgb(), hsl(), oklch()…"
          aria-label="Your color"
          aria-invalid={hasError}
          aria-describedby="hint"
          spellcheck="false"
          autocomplete="off"
          autocapitalize="off"
        />
      </div>
      <p id="hint" class="hint" aria-live="polite">
        {hasError ? "That isn't a color yet. Try #ff6b4a or rgb(255 107 74)." : "Type any CSS color, or tap the swatch to pick one."}
      </p>
    </section>

    <!-- Both halves are the exact colors, edge to edge, for a direct comparison. -->
    <div class="disc">
      <label
        for="picker"
        class:light={isLight(target)}
        style="background: {oklchCss(target)}"
      >
        <span>Yours</span>
      </label>
      <div class:light={isLight(match.color)} style="background: {oklchCss(match.color)}">
        <span>{match.name}</span>
      </div>
    </div>
  </main>

  <section class="glass dock" aria-label="Closest matches">
    {#each results as r, i (i)}
      <button
        class:active={i === active}
        onpointerenter={() => (active = i)}
        onfocus={() => (active = i)}
        onclick={() => { active = i; copy(r.name); }}
        title="Copy {r.name}"
      >
        <span class="chip" style="background: {oklchCss(r.color)}"></span>
        <span class="label">
          <b>{r.name}</b>
          <small>{copied === r.name ? "Copied" : `Δ ${r.distance.toFixed(3)}`}</small>
        </span>
      </button>
    {/each}
  </section>

  <footer>
    Created by
    <a href="https://danglorioso.com" target="_blank" rel="noopener noreferrer">Dan Glorioso</a>
    · © {new Date().getFullYear()}
  </footer>

  <p class="sr-only" role="status">{copied ? `Copied ${copied}` : ""}</p>
</div>

<style>
  .scene {
    --ink: #fff;
    --glass: rgb(0 0 0 / 0.2);
    --glass-strong: rgb(0 0 0 / 0.26);
    --rim: rgb(255 255 255 / 0.28);
    --gutter: clamp(1.25rem, 4.5vw, 5rem);
    position: relative;
    isolation: isolate;
    overflow: clip;
    min-height: 100svh;
    display: flex;
    flex-direction: column;
    padding: clamp(1.25rem, 3vh, 2.25rem) var(--gutter) 1.25rem;
    color: var(--ink);
    transition:
      --field 0.9s ease,
      --blob-0 0.9s ease,
      --blob-1 0.9s ease,
      --blob-2 0.9s ease,
      --blob-3 0.9s ease,
      color 0.4s ease;
  }
  .scene.light {
    --ink: #0c0a0b;
    --glass: rgb(255 255 255 / 0.3);
    --glass-strong: rgb(255 255 255 / 0.45);
    --rim: rgb(255 255 255 / 0.65);
  }

  /* Background: radial fades are soft without the cost of a blur filter. */
  .field {
    position: fixed;
    inset: 0;
    z-index: -1;
    overflow: hidden;
    background: var(--field);
  }
  .field i {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 110vmax;
    height: 110vmax;
    margin: -55vmax;
    border-radius: 50%;
    transition: transform 1.6s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .field i:nth-child(1) {
    background: radial-gradient(closest-side, var(--blob-0), transparent);
    transform: translate(var(--x-0), var(--y-0));
  }
  .field i:nth-child(2) {
    background: radial-gradient(closest-side, var(--blob-1), transparent);
    transform: translate(var(--x-1), var(--y-1)) scale(0.85);
  }
  .field i:nth-child(3) {
    background: radial-gradient(closest-side, var(--blob-2), transparent);
    transform: translate(var(--x-2), var(--y-2)) scale(0.7);
  }
  .field i:nth-child(4) {
    background: radial-gradient(closest-side, var(--blob-3), transparent);
    transform: translate(var(--x-3), var(--y-3)) scale(0.6);
  }
  /* Film grain, which also hides gradient banding. */
  .field::after {
    content: "";
    position: absolute;
    inset: 0;
    opacity: 0.14;
    background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)'/%3E%3C/svg%3E");
  }

  .glass {
    background: var(--glass);
    border: 1px solid var(--rim);
    box-shadow:
      inset 0 1px 0 var(--rim),
      0 1.5rem 3.5rem -1.5rem rgb(0 0 0 / 0.35);
    -webkit-backdrop-filter: blur(28px) saturate(1.5);
    backdrop-filter: blur(28px) saturate(1.5);
  }

  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem 2rem;
    font-size: 0.9375rem;
  }
  h1 {
    font-weight: 700;
  }

  main {
    flex: 1;
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    align-items: center;
    gap: 2rem;
  }

  .answer {
    position: relative;
    z-index: 1;
    padding-block: 2rem;
  }
  .verdict {
    font-size: 1.125rem;
    font-weight: 600;
  }
  .name {
    display: block;
    margin: 0.75rem 0 clamp(1.5rem, 4vh, 2.75rem) -0.04em;
    font-family: var(--font-display);
    font-size: clamp(2.75rem, min(8.4vw, 17vh), 9rem);
    font-weight: 700;
    line-height: 0.98;
    letter-spacing: -0.045em;
    text-align: left;
    cursor: pointer;
  }
  .name span {
    display: block;
  }
  .name .shade {
    font-weight: 250;
  }

  .entry {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    max-width: 27rem;
    padding: 0.5rem;
    border-radius: 999px;
  }
  .entry:focus-within {
    outline: 2px solid var(--ink);
    outline-offset: 3px;
  }
  .entry.invalid {
    border: 1px dashed var(--ink);
  }
  .well {
    position: relative;
    flex: none;
    width: 3rem;
    height: 3rem;
    border-radius: 50%;
    border: 2px solid var(--ink);
  }
  .well input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
  }
  .entry input[type="text"] {
    flex: 1;
    min-width: 0;
    height: 3rem;
    padding-right: 1rem;
    font-family: var(--font-mono);
    font-size: 1.0625rem;
    outline: none;
  }
  .entry input::placeholder {
    color: var(--ink);
    opacity: 0.75;
  }
  .hint {
    margin: 0.75rem 0 0 1.25rem;
    font-size: 0.875rem;
  }

  .disc {
    justify-self: end;
    display: flex;
    /* Leaves room for the header, dock and footer on short screens. */
    width: min(100%, max(18rem, 100svh - 21rem));
    aspect-ratio: 1;
    margin-block: 2.5rem;
    border-radius: 50%;
    overflow: hidden;
    box-shadow:
      0 0 0 1px var(--rim),
      0 0 0 clamp(0.75rem, 1.6vw, 1.5rem) var(--glass),
      0 3rem 6rem -1rem rgb(0 0 0 / 0.4);
  }
  .disc > * {
    flex: 1;
    min-width: 0;
    display: grid;
    align-items: center;
    padding-inline: 1.25rem;
    color: #fff;
    font-size: 0.9375rem;
    font-weight: 600;
    transition: background-color 0.35s ease;
  }
  .disc > .light {
    color: #0c0a0b;
  }
  .disc label {
    text-align: right;
    cursor: pointer;
  }

  .dock {
    position: relative;
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 0.5rem;
    padding: 0.625rem;
    border-radius: 2rem;
  }
  .dock button {
    display: flex;
    align-items: center;
    gap: 0.875rem;
    min-width: 0;
    padding: 0.625rem;
    border-radius: 1.4rem;
    text-align: left;
    cursor: pointer;
    transition: background-color 0.2s ease;
  }
  .dock .active {
    background: var(--glass-strong);
  }
  .chip {
    flex: none;
    width: clamp(2.75rem, 5vw, 4.25rem);
    aspect-ratio: 1;
    border-radius: 50%;
    box-shadow: 0 0 0 1px var(--rim);
    transition: transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .dock .active .chip {
    transform: scale(1.06);
  }
  .label {
    min-width: 0;
  }
  .label b,
  .label small {
    display: block;
    overflow-wrap: anywhere;
  }
  .label b {
    font-weight: 650;
    line-height: 1.25;
  }
  .label small {
    font-size: 0.875rem;
    font-variant-numeric: tabular-nums;
  }

  footer {
    margin-top: 1.25rem;
    font-size: 0.875rem;
    text-align: center;
  }
  footer a {
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  button:focus-visible,
  a:focus-visible {
    outline: 2px solid var(--ink);
    outline-offset: 3px;
  }
  .name:focus-visible {
    border-radius: 1rem;
  }

  @media (max-width: 1000px) {
    .dock button {
      flex-direction: column;
      align-items: flex-start;
      gap: 0.5rem;
    }
    .label b {
      font-size: 0.875rem;
    }
  }

  @media (max-width: 640px) {
    main {
      grid-template-columns: minmax(0, 1fr);
      gap: 0;
    }
    .name {
      font-size: clamp(2.5rem, 14.5vw, 5.5rem);
    }
    .disc {
      justify-self: center;
      width: 88%;
      margin-block: 1.25rem 2.5rem;
    }
    .dock {
      grid-template-columns: minmax(0, 1fr);
      gap: 0.125rem;
    }
    .dock button {
      flex-direction: row;
      align-items: center;
    }
    .label {
      flex: 1;
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 1rem;
      padding-right: 0.5rem;
    }
    .label b {
      font-size: 1rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .scene,
    .scene * {
      transition: none;
    }
  }
</style>
