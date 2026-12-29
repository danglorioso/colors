<script lang="ts">
  import { toOKLCH } from "$lib/color/convert";
  import { oklchDistance, rgbDistance } from "$lib/color/distance";
  import { findClosest, findClosestRgb } from "$lib/color/match";
  import { oklchCss } from "$lib/color/scene";

  let { color }: { color: string } = $props();

  let dialog: HTMLDialogElement;

  let picks = $derived([
    { method: "OKLab picks", match: findClosest(color, 1)[0] },
    { method: "RGB picks", match: findClosestRgb(color) },
  ]);
  let agree = $derived(picks[0].match.name === picks[1].match.name);

  // Both pairs change one RGB channel by 60, so RGB scores them the same.
  const pairs = [
    { a: "#00ff00", b: "#3cff00", note: "Bright greens: hard to tell apart" },
    { a: "#1e1e1e", b: "#1e5a1e", note: "Charcoal and forest: obviously different" },
  ].map((p) => {
    const a = toOKLCH(p.a);
    const b = toOKLCH(p.b);
    return { ...p, rgb: rgbDistance(a, b).toFixed(0), oklab: oklchDistance(a, b).toFixed(3) };
  });
</script>

<button class="open" onclick={() => dialog.showModal()} aria-haspopup="dialog">
  <span aria-hidden="true">?</span> How matching works
</button>

<!-- Clicks on the dialog element itself, not its content, land on the backdrop. -->
<dialog
  bind:this={dialog}
  aria-labelledby="info-title"
  onclick={(e) => e.target === dialog && dialog.close()}
>
  <div class="body">
    <div class="top">
      <h2 id="info-title">How matching works</h2>
      <button class="close" onclick={() => dialog.close()} aria-label="Close">
        <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <path d="M3 3l10 10M13 3L3 13" />
        </svg>
      </button>
    </div>

    <p>
      Treat every color as a point in space. The closest Tailwind color is the one
      the shortest distance from yours. ΔE, or Δ for short, is that distance, so
      0 means identical. What matters is which space you measure in.
    </p>

    <h3>The naive way: Euclidean distance in RGB</h3>
    <p class="formula">√(ΔR² + ΔG² + ΔB²)</p>
    <p>
      This is the ordinary distance formula on red, green and blue values. But RGB
      describes how to light a screen, not how eyes work, so equal distances
      can look very unequal.
    </p>

    <h3>What this app does: ΔE in OKLab</h3>
    <p class="formula">√(ΔL² + Δa² + Δb²)</p>
    <p>
      It's the same formula in a better space. OKLab describes a color by its lightness (L),
      green to red (a) and blue to yellow (b), arranged so that equal distances
      look roughly equal.
    </p>

    <h3>Same RGB distance, different to your eye</h3>
    <ul class="pairs">
      {#each pairs as p (p.a)}
        <li>
          <div class="swatch">
            <i style="background: {p.a}"></i><i style="background: {p.b}"></i>
          </div>
          <span>{p.note}</span>
          <span class="scores">RGB <b>{p.rgb}</b> · OKLab <b>{p.oklab}</b></span>
        </li>
      {/each}
    </ul>

    <h3>Try it on your color</h3>
    <div class="picks">
      {#each picks as { method, match } (method)}
        <div>
          <div class="swatch">
            <i style="background: {oklchCss(toOKLCH(color))}"></i><i style="background: {oklchCss(match.color)}"></i>
          </div>
          <span>{method} <b>{match.name}</b></span>
        </div>
      {/each}
    </div>
    <p>
      {agree
        ? "Both methods agree on this one. Try a few more colors: they pick differently about 40% of the time."
        : "The two methods disagree here. Yours is on the left of each swatch, so judge for yourself."}
    </p>
  </div>
</dialog>

<style>
  button {
    cursor: pointer;
  }
  button:focus-visible {
    outline: 2px solid var(--ink);
    outline-offset: 3px;
  }

  .open {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 2.75rem;
    padding: 0 1.125rem 0 0.625rem;
    border: 1px solid var(--rim);
    border-radius: 999px;
    background: var(--glass);
    font-weight: 600;
  }
  .open:hover {
    background: var(--glass-strong);
  }
  .open span {
    display: grid;
    place-items: center;
    width: 1.5rem;
    height: 1.5rem;
    border: 1.5px solid currentColor;
    border-radius: 50%;
    font-size: 0.875rem;
  }

  dialog {
    /* Mostly opaque, so long text stays readable over the disc. */
    --paper: rgb(18 14 20 / 0.8);
    width: min(38rem, calc(100vw - 2rem));
    max-height: min(52rem, calc(100dvh - 2rem));
    margin: auto;
    overflow-y: auto;
    overscroll-behavior: contain;
    border: 1px solid var(--rim);
    border-radius: 2rem;
    color: var(--ink);
    background: var(--paper);
    box-shadow: 0 3rem 6rem -1rem rgb(0 0 0 / 0.5);
    -webkit-backdrop-filter: blur(36px) saturate(1.6);
    backdrop-filter: blur(36px) saturate(1.6);
  }
  :global(.scene.light) dialog {
    --paper: rgb(255 255 255 / 0.76);
  }
  dialog::backdrop {
    background: rgb(0 0 0 / 0.25);
  }
  :global(html:has(dialog[open])) {
    overflow: hidden;
  }

  .body {
    padding: clamp(1.25rem, 4vw, 2rem);
    font-size: 1rem;
    line-height: 1.55;
  }
  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    margin-bottom: 1rem;
  }
  h2 {
    font-family: var(--font-display);
    font-size: clamp(1.25rem, 5vw, 1.625rem);
    font-weight: 700;
    line-height: 1.15;
    letter-spacing: -0.03em;
  }
  h3 {
    margin-top: 1.75rem;
    font-size: 1.125rem;
    font-weight: 700;
    line-height: 1.3;
  }
  .close {
    flex: none;
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    border: 1px solid currentColor;
    border-radius: 50%;
  }
  .formula {
    margin-block: 0.375rem;
    font-family: var(--font-mono);
    font-size: 1.125rem;
  }

  .swatch {
    display: flex;
    height: 4.5rem;
    margin-bottom: 0.5rem;
    border-radius: 1.25rem;
    overflow: hidden;
  }
  .swatch i {
    flex: 1;
  }
  .pairs,
  .picks {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1rem;
    margin-top: 0.75rem;
    line-height: 1.4;
  }
  .picks {
    margin-bottom: 0.75rem;
  }
  .pairs span {
    display: block;
  }
  .scores {
    margin-top: 0.25rem;
    font-size: 0.9375rem;
    font-variant-numeric: tabular-nums;
  }
</style>
