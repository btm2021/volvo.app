// Original symbols on a 32-unit canvas. Each entry defines the two stops and glyph.
const icons={
  games:['b480ff','5820da','M10 8h12q5 0 6 8l1 6q0 6-5 3l-5-5h-6l-5 5q-5 3-5-3l1-6q1-8 6-8Z M8 15h6m-3-3v6m9-2h.2m3-3h.2'],
  movies:['5856ec','12123a','M4 9h24v16H4z M4 9l-1-4 24-3 1 4M10 5l3 3m5-4 3 3','M13 12l8 5-8 5Z'],
  news:['ff7568','dd123c','M6 5h17v20q0 2 2 2H8q-2 0-2-2ZM23 11h4v14q0 2-2 2M10 10h9m-9 5h9m-9 5h4m4 0h1'],
  audio:['ff819f','e50443','','M12 8l15-3v17c0 6-10 7-10 2q0-4 7-4v-9l-9 2v11c0 6-10 7-10 2q0-4 7-4Z'],
  listen:['dc8cff','8a1ad3','M10 25a12 12 0 1 1 12 0M11 19a7 7 0 1 1 10 0','M13 14a3 3 0 1 0 6 0 3 3 0 1 0-6 0M13 21q3-4 6 0l-1 8h-4Z'],
  explore:['60ddff','0755e5','M28 16a12 12 0 1 1-24 0 12 12 0 1 1 24 0M4 16h24M16 4q-11 12 0 24 11-12 0-24'],
  trip:['52e89e','008673','M5 17l4-9h14l4 9v7H5ZM5 17h22M9 24v3m14-3v3M9 20h2m10 0h2'],
  clocks:['505565','06080e','M28 16a12 12 0 1 1-24 0 12 12 0 1 1 24 0M16 8v8l6 4'],
  notes:['ffd955','ff9500','M9 13h14M9 18h14M9 23h9','M5 5h22v4H5Z'],
  calc:['717988','22232c','M5 9h8M9 5v8m10-4h8M6 20l6 6m0-6-6 6m13-5h8m-8 5h8'],
  pairs:['ff8a88','d42977','M12 9h14v18H12ZM8 22H5V4h14','M19 13l4 5-4 5-4-5Z'],
  xo:['50d6ff','1555e5','M4 10l10 12M14 10 4 22M29 16a6 6 0 1 1-12 0 6 6 0 1 1 12 0'],
  lights:['ffd74d','ff7500','M12 22c0-5-5-5-5-11a9 9 0 0 1 18 0c0 6-5 6-5 11Zm1 5h6'],
  order:['6fe7be','008881','M5 5h8v8H5ZM19 5h8v8h-8ZM5 19h8v8H5Zm13 4 3 3 7-8'],
  react:['ffb961','f03922','','M18 2 5 19h9l-1 11 14-18h-10Z'],
  math:['94aaff','4738db','M6 9h10m-5-5v10m5 9h10M5 27 27 5'],
  dice:['ff799e','bd1249','M5 5h22v22H5ZM10 10h.5M16 16h.5M22 22h.5M10 22h.5M22 10h.5'],
  sequence:['71e9ff','0086d5','M16 3 29 16 16 29 3 16Z','M16 10l6 6-6 6-6-6Z'],
  merge:['ffa362','ed5134','M5 26V16h22v10M16 16V5m-5 5 5-5 5 5'],
  tasks:['5bdd86','029855','M4 8l2 2 4-5m4 3h13M4 17l2 2 4-5m4 3h13M4 26l2 2 4-5m4 3h13'],
  split:['48cfbc','036268','M7 25 25 7M12 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0M26 23a3 3 0 1 1-6 0 3 3 0 1 1 6 0'],
  fuel:['ff997d','df3720','M6 27V5h13v22m-15 0h17M6 14h13m0 3q4 0 4 4t4 0V11l-4-5'],
  convert:['89a6ff','3f47ce','M5 10h22l-6-6M27 22H5l6 6'],
  random:['d586ff','8212bf','M4 9h5c6 0 8 14 14 14h5l-4-4m0 8 4-4M4 23h5c6 0 8-14 14-14h5l-4-4m0 8 4-4'],
  timer:['ffbd64','f76312','M7 4h18M7 28h18M9 4c0 14 14 10 14 24M23 4c0 14-14 10-14 24'],
  watch:['4a5567','070816','M27 18a11 11 0 1 1-22 0 11 11 0 1 1 22 0M13 3h6m-3 0v4m0 11 5-5m4-4 2-2'],
  beat:['ff9e6b','8b2fc9','M4 13v6M10 7v18M16 3v26M22 9v14M28 13v6'],
  defense:['ffc466','b5532a','M5 29V10h4V5h3v5h3V5h3v5h3V5h3v5h3v19zM13 29v-7a3 3 0 0 1 6 0v7'],
  race:['ff7a8a','7a1f66','M9 29 13 4M23 29 19 4M16 6v4m0 5v4m0 5v4'],
  city:['7db7ff','2b2f8f','M4 29V15h7v14M11 29V5h10v24M21 29V11h7v18M3 29h26M15 10h2m-2 6h2m-2 6h2'],
  aquarium:['46d6e8','0b4f8a','M5 16q8-10 18 0-10 10-18 0M23 16l6-6v12zM26 6a1.5 1.5 0 1 1-.1 0','M11 14a1.8 1.8 0 1 0 .1 0'],
  koi:['ffb36b','0f6a72','M5 16q7-9 17-4l6-6q-2 8 0 10-3 2 0 10l-6-6q-10 5-17-4','M10 14a1.8 1.8 0 1 0 .1 0M15 11q5 5 1 10z'],
  snake:['8ef06a','0d7a5f','M5 26h9a4 4 0 0 0 0-8h-3a4 4 0 0 1 0-8h9','M25 7a3 3 0 1 0 .1 0'],
  blocks:['ffd66b','d9632b','M5 19h7v9H5zM12 19h8v9h-8zM20 19h7v9h-7zM12 11h8v8h-8zM20 3h7v8h-7z'],
  pinball:['c99bff','4a1f9e','M5 20l9 7M27 20l-9 7M11 8a3 3 0 1 1-.1 0M22 11a3 3 0 1 1-.1 0','M17 17a2.5 2.5 0 1 0 .1 0'],
  bricks:['4fe0c4','1668a8','M3 5h7v5H3zM13 5h7v5h-7zM23 5h6v5h-6zM3 13h12v5H3zM18 13h11v5H18zM9 28h14','M19 22a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 1 1 5.2 0'],
  focus:['9d91ff','4136bf','','M17 4A12 12 0 1 0 28 21Q12 22 17 4Z'],
  world:['57cbfd','1652b9','M28 16a12 12 0 1 1-24 0 12 12 0 1 1 24 0M5 12h22M5 20h22M16 4q-10 12 0 24 10-12 0-24']
};
function appIcon(id){
  if(id==='symphony'||id==='prism')return `<img class="glyph" style="border-radius:23%" src="art/${id}.webp" alt="">`;
  const [top,bottom,line,fill='']=icons[id];
  return `<svg class="glyph" aria-hidden="true" viewBox="0 0 100 100">
    <defs><linearGradient id="tone-${id}" x2="0" y2="1"><stop stop-color="#${top}"/><stop offset="1" stop-color="#${bottom}"/></linearGradient></defs>
    <path fill="url(#tone-${id})" d="M50 0C73 0 84 0 92 8C100 16 100 27 100 50S100 84 92 92C84 100 73 100 50 100S16 100 8 92C0 84 0 73 0 50S0 16 8 8C16 0 27 0 50 0Z"/>
    <g transform="translate(18 18) scale(2)" fill="white"><path d="${line}" fill="none" stroke="white" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round"/><path d="${fill}"/></g>
  </svg>`;
}
