import '@fontsource/bebas-neue/latin-400.css';
import '@fontsource/bebas-neue/latin-ext-400.css';
import '@fontsource-variable/inter/wght.css';
import './ui/estilos.css';
import { mount } from 'svelte';
import App from './ui/App.svelte';

// Safari 15.0 a 15.3 no trae Array.prototype.at
if (!Array.prototype.at) {
  Object.defineProperty(Array.prototype, 'at', { configurable: true, writable: true, value(this: unknown[], i: number) { return this[i < 0 ? this.length + i : i]; } });
}

mount(App, { target: document.getElementById('app')! });
