<script lang="ts" generics="T extends string | number">
  /* Pestañas para cambiar lo que se ve: grupos y rondas. El botón inclinado queda para acciones y opciones. */
  let { titulo, valor, opciones, cambiar }: { titulo: string; valor: T; opciones: { valor: T; texto: string }[]; cambiar: (v: T) => void } = $props();
  const nombre = $props.id();
</script>
<div class="pestanas elegir" role="group" aria-label={titulo}>
  {#each opciones as o (o.valor)}<label><input type="radio" name={nombre} checked={o.valor === valor} onchange={() => cambiar(o.valor)} /><span>{o.texto}</span></label>{/each}
</div>
<style>
  .pestanas { display: flex; gap: var(--e1); overflow-x: auto; margin: calc(var(--e5) * -1) calc(var(--e4) * -1) 0; padding: 0 6px; scrollbar-width: none; } .pestanas::-webkit-scrollbar { display: none; }
  .pestanas label { flex: none; } .pestanas span { position: relative; min-height: 54px; padding: 0 var(--e3); display: grid; place-items: center; font-weight: 600; color: var(--texto-2); }
  .pestanas input:checked + span { color: var(--marca-texto); font-weight: 800; font-style: italic; font-size: 1.125rem; } .pestanas input:checked + span::after { content: ''; position: absolute; inset: auto 8px 4px; height: 5px; background: var(--marca); transform: skewX(-30deg); }
  .pestanas input:focus-visible + span { outline-offset: -4px; }
  @media (min-width: 640px) { .pestanas { margin-inline: 0; margin-bottom: var(--e3); padding: 0; } }
  @media (min-width: 1024px) { .pestanas { margin-top: calc(var(--e6) * -1 + 8px); margin-bottom: var(--e4); } }
</style>
