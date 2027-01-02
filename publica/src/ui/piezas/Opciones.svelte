<script lang="ts" generics="T extends string">
  let { titulo, valor, opciones, cambiar }: { titulo: string; valor: T; opciones: { valor: T; texto: string }[]; cambiar: (v: T) => void } = $props();
  const nombre = $props.id();
</script>
<fieldset>
  <legend>{titulo}</legend>
  <div class="opciones elegir">
    {#each opciones as o (o.valor)}
      <label><input type="radio" name={nombre} checked={o.valor === valor} onchange={() => cambiar(o.valor)} /><span>{o.texto}</span></label>
    {/each}
  </div>
</fieldset>
