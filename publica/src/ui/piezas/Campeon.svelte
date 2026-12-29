<script lang="ts">
  import type { Torneo } from '../../datos/esquema';
  let { t }: { t: Torneo } = $props();
  const j = $derived(t.jugadores.find(x => x.id === t.campeon));
</script>
{#if j}
  <section class="campeon" aria-label="Campeón">
    <svg width="84" height="84" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path fill="var(--acento-tenue)" d="M7 4h10v5a5 5 0 0 1-10 0V4Z" /><path d="M7 6H4c0 3 1 5 4 5M17 6h3c0 3-1 5-4 5M12 14v4M8 20h8M10 18h4" /></svg>
    <div><p>Campeón</p><h2>{j.nombre}</h2>{#if j.equipo}<p class="suave">{j.equipo}</p>{/if}</div>
  </section>
{/if}
<style>
  .campeon { display: flex; align-items: center; justify-content: center; gap: 20px; padding: 24px 16px; border-radius: 16px; border: 1px solid var(--acento-texto); background: var(--acento-tenue); margin-bottom: 24px; }
  svg { color: var(--acento-texto); flex: none; animation: alzar 600ms var(--salida); }
  h2 { font-size: 44px; color: var(--acento-texto); overflow-wrap: anywhere; } p { font-weight: 700; }
  @keyframes alzar { from { transform: translateY(16px) scale(.9); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { svg { animation-name: aparecer; } }
</style>
