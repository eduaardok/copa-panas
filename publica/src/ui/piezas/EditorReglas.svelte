<script lang="ts">
  import type { Config } from '../../datos/esquema';
  import type { Criterio } from '../../motor';
  import { usaCuadro, usaGrupos } from '../../datos/torneo';
  import Icono from './Icono.svelte';
  import Opciones from './Opciones.svelte';
  let { config, cambiar }: { config: Config; cambiar: (c: Config) => void } = $props();

  const CRUCE = [{ valor: 'unico', texto: 'Un partido' }, { valor: 'ida_vuelta', texto: 'Ida y vuelta' }] as const;
  const CRITERIOS: Record<Criterio, string> = { directo: 'Resultado entre ellos', dg: 'Diferencia de gol', gf: 'Goles a favor', victorias: 'Más victorias' };
  const PUNTOS = [['victoria', 'Ganar'], ['empate', 'Empatar'], ['derrota', 'Perder']] as const;
  const poner = (c: Partial<Config>) => cambiar({ ...config, ...c });
  const libres = $derived((Object.keys(CRITERIOS) as Criterio[]).filter(c => !config.desempates.includes(c)));

  function subir(i: number) {
    const d = [...config.desempates];
    d.splice(i - 1, 0, ...d.splice(i, 1));
    poner({ desempates: d });
  }
  function puntos(k: 'victoria' | 'empate' | 'derrota', e: Event & { currentTarget: HTMLInputElement }) {
    const v = Math.max(0, Math.min(10, Math.round(Number(e.currentTarget.value) || 0)));
    e.currentTarget.value = String(v);
    poner({ puntos: { ...config.puntos, [k]: v } });
  }
</script>
<div class="pila">
  <Opciones titulo="Cómo se juega" valor={config.formato} cambiar={formato => poner({ formato })}
    opciones={[{ valor: 'grupos_eliminacion', texto: 'Grupos y eliminación' }, { valor: 'liga', texto: 'Liga' }, { valor: 'eliminacion', texto: 'Solo eliminación' }]} />
  {#if usaGrupos(config)}
    <Opciones titulo={config.formato === 'liga' ? 'Partidos de la liga' : 'Partidos de grupos'} valor={config.grupos} opciones={[...CRUCE]} cambiar={grupos => poner({ grupos })} />
  {/if}
  {#if usaCuadro(config)}
    <Opciones titulo="Partidos de eliminación" valor={config.eliminacion} opciones={[...CRUCE]} cambiar={eliminacion => poner({ eliminacion })} />
    <Opciones titulo="Final" valor={config.final} opciones={[{ valor: 'heredar', texto: 'Igual que la eliminación' }, ...CRUCE]} cambiar={final => poner({ final })} />
    <label class="interruptor"><input type="checkbox" checked={config.penales} onchange={e => poner({ penales: e.currentTarget.checked })} />Los empates se definen por penales</label>
  {/if}
  {#if usaGrupos(config)}
    <details>
      <summary>Puntos y desempates</summary>
      <div class="pila" style="margin-top:12px">
        <div class="tres">
          {#each PUNTOS as [k, texto] (k)}
            <label class="campo"><span>{texto}</span><input class="entrada" type="number" inputmode="numeric" min="0" max="10" value={config.puntos[k]} onchange={e => puntos(k, e)} /></label>
          {/each}
        </div>
        <div>
          <p class="suave chico" style="margin-bottom:8px">Si empatan en puntos, se compara en este orden:</p>
          <ol class="pila-s">
            {#each config.desempates as c, i (c)}
              <li class="fila criterio">
                <span class="marcador">{i + 1}</span><span class="crece">{CRITERIOS[c]}</span>
                <button class="boton icono simple" type="button" disabled={i === 0} aria-label="Subir {CRITERIOS[c]}" onclick={() => subir(i)}><Icono nombre="arriba" /></button>
                <button class="boton icono simple" type="button" aria-label="Quitar {CRITERIOS[c]}" onclick={() => poner({ desempates: config.desempates.filter(x => x !== c) })}><Icono nombre="cerrar" /></button>
              </li>
            {/each}
          </ol>
          {#if libres.length}
            <div class="fichas" style="margin-top:8px">
              {#each libres as c (c)}<button class="ficha" type="button" onclick={() => poner({ desempates: [...config.desempates, c] })}><Icono nombre="mas" tam={16} />{CRITERIOS[c]}</button>{/each}
            </div>
          {/if}
        </div>
      </div>
    </details>
  {/if}
</div>
<style>
  .tres { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .criterio { padding-left: 14px; border: 1px solid var(--borde); border-radius: 12px; }
  summary { min-height: 48px; display: flex; align-items: center; font-weight: 600; cursor: pointer; color: var(--primario-texto); }
  summary::before { content: '+'; margin-right: 8px; font-size: 20px; } details[open] summary::before { content: '–'; }
  summary::-webkit-details-marker { display: none; }
</style>
