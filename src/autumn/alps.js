// Layers of ink for the changing room backdrop. The drawing stays sharp
// when the canvas is cropped for a closer look at hats and glasses.
import { el } from '../ui/panel.js';

export function alpinePrint() {
  const art = el('div.alpine-print', { 'aria-hidden': 'true' });
  art.innerHTML = `<svg viewBox="0 0 480 650" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
 <defs>
 <linearGradient id="skyline" x2="0" y2="1"><stop stop-color="#83bdc2"/><stop offset=".46" stop-color="#f8d9a5"/></linearGradient>
 <path id="pine" d="M0 0l-10 34 5-2-12 25 6-1-12 25 8-2-10 20 24-4v14h3V95l25 5-14-24 10 5-13-24 8 3L6 32l5 4Z"/>
 <path id="swift" d="M0 0Q8-1 14 5Q17-3 32-6Q19-1 15 10Q11 3 0 0"/>
 <pattern id="cross" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 5L5 0" stroke="#fff9cd" opacity=".24"/></pattern>
 </defs>
 <path fill="url(#skyline)" d="M0 0h480v650H0z"/>
 <circle cx="242" cy="248" r="152" fill="#ffefbb"/>
 <path fill="#f3edc6" d="M0 182l117 10-53 3 100 8H0zM480 96l-123 10 46 3-76 6h153z"/>
 <g fill="#1e4652"><use href="#swift" x="85" y="156"/><use href="#swift" transform="translate(61 184) scale(.63)"/><use href="#swift" transform="translate(116 169) scale(.54)"/></g>
 <path fill="#638595" d="M0 302l42-51 26 11 67-62 37 40 112 56 48-38 25-2 46-64 8 11 16-8 53 73v187H0Z"/>
 <path fill="#f8eccd" d="M0 302l42-51 26 11 67-62 37 40 30 16-69-27 21 51-35-20-64 24-13-22ZM309 305l48-49 46-64 8 11 16-8 53 73-47-40-7 11-27-16-18 37-3-13-8 20-29 1Z"/>
 <path fill="#386570" d="M0 287l97 34 52 47 176-71 40 13 115-62v200H0z"/>
 <path fill="url(#cross)" d="M0 287l97 34 52 47 176-71 40 13 115-62v200H0z"/>
 <path fill="#28515a" d="M0 310l32 11 98 99 350-116v200H0Z"/>
 <g fill="#143946"><use href="#pine" x="381" y="344"/><use href="#pine" transform="translate(448 228) scale(2.1)"/><use href="#pine" transform="translate(405 307) scale(1.47)"/><use href="#pine" transform="translate(18 208) scale(2.6)"/><use href="#pine" transform="translate(70 290) scale(1.8)"/><use href="#pine" x="104" y="361"/></g>
 <path fill="#c8653f" d="M0 394L122 433l110 8 248-51v260H0Z"/>
 <path fill="#ec9855" d="M0 443l172 17 308-38v228H0Z"/>
 <path fill="#efb067" d="M0 485l259-25 221-2v192H0Z"/>
 <path fill="#ee9650" d="M0 535l290-29-177 29 24 2L0 550zm480 28-139 10 139-22zM0 605l480-18v63H0z"/>
 <path fill="#f8cd76" d="M0 470l170 4-170 2zm480-4-102 5 102 1zM23 571l85-5-42 5z"/>
 </svg>`;
  return art;
}
