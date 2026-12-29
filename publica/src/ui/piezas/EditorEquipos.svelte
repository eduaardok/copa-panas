<script lang="ts">
  import { LIMITES } from '../../datos/esquema';
  let { equipos, cambiar }: { equipos: string[]; cambiar: (e: string[]) => void } = $props();
  // El texto se lee al salir del campo para no reordenar mientras se escribe
  function leer(texto: string) {
    const limpios = texto.split(/[\n,;]/).map(x => x.trim().slice(0, LIMITES.equipo)).filter(Boolean);
    cambiar([...new Set(limpios)].slice(0, LIMITES.equipos));
  }
</script>
<label class="campo">
  <span>Equipos para el sorteo, uno por línea ({equipos.length})</span>
  <textarea class="entrada" value={equipos.join('\n')} onchange={e => leer(e.currentTarget.value)}></textarea>
</label>
