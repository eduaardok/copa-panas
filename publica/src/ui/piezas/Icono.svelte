<script lang="ts" module>
  // Trazos propios sobre una cuadrícula de 24
  const TRAZOS = {
    copa: 'M7 4h10v5a5 5 0 0 1-10 0V4ZM7 6H4c0 3 1 5 4 5M17 6h3c0 3-1 5-4 5M12 14v4M8 20h8M10 18h4',
    lista: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
    plantilla: 'M4 5h16v14H4zM4 10h16M10 10v9',
    ajustes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
    mas: 'M12 5v14M5 12h14', menos: 'M5 12h14', cerrar: 'M6 6l12 12M18 6L6 18',
    atras: 'M14 6l-6 6 6 6', adelante: 'M10 6l6 6-6 6', arriba: 'M6 14l6-6 6 6', abajo: 'M6 10l6 6 6-6',
    sorteo: 'M4 7h3l10 10h3M4 17h3l3-3M14 10l3-3h3M18 5l2 2-2 2M18 15l2 2-2 2',
    compartir: 'M12 15V4M8 8l4-4 4 4M5 13v6h14v-6',
    tabla: 'M4 6h16M4 12h16M4 18h16M9 6v12',
    llave: 'M4 5h5v6h6M4 17h5v-6M15 11h5', editar: 'M5 19h3L18 9l-3-3L5 16v3ZM13 8l3 3',
    basura: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', archivo: 'M4 5h16v4H4zM6 9v10h12V9M10 13h4',
    bien: 'M5 12l5 5 9-10', puntos: 'M5 12h.01M12 12h.01M19 12h.01',
    cancha: 'M4 5h16v14H4zM12 5v14M4 10h3v4H4M20 10h-3v4h3', entrar: 'M12 4v11M8 11l4 4 4-4M5 13v6h14v-6'
  };
  export type NombreIcono = keyof typeof TRAZOS;
</script>
<script lang="ts">
  let { nombre, tam = 22, trazo = 2 }: { nombre: NombreIcono; tam?: number; trazo?: number } = $props();
</script>
<svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width={nombre === 'puntos' ? 3.6 : trazo} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d={TRAZOS[nombre]} /></svg>
