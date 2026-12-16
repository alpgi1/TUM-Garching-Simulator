// Render the illustrated cover before loading the 3D world.
import { readOutfit } from '../autumn/outfits.js';
import { artwork, paperNoise } from './cover.js';

const root = document.querySelector('#loading .print');
root.innerHTML = artwork(readOutfit());
const grain = paperNoise();
root.parentElement.style.setProperty('--grain', 'url(' + grain.toDataURL() + ')');
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  root.parentElement.onpointermove = e => {
    if (e.pointerType !== 'mouse') return;
    root.style.setProperty('--px', (e.clientX / innerWidth - 0.5) * 18 + 'px');
    root.style.setProperty('--py', (e.clientY / innerHeight - 0.5) * 11 + 'px');
  };
}
