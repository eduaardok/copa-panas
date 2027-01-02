import '@fontsource-variable/saira/wght.css';
import '@fontsource-variable/saira/wdth-italic.css';
import './ui/estilos.css';
import { mount } from 'svelte';
import App from './ui/App.svelte';

// Safari 15.0 a 15.3 no trae Array.prototype.at
if (!Array.prototype.at) {
  Object.defineProperty(Array.prototype, 'at', { configurable: true, writable: true, value(this: unknown[], i: number) { return this[i < 0 ? this.length + i : i]; } });
}

mount(App, { target: document.getElementById('app')! });
