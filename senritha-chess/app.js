/* Senritha's Chess: lobby, My Kingdom, board UI, clocks, undo, move list and the bot worker. Thai interface.
   Two boards (Classic 8x8, Totally War 16x16), three ways to play (vs bot, 2 players, bot vs bot),
   and an optional army line-up with hired units and piece skins bought with gold earned from games. */
(()=>{
'use strict';
const C=window.Chess;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];

/* ---------- Pieces: original flat silhouettes, viewBox 45x45 ---------- */
const PED='<path d="M16.2 31.5c2.3-2.6 3.3-4.8 3.5-7.5h5.6c.2 2.7 1.2 4.9 3.5 7.5z"/><path d="M11.5 37c.3-2.6 1.5-4.3 3.5-5.5h15c2 1.2 3.2 2.9 3.5 5.5z"/>',COL='<rect x="15" y="21.2" width="15" height="3.4" rx="1.7"/>';
const SHAPES={
  p:{body:'<path d="M22.5 8.5a5 5 0 0 0-3.4 8.7 7 7 0 0 0-3.1 6.3h3.6c0 3.3-2.2 6-6.1 9H31c-3.9-3-6.1-5.7-6.1-9h3.6a7 7 0 0 0-3.1-6.3 5 5 0 0 0-3.4-8.7z"/><path d="M12.5 32.5h20a1.5 1.5 0 0 1 1.5 1.5v3h-23v-3a1.5 1.5 0 0 1 1.5-1.5z"/>',line:''},
  r:{body:'<path d="M11 37v-3.5l3-1.5 1.5-2.5v-12L13 15V9h4v2.5h3V9h5v2.5h3V9h4v6l-2.5 2.5v12L31 32l3 1.5V37z"/>',line:'<path d="M15.5 17.5h14M15.5 29.5h14M13 15h19"/>'},
  n:{body:'<path d="M14.5 37h19v-3c0-8.5-1.6-15.5-6.5-20.5l.8-4.5-3.3 2.2-2.2-3-1.5 3.5c-4.7 1.6-7.6 6-9.3 10.3l-1.4 3.6c-.6 1.6.6 3.2 2.3 3.1l2.6-.2c1.9-.4 3.6-1.6 5.1-3.2l1.4-.6c-1 3.5-4 6.5-6 9.5z"/>',line:'<circle cx="19.2" cy="17.6" r="1.4" class="eye"/><path d="M25.5 14.5c2.6 3.2 4 8 4 14"/>'},
  b:{body:'<circle cx="22.5" cy="8.2" r="2.6"/><path d="M22.5 11.2c-5.6 4-8.2 9.4-5.8 15.3h11.6c2.4-5.9-.2-11.3-5.8-15.3z"/><path d="M15.8 26.5h13.4l.9 3H14.9z"/><path d="M12 37c.6-2.6 2.4-4.4 5-5h11c2.6.6 4.4 2.4 5 5z"/>',line:'<path d="M25.4 15.2l-4.6 5.4M17.5 29.5h10"/>'},
  q:{body:'<circle cx="9.5" cy="14" r="2.2"/><circle cx="16.3" cy="10.4" r="2.2"/><circle cx="22.5" cy="9" r="2.2"/><circle cx="28.7" cy="10.4" r="2.2"/><circle cx="35.5" cy="14" r="2.2"/><path d="M12.5 31.5 9.8 16.2l5.7 8.3.8-11.6 4.1 10.8 2.1-11.8 2.1 11.8 4.1-10.8.8 11.6 5.7-8.3-2.7 15.3z"/><path d="M11.5 37c0-2.5 1-4.5 1-5.5h20c0 1 1 3 1 5.5z"/>',line:'<path d="M13 34h19"/>'},
  k:{body:'<path d="M21 4.5h3v3h3v3h-3v3.2h-3v-3.2h-3v-3h3z"/><path d="M22.5 15c-6.5 0-11.5 3-11.5 8 0 4 3 6 3.5 8.5h16c.5-2.5 3.5-4.5 3.5-8.5 0-5-5-8-11.5-8z"/><path d="M12.5 37c0-2.6.8-4.2 2-5.5h16c1.2 1.3 2 2.9 2 5.5z"/>',line:'<path d="M22.5 17.5v11M14.5 31.5h16"/>'},
  /* hired units: every model is a turned chess piece (base, stem, collar) with the idea in the head only, never a person; earlier ones are in OG */
  a:{body:PED+'<path d="M21.2 6h2.6v15.5h-2.6z"/><path d="M7.2 16.5C8.5 9 14.5 5.8 22.5 5.8s14 3.2 15.3 10.7l-2.2.7C33.7 11.8 29.3 9.5 22.5 9.5S11.3 11.8 9.4 17.2z"/><path d="M22.5 1.6l3.7 5.6h-7.4z"/>'+COL,line:'<path d="M8.5 16.8L22.5 20.3 36.5 16.8M15.2 31.5h14.6"/>'},
  c:{body:PED+'<path d="M10.5 5.5c-1.5 9 3.5 16 12 16s13.5-7 12-16c-2 6-6.3 9.3-12 9.3s-10-3.3-12-9.3z"/><circle cx="22.5" cy="7.8" r="4.7"/>'+COL,line:'<path d="M20.8 9.6c-.6-2.2.5-3.6 2.3-4M15.2 31.5h14.6M14 14.5c2 2.8 4.9 4.3 8.5 4.3"/>'},
  z:{body:PED+'<path d="M11.5 10.5c.2 5.8 3 9.6 7.5 10.7h7c4.5-1.1 7.3-4.9 7.5-10.7-2.2 3-4.6 4.6-7.5 4.9h-7c-2.9-.3-5.3-1.9-7.5-4.9z"/><path d="M22.5 1.5l5 11.3-2.7 8.4h-4.6l-2.7-8.4z"/>'+COL,line:'<path d="M22.5 6.5v11.5M15.2 31.5h14.6"/>'},
  s:{body:PED+'<path fill-rule="evenodd" d="M22.5 1.8a10 10 0 1 1 0 20 10 10 0 0 1 0-20zM22.5 5.3a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13z"/><path d="M22.5 7.3l2.7 4.5-2.7 4.5-2.7-4.5z"/>'+COL,line:'<path d="M15.2 31.5h14.6"/>'},
  w:{body:PED+'<path d="M10.5 2.8l4 .9 14.2 14.8-3 2.9L11.5 6.6z"/><path d="M34.5 2.8l-4 .9-14.2 14.8 3 2.9L33.5 6.6z"/><path d="M12.3 15.8l2-1.9 6 6.2-2 1.9zM32.7 15.8l-2-1.9-6 6.2 2 1.9z"/>'+COL,line:'<path d="M15.2 31.5h14.6"/>'},
  y:{body:PED+'<path d="M20.8 8.5c-3.3-.6-6-2.3-8.3-5.5-3.6 5.5-3.6 11.5 0 17 2.3-3.2 5-4.9 8.3-5.5zM24.2 8.5c3.3-.6 6-2.3 8.3-5.5 3.6 5.5 3.6 11.5 0 17-2.3-3.2-5-4.9-8.3-5.5z"/><path d="M20.7 21.5V5l1.8-3.2L24.3 5v16.5z"/>'+COL,line:'<path d="M13.3 6.8c-1.3 3.2-1.3 6.2 0 9.4M31.7 6.8c1.3 3.2 1.3 6.2 0 9.4M15.2 31.5h14.6"/>'},
  l:{body:PED+'<path d="M12.8 4.8c3.9 0 7.2-.9 9.7-3 2.5 2.1 5.8 3 9.7 3v6.4c0 5-3.5 8.6-9.7 11.3-6.2-2.7-9.7-6.3-9.7-11.3z"/>'+COL,line:'<path d="M22.5 5.8v11.8M17 10h11M15.2 31.5h14.6"/>'},
  i:{body:PED+'<path d="M26.5 1.8L25.0 9.3L32.3 15.6L24.8 14.1L18.5 21.4L20.0 13.9L12.7 7.6L20.2 9.1z"/>'+COL,line:'<circle cx="22.5" cy="11.6" r="1.5"/><path d="M15.2 31.5h14.6"/>'},
  t:{body:'<path d="M16.2 31.5c2.3-2.6 3.3-4.8 3.5-7.5h5.6c.2 2.7 1.2 4.9 3.5 7.5z"/><path d="M11.5 37c.3-2.6 1.5-4.3 3.5-5.5h15c2 1.2 3.2 2.9 3.5 5.5z"/><path d="M21.8 23.6A10.6 10.6 0 0 1 16.9 3.3L17.2 7.1L18.8 11.0L14.6 12.5L18.5 14.2L16.6 18.2L20.5 16.7L21.9 20.9z"/><path d="M23.2 23.6A10.6 10.6 0 0 0 28.1 3.3L27.8 7.1L26.2 11.0L30.4 12.5L26.5 14.2L28.4 18.2L24.5 16.7L23.1 20.9z"/><rect x="15" y="21.2" width="15" height="3.4" rx="1.7"/>',line:'<path d="M15.2 31.5h14.6M17.3 20.5A9.1 9.1 0 0 1 14.8 8.2M27.7 20.5A9.1 9.1 0 0 0 30.2 8.2"/>'},
  m:{body:'<path d="M14.5 31.5c2.6-3 3.8-6 3.8-9.5h8.4c0 3.5 1.2 6.5 3.8 9.5z"/><path d="M11.5 37c.3-2.6 1.5-4.3 3.5-5.5h15c2 1.2 3.2 2.9 3.5 5.5z"/><path d="M22.5 4c-1.3 3.4-6.8 6-6.8 11 0 3.9 3 6.3 6.8 6.3s6.8-2.4 6.8-6.3c0-5-5.5-7.6-6.8-11z"/><path d="M14.5 20.3h16c1.2 0 1.9.8 1.9 1.8v3.2c0 2.2-2.9 2.2-2.9 0 0-1.6-2-1.6-2 0v2.5c0 2.4-3 2.4-3 0v-2c0-1.6-2.2-1.6-2.2 0v.6c0 2.2-2.9 2.2-2.9 0v-1c0-1.6-2-1.6-2 0 0 2.2-4.8 2-4.8-.8v-2.5c0-1 .7-1.8 1.9-1.8z"/>',line:'<path d="M18.7 15c.1-1.9 1-3.3 2.3-4.6M15 31.5h15M16.5 20.8h12"/>'},
  j:{body:'<path d="M17.5 33.2c1.7-1.7 2.5-3.2 2.6-5.2h4.8c.1 2 .9 3.5 2.6 5.2z"/><path d="M14 37.5c.2-2.2 1.2-3.5 2.7-4.3h11.6c1.5.8 2.5 2.1 2.7 4.3z"/><path d="M22.5 13.5c-1 2.5-5 4.5-5 8.3 0 2.8 2.2 4.5 5 4.5s5-1.7 5-4.5c0-3.8-4-5.8-5-8.3z"/><path d="M17 25.5h11c.9 0 1.4.6 1.4 1.3v1.7c0 1.6-2.2 1.6-2.2 0 0-1.1-1.5-1.1-1.5 0v1.3c0 1.7-2.2 1.7-2.2 0v-1c0-1.1-1.6-1.1-1.6 0 0 1.6-2.1 1.6-2.1 0 0-1.1-1.5-1.1-1.5 0 0 1.5-2.7 1.4-2.7-.4v-1.6c0-.7.5-1.3 1.4-1.3z"/>',line:'<path d="M19.7 21.7c.1-1.4.7-2.4 1.6-3.3M18.8 26.4h7.4"/>'},
  g:{body:PED+'<path d="M11.5 2.5h6.8v8.8a4.2 4.2 0 0 0 8.4 0V2.5h6.8v8.8a11 11 0 0 1-22 0z"/>'+COL,line:'<path d="M11.5 7.3h6.8M26.7 7.3h6.8M15.2 31.5h14.6"/>'},
  d:{body:PED+'<path d="M21.3 6.6c-.3-3.9 1.9-6 6.3-5.5l-.3 2.3c-2.6-.2-3.7.9-3.6 3.2z"/><path d="M15.5 6h14c2.6 5 2.6 11 0 16h-14c-2.6-5-2.6-11 0-16z"/>'+COL,line:'<path d="M14 10.2h17M14 17.8h17M15.2 31.5h14.6"/>'},
  e:{body:PED+'<ellipse cx="22.5" cy="12" rx="8.3" ry="10"/><circle cx="22.5" cy="2.2" r="1.6"/>'+COL,line:'<ellipse cx="22.5" cy="12" rx="5.6" ry="7.2"/><path d="M20.2 13.5l4-5M21.8 16l2.8-3.5M15.2 31.5h14.6"/>'},
  f:{body:PED+'<path d="M14 3.6h21.8v5.6c-3.6.2-5.9 1.3-6.6 3.3-.3 2.3.9 3.9 3.2 4.7v3.9H14.2v-3.9c2.3-.8 3.5-2.4 3.2-4.7-.5-1.7-1.7-2.5-4.2-2.7C8.7 9.4 5 7.7 3.2 4.4z"/>'+COL,line:'<path d="M14.5 4.4v5M16.8 17.6h13M15.2 31.5h14.6"/>'},
  o:{body:PED+'<g transform="translate(22.5 11.3) rotate(-18)"><path d="M-15.5 0a15.5 5 0 0 1 31 0H11a11 2.8 0 0 0-22 0z"/></g><circle cx="22.5" cy="11.3" r="8"/><g transform="translate(22.5 11.3) rotate(-18)"><path d="M-15.5 0a15.5 5 0 0 0 31 0H11a11 2.8 0 0 1-22 0z"/></g>'+COL,line:'<g transform="translate(22.5 11.3) rotate(-18)"><path d="M-10.8.5a11 2.8 0 0 0 21.6 0"/></g><path d="M15.2 31.5h14.6"/>'},
  h:{body:PED+'<g transform="translate(21.8 12.4) rotate(-36) scale(.9)"><circle cx="-12.6" cy="0" r="2.2"/><path d="M-6-6.2C-13-6.2-13 6.2-6 6.2L5.5 4.7 8.6 8H12.6V-8H8.6L5.5-4.7z"/></g>'+COL,line:'<g transform="translate(21.8 12.4) rotate(-36) scale(.9)"><path d="M-5.2-6v12M1.6-5v10M9.4-7v14"/><circle cx="-1.8" cy="0" r="1.7"/></g><path d="M15.2 31.5h14.6"/>'},
  x:{body:PED+'<g class="whl"><g transform="translate(22.5 13)"><path transform="rotate(-118)" d="M-3.6-6.4C-4.2-9-2.8-10.6 1-12.8C.4-11 1-10 2.2-9.4C3.8-8.6 3.9-7.4 3.4-6z"/><path transform="rotate(-66)" d="M-3.6-6.4C-4.2-9-2.8-10.6 1-12.8C.4-11 1-10 2.2-9.4C3.8-8.6 3.9-7.4 3.4-6z"/><path transform="rotate(-14)" d="M-3.6-6.4C-4.2-9-2.8-10.6 1-12.8C.4-11 1-10 2.2-9.4C3.8-8.6 3.9-7.4 3.4-6z"/><path transform="rotate(38)" d="M-3.6-6.4C-4.2-9-2.8-10.6 1-12.8C.4-11 1-10 2.2-9.4C3.8-8.6 3.9-7.4 3.4-6z"/><path transform="rotate(90)" d="M-3.6-6.4C-4.2-9-2.8-10.6 1-12.8C.4-11 1-10 2.2-9.4C3.8-8.6 3.9-7.4 3.4-6z"/></g><path fill-rule="evenodd" d="M22.5 5.1a7.9 7.9 0 1 1 0 15.8a7.9 7.9 0 1 1 0-15.8zM22.5 8.1a4.9 4.9 0 1 0 0 9.8a4.9 4.9 0 1 0 0-9.8z"/><circle cx="22.5" cy="13" r="2.2"/></g>'+COL,line:'<g class="whl" stroke-width=".95"><path d="M24.4 13.0L27.4 13.0M23.4 14.6L24.9 17.2M21.6 14.6L20.1 17.2M20.6 13.0L17.6 13.0M21.6 11.4L20.0 8.8M23.4 11.4L24.9 8.8"/><circle cx="22.5" cy="13" r="6.4"/></g><path d="M15.2 31.5h14.6"/>'},
  ç:{body:PED+'<path fill-rule="evenodd" d="M19.2 12.4h6.6a5.2 5.2 0 0 1 0 10.4h-6.6a5.2 5.2 0 0 1 0 -10.4zM19.2 15.4a2.2 2.2 0 0 0 0 4.4h6.6a2.2 2.2 0 0 0 0 -4.4z"/><path fill-rule="evenodd" d="M19.2 0.8h6.6a5.2 5.2 0 0 1 0 10.4h-6.6a5.2 5.2 0 0 1 0 -10.4zM19.2 3.8a2.2 2.2 0 0 0 0 4.4h6.6a2.2 2.2 0 0 0 0 -4.4z"/><rect x="20.1" y="6.3" width="4.8" height="11.2" rx="2.4"/>'+COL,line:'<rect x="20.1" y="6.3" width="4.8" height="11.2" rx="2.4" stroke-width="1.2"/><path d="M15.2 31.5h14.6"/>'},
  ø:{body:PED+COL+'<path d="M9.3 8.6v7.2a13.2 4.9 0 0 0 26.4 0v-7.2z"/><ellipse cx="22.5" cy="8.6" rx="13.2" ry="4.9"/>',line:'<path d="M10.8 12.5v5.0M14.4 14.1v5.0M19.3 15.0v5.0M25.7 15.0v5.0M30.6 14.1v5.0M34.2 12.5v5.0" stroke-width="1.1"/><ellipse cx="22.5" cy="8.6" rx="7.6" ry="2.5"/><path d="M15.2 31.5h14.6"/>'},
  æ:{body:PED+'<path d="M15.4 21.8l5-12.4h4.2l5 12.4h-4.4l-2.7-7-2.700 7z"/><g transform="translate(21.8 11) rotate(-24) scale(.92)"><path d="M-12-1.6L14-1.2V1.2L-12 1.8z"/><circle cx="-13" cy="1.2" r="5"/><path d="M10.2-4.6h9.4c0 3.6-1.9 5.8-4.7 5.8s-4.7-2.2-4.7-5.8z"/></g><circle cx="22.5" cy="10.6" r="2.7"/>'+COL,line:'<g transform="translate(21.8 11) rotate(-24) scale(.92)"><path d="M-6.5 .1L8 0M-15.6-.6c.5-1.2 1.4-1.9 2.6-2M9.6-4.6h10.6"/></g><path d="M15.2 31.5h14.6"/>'},
  ï:{body:PED+'<path d="M22.5 .6l1.5 8h-3z"/><path d="M21 7.5h3v14.5h-3z"/><rect x="18.3" y="8.6" width="8.4" height="2.3" rx="1.15"/><rect x="15.7" y="12.8" width="13.6" height="2.3" rx="1.15"/><rect x="12.8" y="17" width="19.4" height="2.3" rx="1.15"/><circle cx="22.5" cy="5.2" r="2.3"/>'+COL,line:'<path d="M15.2 31.5h14.6"/>'},
  ü:{body:PED+'<path d="M14.3 14.5v5c0 3.6 16.4 3.6 16.4 0v-5z"/><ellipse cx="22.5" cy="14.5" rx="8.2" ry="2.9"/><path d="M20.9 14.8V8h3.2v6.8z"/><path d="M22.9 7.3L9 2.8L8.2 5.3L22.1 9.9z"/><circle cx="8.6" cy="4" r="2.5"/><path d="M22.9 9.9L36.8 5.3L36 2.8L22.1 7.3z"/><circle cx="36.4" cy="4" r="2.5"/><path d="M22.1 9.9L36.3 14.2L37.1 11.6L22.9 7.3z"/><circle cx="36.7" cy="12.9" r="2.9"/><path d="M22.1 7.3L7.9 11.6L8.7 14.2L22.9 9.9z"/><circle cx="8.3" cy="12.9" r="2.9"/><circle cx="22.5" cy="8.2" r="3.3"/>'+COL,line:'<circle cx="22.5" cy="8.2" r="1.1"/><path d="M16 18.3c2 1.7 11 1.7 13 0M15.2 31.5h14.6"/>'},
  ë:{body:PED+'<path d="M15 14.6L12.6 7.9l4.3 2.9 1.5-4.5 2.5 4.2 1.6-3 1.6 3 2.5-4.2 1.500 4.5 4.3-2.900L30 14.600z"/><path d="M15.8 14.600h13.400l-2.900 6.700h-7.600z"/><path d="M22.5.6l1.200 4.300 2.700.9-2.700.9-1.200 4.500-1.200-4.500-2.700-.9 2.700-.9z"/>'+COL,line:'<path d="M15.200 31.500h14.600"/>'},
  ö:{body:PED+COL+'<path d="M9.3 12.6v5.4a13.2 4.6 0 0 0 26.4 0v-5.4z"/><ellipse cx="22.5" cy="12.6" rx="13.2" ry="4.6"/><path d="M9.3 5.6v5.4a13.2 4.4 0 0 0 26.4 0v-5.4z"/><ellipse cx="22.5" cy="5.6" rx="13.2" ry="4.4"/>',line:'<path d="M10.8 16.4v3.2M14.4 17.8v3.2M19.3 18.7v3.2M25.7 18.7v3.2M30.6 17.8v3.2M34.2 16.4v3.2M10.8 9.3v3.2M14.4 10.7v3.2M19.3 11.5v3.2M25.7 11.5v3.2M30.6 10.7v3.2M34.2 9.3v3.2" stroke-width="1.1"/><path d="M9.3 11a13.2 4.4 0 0 0 26.4 0"/><path d="M17 6.7l-1.3-3.2 3.5 1.5L22.5 2.6l3.3 2.4 3.5-1.5L28 6.7z" stroke-width="1.2" stroke-linejoin="round"/><path d="M15.2 31.5h14.6"/>'},
  þ:{body:'<path d="M19.2 9.6l2.300 1.500 1-2.700 2.200 2.700 2.600-1.300a5.600 5.600 0 0 1-1.300 8.300l3.600 1.500-1.100 3.200-3 .4c.3 3.200 2.700 6.300 6.700 9.300H13.800c3.600-3 5.300-6.100 5.200-9.300l-3.500-1 .9-3.200 2.900-1.100a5.600 5.600 0 0 1-.1-8.300z"/><path d="M12.300 32.500l4 .9 3-.9 3.500 1 3.200-1 6.700.1a1.500 1.500 0 0 1 1.500 1.500v3.400h-23.300V34a1.500 1.500 0 0 1 1.400-1.500z"/>',line:'<path d="M20 18.200l5.600.3M20.200 23.300l3 2-1.600 2.600 2.400 3.300M13.200 37.400c-.4-2 .9-2.600 1.800-1.200M29.600 37.400c.2-1.900 1.500-2.300 2-.6"/>'},
  u:{body:'<path d="M22.5 8.5a5 5 0 0 0-3.4 8.7 7 7 0 0 0-3.1 6.3h3.6c0 3.3-2.2 6-6.1 9H31c-3.9-3-6.1-5.7-6.1-9h3.6a7 7 0 0 0-3.1-6.3 5 5 0 0 0-3.4-8.7z"/><path d="M12.5 32.5h20a1.5 1.5 0 0 1 1.5 1.5v3h-23v-3a1.5 1.5 0 0 1 1.5-1.5z"/>',line:'<path d="M21 11.5l2 2.5-1.5 2M24 24l-2 3 1.5 2.5"/><circle cx="20.8" cy="12.2" r=".6" class="eye"/><circle cx="24.3" cy="12.2" r=".6" class="eye"/>'},
};
/* the OG skin: the first models, drawn as people (and a slime with a face) */
const OG={
  a:{body:'<circle cx="19.5" cy="10.5" r="4.3"/><path d="M13 31.5c.2-7.2 2.6-12.3 6.5-14.5 3.9 2.2 6.3 7.3 6.5 14.5z"/><path d="M11.5 37c.4-2.7 2.1-4.6 4.6-5.5h9.8c2.5.9 4.2 2.8 4.6 5.5z"/>',line:'<path d="M30.5 7.5c5.6 5.4 5.6 18.6 0 24"/><path d="M30.5 7.5v24"/><path d="M18 19.5h17.5M32.5 17l3 2.5-3 2.5"/>'},
  c:{body:'<circle cx="33.5" cy="7.5" r="3.2"/><path d="M20.5 6c-5.2 1.8-7.8 6.6-7.3 12.6L10.5 31.5h20l-2.7-12.9c.5-6-2.1-10.8-7.3-12.6z"/><path d="M9.5 37c.5-2.6 2.2-4.6 4.6-5.5h12.8c2.4.9 4.1 2.9 4.6 5.5z"/>',line:'<path d="M33.5 11v26"/><path d="M17.5 15.5h6"/><path d="M15.5 24.5c3.3 1.4 6.7 1.4 10 0"/>'},
  z:{body:'<path d="M15.5 14a7 7 0 0 1 14 0v3.5h-14z"/><path d="M14.5 31.5l1.8-12.5h12.4l1.8 12.5z"/><path d="M12 37c.4-2.7 2.1-4.6 4.6-5.5h11.8c2.5.9 4.2 2.8 4.6 5.5z"/><path d="M36.5 3.5l-.9 7-5.2-3.9z"/>',line:'<path d="M8 38.5 33.5 8.5"/><path d="M22.5 7v-2.5M17.5 22h10"/>'},
  s:{body:'<path d="M22.5 3.5l6.2 12.5H16.3z"/><path d="M14.2 31.5c.8-7 3.6-12 8.3-14 4.7 2 7.5 7 8.3 14z"/><path d="M11.5 37c.4-2.7 2.1-4.6 4.6-5.5h12.8c2.5.9 4.2 2.8 4.6 5.5z"/><circle cx="22.5" cy="25" r="3"/>',line:'<path d="M9 22a14 14 0 0 1 4-8.5M36 22a14 14 0 0 0-4-8.5M8.5 27.5h3M33.5 27.5h3"/>'},
  w:{body:'<path d="M16 16a6.5 6.5 0 0 1 13 0v2.5H16z"/><path d="M15 31.5l1.8-12h11.4l1.8 12z"/><path d="M12 37c.4-2.7 2.1-4.6 4.6-5.5h11.8c2.5.9 4.2 2.8 4.6 5.5z"/><circle cx="13.5" cy="25" r="5.5"/>',line:'<path d="M31.5 31 37.5 8.5"/><path d="M30 24.2l5.4 1.6M18.5 17.5h8"/>'},
  y:{body:'<path d="M16 18.5a6.5 6.5 0 0 1 13 0z"/><path d="M17 14.5c-3.2-.8-5-3.8-4.6-7.3 1.8 2.2 3.6 3.2 5.8 3.6zM28 14.5c3.2-.8 5-3.8 4.6-7.3-1.8 2.2-3.6 3.2-5.8 3.6z"/><path d="M13 31.5c.5-7 3.6-11.4 9.5-12.5 5.9 1.1 9 5.5 9.5 12.5z"/><path d="M11.5 37c.4-2.7 2.1-4.6 4.6-5.5h12.8c2.5.9 4.2 2.8 4.6 5.5z"/><path d="M36.5 8.5c4 1.2 6 4.4 5.6 8.6-1.7-1.4-3.6-2-5.6-1.8z"/>',line:'<path d="M36.5 7v29"/><path d="M18 23.5c3 1.5 6 1.5 9 0"/>'},
  l:{body:'<path d="M16 16.5a6.5 6.5 0 0 1 13 0v3H16z"/><path d="M14 31.5l1.8-11.5h13.4l1.8 11.5z"/><path d="M11.5 37c.4-2.7 2.1-4.6 4.6-5.5h12.8c2.5.9 4.2 2.8 4.6 5.5z"/><path d="M22.5 21l8 2.6v5.4c0 4.2-3.4 6.8-8 8.3-4.6-1.5-8-4.1-8-8.3v-5.4z"/>',line:'<path d="M22.5 25v9.5M18.5 28.5h8M22.5 10V5.5M18.5 15h8"/>'},
  i:{body:'<path d="M22.5 5.5c-5.3 1.2-8.4 6.2-8.2 12.8 2.4-1.2 5.2-1.8 8.2-1.8s5.8.6 8.2 1.8c.2-6.6-2.9-11.6-8.2-12.8z"/><path d="M13 31.5c.9-7.3 3.8-12 9.5-13.3 5.7 1.3 8.6 6 9.5 13.3z"/><path d="M11.5 37c.4-2.7 2.1-4.6 4.6-5.5h12.8c2.5.9 4.2 2.8 4.6 5.5z"/>',line:'<circle cx="20.3" cy="13.6" r=".9" class="eye"/><circle cx="24.7" cy="13.6" r=".9" class="eye"/><path d="M31 21.5 38.5 14M33.2 16.2l2.6 2.6"/>'},
  t:{body:'<path d="M18 14.5h9v3.2a4.5 4.5 0 0 1-9 0z"/><path d="M13.5 31.5c.6-6.3 2.7-10 6-11.7l3 1.9 3-1.9c3.3 1.7 5.4 5.4 6 11.7z"/><path d="M11.5 13.2c3.2-.7 5-1.5 5.5-4.7.4-2.6 2.4-4 5.5-4s5.1 1.4 5.5 4c.5 3.2 2.3 4 5.5 4.7-2.9 1.6-6.7 2.3-11 2.3s-8.1-.7-11-2.3z"/><path d="M11.5 37c.4-2.7 2.1-4.6 4.6-5.5h12.8c2.5.9 4.2 2.8 4.6 5.5z"/><circle cx="32" cy="25.5" r="6.3"/>',line:'<path d="M26.4 24l2.3 3 2.2-3.2 2.2 3.2 2.2-3.2 2 2.7"/><path d="M17.3 10.3c3.4 1 7 1 10.4 0"/><circle cx="20.7" cy="17.2" r=".8" class="eye"/><circle cx="24.3" cy="17.2" r=".8" class="eye"/>'},
  m:{body:'<path d="M22.5 7.5c-2 4-5.3 5.3-8.3 9.3C11 21 8.5 25.5 8.5 29.6c0 5.4 5.3 7.9 14 7.9s14-2.5 14-7.9c0-4.1-2.5-8.6-5.7-12.8-3-4-6.3-5.3-8.3-9.3z"/>',line:'<ellipse cx="17.7" cy="25.5" rx="1.7" ry="2.4" class="eye"/><ellipse cx="27.3" cy="25.5" rx="1.7" ry="2.4" class="eye"/><path d="M19.3 30.7c2 1.6 4.4 1.6 6.4 0M13.5 24.5c.7-2.3 1.9-4.2 3.5-5.9"/>'},
  j:{body:'<path d="M22.5 17.5c-1.3 2.7-3.5 3.5-5.5 6.1-2.1 2.7-3.6 5.5-3.6 8.2 0 3.7 3.5 5.7 9.1 5.7s9.1-2 9.1-5.7c0-2.7-1.5-5.5-3.6-8.2-2-2.6-4.2-3.4-5.5-6.1z"/>',line:'<ellipse cx="19.5" cy="29.8" rx="1.3" ry="1.9" class="eye"/><ellipse cx="25.5" cy="29.8" rx="1.3" ry="1.9" class="eye"/><path d="M21 33.6c1 .8 2 .8 3 0"/>'},
};
/* Skins: a light and a dark version of each, so the two sides always read apart */
const SKINS={
  classic:{name:'คลาสสิก',price:0,w:{fill:'#FBF8F1',line:'#2A2622'},b:{fill:'#2A2622',line:'#D9CFBF'}},
  gold:{name:'ทองคำ',price:150,w:{fill:'#F2CF6B',line:'#5C3D06'},b:{fill:'#86590F',line:'#F6D98A'}},
  jade:{name:'หยก',price:150,w:{fill:'#BFE3CC',line:'#1F4D35'},b:{fill:'#2C6247',line:'#C6EBD3'}},
  ruby:{name:'ทับทิม',price:200,w:{fill:'#F4C1C1',line:'#6E1620'},b:{fill:'#8E2430',line:'#F7CACA'}},
  sapphire:{name:'ไพลิน',price:200,w:{fill:'#C5D6F2',line:'#1D3566'},b:{fill:'#25427A',line:'#C9D9F5'}},
  obsidian:{name:'นิลกาฬ',price:260,w:{fill:'#DCD6EA',line:'#2B2440'},b:{fill:'#1B1726',line:'#B59CF0'}},
  og:{name:'OG',price:0,free:true,w:{fill:'#FBF8F1',line:'#2A2622'},b:{fill:'#2A2622',line:'#D9CFBF'}},
};
const ZOMBIE={w:{fill:'#CFE3BC',line:'#2F4A26'},b:{fill:'#3E5A33',line:'#CFE3BC'}};
/* the horde's armour: an iron cap and collar, gone after the first hit */
const PLATE='<g fill="#A9B3BD" stroke="#23282E" stroke-width="1.4" stroke-linejoin="round"><path d="M16.300 14.800c0-4.700 2.700-7.600 6.200-7.600s6.200 2.900 6.200 7.600z"/><path d="M15 20.300l1.200-2.900h12.600l1.200 2.900-1.800 2.600H16.800z"/></g><path d="M22.5 7.300v7.300M18.300 11.800c.4-1.500 1.200-2.500 2.200-3M17.800 20.200h9.400" fill="none" stroke="#5C6772" stroke-width="1.200" stroke-linecap="round"/>';
const svgCache={};
/* a castle wall (siege): a block of stone with a crenellated top that fills its square; its crack shows once it has been hit (.crk) */
const WALL_SVG=`<svg viewBox="0 0 45 45" aria-hidden="true"><path d="M3 42V8h9v5h6V8h9v5h6V8h9v34z" fill="#8E8779" stroke="#2A2622" stroke-width="1.6" stroke-linejoin="round"/><path d="M4 9h7v5h8V9h7v5h8V9h7v4H4z" fill="#ABA495"/><path d="M4 41h37v-5H4z" fill="#6F695E"/><path d="M3 20h39M3 28h39M3 35.500h39M15 20v8M30 20v8M9 28v7.5M23 28v7.5M36 28v7.5M16 35.500V42M31 35.500V42" stroke="#4A453D" stroke-width="1.3" fill="none"/><g class="ck"><path d="M25 8l-4 9 5 5-7 7 4 5-5 8 7-7-3-6 7-7-5-5 3-9z" fill="#1E1A16"/><path d="M20 23l-9 4M22 29l10 4M23 17l8-2" stroke="#1E1A16" stroke-width="1.5" fill="none" stroke-linecap="round"/></g></svg>`;
/* the sinking island: a wave for its bar and rules, and the cracks of a square that goes under next */
const WAVE_SVG='<svg viewBox="0 0 45 45" aria-hidden="true"><rect x="3" y="3" width="39" height="39" rx="6" fill="#2C7A9C"/><path d="M3 18c5 0 5-5 10-5s5 5 10 5 5-5 10-5 4 4 9 5M3 28c5 0 5-5 10-5s5 5 10 5 5-5 10-5 4 4 9 5M3 38c5 0 5-5 10-5s5 5 10 5 5-5 10-5 4 4 9 5" fill="none" stroke="#D5F0F7" stroke-width="2.6"/></svg>';
/* the ground opening where a zombie comes out next */
const GRAVE_SVG='<svg viewBox="0 0 40 40" aria-hidden="true"><path class="h" d="M9 24l4-6 5 1 4-4 6 3 4 6-3 6-6-1-5 3-6-2z"/><path class="c" d="M9 24l-6 2M13 18l-3-8M22 15l2-9M28 18l8-5M32 24l5 3M23 29l3 8M12 30l-4 6"/></svg>';
const RIM_SVG='<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M0 11l8 3 5-4 6 9 9-2 4 7 8 1M19 19l-3 9-7 4-2 8M28 17l3-8-3-9M16 28l7 5 2 7"/></svg>';
const THRONE_SVG='<svg viewBox="0 0 45 45" aria-hidden="true"><g fill="#E3B341" stroke="#6B4A12" stroke-width="1.5" stroke-linejoin="round"><path d="M13 27V9l4.5 4L22.5 6l5 7L32 9v18z"/><path d="M8.5 22.500h5V28h18v-5.500h5V40h-5v-4h-18v4h-5z"/></g><path d="M17 17h11v9H17z" fill="#A8281E" stroke="#6B4A12" stroke-width="1"/><path d="M14.5 30h16v4h-16z" fill="#A8281E"/></svg>';
function rawSVG(p,skin){
  if(p==='{')return WALL_SVG;
  const t=C.typ(p),zb=t==='u'||t==='þ',k=p+(zb?'':skin||'classic');
  if(t==='v')return vknightSVG(C.isW(p));
  if(t==='ë')return eqSVG(C.isW(p),skin);
  if(svgCache[k])return svgCache[k];
  const w=C.isW(p),s=skin==='og'&&OG[t]||SHAPES[t],pal=zb?ZOMBIE[w?'w':'b']:(SKINS[skin]||SKINS.classic)[w?'w':'b'];
  const fill=pal.fill,stroke='#2A2622',line=pal.line;
  return svgCache[k]=`<svg viewBox="0 0 45 45" aria-hidden="true"><g fill="${fill}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round">${s.body}</g><g fill="none" stroke="${line}" stroke-width="1.4" stroke-linecap="round">${s.line.replace(/class="eye"/g,`fill="${line}" stroke="none"`)}</g></svg>`;
}
/* a mimic on the board: the shape of what it copies, in the tint of glass, with a small mirror at its foot */
const GLASS={w:{fill:'#D5EAF7',line:'#1D3B55'},b:{fill:'#23435E',line:'#9FD3F2'}};
function mimicSVG(w,t,skin){
  if(!t)return rawSVG(w?'E':'e',skin);
  const k='mi'+(w?'w':'b')+t+(skin||'');if(svgCache[k])return svgCache[k];
  const pal=(skin&&skin!=='classic'&&skin!=='og'&&SKINS[skin]||GLASS)[w?'w':'b'],s=SHAPES[t],o='#1A2C3C';
  const body=s?`<g fill="${pal.fill}" stroke="${o}" stroke-width="1.5" stroke-linejoin="round">${s.body}</g><g fill="none" stroke="${pal.line}" stroke-width="1.4" stroke-linecap="round">${s.line.replace(/class="eye"/g,`fill="${pal.line}" stroke="none"`)}</g>`:vknightSVG(w).replace(/^<svg[^>]*>|<\/svg>$/g,'');
  return svgCache[k]=`<svg viewBox="0 0 45 45" aria-hidden="true">${body}<g transform="translate(36.5 33.5)"><ellipse rx="6" ry="7.4" fill="#F4FBFF" stroke="${o}" stroke-width="1.5"/><ellipse rx="3.9" ry="5.2" fill="#8CC6EA" stroke="${o}" stroke-width=".7"/><path d="M-1.7 1.2l2.7-3.6M-.3 2.7l1.8-2.4" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/></g></svg>`;
}
/* Mastery of the Void Monarch: an Awakened piece is its own turned shape in the colours of the Void, standing on a glowing crack */
const VOIDC={w:['#F1EDFF','#B9B0EE','#7467D6','#4d3892','#130830'],b:['#6A55D8','#4d3892','#1C0E44','#A79DE6','#0A0320']};let awkN=0;
const AWK_CRACK='<g class="awc"><path d="M2.500 40.400L9 38.400l5 1.800 6-2.200 5.500 2.400 5.500-2.200 5 1.700 6.500-1-6 3.600-5-1.300-4.500 3-5.500-2.400-6 2.200-5-2.200z"/><path class="g" d="M5 40.300l4.500-.6 5 1.700 5.800-1.900 5.400 2.500 5.300-2.300 5 1.400 4-.8M14.500 41.400l-2.600 2.500M25.700 42l3.600 2"/></g>';
function awkSVG(p){
  const w=C.isW(p),s=SHAPES[C.typ(p)],c=VOIDC[w?'w':'b'],k='aw'+(++awkN);
  return`<svg viewBox="0 0 45 45" aria-hidden="true"><defs><linearGradient id="${k}" gradientUnits="userSpaceOnUse" x1="22.5" y1="3" x2="22.5" y2="38"><stop offset="0" stop-color="${c[0]}"/><stop offset=".5" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient></defs>${AWK_CRACK}<g fill="url(#${k})" stroke="${c[4]}" stroke-width="1.5" stroke-linejoin="round">${s.body}</g><g fill="none" stroke="${c[3]}" stroke-width="1.4" stroke-linecap="round">${s.line.replace(/class="eye"/g,`fill="${c[3]}" stroke="none"`)}</g></svg>`;
}
/* in a game, skins dress the player's own side (both sides when two people share the device or bots play) */
const skinOf=p=>G.skinSides&&G.skinSides.includes(C.isW(p)?'w':'b')?K.skin[{j:'m',ö:'ø'}[C.typ(p)]||C.typ(p)]||'classic':'classic'; /* a small slime wears the slime's, a crowned draughtsman its own from before */
/* Monarch of Void: FATE SEALER: a turned piece under a spired void crown, with a halo, a glowing core and a rune circle */
function sealerSVG(w){
  const k='fs'+(w?'w':'b');if(svgCache[k])return svgCache[k];
  const f=w?'#D9CCF7':'#1E1433',o=w?'#2B1D4A':'#0C0816',d=w?'#7B4FD6':'#B99BFF',g=w?'#A46BFF':'#C08BFF',e=w?'#F3EAFF':'#E9DBFF',h=w?'#3A2366':'#120B22';
  return svgCache[k]=`<svg viewBox="0 0 45 45" aria-hidden="true"><defs><radialGradient id="${k}a" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="${g}" stop-opacity=".55"/><stop offset=".6" stop-color="${g}" stop-opacity=".18"/><stop offset="1" stop-color="${g}" stop-opacity="0"/></radialGradient><radialGradient id="${k}c" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="${g}"/><stop offset="1" stop-color="${g}" stop-opacity="0"/></radialGradient></defs><circle cx="22.5" cy="24" r="21" fill="url(#${k}a)"/><ellipse cx="22.5" cy="39.2" rx="16" ry="3.6" fill="none" stroke="${g}" stroke-width="1.2" opacity=".9"/><ellipse cx="22.5" cy="39.2" rx="12" ry="2.5" fill="none" stroke="${d}" stroke-width=".8" stroke-dasharray="1.6 1.4"/><g stroke="${o}" stroke-width="1.3" stroke-linejoin="round"><path d="M16 35.5c2-3.5 2.7-7 2.7-11.5h7.6c0 4.5.7 8 2.7 11.5z" fill="${f}"/><path d="M12.5 39.3c.3-2 1.3-3.3 3-3.8h14c1.7.5 2.7 1.8 3 3.8-3.2.9-6.5 1.3-10 1.3s-6.8-.4-10-1.3z" fill="${f}"/><path d="M15 21.5C11.5 17.5 10.3 12.5 11.5 6.5c1.7 3.3 3.3 5.5 5.3 7.2.6-4.9 2.2-9.2 5.7-13.2 3.5 4 5.1 8.3 5.7 13.2 2-1.7 3.6-3.9 5.3-7.2 1.2 6 0 11-3.5 15z" fill="${h}"/><rect x="13.5" y="20.8" width="18" height="3.6" rx="1.8" fill="${f}"/></g><ellipse cx="22.5" cy="11.5" rx="13.5" ry="3.2" fill="none" stroke="${g}" stroke-width="1.3"/><ellipse cx="22.5" cy="11.5" rx="13.5" ry="3.2" fill="none" stroke="${e}" stroke-width=".450"/><circle cx="22.5" cy="16" r="3.6" fill="url(#${k}c)"/><path d="M22.5 13.3l1.5 2.7-1.5 2.7-1.5-2.7z" fill="${e}" stroke="${d}" stroke-width=".6"/><path d="M22.5 27.5v5M16.5 35.7h12" stroke="${d}" stroke-width="1" stroke-linecap="round"/></svg>`;
}
/* its first model, in the OG skin */
function sealerOG(w){
  const k='fso'+(w?'w':'b');if(svgCache[k])return svgCache[k];
  const f=w?'#D9CCF7':'#1E1433',o=w?'#2B1D4A':'#0C0816',d=w?'#7B4FD6':'#B99BFF',g=w?'#A46BFF':'#C08BFF',e=w?'#F3EAFF':'#E9DBFF',h=w?'#3A2366':'#120B22';
  return svgCache[k]=`<svg viewBox="0 0 45 45" aria-hidden="true"><defs><radialGradient id="${k}a" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="${g}" stop-opacity=".55"/><stop offset=".6" stop-color="${g}" stop-opacity=".18"/><stop offset="1" stop-color="${g}" stop-opacity="0"/></radialGradient><radialGradient id="${k}c" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="${g}"/><stop offset="1" stop-color="${g}" stop-opacity="0"/></radialGradient></defs>`
  +`<circle cx="22.5" cy="24" r="21" fill="url(#${k}a)"/>`
  +`<ellipse cx="22.5" cy="39.2" rx="16" ry="3.6" fill="none" stroke="${g}" stroke-width="1.2" opacity=".9"/><ellipse cx="22.5" cy="39.2" rx="12" ry="2.5" fill="none" stroke="${d}" stroke-width=".8" stroke-dasharray="1.6 1.4"/>`
  +`<g stroke="${o}" stroke-width="1.3" stroke-linejoin="round" fill="${f}">`
  +`<path d="M12.5 38.5l3.2-12.2c1.6-2.6 4.1-3.9 6.8-3.9s5.2 1.3 6.8 3.9l3.2 12.2c-3.2 1.3-6.5 1.9-10 1.9s-6.8-.6-10-1.9z"/>`
  +`<path d="M15.7 26.4l-4.6-2.6 2.1-1.4-2.8-2.4 4.6.9 1.9 2.6z"/><path d="M29.3 26.4l4.6-2.6-2.1-1.4 2.8-2.4-4.6.9-1.9 2.6z"/>`
  +`<circle cx="22.5" cy="19.2" r="3.6" fill="${h}"/>`
  +`<path d="M12.2 16.2l3.1-1.6 1.4-2.9 1.6 1.7 2.1-8.6c.5-2 .9-3.1 2.4-3.4-.6 1.4-.4 2.8 0 4.4l2 7.6 1.6-1.7 1.4 2.9 3.1 1.6-4 .4-1.3 1.6-2.2-1.2-2.1 1.5-2.1-1.5-2.2 1.2-1.3-1.6z" fill="${h}"/>`
  +`</g>`
  +`<ellipse cx="22.5" cy="13.4" rx="11" ry="2.9" fill="none" stroke="${g}" stroke-width="1.3"/><ellipse cx="22.5" cy="13.4" rx="11" ry="2.9" fill="none" stroke="${e}" stroke-width=".45"/>`
  +`<circle cx="21.1" cy="19.4" r=".7" fill="${e}"/><circle cx="23.9" cy="19.4" r=".7" fill="${e}"/>`
  +`<circle cx="22.5" cy="30.5" r="4.2" fill="url(#${k}c)"/><path d="M22.5 27.8l1.5 2.7-1.5 2.7-1.5-2.7z" fill="${e}" stroke="${d}" stroke-width=".6"/>`
  +`<path d="M17.6 36.5l2-6M27.4 36.5l-2-6M13.4 23.1h.01M31.6 23.1h.01" stroke="${d}" stroke-width="1" stroke-linecap="round"/>`
  +`</svg>`;
}
/* Void Monarch: a crown for each phase: chained and cracked (sealed), haloed and blazing (power back), dull (spent) */
function crownSVG(w,ph){
  const k='cr'+(w?'w':'b')+ph;if(svgCache[k])return svgCache[k];
  const dim=ph===3,f=w?(dim?'#D3D1D6':'#D9CCF7'):(dim?'#34323A':'#22172F'),o=w?(dim?'#3B3842':'#2B1D4A'):'#0C0816',d=dim?'#8E8A96':w?'#6E4BC8':'#B99BFF',
    g=dim?(w?'#A3A0AA':'#6B6872'):(w?'#A46BFF':'#C08BFF'),e=w?'#F3EAFF':'#E9DBFF',ch=w?'#8C84A6':'#5E5677';
  const gem=(x,y,r,fill)=>`<path d="M${x} ${y-r*1.6}l${r} ${r*1.6}-${r} ${r*1.6}-${r}-${r*1.6}z" fill="${fill}" stroke="${o}" stroke-width=".7"/>`;
  let h=`<svg viewBox="0 0 45 45" aria-hidden="true"><defs><radialGradient id="${k}a" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="${g}" stop-opacity="${ph===2?.6:.3}"/><stop offset=".6" stop-color="${g}" stop-opacity="${ph===2?.2:.1}"/><stop offset="1" stop-color="${g}" stop-opacity="0"/></radialGradient></defs>`;
  if(!dim)h+=`<circle cx="22.5" cy="24" r="21" fill="url(#${k}a)"/>`;
  if(ph===2)h+=`<ellipse cx="22.5" cy="40" rx="15.5" ry="3.2" fill="none" stroke="${g}" stroke-width="1.4"/>`;
  h+=`<g stroke="${o}" stroke-width="1.3" stroke-linejoin="round" fill="${f}">`
    +`<path d="M10.5 32L8 15.5l6.2 6.5 2-10.5 3.4 8 2.9-11 2.9 11 3.4-8 2 10.5 6.2-6.5-2.5 16.5z"/>`
    +`<rect x="9.5" y="31" width="26" height="5" rx="1.2"/><rect x="8.5" y="35.4" width="28" height="2.6" rx="1"/></g>`
    +`<path d="M14.2 22l3.6 9M30.8 22l-3.6 9M19.6 19.5l2.9 11.5 2.9-11.5" fill="none" stroke="${d}" stroke-width=".8" opacity=".8"/>`
    +gem(22.5,24.5,2.6,g)+gem(15.5,33.5,1.1,g)+gem(29.5,33.5,1.1,g)+gem(22.5,33.5,1.2,g);
  if(ph===2)h+=gem(16.2,14.6,1,e)+gem(28.8,14.6,1,e)+gem(22.5,12.4,1.1,e)
    +`<ellipse cx="22.5" cy="6.6" rx="13" ry="2.6" fill="none" stroke="${g}" stroke-width="1.4"/><ellipse cx="22.5" cy="6.6" rx="13" ry="2.6" fill="none" stroke="${e}" stroke-width=".45"/>`
    +gem(22.5,2.2,1,g)+`<circle cx="22.5" cy="24.5" r="1.1" fill="${e}"/>`;
  if(ph===1)h+=`<path d="M19.3 12.6l1.4 3.8-1 2.6M27.6 21.5l-1.5 3 .9 2.5M12.6 24.5l1.7 2.6" fill="none" stroke="${o}" stroke-width=".8"/>`
    +[`M8.5 23.5Q22.5 33 36.5 25.5`,`M8.5 30Q22.5 21 36.5 31.5`].map(q=>`<path d="${q}" fill="none" stroke="${o}" stroke-width="3.3" stroke-linecap="round"/><path d="${q}" fill="none" stroke="${ch}" stroke-width="2.1" stroke-dasharray="2.4 1.1"/>`).join('')
    +gem(6.5,13,.9,g)+gem(38.5,11,.8,g)+gem(34.5,6.5,.6,g);
  return svgCache[k]=h+'</svg>';
}
/* the Ruler's crown, the prize for all three phases of Mastery: Void Monarch's own, before a wheel of rays and runes that never touches it */
function rulerSVG(w,ph){
  const k='ru'+(w?'w':'b')+ph;if(svgCache[k])return svgCache[k];
  const c=ph===3?'#8E8A96':w?'#664BD2':'#A98BFF',e=ph===3?'#B7B4BE':w?'#C9B8FF':'#F0E8FF',at=(r,a)=>`${(22.5+r*Math.sin(a)).toFixed(2)} ${(21-r*Math.cos(a)).toFixed(2)}`,T=Math.PI*2;
  let h=`<g fill="none" stroke="${c}" stroke-linejoin="round"><circle cx="22.5" cy="21" r="17.2" stroke-width="1.7"/><circle cx="22.5" cy="21" r="14.6" stroke-width=".7"/>`;
  for(let i=0;i<12;i++){const a=i*T/12;h+=`<path d="M${at(14.6,a)}L${at(17.2,a)}" stroke-width="1"/>`}
  h+='</g>';
  for(let i=0;i<12;i++){const a=i*T/12+T/24,l=i%2?20.4:21.6;h+=`<path d="M${at(l,a)}L${at(18.2,a+.1)}L${at(17.4,a)}L${at(18.2,a-.1)}z" fill="${e}" stroke="${c}" stroke-width=".6" stroke-linejoin="round"/>`}
  return svgCache[k]=crownSVG(w,ph).replace('</defs>',`</defs><g opacity="${ph===1?.55:.95}">${h}</g>`).split(`cr${w?'w':'b'}${ph}a`).join(k+'a');
}
const regal=()=>!!(window.Mastery&&Mastery.regal('v'));
/* the Prince: a king with a small coronet */
function princeSVG(w){
  const k='pr'+(w?'w':'b');if(svgCache[k])return svgCache[k];
  const pal=SKINS.classic[w?'w':'b'],f=pal.fill,o='#2A2622',l=pal.line,g=w?'#C9A23A':'#E2C063',j=w?'#3D7BD9':'#7FB2FF';
  /* Graceful heir as a turned chess piece: slim tapered column, collar ring, tall spired crown */
  return svgCache[k]=`<svg viewBox="0 0 45 45" aria-hidden="true"><g fill="${f}" stroke="${o}" stroke-width="1.4" stroke-linejoin="round">`
    +`<path d="M10.8 41.5l.9-3.6h21.6l.9 3.6z"/>`
    +`<path d="M13 37.9c.6-1.9 1.6-3 2.8-3.7h13.4c1.2.7 2.2 1.8 2.8 3.7z"/>`
    +`<path d="M15.8 34.2c1.6-4.6 2.8-9.6 3.1-14.4h7.2c.3 4.8 1.5 9.8 3.1 14.4z"/>`
    +`<ellipse cx="22.5" cy="19.6" rx="6.3" ry="1.9"/></g>`
    +`<g fill="${g}" stroke="${o}" stroke-width="1.3" stroke-linejoin="round"><path d="M17.9 16.2L17 8.6l2.7 3.5 2.8-7.6 2.8 7.6 2.7-3.5-.9 7.6z"/><rect x="17.5" y="15.4" width="10" height="2.6" rx=".6"/></g>`
    +`<g fill="none" stroke="${l}" stroke-width=".9" stroke-linecap="round"><path d="M22.5 22.5v9.2M14.6 36.1h15.8"/></g>`
    +`<path d="M17.4 30.6h10.2" stroke="${g}" stroke-width="1.6" stroke-linecap="round"/>`
    +`<g stroke="none"><circle cx="17" cy="8.4" r=".95" fill="#FFF8E6"/><circle cx="22.5" cy="4.3" r="1.05" fill="#FFF8E6"/><circle cx="28" cy="8.4" r=".95" fill="#FFF8E6"/>`
    +`<path fill="${j}" d="M22.5 10.6l1 1.7-1 1.7-1-1.7z"/><path fill="${g}" d="M22.5 24.6l1.1 1.5-1.1 1.5-1.1-1.5z"/></g></svg>`;
}
/* Void Knight: a knight in void armour with a glowing gem */
/* the four signs of Equinox, 陽 陰 衡 無, as outlines (Noto Serif TC Black, SIL Open Font License), so every device shows the same; centred on 0 0, 100 wide */
const EQG={yang:'M-2.6 -29H29V-26H-2.6ZM-2.6 -15.3H29.4V-12.4H-2.6ZM-10.6 -42.8V-48.2L3.8 -42.8H23.3L29.7 -50L41.8 -41Q41.2 -40.3 40.3 -39.7Q39.4 -39.2 37.6 -38.9V-11.3Q37.6 -10.9 34.6 -9.7Q31.5 -8.5 26.2 -8.5H23.7V-39.9H2.7V-9.4Q2.7 -8.7 -.2 -7.5Q-3.1 -6.3 -8.1 -6.3H-10.6ZM-17.3 -3.2H29.8L36.6 -12.4Q36.6 -12.4 37.8 -11.4Q39.1 -10.4 41 -8.7Q42.9 -7.1 45 -5.3Q47 -3.5 48.7 -1.9Q48.3 -.2 45.8 -.2H-16.5ZM-3.3 7.9H38.2V10.9H-5.2ZM-3.6 -3.2H10.9V-1.5Q6.8 7.3 -1.3 13.7Q-9.4 20.2 -20.4 24.5L-21.2 23.2Q-14.7 18.2 -10.3 11.3Q-5.9 4.3 -3.6 -3.2ZM4.4 7.9H16.7V9.6Q11.1 19.9 1.1 27.7Q-9 35.5 -22.1 40.7L-23 39.2Q-13.6 33.3 -6.6 25Q0.5 16.7 4.4 7.9ZM17.3 7.9H31V9.6Q25.9 23.8 15 33.8Q4 43.8 -13.7 49.9L-14.6 48.4Q-1.9 41.5 6 31.1Q13.8 20.7 17.3 7.9ZM-28.4 -42.2H-29.7L-22.7 -48.9L-9.6 -36.9Q-10.7 -35.4 -14.3 -35.4Q-16.2 -32.2 -18.8 -28.1Q-21.5 -23.9 -24.4 -19.8Q-27.4 -15.6 -30.2 -12.4Q-25.2 -9.2 -21.9 -4.9Q-18.6 -.5 -17 4.2Q-15.3 8.9 -15.3 13.2Q-15.3 20.8 -18.7 25.4Q-22 30 -30.8 30.1Q-30.8 27.3 -31.1 23.8Q-31.4 20.4 -32.1 19.1Q-32.6 18.1 -33.6 17.3Q-34.7 16.5 -36.2 16.1V14.9Q-35.2 14.9 -33.9 14.9Q-32.6 14.9 -32 14.9Q-30.7 14.9 -29.9 14.4Q-28.2 13.2 -28.2 9.1Q-28.2 3.9 -29.2 -1.7Q-30.2 -7.3 -32.9 -12.1Q-32 -16 -31.1 -21.5Q-30.1 -27.1 -29.4 -32.7Q-28.6 -38.3 -28.4 -42.2ZM-48.8 -42.3V-47.9L-33.6 -42.3H-35.1V45.7Q-35.1 46.1 -36.5 47.1Q-37.8 48.2 -40.3 49.1Q-42.8 50 -46.3 50H-48.8ZM-41.9 -42.3H-23.5V-39.3H-41.9ZM31.2 7.9H30L37 1.4L48.8 11.3Q47.6 12.8 44.4 13.2Q43 28.2 40.4 35.8Q37.7 43.4 33.2 46.5Q30.5 48.3 27.3 49.2Q24 50 20 49.9Q20.1 47 19.8 44.8Q19.5 42.5 18.5 41.1Q17.5 39.6 16 38.6Q14.5 37.6 11.7 37L11.8 35.7Q13.2 35.8 15 35.9Q16.7 36 18.3 36.1Q20 36.2 20.9 36.2Q23 36.2 24.3 35.3Q26.4 33.7 28.3 26.9Q30.1 20.1 31.2 7.9Z',
yin:'M18.7 -14 25.4 -19.7 36 -11.7Q35.2 -10.4 32.4 -10.3Q29.4 -5.8 24.1 -1.5Q18.7 2.8 12.9 5.6L11.9 4.4Q13.4 1.8 14.8 -1.4Q16.2 -4.6 17.3 -7.9Q18.4 -11.3 18.8 -14ZM17.2 -31.4Q17.2 -31.4 18.7 -30.2Q20.2 -28.9 22.3 -27.1Q24.4 -25.3 26.1 -23.7Q25.7 -22 23.3 -22H0.1L-.8 -24.9H12.2ZM19.5 23.1Q19.2 24.2 17.7 24.8Q16.2 25.4 13.4 24.7L17.2 24Q13.9 26.8 8.9 29.8Q3.9 32.8 -1.5 35.3Q-6.9 37.7 -11.5 39.2V38H-5.4Q-5.6 43.1 -6.9 45.9Q-8.1 48.7 -10 49.7L-16.4 36.5Q-16.4 36.5 -15.3 36.2Q-14.1 35.9 -13.3 35.5Q-11.2 34.5 -8.9 32.3Q-6.7 30.1 -4.5 27.4Q-2.4 24.7 -.7 22Q1 19.4 1.7 17.4ZM-14.3 36.5Q-9.9 36.5 -2.2 36.2Q5.6 35.9 15.5 35.5Q25.3 35 35.8 34.5L35.9 36Q28.9 38.1 16.9 41.3Q5 44.5 -10.1 47.9ZM16.3 -42.1Q13 -36.3 6.8 -30.6Q0.6 -25 -6.9 -20.5Q-14.4 -15.9 -21.9 -12.9L-22.5 -13.8Q-18.2 -17.3 -14.1 -21.8Q-10 -26.4 -6.6 -31.4Q-3.1 -36.4 -.7 -41.2Q1.7 -46 2.6 -50L22.1 -45.4Q21.9 -44.4 20.9 -43.9Q19.9 -43.4 17.5 -43.1Q20.7 -39.5 26.1 -36.9Q31.4 -34.3 37.4 -32.6Q43.4 -31 48.3 -30.3V-28.9Q44 -27.4 41.5 -23.3Q39 -19.3 38.5 -14.7Q31.1 -19 25.1 -26.3Q19 -33.6 16.3 -42.1ZM-23.1 -41.6V-38.7H-41.4V-41.6ZM-48.3 -47.2 -33.2 -41.6H-34.7V45.7Q-34.7 46.1 -36 47.2Q-37.4 48.2 -39.9 49.1Q-42.3 50 -45.8 50H-48.3V-41.6ZM-30 -41.6 -23.1 -48.2 -10.3 -36.6Q-11 -35.8 -12.1 -35.5Q-13.2 -35.1 -15 -35Q-16.6 -31.8 -18.9 -27.6Q-21.1 -23.3 -23.8 -19Q-26.4 -14.7 -29 -11.3Q-23.6 -7.9 -20.2 -3.5Q-16.8 0.9 -15.3 5.6Q-13.7 10.3 -13.7 14.6Q-13.7 22.5 -17.1 27Q-20.5 31.5 -29.3 31.6Q-29.3 29.9 -29.5 27.7Q-29.6 25.6 -29.9 23.6Q-30.2 21.7 -30.7 20.8Q-31.1 19.9 -32.1 19.1Q-33.1 18.3 -34.7 17.9V16.7Q-33.5 16.7 -32 16.7Q-30.5 16.7 -29.7 16.7Q-28.5 16.7 -28 16.2Q-27.1 15.6 -26.7 14.3Q-26.3 13.1 -26.3 10.9Q-26.3 5.3 -27.4 -.5Q-28.6 -6.2 -31.6 -11.1Q-31.1 -14 -30.6 -18Q-30.2 -22 -29.7 -26.3Q-29.3 -30.6 -29.1 -34.6Q-28.8 -38.7 -28.7 -41.6ZM21.5 22.8Q29.5 25 34.2 28.2Q38.9 31.4 40.9 34.9Q42.9 38.4 42.7 41.4Q42.5 44.4 40.8 46.4Q39.1 48.3 36.4 48.5Q33.6 48.7 30.6 46.4Q29.9 42.4 28.2 38.4Q26.6 34.3 24.6 30.4Q22.5 26.6 20.5 23.3ZM24 -14V-11.1H-8.9L-9.8 -14ZM33.8 7.5Q33.8 7.5 35.9 9.1Q37.9 10.7 40.8 12.8Q43.6 15 45.9 16.9Q45.6 18.6 43.1 18.6H-13.9L-14.7 15.7H27.2ZM30.7 -4.4Q30.7 -4.4 32.4 -2.8Q34.1 -1.3 36.4 0.8Q38.7 3 40.5 4.9Q40 6.6 37.7 6.6H-11L-11.8 3.6H25.2Z',
heng:'M-38.8 -3.7 -33.6 -10.5 -22.4 -6.4Q-22.7 -5.6 -23.4 -5.1Q-24.2 -4.6 -25.6 -4.4V44.6Q-25.6 45 -27.2 45.8Q-28.9 46.7 -31.3 47.4Q-33.7 48.1 -36.4 48.1H-38.8ZM-32.5 -29.2 -17.2 -21.2Q-17.6 -20.4 -18.4 -20Q-19.2 -19.6 -21.1 -19.7Q-24.3 -15.4 -28.6 -10.4Q-32.8 -5.4 -38 -.6Q-43.2 4.2 -49 8.2L-50 7.3Q-46.2 2 -42.8 -4.6Q-39.4 -11.2 -36.7 -17.8Q-34 -24.3 -32.5 -29.2ZM-32.8 -48.2 -17 -40.6Q-17.3 -39.9 -18.1 -39.4Q-18.9 -38.9 -20.7 -39Q-23.8 -35.9 -28.1 -32.6Q-32.4 -29.3 -37.3 -26.3Q-42.3 -23.2 -47.4 -21L-48.3 -22Q-45.1 -25.8 -42.1 -30.5Q-39 -35.2 -36.6 -39.9Q-34.1 -44.7 -32.8 -48.2ZM17.7 -39.2H28.4L34.9 -47.7Q34.9 -47.7 36.9 -46.1Q38.9 -44.5 41.7 -42.2Q44.5 -40 46.7 -38Q46.3 -36.3 43.9 -36.3H18.5ZM18.3 -16.3H30.9L37.7 -25.3Q37.7 -25.3 38.9 -24.3Q40.1 -23.3 42.1 -21.7Q44 -20.2 46.1 -18.4Q48.3 -16.6 50 -15.1Q49.6 -13.5 47.2 -13.5H19.1ZM-23.8 19.5H8.7L15.1 11.1Q15.1 11.1 17.1 12.7Q19.1 14.3 21.8 16.5Q24.5 18.7 26.6 20.7Q26.3 22.3 23.9 22.3H-23ZM27.9 -15.2H41.6V33Q41.6 37.2 40.4 40.5Q39.2 43.7 35.7 45.7Q32.1 47.7 24.8 48.2Q24.7 45.2 24.2 42.9Q23.7 40.6 22.5 39.3Q21.4 37.9 19.6 36.8Q17.7 35.7 13.6 35.1V33.8Q13.6 33.8 15.2 33.9Q16.8 34 19 34.1Q21.1 34.2 23.1 34.3Q25.1 34.4 25.9 34.4Q27.1 34.4 27.5 33.9Q27.9 33.4 27.9 32.6ZM-10.8 -9.2H13.7V-6.4H-10.8ZM-10.9 -22.9H13.1V-20.1H-10.9ZM-5.3 -35.5H10.5V-32.7H-5.3ZM-11.2 5.3H13.3V8.2H-11.2ZM9.6 -22.9H8.8L13.8 -28L23.8 -20.6Q23.5 -20.2 22.9 -19.8Q22.4 -19.5 21.4 -19.3V7.8Q21.4 8.2 19.8 8.9Q18.2 9.7 15.9 10.3Q13.6 10.9 11.7 10.9H9.6ZM-4 -22.9H5.4V6.2H-4ZM-7 9.8 9.3 10.9Q9.2 11.9 8.4 12.7Q7.6 13.5 5.9 13.7Q5.4 19.3 4.2 24.3Q3 29.3 0 33.7Q-3 38.2 -9 41.8Q-14.9 45.5 -25 48.3L-25.8 46.7Q-19.3 42.9 -15.6 38.9Q-11.9 34.8 -10.1 30.2Q-8.3 25.7 -7.7 20.6Q-7.1 15.5 -7 9.8ZM2.8 24.1Q9.9 25.1 13.8 27.1Q17.7 29.1 19.1 31.7Q20.5 34.2 20.1 36.6Q19.6 39 17.8 40.5Q16 42 13.3 42.1Q10.7 42.1 7.9 40Q7.7 37.2 6.8 34.5Q5.9 31.7 4.6 29.1Q3.4 26.6 2 24.6ZM2.8 -35.5H1.7L7.7 -41.5L18.2 -32.2Q17.6 -31.6 16.7 -31.3Q15.9 -31 14.3 -30.9Q12.6 -29.6 10.3 -27.9Q7.9 -26.3 5.5 -24.6Q3.2 -23 1 -21.8H-.2Q0.3 -23.7 0.9 -26.3Q1.5 -28.9 2 -31.4Q2.5 -33.9 2.8 -35.5ZM-7.8 -22.9V8.2Q-7.8 8.7 -8.9 9.9Q-10.1 11 -12.2 12Q-14.3 13 -17.3 13H-19.4V-16.1L-12.1 -25.1L-6.5 -22.9ZM-10.4 -48.3 6.2 -42.8Q5.9 -41.9 4.9 -41.3Q3.9 -40.7 2.1 -40.8Q-2.5 -30.8 -8.9 -23.4Q-15.3 -15.9 -23 -10.9L-24.1 -11.7Q-21.3 -16.2 -18.7 -22.1Q-16.1 -28 -13.9 -34.8Q-11.7 -41.5 -10.4 -48.3Z',
wu:'M35.5 -25Q35.4 -23.9 34.5 -23.2Q33.7 -22.4 31.6 -22.1V20.9H19V-26.4ZM17.6 -24.8Q17.5 -23.7 16.7 -23Q15.9 -22.2 13.8 -21.9V20.6H1.9V-26.2ZM0.8 -25.2Q0.7 -24.1 -.1 -23.4Q-.8 -22.6 -3 -22.3V20.7H-14.8V-26.6ZM-15.9 -25.4Q-16 -24.4 -16.8 -23.6Q-17.5 -22.8 -19.7 -22.5V20.5H-32.4V-26.8ZM21.9 24.7Q31 25.2 36.5 27.6Q42.1 30 44.5 33.2Q46.9 36.5 46.9 39.7Q46.9 42.9 45.1 45.2Q43.2 47.5 40.2 48Q37.1 48.4 33.4 46.2Q32.6 42.3 30.7 38.5Q28.8 34.7 26.3 31.3Q23.8 27.9 21.1 25.3ZM1.2 25.5Q9.3 26.6 13.8 29.1Q18.2 31.6 19.9 34.6Q21.5 37.6 21 40.4Q20.4 43.2 18.3 45Q16.2 46.8 13.2 46.8Q10.2 46.8 7 44.2Q6.9 40.9 6 37.7Q5.1 34.4 3.6 31.4Q2.2 28.4 0.5 26.1ZM-18.9 25.5Q-11.3 27.5 -7.3 30.4Q-3.3 33.4 -2.1 36.5Q-.8 39.7 -1.6 42.3Q-2.5 45 -4.7 46.6Q-6.9 48.1 -9.9 47.9Q-12.9 47.6 -15.8 44.8Q-15.6 41.4 -16.1 38.1Q-16.7 34.8 -17.6 31.7Q-18.6 28.5 -19.7 26ZM-27.1 25Q-25.5 31.4 -26.5 36.3Q-27.5 41.2 -30.2 44.4Q-32.8 47.5 -36.3 48.7Q-38.6 49.7 -41.1 49.3Q-43.6 48.9 -45.5 47.4Q-47.3 46 -47.9 43.4Q-48.7 39.8 -46.7 37.3Q-44.7 34.9 -41.8 33.8Q-39.2 33.3 -36.3 32.1Q-33.5 30.9 -31.2 29.1Q-29 27.3 -28.2 24.9ZM29.5 -44.3Q29.5 -44.3 30.8 -43.2Q32.1 -42.1 34 -40.4Q36 -38.8 38.1 -36.9Q40.3 -35 42.1 -33.3Q41.6 -31.7 39.2 -31.7H-29.4V-34.6H22.5ZM-13.1 -42.7Q-13.4 -41.7 -14.5 -41.1Q-15.6 -40.5 -17.3 -40.5Q-23.9 -30.5 -32.1 -23.3Q-40.3 -16.1 -49.1 -11.5L-50 -12.3Q-46.9 -16.7 -43.7 -22.7Q-40.4 -28.7 -37.5 -35.6Q-34.6 -42.5 -32.7 -49.4ZM39 9.4Q39 9.4 40.1 10.5Q41.2 11.6 43 13.3Q44.7 15 46.6 17Q48.6 18.9 50 20.6Q49.6 22.2 47.1 22.2H-48.2L-49.1 19.4H32.7ZM37.4 -15.2Q37.4 -15.2 38.5 -14.1Q39.6 -13.1 41.3 -11.5Q43 -9.8 44.7 -8Q46.5 -6.2 47.8 -4.7Q47.4 -3 45.1 -3H-44.1L-44.9 -5.9H31.4Z'};
const eqSign=k=>`<svg class="eqg" viewBox="-54 -54 108 108" aria-hidden="true"><path d="${EQG[k]}"/></svg>`;
const eqOrb=(r,dark)=>{const h=r/2,W=dark?'#12101B':'#FBFBFF',B=dark?'#FBFBFF':'#12101B';return`<circle r="${r}" fill="${W}"/><path d="M0 ${-r}a${r} ${r} 0 0 1 0 ${2*r}a${h} ${h} 0 0 1 0 ${-r}a${h} ${h} 0 0 0 0 ${-r}z" fill="${B}"/><circle cy="${-h}" r="${r*.17}" fill="${B}"/><circle cy="${h}" r="${r*.17}" fill="${W}"/><circle r="${r}" fill="none" stroke="#5F639A" stroke-width="${r*.24}"/>`};
/* Equinox: a turned piece with a dark front that bears 衡, a cloak cut in the wood at its sides and a star over the crown. Two orbs run round it:
   each is drawn twice, behind (eqb) and in front (eqf) of the piece, and shows only on its own half of the way (style.css) */
function eqSVG(w,skin){
  const pal=skin&&skin!=='classic'&&skin!=='og'&&SKINS[skin]?SKINS[skin][w?'w':'b']:null,k='eq'+(w?'w':'b')+(pal?skin:'');if(svgCache[k])return svgCache[k];
  const f=pal?pal.fill:w?'#F6F5FC':'#211E2E',o=w?'#15131F':'#08070D',l=pal?pal.line:w?'#3A3758':'#C9CEF2',ck=pal?pal.fill:w?'#FFFFFF':'#38344E',g=w?'#6F76C4':'#AEB6F5',star=w?'#fff':'#E9ECFF';
  const ring=(cy,rx,ry,up,sw)=>`<path d="M${22.5-rx} ${cy}a${rx} ${ry} 0 0 ${up} ${2*rx} 0" fill="none" stroke="${g}" stroke-width="${sw}" stroke-linecap="round"/>`,orb=(c,x)=>`<g class="eqo ${c}" transform="translate(${x} 26)">${eqOrb(3.3)}</g>`;
  return svgCache[k]=`<svg viewBox="0 0 45 45" aria-hidden="true"><g class="eqb">${ring(9.6,10.5,2.4,1,.8)}${ring(26.5,16.8,4.2,1,1.1)}${orb('oa',39.3)}${orb('ob',5.7)}</g>`
  +`<g stroke="${o}" stroke-width="1.2" stroke-linejoin="round" fill="${f}">`
  +`<path d="M19.4 18.4L11.3 24.2l2.6 1.3-3.2 3.8 2.5.9-2.2 4.6h9.4l-1-9.8zM25.6 18.4l8.1 5.800-2.600 1.300 3.200 3.800-2.500.9 2.200 4.600h-9.400l1-9.800z" fill="${ck}"/>`
  +`<path d="M19 18.200h7l2.700 6.400-3.100 10.200h-6.200l-3.100-10.200z" fill="${w?'#15131F':'#0B0A12'}" stroke="${w?'#15131F':'#8D93C9'}" stroke-width="${w?1.2:.9}"/>`
  +`<path d="M15 14.600L12.600 7.900l4.300 2.900 1.500-4.500 2.500 4.200 1.600-3 1.600 3 2.500-4.200 1.500 4.500 4.300-2.900L30 14.600z"/>`
  +`<path d="M15.800 16.400h13.400l-1.700 2.400h-10z"/><rect x="14.200" y="14.200" width="16.600" height="2.500" rx=".8"/>`
  +`<path d="M12.600 34.200h19.800l1.500 2.800H11.100z"/><rect x="9.600" y="36.800" width="25.800" height="3.900" rx="1"/>`
  +`<path d="M22.500.6l1.200 4.300 2.700.9-2.700.9-1.200 4.500-1.200-4.500-2.700-.9 2.700-.9z" fill="${star}" stroke-width=".9"/>`
  +`<path d="M22.500 33.300l1.200 3.900 4 1.300-4 1.200-1.200 3.200-1.200-3.200-4-1.200 4-1.300z" fill="${star}" stroke-width=".9"/></g>`
  +`<path d="M11.400 38.900h4M29.600 38.900h4" stroke="${l}" stroke-width=".9" stroke-linecap="round"/>`
  +`<path class="eqs" d="${EQG.heng}" transform="translate(22.500 25.600) scale(.069)" fill="#fff"/>`
  +`<g class="eqf">${ring(9.6,10.5,2.4,0,.8)}${ring(26.5,16.8,4.2,0,1.1)}${orb('oa',39.3)}${orb('ob',5.7)}</g></svg>`;
}
function vknightSVG(w){
  const k='vk'+(w?'w':'b');if(svgCache[k])return svgCache[k];
  const f=w?'#CDB8FF':'#2A1747',o=w?'#2B1D4A':'#0C0816',l=w?'#5B33B5':'#C9A6FF',g=w?'#A46BFF':'#C08BFF',e=w?'#F3EAFF':'#E9DBFF',s=SHAPES.n;
  return svgCache[k]=`<svg viewBox="0 0 45 45" aria-hidden="true"><defs><radialGradient id="${k}a" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="${g}" stop-opacity=".45"/><stop offset="1" stop-color="${g}" stop-opacity="0"/></radialGradient></defs><circle cx="22.5" cy="24" r="20" fill="url(#${k}a)"/><g fill="${f}" stroke="${o}" stroke-width="1.5" stroke-linejoin="round">${s.body}</g><g fill="none" stroke="${l}" stroke-width="1.4" stroke-linecap="round">${s.line.replace(/class="eye"/g,`fill="${e}" stroke="none"`)}</g><path d="M24 30.5l2 3.2-2 3.2-2-3.2z" fill="${e}" stroke="${g}" stroke-width=".8"/><path d="M13 9.5l1 1.6-1 1.6-1-1.6zM34 7l.8 1.3-.8 1.3-.8-1.3z" fill="${g}"/></svg>`;
}
/* Wall King: a king under a stone battlement crown */
function wallKingSVG(w){
  const k='wk'+(w?'w':'b');if(svgCache[k])return svgCache[k];
  const f=w?'#DAD5CB':'#46423D',o=w?'#3B3730':'#141210',l=w?'#8E877B':'#8A8378',m=w?'#C3BCAF':'#5A554E';
  return svgCache[k]=`<svg viewBox="0 0 45 45" aria-hidden="true"><g fill="${f}" stroke="${o}" stroke-width="1.4" stroke-linejoin="round">`
    +`<path d="M14 33.5c.3-5.6 1.8-9.6 3.4-12.5h10.2c1.6 2.9 3.1 6.9 3.4 12.5z"/>`
    +`<path d="M12 21.5V9h3.9v3.5h1.8V9h3.9v3.5h1.8V9h3.9v3.5h1.8V9H33v12.5z"/>`
    +`<path d="M11.5 38.5l1.5-5h19l1.5 5z"/><rect x="9.5" y="38" width="26" height="3" rx="1"/></g>`
    +`<g fill="none" stroke="${l}" stroke-width=".9" stroke-linecap="round"><path d="M12.6 17h19.8M17 13v4M27.8 13v4M14.6 17v4M22.5 17v2M30.2 17v4M15.2 27.5h14.6M19.5 21.5v6M25.5 27.5v6M13 36h19"/></g>`
    +`<path d="M20.4 21.3v-2.2a2.1 2.1 0 0 1 4.2 0v2.2z" fill="${o}"/><path d="M12.6 12.8h3.1M19.5 12.8h1.9M25.2 12.8h1.9M30 12.8h2.4" stroke="${m}" stroke-width=".8"/><path d="M22.5 1.8v6.4M19.8 4.4h5.4" stroke="${o}" stroke-width="3" stroke-linecap="round"/><path d="M22.5 1.8v6.4M19.8 4.4h5.4" stroke="#E2B53E" stroke-width="1.5" stroke-linecap="round"/></svg>`;
}
/* Banner Marshal: a turned king whose crown carries a standard flying a red and a blue flag */
function bannerSVG(w){
  const k='bm'+(w?'w':'b');if(svgCache[k])return svgCache[k];
  const g='#E2B53E',f=w?'#FBF8F1':'#2A2622',o='#2A2622',l=w?'#2A2622':'#D9CFBF';
  return svgCache[k]=`<svg viewBox="0 0 45 45" aria-hidden="true"><path d="M24 5.5h13.5l-3.3 4.2 3.3 4.3H24z" fill="#D2463C" stroke="${o}" stroke-width="1.1" stroke-linejoin="round"/><path d="M21 5.5H7.5l3.3 4.2L7.5 14H21z" fill="#3B6FD0" stroke="${o}" stroke-width="1.1" stroke-linejoin="round"/><g fill="${f}" stroke="${o}" stroke-width="1.4" stroke-linejoin="round"><path d="M14.5 34.5c2.3-3.2 3.3-6.5 3.5-10h9c.2 3.5 1.2 6.8 3.5 10z"/><path d="M10.5 39c.4-2.2 1.5-3.7 3.3-4.5h17.4c1.8.8 2.9 2.3 3.3 4.5z"/><rect x="8.5" y="38.6" width="28" height="3" rx="1"/><path d="M16 21.5l-1.5-5.5 4.2 2.2 3.8-3 3.8 3 4.2-2.2-1.5 5.5z"/><rect x="14" y="21.2" width="17" height="3.5" rx="1.7"/></g><path d="M22.5 5v11" stroke="${o}" stroke-width="3.4" stroke-linecap="round"/><path d="M22.5 5v11" stroke="#B08A4A" stroke-width="1.7" stroke-linecap="round"/><path d="M22.5.8l2.2 3.7-2.2 1.7-2.2-1.7z" fill="${g}" stroke="${o}" stroke-width="1" stroke-linejoin="round"/><path d="M14.5 34.7h16" stroke="${l}" stroke-width="1.1" stroke-linecap="round"/></svg>`;
}
/* its first model, in the OG skin */
function bannerOG(w){
  const k='bmo'+(w?'w':'b');if(svgCache[k])return svgCache[k];
  const pal=SKINS.classic[w?'w':'b'],f=pal.fill,o='#2A2622',l=pal.line;
  return svgCache[k]=`<svg viewBox="0 0 45 45" aria-hidden="true"><path d="M33.5 3.5v35" stroke="${o}" stroke-width="2.6" stroke-linecap="round"/><path d="M33.5 3.5v35" stroke="#B08A4A" stroke-width="1.2" stroke-linecap="round"/>`
    +`<path d="M34.3 4.5h8l-2.4 3 2.4 3h-8z" fill="#D2463C" stroke="${o}" stroke-width=".9" stroke-linejoin="round"/><path d="M34.3 11.8h7l-2.1 2.6 2.1 2.6h-7z" fill="#3B6FD0" stroke="${o}" stroke-width=".9" stroke-linejoin="round"/>`
    +`<path d="M19.5 12.5c-2.6-3.2-.6-8.2 4.3-8.6-1.6 1.8-1.7 4.6.2 7.6z" fill="#D2463C" stroke="${o}" stroke-width="1" stroke-linejoin="round"/>`
    +`<g fill="${f}" stroke="${o}" stroke-width="1.4" stroke-linejoin="round"><path d="M12 22.5c0-6.2 3.8-10.5 9-10.5s9 4.3 9 10.5z"/><path d="M11.5 37c.6-6.3 2.6-10 4.2-13.6h10.6c1.6 3.6 3.6 7.3 4.2 13.6z"/><rect x="8.5" y="36.4" width="25" height="3.4" rx="1.1"/></g>`
    +`<g fill="none" stroke="${l}" stroke-width="1.3" stroke-linecap="round"><path d="M14.5 19.8h13M21 12.6v7.2M15 31h12"/></g></svg>`;
}
/* Commander: a turned king with a red mantle for a collar and a crown tipped with two gold orders */
function commanderSVG(w){
  const k='cm'+(w?'w':'b');if(svgCache[k])return svgCache[k];
  const g='#E2B53E',f=w?'#FBF8F1':'#2A2622',o='#2A2622',l=w?'#2A2622':'#D9CFBF',cl=w?'#B8453F':'#7A2621';
  return svgCache[k]=`<svg viewBox="0 0 45 45" aria-hidden="true"><g fill="${f}" stroke="${o}" stroke-width="1.4" stroke-linejoin="round"><path d="M14.5 34.5c2.3-3.5 3.3-7.5 3.5-12h9c.2 4.5 1.2 8.5 3.5 12z"/><path d="M10.5 39c.4-2.2 1.5-3.7 3.3-4.5h17.4c1.8.8 2.9 2.3 3.3 4.5z"/><rect x="8.5" y="38.6" width="28" height="3" rx="1"/><path d="M15.5 17l-3-10.2 5.5 4.5 4.5-7 4.5 7 5.5-4.5-3 10.2z"/></g><path d="M11.5 26c1.8-4.7 5.5-7.5 11-7.5s9.2 2.8 11 7.5c-2.2-.6-3.9-.2-5.2 1.4-1.7-1.7-3.8-2-5.8-.2-2-1.8-4.1-1.5-5.8.2-1.3-1.6-3-2-5.2-1.4z" fill="${cl}" stroke="${o}" stroke-width="1.3" stroke-linejoin="round"/><rect x="14.5" y="16.3" width="16" height="3" rx="1.5" fill="${g}" stroke="${o}" stroke-width="1.1"/><g fill="${g}" stroke="${o}" stroke-width="1"><circle cx="12.5" cy="6" r="1.9"/><circle cx="32.5" cy="6" r="1.9"/></g><path d="M14.5 34.7h16" stroke="${l}" stroke-width="1.1" stroke-linecap="round"/></svg>`;
}
/* its first model, in the OG skin */
function commanderOG(w){
  const k='cmo'+(w?'w':'b');if(svgCache[k])return svgCache[k];
  const pal=SKINS.classic[w?'w':'b'],f=pal.fill,o='#2A2622',l=pal.line,cl=w?'#B8453F':'#7A2621';
  return svgCache[k]=`<svg viewBox="0 0 45 45" aria-hidden="true"><path d="M8.5 39.5c1.6-9.5 5-16.5 14-18.5 9 2 12.4 9 14 18.5z" fill="${cl}" stroke="${o}" stroke-width="1.4" stroke-linejoin="round"/>`
    +`<g fill="${f}" stroke="${o}" stroke-width="1.4" stroke-linejoin="round"><path d="M16.5 39.5c.4-6.5 2.4-11.8 6-14.5 3.6 2.7 5.6 8 6 14.5z"/><circle cx="22.5" cy="16.2" r="4.6"/><path d="M17.8 12.2l1-4.4 2 2.2 1.7-3.4 1.7 3.4 2-2.2 1 4.4z"/><rect x="7.5" y="38.6" width="30" height="3" rx="1"/></g>`
    +`<path d="M26.5 31.5l10-11" stroke="${o}" stroke-width="3.4" stroke-linecap="round"/><path d="M26.5 31.5l10-11" stroke="#E2B53E" stroke-width="1.8" stroke-linecap="round"/><circle cx="36.8" cy="20.2" r="1.6" fill="#E2B53E" stroke="${o}" stroke-width=".8"/>`
    +`<path d="M19.5 33h6M22.5 27v12" stroke="${l}" stroke-width="1.1" stroke-linecap="round"/></svg>`;
}
/* Lawgiver: a turned king whose crown carries a pair of scales */
function lawSVG(w){
  const k='lw'+(w?'w':'b');if(svgCache[k])return svgCache[k];
  const g='#E2B53E',f=w?'#FBF8F1':'#2A2622',o='#2A2622',l=w?'#2A2622':'#D9CFBF';
  const pan=x=>`<path d="M${x} 6.2l-4.2 7.8M${x} 6.2l4.2 7.8" fill="none" stroke="${o}" stroke-width="1.9" stroke-linecap="round"/><path d="M${x} 6.2l-4.2 7.8M${x} 6.2l4.2 7.8" fill="none" stroke="${g}" stroke-width=".8" stroke-linecap="round"/><path d="M${x-5.6} 13.8h11.2a5.6 4.4 0 0 1-11.2 0z" fill="${g}" stroke="${o}" stroke-width="1.1" stroke-linejoin="round"/>`;
  return svgCache[k]=`<svg viewBox="0 0 45 45" aria-hidden="true"><g fill="${f}" stroke="${o}" stroke-width="1.4" stroke-linejoin="round"><path d="M14.5 34.5c2.3-3.2 3.3-6.5 3.5-10h9c.2 3.5 1.2 6.8 3.5 10z"/><path d="M10.5 39c.4-2.2 1.5-3.7 3.3-4.5h17.4c1.8.8 2.9 2.3 3.3 4.5z"/><rect x="8.5" y="38.6" width="28" height="3" rx="1"/><path d="M16 21.5l-1.5-5.5 4.2 2.2 3.8-3 3.8 3 4.2-2.2-1.5 5.5z"/><rect x="14" y="21.2" width="17" height="3.5" rx="1.7"/></g>`
    +`<path d="M22.5 5v11M8.5 6.2h28" stroke="${o}" stroke-width="3.6" stroke-linecap="round"/><path d="M22.5 5v11M8.5 6.2h28" stroke="${g}" stroke-width="1.8" stroke-linecap="round"/>${pan(8.5)}${pan(36.5)}<circle cx="22.5" cy="4.6" r="2.5" fill="${g}" stroke="${o}" stroke-width="1.1"/><path d="M14.5 34.7h16" stroke="${l}" stroke-width="1.1" stroke-linecap="round"/></svg>`;
}
/* Card King: a court card's king as a turned piece: one crown upright, the same one upside down, a sash between them */
function cardSVG(w){
  const k='ck'+(w?'w':'b');if(svgCache[k])return svgCache[k];
  const g='#E2B53E',f=w?'#FBF8F1':'#2A2622',o='#2A2622',l=w?'#2A2622':'#D9CFBF',r='#B3261E';
  const half='<path d="M13.6 17.200L11.4 6.800l6 4.6 5.1-8 5.1 8 6-4.6-2.2 10.400z"/>',gem=`<path d="M22.5 9.400l2.3 3-2.3 3-2.3-3z" fill="${r}" stroke="none"/><circle cx="11.4" cy="6" r="1.5"/><circle cx="22.5" cy="2.9" r="1.7"/><circle cx="33.6" cy="6" r="1.5"/>`;
  return svgCache[k]=`<svg viewBox="0 0 45 45" aria-hidden="true"><g fill="${f}" stroke="${o}" stroke-width="1.4" stroke-linejoin="round"><path d="M10.5 39c.4-2.2 1.5-3.7 3.3-4.500h17.400c1.8.8 2.9 2.3 3.3 4.500z"/><rect x="8.5" y="38.6" width="28" height="3" rx="1"/></g>`
    +`<g fill="${g}" stroke="${o}" stroke-width="1.3" stroke-linejoin="round"><g>${half}${gem}</g><g transform="rotate(180 22.5 18.7)">${half}${gem}</g></g>`
    +`<path d="M13.2 16.100h18.600v5.200H13.200z" fill="${f}" stroke="${o}" stroke-width="1.3" stroke-linejoin="round"/><path d="M13.9 20.600l5-3.800h3.600l-5 3.800zM22.5 20.600l5-3.800h3.600l-5 3.800z" fill="${r}"/><path d="M14.5 36.700h16" stroke="${l}" stroke-width="1.1" stroke-linecap="round"/></svg>`;
}
/* Pincer King: a turned king whose crown is a vice: two flat gold plates closing on a red orb */
function pincerSVG(w){
  const k='pn'+(w?'w':'b');if(svgCache[k])return svgCache[k];
  const g='#E2B53E',f=w?'#FBF8F1':'#2A2622',o='#2A2622',l=w?'#2A2622':'#D9CFBF',r='#B3261E';
  const jaw='<path d="M2.600 9.800h6.400v5.400H2.600z"/><path d="M8.600 1.800h6v21H8.600z" /><path d="M14.600 8.300l2.600 1.500v5.800l-2.600 1.500z"/>';
  return svgCache[k]=`<svg viewBox="0 0 45 45" aria-hidden="true"><g fill="${f}" stroke="${o}" stroke-width="1.4" stroke-linejoin="round"><path d="M14.500 34.500c2.300-2.600 3.300-5.200 3.500-8h9c.2 2.800 1.200 5.400 3.500 8z"/><path d="M10.500 39c.4-2.200 1.500-3.700 3.300-4.500h17.400c1.800.8 2.900 2.300 3.300 4.500z"/><rect x="8.500" y="38.600" width="28" height="3" rx="1"/><path d="M18.600 23.500l1.600-5h4.600l1.600 5z"/><rect x="13" y="23.200" width="19" height="3.600" rx="1.800"/></g>`
    +`<circle cx="22.500" cy="12.600" r="5.900" fill="${r}" stroke="${o}" stroke-width="1.300"/><path d="M19.800 11.200a3.200 3.200 0 0 1 2.400-1.900" fill="none" stroke="#FFD9CF" stroke-width="1.200" stroke-linecap="round"/><g fill="${g}" stroke="${o}" stroke-width="1.300" stroke-linejoin="round">${jaw}<g transform="matrix(-1 0 0 1 45 0)">${jaw}</g></g>`
    +`<path d="M14.500 34.700h16" stroke="${l}" stroke-width="1.100" stroke-linecap="round"/></svg>`;
}
/* Jailer: a turned king whose crown is a birdcage with a small piece shut in it */
function jailerSVG(w){
  const k='jl'+(w?'w':'b');if(svgCache[k])return svgCache[k];
  const g='#E2B53E',f=w?'#FBF8F1':'#2A2622',o='#2A2622',l=w?'#2A2622':'#D9CFBF',bars='M22.500 4.600V22.500M17.300 22.500V11c0-3 2-5.400 5.200-6.400 3.200 1 5.200 3.400 5.200 6.400V22.500M12.400 22.500V13.600c0-5.400 4.200-9 10.100-9s10.100 3.600 10.100 9V22.500M12.600 13.800h19.800';
  return svgCache[k]=`<svg viewBox="0 0 45 45" aria-hidden="true"><path d="M12.400 22.500V13.600c0-5.400 4.200-9 10.100-9s10.100 3.600 10.100 9V22.500z" fill="${w?'#D8CDB6':'#5A5148'}"/><g fill="${w?'#2A2622':'#EFE6D4'}"><circle cx="22.500" cy="13.600" r="2.700"/><path d="M18.800 22.500c.4-3 1.700-4.900 2.500-6.200h2.400c.8 1.300 2.100 3.200 2.500 6.200z"/></g>`
    +`<path d="${bars}" fill="none" stroke="${o}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="${bars}" fill="none" stroke="${g}" stroke-width="1.400" stroke-linecap="round" stroke-linejoin="round"/><circle cx="22.500" cy="3.200" r="1.900" fill="${g}" stroke="${o}" stroke-width="1.100"/>`
    +`<g fill="${f}" stroke="${o}" stroke-width="1.400" stroke-linejoin="round"><path d="M14.500 34.500c2.300-2.600 3.300-5.200 3.500-8h9c.2 2.800 1.200 5.400 3.500 8z"/><path d="M10.500 39c.4-2.200 1.500-3.700 3.300-4.500h17.400c1.800.8 2.900 2.300 3.300 4.500z"/><rect x="8.500" y="38.600" width="28" height="3" rx="1"/><rect x="10.800" y="22.400" width="23.400" height="4.200" rx="1.600"/></g><path d="M14.500 34.700h16" stroke="${l}" stroke-width="1.100" stroke-linecap="round"/></svg>`;
}
/* Foresight: a sharp, minimal king in a see-through frame, a time ring floating over its head (it spins and glows in Flow Mode) */
function foresightSVG(w){
  const k='fo'+(w?'w':'b');if(svgCache[k])return svgCache[k];
  const f=w?'#F1F3F7':'#2B2F3A',o=w?'#2A2F3B':'#0E1016',l=w?'#8FA3C0':'#7E93B4',g='#5EC8F0',au='#E2B53E';
  return svgCache[k]=`<svg viewBox="0 0 45 45" aria-hidden="true"><g class="fring"><ellipse cx="22.5" cy="6.5" rx="8.2" ry="2.6" fill="none" stroke="${g}" stroke-width="1.5"/><path d="M14.6 6.1l2.2-.4M28.2 5.7l2.2.4M22.5 3.9v-.9" stroke="${au}" stroke-width="1.2" stroke-linecap="round"/></g>`
    +`<path d="M22.5 11l9.5 13.5-9.5 4.5-9.5-4.5z" fill="${g}" fill-opacity=".16" stroke="${g}" stroke-width="1" stroke-linejoin="round"/>`
    +`<g fill="${f}" stroke="${o}" stroke-width="1.4" stroke-linejoin="round"><path d="M22.5 13.5l5.5 9.5-2.4 9.5h-6.2L17 23z"/><path d="M12.5 38.5l2.4-6h15.2l2.4 6z"/><rect x="9.5" y="38" width="26" height="3.2" rx=".8"/></g>`
    +`<path d="M22.5 13.5v19M18.7 26.5h7.6M14.9 32.5h15.2" fill="none" stroke="${l}" stroke-width=".9"/></svg>`;
}
/* Luminosity: only what floats, no body and no weapon: six crystal blades and a spire round a burst of light, over a ring of
   light on the ground. White's blades are lit through, black's are dark glass with burning edges */
function luminositySVG(w){
  const k='lu'+(w?'w':'b');if(svgCache[k])return svgCache[k];
  const o=w?'#1B3566':'#050B1C',e=w?'#FFFFFF':'#8FC4FF',a=w?'#7DB4FF':'#5C9BFF',i=w?'#4F86DC':'#4F8BE0';
  const both=x=>x+`<g transform="matrix(-1 0 0 1 45 0)">${x}</g>`;
  const blade=(d,n)=>`<path d="${d}" fill="none" stroke="${o}" stroke-width="2.1"/><path d="${d}" fill="url(#${k}g)" stroke="${e}" stroke-width=".85"/><path d="${n}" fill="none" stroke="${i}" stroke-width=".55" stroke-linecap="round"/>`;
  const wing=(n,d,l)=>`<g class="lumw w${n}">${blade(d,l)}</g>`;
  const ray=[[-76,21,1.3],[-36,22,2],[-19,21,1.4],[19,21,1.4],[36,22,2],[76,21,1.3],[108,22,1.6],[-108,22,1.6],[150,20,1.6],[-150,20,1.6]].map(([r,l,b])=>`<path d="M0 0L${-b} ${-l}H${b}z" transform="translate(22.5 19.5) rotate(${r})"/>`).join('');
  return svgCache[k]=`<svg viewBox="0 0 45 45" aria-hidden="true"><defs><linearGradient id="${k}g" gradientUnits="userSpaceOnUse" x1="23" y1="19.5" x2="42" y2="9">${w?'<stop offset="0" stop-color="#FFFFFF"/><stop offset=".45" stop-color="#A9CCFF"/><stop offset="1" stop-color="#F4F9FF"/>':'<stop offset="0" stop-color="#2F5CB4"/><stop offset=".35" stop-color="#0B1638"/><stop offset="1" stop-color="#152F6E"/>'}</linearGradient>`
    +`<radialGradient id="${k}n" cx=".5" cy=".46" r=".5"><stop offset="0" stop-color="${w?'#2E66F0':'#122C78'}" stop-opacity=".9"/><stop offset=".5" stop-color="${w?'#2B5CE0':'#0D1F5C'}" stop-opacity=".55"/><stop offset="1" stop-color="${w?'#2B5CE0':'#0D1F5C'}" stop-opacity="0"/></radialGradient>`
    +`<radialGradient id="${k}r" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="21"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".95"/><stop offset=".5" stop-color="#CFE2FF" stop-opacity=".75"/><stop offset="1" stop-color="#7FAEFF" stop-opacity="0"/></radialGradient>`
    +`<radialGradient id="${k}c" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".38" stop-color="#F3F8FF" stop-opacity=".95"/><stop offset=".62" stop-color="#8DBBFF" stop-opacity=".55"/><stop offset="1" stop-color="#5E95FF" stop-opacity="0"/></radialGradient></defs>`
    +`<circle cx="22.5" cy="22.5" r="22.5" fill="url(#${k}n)"/><g class="lumaura" fill="url(#${k}r)">${ray}</g><g class="lumring">`
    +`<ellipse cx="22.5" cy="39" rx="14.5" ry="4.3" fill="#0B1738" fill-opacity=".85" stroke="${o}" stroke-width="1"/><ellipse cx="22.5" cy="39" rx="12.8" ry="3.4" fill="none" stroke="${e}" stroke-width=".9"/><ellipse cx="22.5" cy="39" rx="8.4" ry="2" fill="none" stroke="${a}" stroke-width=".8"/></g>`
    +`<path d="M18 36.6h9L22.5 42z" fill="${e}" stroke="${a}" stroke-width=".7" stroke-linejoin="round"/><g class="lumf" stroke-linejoin="round">`+both(
      wing(3,'M25.4 22.4L32 25.8 39 35.8 30.6 30.8 25.6 25z','M27.6 24.6L32 28.4 35.6 32.6')
      +wing(2,'M25 18.8L30.6 19.4 37.4 22.4 29.6 22.2z','M27.6 20.4L33 21.6')
      +wing(1,'M25.4 14.6L31.8 11.9 35.6 7.9 43.7 3.9 39.4 10.9 34.4 14 28.2 17.8 25.8 17.8z','M28 15.7L33.8 12.4 36.9 9.4 40.6 6.9'))
    +blade('M22.5 1.6L24.6 11.6 23.7 17.6H21.3L20.4 11.6z','M22.5 6.5V15')
    +`<circle cx="22.5" cy="19.5" r="8.6" fill="url(#${k}c)"/><path class="lumcore" d="M22.5 10.6L23.8 18.2 31.4 19.5 23.8 20.8 22.5 28.4 21.2 20.8 13.6 19.5 21.2 18.2z" fill="#FFFFFF"/><circle cx="22.5" cy="19.5" r="3.1" fill="#FFFFFF"/></g></svg>`;
}
/* Luminosity's seal, about the origin and 98 units from centre to star tip: three stars, three flame arcs and three discs on a chain */
const LUM_SEAL=(()=>{
  const by3=(x,n=3)=>Array.from({length:n},(_,i)=>`<g transform="rotate(${i*360/n})">${x}</g>`).join('');
  const chain=s=>{let d='';for(let i=0;i<=24;i++){const t=i/24;d+=(i?'L':'M')+(-20.5+41*t).toFixed(1)+' '+(-19.5+s*2*Math.sin(t*Math.PI*4)).toFixed(1)}return`<path d="${d}"/>`};
  const disc=(x,y,g)=>`<g transform="translate(${x} ${y})"><circle r="12.3" class="d"/>${g}</g>`;
  return`<g class="s1">${by3('<path d="M0-98C1.5-75 3.5-62 15-57C6-54 2.5-48 0-35C-2.5-48-6-54-15-57C-3.5-62-1.5-75 0-98z"/><path d="M-9-7C-10-18-2-26 6-25C11-22 14-17 13-12C9-17 3-17 0-12C-2-8-2-6-3-1C-6-3-8-4-9-7z"/>')}</g>`
    +`<g class="s2">${by3('<path d="M-38 45.5C-14 53 14 53 38 45.5C22 59-22 59-38 45.5z"/><path d="M-46 50.5C-34 51-28 53-21 57C-11 57-5 61-6 69C-10 66-14 68-27 66C-20 65-15 63-14 61.5C-24 61-30 53-46 50.5z"/><path d="M1 57L8 57C4 63 5 69 1 76C0 69 3 64 1 57z"/><path d="M42 51.5C28 56 18 58 12 64C18 66 22 63 28 62C20 69 14 70 8 69C8 64 12 58 22 56C28 55 32 53 42 51.5z"/><path d="M6 71.5L10.5 76 7 80 5 90 4.5 79z"/>')}</g>`
    +`<g class="s3">${by3(chain(1)+chain(-1))}</g><g class="s4">`
    +disc(-33.8,-19.5,by3('<path d="M0-1C3-3 4-7 1-10C7-8 7-2 1 1z"/>',6))+disc(33.8,-19.5,'<path d="M-2-9.6A9.8 9.8 0 1 1-2 9.6A10.6 10.6 0 0 0-2-9.6z"/>')
    +disc(0,39,by3('<path d="M0-1C-6-2-7-9-1-10C5-10.5 6-4.5 1.5-4C3.5-7-.5-8.2-2-6C-3-4-1.5-2 0-1z"/>'))+`</g>`;
})();
/* the blade of light that falls on a target: point at the origin, 100 units long, straight up */
const LUM_SWORD='<path class="sb" d="M0 0L-4.2-13-2.8-18.8-4.8-21-2.8-24V-44L-3.9-51-7.2-57.4-7.5-61.5-2.5-62-7.7-65-6.5-68-7.7-68.6-10-79 -7-76.5-5.6-73-4.8-75-1.8-76.2V-94.4L-3-96-3.8-99.6-1.2-98 0-100 1.2-98 3.8-99.6 3-96 1.8-94.4V-76.2L4.8-75 5.6-73 7-76.5 10-79 7.7-68.6 6.5-68 7.7-65 2.5-62 7.5-61.5 7.2-57.4 3.9-51 2.8-44V-24L4.8-21 2.8-18.8 4.2-13z"/><path class="sl" d="M0-3L-2.4-13 0-19 2.4-13zM-1.5-24H1.5V-32H-1.5zM-1.8-37H1.8V-46L3-53H-3L-1.8-46z"/><path class="sf" d="M0-84L1.4-73.4 14-72 1.4-70.6 0-60-1.4-70.6-14-72-1.4-73.4z"/>';
/* the state of a king's upgrade. In the three-kings mode the white kings differ, so the square tells which one it is; without a square it is the one the last move took */
const monOf=(p,q)=>C.typ(p)==='k'&&G.v&&G.v.kd&&G.st&&G.st.kx?G.st.trio&&C.isW(p)?q>=0&&G.st.trio.find(x=>x.q===q)||G.lostK||G.st.kx.w:G.st.kx[C.isW(p)?'w':'b']:null;
const KING_SVG={p:princeSVG,l:luminositySVG,o:foresightSVG,c:commanderSVG,h:bannerSVG,m:wallKingSVG,e:lawSVG,s:cardSVG,n:pincerSVG,j:jailerSVG,f:sealerSVG,v:crownSVG},KING_OG={c:commanderOG,h:bannerOG,f:sealerOG};
const kingSVG=(t,w,l,skin)=>(skin==='rul'&&t==='v'?rulerSVG:skin==='og'&&KING_OG[t]||KING_SVG[t])(w,l);
const kingSkin=t=>t==='v'?regal()?'rul':'':K.skin['K'+t]; /* what our own king wears */
/* an upgraded king's skin is kept under K and its letter (Kc): only the OG one, for the three that have it */
const armSVG=p=>rawSVG(p).replace('</svg>',PLATE+'</svg>');
const pieceSVG=(p,q)=>{if(C.typ(p)==='þ')return q>=0&&G.st&&G.st.board[q]===p&&G.st.fl&&G.st.fl[q]&1?armSVG(p):rawSVG(p);if(q>=0&&G.v&&G.v.kd&&G.st&&G.st.board[q]===p&&C.awk(G.st,q))return awkSVG(p);const x=monOf(p,q),w=C.isW(p);return x&&KING_SVG[x.t]?kingSVG(x.t,w,x.l,G.skinSides&&G.skinSides.includes(w?'w':'b')?kingSkin(x.t):''):C.typ(p)==='e'&&G.v&&G.v.kd&&G.st?mimicSVG(w,G.st.nu&&G.st.nu[q]?'p':G.st.mi[w?'w':'b'],skinOf(p)):rawSVG(p,skinOf(p))};
const kingIcon=t=>KING_SVG[t]?kingSVG(t,true,1,kingSkin(t)):sk('K');

/* ---------- Settings ---------- */
const VARIANTS={
  classic:{name:'คลาสสิก',hint:'กติกาหมากรุกสากลครบ ทั้งเข้าป้อม กินผ่าน และเลื่อนขั้น'},
  siege:{name:'ชิงบัลลังก์',hint:'ฝ่ายบุกส่งหมากขึ้นบัลลังก์แล้วรอด 1 ตา ฝ่ายป้องกันต้านให้ครบ '+C.VARIANTS.siege.siege.N+' ตา'},
  isle:{name:'เกาะจม',hint:'น้ำขึ้นทุก '+C.TIDE+' ครั้งเดิน ขอบกระดานจมไปพร้อมหมากที่ยืนอยู่ จนเหลือ 4x4'},
  trio:{name:'สามราชา',hint:'ขาว 18 ตัวมีราชาพิเศษ 3 ตัว เดินตาละ 2 ครั้ง ดำ 37 ตัว เดินตาละ 1 ครั้ง'},
  horde:{name:'ซอมบี้',hint:'ทัพของเราอยู่กลางกระดาน ซอมบี้มาจากทุกทิศ เอาคิงให้รอดจนครบตา'},
  war:{name:'Totally War',hint:'หมากฝั่งละสองเท่า เบี้ยเดินแรกได้ 1 ถึง 3 ช่อง ไม่มีเข้าป้อม'},
};
const LEVELS=[
  {name:'มือใหม่',hint:'เดินมั่วบ่อยมาก เหมาะกับคนเพิ่งหัดเล่น',classic:{depth:1,noise:420,blunder:.45,timeMs:600},
    war:{depth:1,noise:420,blunder:.45,timeMs:900},warHint:'เดินมั่วบ่อยมาก'},
  {name:'ง่าย',hint:'มองแค่ตาเดียว พลาดบ่อย',classic:{depth:1,noise:200,blunder:.2,timeMs:700},
    war:{depth:1,noise:200,blunder:.2,timeMs:1000},warHint:'มองแค่ตาเดียว พลาดบ่อย'},
  {name:'ปานกลาง',hint:'มองล่วงหน้า 2 ตา พลาดบ้าง',classic:{depth:2,noise:90,blunder:.06,timeMs:900},
    war:{depth:2,noise:90,blunder:.06,timeMs:1500},warHint:'มองล่วงหน้า 2 ตา พลาดบ้าง'},
  {name:'ยาก',hint:'มองล่วงหน้า 3 ตา พลาดนาน ๆ ครั้ง',classic:{depth:3,noise:30,timeMs:1200},
    war:{depth:4,noise:25,timeMs:2500},warHint:'มองล่วงหน้า 4 ตา พลาดนาน ๆ ครั้ง'},
  {name:'เซียน',hint:'คิดราว 3 วินาทีต่อตา',classic:{depth:30,timeMs:3000},
    war:{depth:30,timeMs:8000},warHint:'คิดราว 8 วินาทีต่อตา เต็มกำลัง'},
];
for(const l of LEVELS)l.siege=l.isle=l.trio=l.horde=l.classic;
/* the zombie mode: its three levels, how many turns to live through, and the gold for doing so */
const HLV=[{name:'ง่าย',hint:'ฝูงเล็ก ไม่มีเกราะ'},{name:'กลาง',hint:'ฝูงใหญ่ขึ้น คลื่นใหญ่มีซอมบี้ใส่เกราะ ต้องตี 2 ครั้ง'},{name:'ยาก',hint:'มีเกราะ และติดเชื้อ: หมากเราที่โดนกินลุกขึ้นมาเป็นซอมบี้'}],HTURN=[15,25,40];
const HPAY=[[20,35,55],[45,80,140],[80,150,250]],hordePay=(lv,n)=>HPAY[lv-1][Math.max(0,HTURN.indexOf(n))];
/* which of the two armies of the kingdom a mode takes: the big board has one of its own */
const armyVar=v=>v==='war'?'war':'classic';
const SPEEDS=[{id:'slow',name:'ช้า',ms:1600},{id:'normal',name:'ปกติ',ms:650},{id:'fast',name:'เร็ว',ms:120}];
const store={del(k){try{localStorage.removeItem(k)}catch(e){}},get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const DEF={hordeLv:1,hordeN:15,trioPick:'rand',trioK:'',variant:'classic',army:'std',botArmy:'fair',mode:'bot',side:'w',level:1,levelW:3,levelB:3,tc:'0',autoFlip:true,speed:'normal',cam:true,voice:true,sfx:true};
let settings=Object.assign({},DEF,store.get('chess.settings',{}));
if(!VARIANTS[settings.variant])settings.variant='classic';
if(!['bot','2p','bvb'].includes(settings.mode))settings.mode='bot';
const saveSettings=()=>store.set('chess.settings',settings);
if(!['std','k','pick'].includes(settings.army))settings.army='std';
if(!['same','std','fair','rand'].includes(settings.botArmy))settings.botArmy='fair';
if(!settings.fair1){settings.fair1=1;if(settings.botArmy==='same')settings.botArmy='fair'} /* 'same' was the default before the fair army came: moved over once */
if(settings.army==='pick')settings.variant='classic';
/* the kings that may be fielded three at a time: every one but the plain king and FATE SEALER, bought or not */
const TRIO_POOL='pvmhcolesnj',trioOK=s=>typeof s==='string'&&s.length===3&&new Set(s).size===3&&[...s].every(t=>TRIO_POOL.includes(t));
const trioRand=()=>{const L=[...TRIO_POOL],o=[];while(o.length<3)o.push(L.splice(Math.floor(Math.random()*L.length),1)[0]);return o.join('')};
if(![1,2,3].includes(settings.hordeLv))settings.hordeLv=1;if(!HTURN.includes(settings.hordeN))settings.hordeN=15;
if(!['rand','pick'].includes(settings.trioPick))settings.trioPick='rand';
settings.trioK=[...new Set(String(settings.trioK||''))].filter(t=>TRIO_POOL.includes(t)).slice(0,3).join('');
const myName=(()=>{const n=(store.get('ws.prefs',{})||{}).name;return n&&String(n).trim()?String(n).trim().slice(0,24):'คุณ'})();

/* ---------- My Kingdom: gold, hired units, skins and the army line-up (kept on this device) ---------- */
const UNITS={
  a:{name:'นักธนู',price:200,cap:2,move:'เดินหน้าทีละ 1 ช่อง ถึงแถวสุดท้ายของศัตรูแล้วเดินอีกครั้งจะวาปกลับแถวบ้าน',
    skill:'เลือกคู่หูก่อน (ใช้ 1 ตา) แล้วยิงศัตรูที่อยู่รอบตัวคู่หูได้โดยไม่ต้องเข้าไปใกล้',flaw:'ยิงช่องไหนแล้วยิงช่องนั้นซ้ำไม่ได้ทั้งเกม และกินหมากด้วยการเดินไม่ได้'},
  z:{name:'พลหอก',price:150,cap:2,move:'เดินหน้า 1 ถึง 2 ช่อง ซ้าย ขวา 1 ช่อง หรือถอยทแยง 1 ช่อง กินด้วยท่าเดินนี้ได้',
    skill:'แทงศัตรูที่อยู่ติดตัวได้รอบตัวโดยไม่ต้องขยับ ถ้ามีตัวที่สองเรียงต่อในแนวเดียวกันจะทะลุไปโดนทั้งสองตัว คิงศัตรูที่ยืนติดพลหอก (ทั้ง 8 ทิศ) หรือมีเบี้ยของมันบังอยู่ตัวเดียวในแนวเดียวกัน ถือว่าถูกรุก',flaw:'แทงได้แค่ระยะประชิด'},
  c:{name:'เนโครแมนเซอร์',price:220,cap:1,move:'เดินทแยงซ้ายบน ขวาบน 1 ถึง 2 ช่อง หรือถอยทแยง 1 ช่อง ถึงแถวสุดท้ายของศัตรูจะวาปไปจุดที่มีการตายล่าสุด',
    skill:'กินศัตรูแล้วตัวนั้นลุกเป็นฝั่งเราถาวร หรือใช้ 1 ตาปลุกศพหมาก (ฝ่ายไหนก็ได้) ที่อยู่ห่างไม่เกิน 2 ช่องมาเป็นฝั่งเรา 3 ตา หมากแต้มต่ำกว่า 5 กลับมาเป็นตัวเดิม เบี้ยและตัวแต้ม 5 ขึ้นไปกลับมาเป็นทหารคืนชีพ',flaw:'ตัวที่คืนชีพกินหมากที่แต้มสูงกว่าตัวมันเองไม่ได้ (จึงรุกคิงไม่ได้) แต่ตัวเนโครแมนเซอร์เองกินได้ทุกตัว ศพปลุกได้ครั้งเดียว'},
  s:{name:'ซัมมอนเนอร์',price:260,cap:1,move:'กระโดดไปช่องที่ห่าง 2 ช่องรอบตัว ลงช่องติดตัวไม่ได้ กินได้เฉพาะหมากแต้มต่ำกว่า 4',
    skill:'วาปหมากฝั่งเราที่แต้มต่ำกว่า 4 (เบี้ย ม้า บิชอป นักธนู พลหอก นักรบ บาบาเลี่ยน นักวางกับดัก สไลม์ ถังดินปืน) จากที่ไหนก็ได้มาลงรอบตัว ตาละ 2 ตัว วางลงแล้วรุกคิงทันทีไม่ได้',flaw:'กินเรือ ควีน เนโครแมนเซอร์ ซัมมอนเนอร์ พาลาดิน แอสซาซิน แม่เหล็ก ตัวเลียนแบบ ทั่งฟ้า ดาวเสาร์ ปืนใหญ่ กงล้อไฟไม่ได้ รุกคิงไม่ได้ และเรียกหมากแต้ม 4 ขึ้นไปไม่ได้'},
  w:{name:'นักรบ',price:100,cap:2,front:true,move:'เดินหน้า 1 หรือ 2 ช่องได้ทุกเมื่อ ถอยหลังตรง 1 ช่อง ไปซ้ายขวาไม่ได้',
    skill:'กินได้ทั้งทแยงหน้า 1 ช่องแบบเบี้ย และตรงหน้า 1 ช่อง ยืนแทนเบี้ยในแถวหน้า',flaw:'ถึงแถวสุดท้ายแล้วไม่เลื่อนขั้น'},
  y:{name:'บาบาเลี่ยน',price:140,cap:2,move:'เดินและกิน 1 ช่องรอบตัวแบบคิง',
    skill:'คลั่งเลือด: กินศัตรูที่ไม่มีพวกคุ้มกันได้แล้วเดินอีกตา และพุ่งไกลขึ้นทุกครั้งที่กิน (2 ช่อง แล้ว 3 ช่อง แนวตรงหรือทแยง ข้ามหมากไม่ได้) จะกินต่อ ถอยไปช่องว่าง หรือหยุดก็ได้ ถ้าแนวพุ่งถึงคิง คิงไม่ตายแต่หมากที่อยู่ใกล้คิงที่สุดตายแทน แล้วคอมโบจบ',flaw:'กินตัวที่มีพวกคุ้มกันแล้วคอมโบจบทันที จบคอมโบแล้วหมดแรง ตาถัดไปขยับไม่ได้ (และไม่คุมช่องรอบตัว)'},
  l:{name:'พาลาดิน',price:180,cap:2,move:'เดินและกินแนวตรง หน้า หลัง ซ้าย ขวา 1 ถึง 2 ช่อง',
    skill:'ออร่าคุ้มกัน: หมากฝั่งเราที่ยืนด้านหลัง (ฝั่งบ้านเรา) หรือติดซ้ายขวาของพาลาดิน 1 ช่อง จะไม่ถูกกินด้วยวิธีใดเลย',flaw:'ตัวพาลาดินเองโดนกินได้ พาลาดิน 2 ตัวที่ยืนข้างกันไม่คุ้มกันเอง และคิงที่อยู่ในโล่ยังโดนรุกได้'},
  i:{name:'แอสซาซิน',price:300,cap:1,move:'กระโดดทแยง 2 ช่อง (ข้ามหมากได้) หรือเดินตรง 1 ช่อง กินด้วยท่าเดินนี้ได้',
    skill:'ใช้ 1 ตาเพื่อล่องหน จะซ่อนที่เดิมหรือแอบขยับไปช่องว่างติดตัวในตาเดียวกันก็ได้: ศัตรูเห็นแค่จุดที่หายตัวไป ระหว่างล่องหนเดินได้ 1 ช่องรอบตัว และแทงศัตรูที่อยู่ติดกัน (ยกเว้นคิง) แล้วปรากฏตัวทันที',flaw:'ศัตรูเดินมาทับช่องที่ซ่อนอยู่จะตาย ล่องหนได้นานสุด 5 ตา ใช้ได้ครั้งเดียวจนกว่าจะกินหมากได้อีก'},
  t:{name:'นักวางกับดัก',price:160,cap:2,move:'เดินและกิน 1 ช่องแบบ + (หน้า หลัง ซ้าย ขวา)',
    skill:'ใช้ 1 ตาวางกับดักบนช่องว่างติดตัว (8 ช่อง) มีได้ครั้งละ 2 อัน ศัตรูมองไม่เห็นตำแหน่ง รู้แค่ว่าวางแล้วกี่อัน ศัตรูที่เดินมาเหยียบหรือวิ่งผ่านจะหยุดตรงนั้นและติดอยู่ 2 ตา ตัวที่เคยติดแล้วมาโดนอีกครั้งตายทันที',flaw:'กับดักใช้ได้ครั้งเดียวต่ออัน ม้าและตัวที่กระโดดข้ามไปได้ คิงเหยียบแล้วกับดักพังโดยคิงไม่ติด'},
  m:{name:'สไลม์',price:140,cap:2,move:'เดินและกิน 1 ช่องรอบตัวแบบคิง',
    skill:'ถูกกินแล้วแตกเป็นสไลม์จิ๋ว 2 ตัวบนช่องว่างข้างๆ สไลม์จิ๋วเดินหน้าหรือไปข้างๆ 1 ช่อง กินทแยงหน้า และเดินมาทับกันเพื่อรวมร่างเป็นสไลม์ตัวใหญ่ได้',flaw:'สไลม์จิ๋วตายแล้วตายเลย ถอยไม่ได้ และไม่เลื่อนขั้น ถ้ารอบตัวไม่มีช่องว่างจะไม่แตกตัว'},
  d:{name:'ถังดินปืน',price:100,cap:2,move:'เดินหน้าหรือไปข้างๆ 1 ช่อง กินไม่ได้',
    skill:'โดนกินเมื่อไหร่ระเบิดทันที ใช้ 1 ตาจุดชนวนก็ได้ แล้วจะระเบิดเองหลังศัตรูเดิน 1 ตา ศัตรูที่ติดถังหนีได้แค่ 1 ช่อง ศัตรูทุกตัวใน 3x3 ตาย รวมตัวที่มากินด้วย ยกเว้นคิง ไม่โดนพวกเดียวกัน',flaw:'กินไม่ได้และรุกคิงเองไม่ได้ จุดแล้วขยับไม่ได้ ศัตรูมีเวลาหนี 1 ตา คิงมากินได้ไม่ตาย และตัวที่โจมตีจากไกลโดยไม่เดินมาทับจะไม่โดน'},
  g:{name:'แม่เหล็ก',price:200,cap:2,move:'เดิน 1 ช่องรอบตัวแบบคิง กินไม่ได้',
    skill:'ใช้ 1 ตาดูดเข้าหรือผลักออก 1 ถึง 2 ช่อง กับหมากตัวแรกในแนวตรงหรือทแยงที่ห่างไม่เกิน 4 ช่อง ได้ทั้งศัตรูและพวกเรา ศัตรูที่โดนลากไปทับกับดักจะติดกับดัก',flaw:'กินไม่ได้และรุกคิงเองไม่ได้ ลากคิงไม่ได้ ลากผ่านตัวอื่นหรือกำแพงไม่ได้ และตัวที่โดนลากยังเดินได้ปกติในตาถัดไป'},
  e:{name:'ตัวเลียนแบบ',price:240,cap:1,move:'เดินและกินแบบหมากที่ศัตรูเพิ่งใช้ล่าสุด เริ่มเกมเป็นเบี้ย',
    skill:'รูปร่างเปลี่ยนตามหมากที่ศัตรูเพิ่งใช้ รุกคิงได้ ถ้าเป็นบิชอป เรือ หรือควีน จะไปได้ไกลแค่ 30% ของกระดาน (2 ช่องบนกระดานเล็ก 4 ช่องบนกระดานใหญ่)',flaw:'ลอกแค่ท่าเดินและท่ากิน ไม่ได้สกิล ศัตรูเลือกได้ว่าจะให้เราเป็นตัวอะไร และไม่เลื่อนขั้น'},
  f:{name:'ทั่งฟ้า',price:210,cap:1,move:'เดินและกิน 1 ช่องรอบตัวแบบคิง',
    skill:'ใช้ 1 ตาลอยขึ้นฟ้า แล้วเล็งช่องที่ห่าง 2 หรือ 3 ช่องในแนวตรงหรือทแยง (ข้ามหมากและกำแพงได้) ศัตรูมีเวลา 1 ตา แล้วทั่งจะตกลงมาหลังเราเดินตาถัดไป ใครยืนอยู่ตรงนั้นตาย ช่องที่เล็งถือว่าเราคุมอยู่ คิงศัตรูเดินเข้าไม่ได้',flaw:'ศัตรูเห็นช่องที่เล็ง หมากฝั่งเราเดินเข้าช่องนั้นไม่ได้ ตอนลอยอยู่ไม่ได้คุมช่องอื่น ถ้าลงไม่ได้ (พาลาดินคุ้มกัน ธงรับ กำแพง คริสตัล) จะกลับไปที่เดิม'},
  o:{name:'ดาวเสาร์',price:190,cap:2,move:'เดินและกินแนวตรง 1 ช่อง หรือทแยงไม่เกิน 3 ช่อง (6 ช่องบนกระดานใหญ่)',
    skill:'วงโคจร: ขอบซ้ายกับขอบขวาของกระดานต่อกัน เดินออกขอบหนึ่งแล้วโผล่อีกขอบได้ กินและรุกคิงข้ามขอบได้',flaw:'ข้ามหมากไม่ได้ แนวตรงไปได้ทีละช่อง ทแยงสั้นกว่าบิชอป และขอบบนกับขอบล่างไม่ต่อกัน'},
  h:{name:'ปืนใหญ่',price:200,cap:2,move:'เดินแนวตรง 1 ถึง 3 ช่อง แต่กินด้วยท่าเดินนี้ไม่ได้',
    skill:'ยิงข้ามหัว: กินศัตรูในแนวตรงที่ห่างไม่เกิน 7 ช่องได้ เมื่อมีหมากของเราคั่นอยู่ตรงกลางตัวเดียวพอดี ยิงแล้วปืนใหญ่ไปยืนช่องนั้นแทน รุกคิงด้วยวิธีเดียวกันได้',flaw:'ไม่มีหมากเราคั่นก็ยิงไม่ได้ ยิงตัวที่อยู่ติดกันไม่ได้ และศัตรูแก้การรุกได้ด้วยการกินตัวที่คั่นหรือเอาหมากมาขวางเพิ่ม'},
  x:{name:'กงล้อไฟ',price:220,cap:2,move:'เดินและกินแนวตรง 1 ถึง 3 ช่อง',
    skill:'ทางไฟ: ช่องที่กงล้อออกมาและช่องที่กลิ้งผ่านติดไฟ 1 ตา หมากศัตรูเข้าหรือวิ่งผ่านไม่ได้ (ม้ากระโดดข้ามได้ คิงเดินลุยได้) หมากเราผ่านได้ตามปกติ ไฟกั้นแนวเรือ บิชอป และควีนของศัตรูได้',flaw:'ข้ามหมากไม่ได้ ไฟอยู่แค่ตาเดียว และศัตรูที่ยืนอยู่ก่อนแล้วไม่โดนอะไร'},
  ç:{name:'โซ่วิญญาณ',price:170,cap:2,move:'เดินและกิน 1 ช่องรอบตัวแบบคิง',
    skill:'ใช้ 1 ตาผูกศัตรูที่ห่างไม่เกิน 3 ช่อง (ค่าไม่เกิน 5 แต้ม ยกเว้นคิงและควีน) ถ้าโซ่ตาย ตัวที่ผูกไว้ตายตามทันที ผูกได้ทีละตัว เปลี่ยนเป้าได้',flaw:'ตัวที่โดนผูกยังเดินได้ปกติ เดินห่างจากโซ่เกิน 4 ช่องเมื่อไรโซ่ขาด ผูกตัวที่พาลาดินคุ้มกันอยู่ไม่ได้ และธงรับช่วยให้รอดได้ 1 ครั้ง'},
  ø:{name:'หมากฮอส',price:140,cap:2,front:true,move:'เดินทแยง 1 ช่องได้ทั้ง 4 ทิศ กินด้วยท่าเดินนี้ไม่ได้',
    skill:'กินโดยกระโดดข้ามศัตรูที่อยู่ติดกันไปลงช่องว่างด้านหลัง กระโดดต่อได้สูงสุด 3 ตัวในตาเดียว กระโดดข้ามพวกเดียวกันได้ด้วย (ไม่กิน ครั้งเดียว) ถึงแถวสุดท้ายกลายเป็นฮอส เดินทแยงไกลแค่ไหนก็ได้และกระโดดกินจากระยะไกลได้',flaw:'อยู่ได้เฉพาะแถวหน้า (แทนเบี้ย) ช่องหลังศัตรูไม่ว่างก็กินไม่ได้ กินได้แค่แนวทแยง และเลื่อนเป็นควีนไม่ได้'},
  æ:{name:'เครื่องเหวี่ยง',price:230,cap:1,move:'เดินและกิน 1 ช่องรอบตัวแบบคิง',
    skill:'ใช้ 1 ตาเหวี่ยงหมากเราที่ติดกันข้ามหัวไปทิศตรงข้าม ยิ่งเบายิ่งไกล (1 แต้มไป 4 ช่อง 2 ถึง 3 แต้มไป 3 ช่อง 4 ถึง 5 แต้มไป 2 ช่อง) ตกใส่ศัตรูที่แต้มไม่เกินกระสุน +2 ตายทั้งคู่ ตกช่องว่างยืนต่อ แล้วพัก 1 ตา',flaw:'กระสุนที่โดนเป้าตายไปด้วย เบี้ยต้องตกใส่ศัตรูเท่านั้น เหวี่ยงใส่คิงไม่ได้ และเหวี่ยงควีน Equinox กับ Void Knight ไม่ได้'},
  ï:{name:'สายล่อฟ้า',price:150,cap:1,front:true,move:'เดิน 1 ช่องรอบตัวแบบคิง กินไม่ได้',
    skill:'ติดตัวตลอด: ศัตรูตัวไหนกินสายล่อฟ้าได้ในตานี้ ตัวนั้นกินตัวอื่นไม่ได้ (คิงไม่ติดล่อ) เดินไปช่องว่างได้ตามปกติ',flaw:'กินไม่ได้และรุกคิงไม่ได้ ถ้าไม่มีใครคุ้มกันก็โดนกินฟรี ศัตรูตัวที่กินสายล่อฟ้าไม่ถึงไม่ติดล่อ และอยู่ได้เฉพาะแถวหน้าแทนเบี้ย'},
  ü:{name:'ประตูหมุน',price:200,cap:1,move:'เดินและกิน 1 ช่องรอบตัวแบบคิง หรือเดินตรง 2 ช่องไปช่องว่าง',
    skill:'ใช้ 1 ตาหมุนทุกตัวใน 8 ช่องรอบประตูไป 1 หรือ 2 ช่อง ตามเข็มหรือทวนเข็ม โดนทั้งสองฝ่าย ใช้เปิดแนวรุกหรือดึงศัตรูออกจากที่ซ่อนได้',flaw:'ห้ามหมุนสองตาติดกัน อยู่ชิดขอบกระดานหมุนไม่ได้ และติดขัดถ้ารอบตัวมีคิงศัตรู กำแพง ไฟหรือคริสตัลของศัตรู ตัวที่ถูกตรึง หรือเบี้ยจะไปอยู่แถวแรกหรือแถวสุดท้าย'},
  ë:{name:'Equinox',price:500,cap:1,move:'เดินและกิน 1 ถึง 2 ช่องได้ทั้ง 8 ทิศ ข้ามหมากไม่ได้',
    skill:'',lore:'The force that exists between [陰NEGATIVE陰] and [陽POSITIVE陽].<br>The armony between [衡BALANCE衡] and [無NOTHINGNESS無].<br>Something that is made up of the concept itself. Constant and Absolute. Immutable and Everstill.<br>Forever only [纯PURE纯] [荣GLORY荣].<br>Forever the [终END终] and the [始BEGINNING始].',
    flaw:'ไม่มีสกิลโจมตีตรง ๆ ทุกสกิลใช้ทั้งตา และถ้าตาย ความคืบหน้าทั้งหมดหายไป'},
};
/* king upgrades: bought once in My Kingdom, chosen per board for "ทัพของฉัน" */
const VOID_LORE="They ripped me from the fabric of their world and stitched their peace with my absence. They thought they'd sealed me away, but merely gave me time to sharpen my hatred. One day, they'll remember why they once knelt at my feet.";
const KINGS={
  p:{name:'เจ้าชาย',price:250,move:'เดิน 1 ช่องรอบตัวแบบคิง หรือกระโดดแบบม้า กินด้วยท่าเดินนี้ได้',
    skill:'คิงที่คล่องตัว หนีการรุกได้หลายทาง และกระโดดข้ามหมากได้',flaw:'กระโดดแบบม้าได้เฉพาะตอนที่ยังมีหมากฝั่งเราอยู่แถวหน้าเจ้าชาย ไม่มีทัพคุ้มกันข้างหน้าก็เดินได้แค่แบบคิง ไปถึงแถวของหมากฝั่งเราที่ไปไกลที่สุดไม่ได้ ต้องอยู่ข้างหลังเสมอ ถ้าเลยแถวนั้นไปแล้ว (หมากข้างหน้าตาย) ถอยหลังหรือออกข้างได้อย่างเดียว เข้าป้อมไม่ได้'},
  l:{name:'Luminosity',price:600,move:'เดิน 1 ช่องรอบตัวแบบคิง เข้าป้อมไม่ได้',
    skill:'Attack King: มี 5 สกิล ใช้ได้ตาละ 1 สกิล Blinding Witness (1 ครั้งต่อเกม): กำจัดศัตรูรอบตัว 2 ตัวพร้อมกัน Brilliance (1 ครั้งต่อเกม): ลำแสงตรงหรือทแยงไกล 4 ช่อง และรุกคิงได้ตราบใดที่ยังไม่ใช้ Annihilate: กำจัดตัวที่ติดกันโดยไม่ขยับ Lightspeed: พุ่ง 2 ช่อง Prism: คริสตัล 3x3 ขังศัตรูข้างในไม่ให้ขยับ และกันศัตรูเข้าหรือผ่าน 1 ตา',
    lore:'"A King does not need to hide behind his army. He is the weapon that leads it." ราชันที่ไม่จำเป็นต้องซ่อนตัวอยู่หลังกองทัพ เพราะตัวเขาเองคืออาวุธที่นำทัพ',
    flaw:'ไม่มีเรือฝั่งซ้าย: ช่องนั้นเป็นเบี้ย (วางทหารจ้างแทนได้ในทัพของฉัน) เข้าป้อมไม่ได้ ใช้สกิลแล้วเสียตาเดิน สกิลใหญ่ใช้ได้ครั้งเดียว ใช้หมดแล้วเหลือแค่การเดินพื้นฐาน ไม่มีโล่หรือการยกเลิกการโจมตี ถูกรุกและรุกจนได้เหมือนคิงทั่วไป'},
  o:{name:'ญาณทัศน์ (Foresight)',price:450,move:'เดิน 1 ช่องรอบตัวแบบคิง เข้าป้อมไม่ได้',
    skill:'Flow Mode: มีเวลารวม 1:30 ต่อเกม เปิดได้ครั้งละไม่เกิน 30 วินาที กดหยุดก่อนได้เพื่อเก็บเวลา (หักขั้นต่ำ 3 วินาทีต่อครั้ง) ระหว่างเปิด: ลองเดินบนกระดานจำลองแล้วดูท่าตอบที่ดีที่สุดของอีกฝ่าย และกระดานไฮไลต์ช่องแดง (ไปแล้วโดนกิน) กับช่องทอง (กินหมากสำคัญหรือรุกได้) นาฬิกาหลักเดินช้าลงครึ่งหนึ่ง หยุดแล้วต้องรอ 1 ตาจึงเปิดใหม่ได้',
    flaw:'เข้าป้อมไม่ได้ ยังเสียเวลาจริงระหว่างจำลอง และเมื่อเวลา Flow หมดจะเป็นคิงธรรมดาที่เข้าป้อมไม่ได้ไปจนจบเกม บอทที่ได้ราชานี้มีเวลา Flow 1:30 เหมือนกัน เปิดแล้วเก่งขึ้น 1 ระดับนาน 30 วินาทีของเวลาคิด แล้วรอ 1 ตา (ระดับเซียนไม่มีผล)'},
  c:{name:'จอมบัญชา',price:350,move:'เดิน 1 ช่องรอบตัวแบบคิง แต่กินไม่ได้ เข้าป้อมได้',
    skill:'ใช้ตานี้สั่งหมากฝั่งเรา 2 ตัวเดินแทนการเดินของราชา ตัวแรกกินได้ ตัวที่สองห้ามกินและห้ามรุก (หยุดหลังตัวแรกก็ได้) สั่งแล้วต้องรอ 3 ตาจึงสั่งได้อีก',
    flaw:'ราชากินหมากไม่ได้เลย ศัตรูเดินมายืนติดราชาได้ ต้องให้ลูกน้องคุ้มกัน'},
  h:{name:'จอมทัพธงศึก',price:400,move:'เดิน 1 ช่องรอบตัวแบบคิง กินด้วยท่าเดินนี้ได้',
    skill:'ใช้ 1 ตาปักธงบนหมากฝั่งเรา (ยกเว้นคิง) เลือกได้ 2 แบบ ธงรับ (น้ำเงิน): ถูกกินครั้งแรกไม่ตาย ตัวที่กินเด้งกลับที่เดิม แล้วธงหาย ธงรุก (แดง): กินได้แล้วเดินต่อได้อีก 1 ครั้งในตาเดียวกัน (ครั้งที่สองห้ามกิน) แล้วธงหาย ธงรุกปักบนควีนไม่ได้ มีได้อย่างละ 1 อัน ปักแล้วต้องรอ 4 ตาจึงปักใหม่ได้',
    flaw:'ไม่มีเรือฝั่งซ้าย: ช่องนั้นเป็นเบี้ย (วางทหารจ้างแทนได้ในทัพของฉัน) และเข้าป้อมไม่ได้'},
  m:{name:'ราชาผู้วางกำแพง',price:250,move:'เดิน 1 ช่องแบบ + เท่านั้น (ไม่มีทแยง) แต่กินได้ทั้ง 8 ช่องรอบตัว เข้าป้อมได้',
    skill:'ใช้ 1 ตาวางกำแพงบนช่องว่างในระยะ 3 ช่องรอบตัว ไม่มีใครยืนหรือผ่านกำแพงได้ (ม้ากระโดดข้ามได้) กำแพงบังการรุกได้ อยู่ 3 ตาของเราแล้วพัง มีได้พร้อมกัน 2 อัน',
    flaw:'เดินทแยงไม่ได้ หนีการรุกได้น้อยทาง ถ้าโดนล้อมแนวตรงจะติดง่าย วางกำแพงใช้ทั้งตา'},
  e:{name:'ราชาผู้ตรากฎ',price:400,move:'เดินและกิน 1 ช่องรอบตัวแบบคิง เข้าป้อมได้',
    skill:'ใช้ 1 ตาตรากฎห้ามหมาก 1 ชนิดที่ศัตรูมีอยู่บนกระดาน หมากชนิดนั้นของทั้งสองฝ่ายเดิน กิน และรุกไม่ได้ฝ่ายละ 2 ตา (ควีน 1 ตา) ใช้แก้การรุกได้ ตรากฎแล้วต้องรอ 5 ตาจึงตราใหม่ได้',
    flaw:'หมากชนิดเดียวกันของเราโดนห้ามด้วย ตรากฎใช้ทั้งตา ห้ามคิงไม่ได้ และตัวที่ถูกห้ามยังถูกกินได้ตามปกติ'},
  s:{name:'ราชาไพ่สลับ',price:400,move:'เดินและกิน 1 ช่องรอบตัวแบบคิง เข้าป้อมไม่ได้',
    skill:'ใช้ 1 ตาสลับที่กับหมากของเราตัวไหนก็ได้บนกระดาน (ยกเว้นเบี้ยและหมากคืนชีพ) ใช้หนีการรุกได้ ใช้ได้ 2 ครั้งต่อเกม ห่างกัน 3 ตา',
    flaw:'เข้าป้อมไม่ได้ สลับใช้ทั้งตา ครบ 2 ครั้งแล้วเป็นคิงธรรมดา สลับกับเบี้ยหรือตัวที่ถูกตรึงไม่ได้ และหมากที่สลับไปอาจโดนกินแทน'},
  n:{name:'ราชาหมากหนีบ',price:500,move:'เดินและกิน 1 ช่องรอบตัวแบบคิง เข้าป้อมไม่ได้',
    skill:'ติดตัวตลอด: เมื่อหมากของเราเดินหรือกินเสร็จ ศัตรูที่อยู่ติดกันและมีหมากของเราอีกตัวปิดอีกฝั่งในแนวตรง (แนวนอนหรือแนวตั้ง) ตายทันที หนีบได้หลายตัวในตาเดียว ราชาเป็นตัวหนีบได้ด้วย',
    flaw:'เข้าป้อมไม่ได้ หนีบคิงกับควีนไม่ได้ แนวทแยงไม่นับ ขอบกระดานกับกำแพงไม่นับเป็นตัวหนีบ การใช้สกิลไม่นับเป็นการเดิน และศัตรูที่เดินเข้ามาอยู่ตรงกลางเองไม่ตาย'},
  j:{name:'ราชาผู้คุมเชลย',price:500,move:'เดินและกิน 1 ช่องรอบตัวแบบคิง เข้าป้อมไม่ได้',
    skill:'ศัตรูที่แต้มไม่เกิน 3 ถูกหมากของเราตัวไหนเดินไปกินก็ได้จะเข้าคุก คุกขังได้ 2 ตัว ใช้ 1 ตาปล่อยเชลย 1 ตัวลงช่องว่างติดราชา มาเป็นหมากของเรา ปล่อยได้ 3 ครั้งต่อเกม',
    flaw:'ไม่มีเรือฝั่งซ้าย: ช่องนั้นเป็นเบี้ย (วางทหารจ้างแทนได้ในทัพของฉัน) เข้าป้อมไม่ได้ ปล่อยใช้ทั้งตา ปล่อยแล้วรุกคิงทันทีไม่ได้ ปล่อยตอนโดนรุกไม่ได้ และจับสไลม์หรือหมากคืนชีพไม่ได้'},
  v:{name:'Void Monarch',price:400,move:'เฟส 1 ถูกผนึก และเฟส 3 หมดพลัง: เดิน 1 ช่องแบบ + หรือแบบ x ตามท่าที่ตั้งไว้ สลับท่าได้ฟรีตอนเดิน แต่ห้ามสลับสองตาติดกัน เฟส 2 พลังกลับมา: เดินและกินแบบควีน ไกลสุด 5 ช่อง',
    skill:'เลือกลูกน้อง (ยกเว้นควีน แอสซาซิน หมากคืนชีพ) ตรงไหนก็ได้ให้เป็น Void ใช้ 1 ตา มีได้ 2 ตัว ต้องเลือกตัวแรกภายใน 3 ตา ไม่งั้นได้ตัวที่ใกล้ที่สุด Void ตายแล้วต้องให้ Void ฆ่าได้ก่อนจึงเลือกใหม่ได้ แต่ถ้า Void ตายหมดในเฟส 1 ครั้งแรก เลือกใหม่ได้ 1 ตัวภายใน 3 ตา (เกมละครั้ง) Void เข้า 3 แถวหลังของศัตรู (ตั้งแต่แถว 6) กลายเป็น Void Knight (2 ชีวิต) Void Knight ฆ่าได้ 2 ตัวเมื่อไรปลดผนึกเข้าเฟส 2: ไม่ถูกรุก ใครกินมันถูกตรึง 2 ตา และ Void Knight ที่ใกล้ที่สุดตายแทน เรียก Void Knight มาข้างตัวได้ (คูลดาวน์ 3 ตา) ราชาตัวนี้มี Awakening (Mastery): ทำเควส 3 เฟสแล้วหมาก Void ตื่นในร่างของตัวเองแทน Void Knight และเรียก Void Army ได้',
    flaw:'เฟส 1 ถูกรุกได้และรุกจนแล้วแพ้ Void ตายหมดครั้งที่สอง หรือ Void Knight หมดในเฟส 2 เข้าเฟส 3 หมดพลังทันที (ยกเว้นเพิ่งปลดผนึก: พลังอยู่จนเราเดินอีก 1 ตา) เข้าป้อมไม่ได้ ไม่มีควีน: ช่องควีนเป็นเบี้ย (วางทหารจ้างแทนได้ในทัพของฉัน) และเลื่อนขั้นเป็นควีนไม่ได้ หมากที่เลื่อนขั้นติด Void เอง (ถ้ายังมี Void ไม่ถึง 2) แต่เป็น Void Knight ไม่ได้'},
  f:{name:'Monarch of Void: FATE SEALER',price:0,code:true,move:'ชีวิตแรก: เดินและกินแบบควีน ไกลสุด 5 ช่อง กินได้ไม่จำกัด ชีวิตที่สอง: เดินตรง 1 ช่อง (รูป +)',
    skill:'ร่างต้นฉบับก่อนเนิร์ฟ: ชีวิตแรกไม่ถูกรุก ใครกินมัน (รวมการกินด้วยสกิล) ตายตามไปด้วย แล้วมันเข้าชีวิตที่สอง คิงกินมันไม่ได้ ใช้ 1 ตาทำให้หมากข้างตัว (ยกเว้นควีน) เป็น Void ได้ 2 ตัวต่อเกม Void ตายเมื่อไรเดินได้ไกลขึ้น 1 ช่อง Void เข้า 3 แถวหลังของศัตรู (ตั้งแต่แถว 6) กลายเป็น Void Knight และเรียก Void Knight มาข้างตัวได้ (คูลดาวน์ 3 ตา)',
    lore:VOID_LORE,hist:'บันทึกประวัติศาสตร์: ร่างต้นฉบับ ก่อนเนิร์ฟครั้งใหญ่ที่สุดในเกม ชนะบอทคิงปกติ 38 จาก 40 เกม',
    flaw:'ปลดล็อคได้ด้วยโค้ดลับเท่านั้น บอทใช้ไม่ได้ (บอทที่ใช้ทัพเดียวกับเราได้ Void Monarch แทน) ชีวิตที่สองเป็นคิงปกติที่เดินได้แค่รูป + ทีละช่อง เข้าป้อมไม่ได้'},
};
const TYPE_NAME={þ:'ซอมบี้',æ:'เครื่องเหวี่ยง',ï:'สายล่อฟ้า',ü:'ประตูหมุน',ë:' Equinox ','{':'กำแพง',ç:'โซ่วิญญาณ',ø:'หมากฮอส',ö:'ฮอส',h:'ปืนใหญ่',x:'กงล้อไฟ',f:'ทั่งฟ้า',o:'ดาวเสาร์',g:'แม่เหล็ก',d:'ถังดินปืน',e:'ตัวเลียนแบบ',t:'นักวางกับดัก',m:'สไลม์',j:'สไลม์จิ๋ว',p:'เบี้ย',n:'ม้า',b:'บิชอป',r:'เรือ',q:'ควีน',k:'คิง',a:'นักธนู',c:'เนโครแมนเซอร์',z:'พลหอก',s:'ซัมมอนเนอร์',u:'ทหารคืนชีพ',w:'นักรบ',y:'บาบาเลี่ยน',l:'พาลาดิน',i:'แอสซาซิน',v:' Void Knight '};
/* Mastery: what each Awakened piece is called and the one power it gains (the rules stand in engine.js) */
const AWAKE={p:['Pawn','เดินและกินได้ทั้ง 3 ช่องข้างหน้า'],n:['Knight','เดินและกิน 1 ช่องรอบตัวได้ด้วย'],b:['Bishop','เดินและกินแนวตรง 1 ช่องได้ด้วย'],r:['Rook','เดินและกินแนวทแยง 1 ช่องได้ด้วย'],
  a:['Archer','ยิงซ้ำช่องที่เคยยิงแล้วได้'],z:['Spearman','แทงศัตรูที่ห่าง 2 ช่องได้ ถ้าช่องตรงกลางว่าง'],c:['Necromancer','ปลุกศพได้ไกล 3 ช่อง'],s:['Summoner','เดินไปกินได้ทุกตัว ไม่จำกัดแต้ม'],w:['Warrior','เดินและกินด้านข้าง 1 ช่องได้ด้วย'],
  y:['Barbarian','คลั่งจบแล้วไม่หมดแรง'],l:['Paladin','คุ้มกันพวกเราครบ 8 ช่องรอบตัว'],t:['Trapper','วางกับดักได้พร้อมกัน 3 อัน'],m:['Slime','พอเสียร่าง Awakened จะแตกสไลม์จิ๋วออกมา 1 ตัว'],g:['Magnet','ศัตรูที่ถูกดูดหรือผลักขยับไม่ได้ 1 ตา'],
  d:['Powder Keg','ระเบิดแล้วตัวถังไม่หายไป'],o:['Saturn','เดินและกินแนวตรงได้ 2 ช่อง'],h:['Cannon','ยิงแล้วเลือกอยู่กับที่ได้: แตะเป้าคือยิงแล้วอยู่ที่เดิม ลากไปคือยิงแล้วไปยืน'],x:['Fire Wheel','ไฟที่ทิ้งไว้ลุกอยู่ 2 ตา'],'ç':['Soul Chain','ผูกศัตรูได้พร้อมกัน 2 ตัว'],
  'ø':['Draughtsman','กระโดดกินแนวตรงได้ด้วย'],'ö':['Crowned Draughtsman','กระโดดกินแนวตรงได้ด้วย'],'æ':['Trebuchet','หมากที่เหวี่ยงไปใส่ศัตรูไม่ตาย'],'ï':['Lightning Rod','ใครโจมตีใส่ขยับไม่ได้ 2 ตา'],'ü':['Turnstile','หมุนได้ 2 ตาติดกัน แล้วจึงพัก 1 ตา']};
const awkSay=(st,q)=>{const t=C.typ(st.board[q]),c=C.isW(st.board[q])?'w':'b';return`<b class="awt">Awakened</b> ${t==='m'&&st.ms[c].a?'ตายแล้วแตกสไลม์จิ๋ว 3 ตัว':AWAKE[t][1]}`+(st.vd[q]===3?' ตายครั้งแรกกลับเป็นร่างเดิม':` (Void Army อีก ${st.ms[c].a} ตา)`)};
/* the level a Void Monarch of ours brings to a game, and what a fair bot may spend because of it */
const mLv=()=>window.Mastery?Mastery.active('v'):0,M_COST=[0,50,100,200];
const STD_BACK={classic:'RNBQKBNR',war:'RNBRNBQKPQBNRBNR'},STD_FRONT={classic:'P'.repeat(8),war:'P'.repeat(16)};
/* Equinox's fourth skill stays a secret until one has awakened in a game on this device */
const eqSeen=()=>!!store.get('chess.zeroSeen',false);
const eqText=()=>{UNITS.ë.skill='陽 Polarity Exchange: สลับที่หมากฝ่ายเดียวกัน 2 ตัว (2 ครั้ง) 陰 Null Equilibrium: ปิดสกิลศัตรู 1 ตัวตลอดเกม ยกเว้น Equinox ด้วยกัน (2 ครั้ง) 衡 Great Reversal: สลับตำแหน่งศัตรูทั้งกระดาน (1 ครั้ง) '+(eqSeen()?'無 The Zero: ใช้ครบ 3 สกิลและผ่านบททดสอบแล้ว ยิงลำแสงกว้าง 2 ช่องสุดกระดาน (1 ครั้ง)':'無 : ???')};
eqText();
const FRONT_U=Object.keys(UNITS).filter(t=>UNITS[t].front);
const KDEF={gold:300,units:{},skins:['classic'],skin:{},army:{...STD_BACK},front:{...STD_FRONT},kings:[],king:{}};
const K=(()=>{
  const k=Object.assign({},KDEF,store.get('chess.kingdom',{}));
  k.gold=Math.max(0,Math.floor(+k.gold||0));
  k.units=Object.assign({},k.units);for(const t in UNITS)k.units[t]=Math.max(0,Math.min(UNITS[t].cap,k.units[t]|0));
  k.skins=Array.isArray(k.skins)?k.skins.filter(x=>SKINS[x]):['classic'];k.skins=['classic',...k.skins.filter(x=>x!=='classic'&&x!=='og'),'og']; /* OG is free for everyone */
  k.skin=Object.assign({},k.skin);for(const t in k.skin)if(!k.skins.includes(k.skin[t]))delete k.skin[t];
  k.army=Object.assign({},k.army);k.used=Array.isArray(k.used)?k.used.filter(x=>typeof x==='string'):[];
  k.front=Object.assign({},k.front);k.tut=Array.isArray(k.tut)?k.tut.filter(x=>typeof x==='string'):[];k.won=Array.isArray(k.won)?k.won.filter(x=>typeof x==='string'):[]; /* won: the characters that have had their first win */
  k.kings=Array.isArray(k.kings)?k.kings.filter(x=>KINGS[x]):[];k.king=Object.assign({},k.king);
  for(const v in STD_BACK)if(!k.kings.includes(k.king[v]))k.king[v]='k';
  for(const v in STD_BACK){if(!armyOK(v,k.army[v],k.units))k.army[v]=STD_BACK[v];if(!frontOK(v,k.front[v],k.units))k.front[v]=STD_FRONT[v]}
  return k;
})();
/* back rank: hired units (not front-rank ones) may replace any piece but the king */
function armyOK(v,a,units){
  const base=STD_BACK[v];if(typeof a!=='string'||a.length!==base.length)return false;
  const n={};
  for(let i=0;i<a.length;i++){const ch=a[i],u=UNITS[ch.toLowerCase()];if(base[i]==='K'?ch!=='K':ch!==base[i]&&(!u||u.front))return false;if(ch!==base[i])n[ch]=(n[ch]||0)+1}
  return Object.keys(n).every(ch=>n[ch]<=(units[ch.toLowerCase()]||0));
}
/* front rank: pawns, or front-rank units (warriors, draughtsmen) in their place */
function frontOK(v,f,units){
  if(typeof f!=='string'||f.length!==STD_FRONT[v].length||[...f].some(ch=>ch!=='P'&&!FRONT_U.includes(ch.toLowerCase())||ch!==ch.toUpperCase()))return false;
  return FRONT_U.every(t=>f.split(t.toUpperCase()).length-1<=(units[t]||0));
}
const saveK=()=>store.set('chess.kingdom',K);
const placed=(v,t)=>[...K.army[v]+K.front[v]].filter(ch=>ch===t.toUpperCase()).length;
/* the back rank as it takes the field: some kings give up a rook (or the queen) for a pawn */
const fielded=v=>{const k=K.king[v],lost=C.lostAt(C.VARIANTS['k'+v],k);return[...K.army[v]].map((ch,i)=>ch===STD_BACK[v][i]&&(i===lost||ch==='Q'&&k==='v')?'P':ch).join('')};
const lineup=v=>/[^P]/.test(K.front[v])?K.front[v]+fielded(v):fielded(v); /* what a preview shows: the front rank only when it holds a hired unit */
const armyTag=()=>VARIANTS[G.variant].name+(G.pick?' | Pick Lock':G.army?' | ทัพของฉัน':'')+(G.botRand==='std'?' vs ปกติ':G.botRand==='rand'?' | ทัพบอทสุ่ม':'');
/* what an army cost to hire: its soldiers and its king */
const kingCost=t=>t==='k'?0:t==='f'?KINGS.v.price:KINGS[t].price; /* FATE SEALER has no price: a bot meets it with Void Monarch's */
const armyCost=a=>[...a.back+a.front].reduce((n,ch)=>n+(UNITS[ch.toLowerCase()]?UNITS[ch.toLowerCase()].price:0),0)+kingCost(a.king);
/* a bot's random army, never the same as the person's (not). Free: a few hired units (any kind, within their caps) in place of back-rank pieces, maybe
   warriors, draughtsmen and a lightning rod up front. With a cap (the fair one) it is worth no more than cap, and about as much; it gives up its
   weakest pieces first */
function randArmy(v,not,cap=Infinity,noKing=false){
  const base=STD_BACK[v],kinds=Object.keys(UNITS).filter(t=>!UNITS[t].front),slots=[...base].map((ch,i)=>ch==='K'?-1:i).filter(i=>i>=0),fair=cap<Infinity;
  const want=v==='war'?[3,6]:[2,4],R=n=>Math.floor(Math.random()*n);let best=null;
  for(let tries=0;tries<(fair?60:20);tries++){
    const kc=t=>kingCost(t)+(t==='v'&&not.king==='v'?M_COST[mLv()]:0),ks=noKing?['k']:[...'kpvmhcolesnj'].filter(t=>kc(t)<=cap),king=ks[R(ks.length)],a=[...base],f=[...STD_FRONT[v]],n={};let left=cap-kc(king);
    const ok=T=>T.filter(t=>(n[t]||0)<UNITS[t].cap&&UNITS[t].price<=left),put=(A,i,t)=>{n[t]=(n[t]||0)+1;left-=UNITS[t].price;A[i]=t.toUpperCase()};
    if(fair){
      const lost=C.lostAt(C.VARIANTS['k'+v],king),worth=i=>i===lost||base[i]==='Q'&&king==='v'?0:C.PV[base[i].toLowerCase()],free=slots.map(i=>[worth(i)+Math.random(),i]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]),ff=f.map((_,i)=>i);
      for(;;){
        const T=[...(free.length?ok(kinds):[]),...(ff.length?ok(FRONT_U):[])];if(!T.length)break;const t=T[R(T.length)];
        if(UNITS[t].front)put(f,ff.splice(R(ff.length),1)[0],t);else put(a,free.shift(),t);
      }
    }else{
      const free=slots.slice();
      for(let k=want[0]+R(want[1]-want[0]+1);k>0&&free.length;k--){const i=free.splice(R(free.length),1)[0],T=ok(kinds);if(!T.length)break;put(a,i,T[R(T.length)])}
      for(const t of FRONT_U)for(let k=R(UNITS[t].cap+1);k>0;k--)f[R(f.length)]=t.toUpperCase();
    }
    const out={back:a.join(''),front:f.join(''),king};
    if(out.back===not.back&&out.front===not.front&&(!fair||king===not.king))continue;
    if(!fair||left<=cap*.1)return out;
    if(!best||left<best.left)best={out,left};
  }
  return best?best.out:{back:base,front:STD_FRONT[v],king:'k'};
}
/* the fair army must not only cost as much, it must also start about level: the engine's own judgement of the first position decides which draw is kept.
   build(mine, theirs) gives that first position; a mode whose sides differ is held to where it starts with standard armies (base) */
const EVEN=200;
function fairArmy(v,mine,cost,V,build,noKing=false){
  const S={back:STD_BACK[v],front:STD_FRONT[v],king:'k'},ev=(a,b)=>C.evaluate(C.fromFEN(build(a,b),V)),base=V.siege||V.trio?ev(S,S):0;let best=null,off=Infinity;
  for(let i=0;i<40;i++){
    const a=randArmy(v,mine,cost,noKing),e=Math.abs(ev(mine,a)-base);
    if(e<off){best=a;off=e}if(e<=EVEN)break;
  }
  return best;
}

/* ---------- Game state ---------- */
const G={
  v:null,variant:'classic',st:null,hist:[],keys:[],human:'w',mode:'bot',levels:{w:3,b:3},tc:null,
  clocks:{w:0,b:0},lastTick:0,over:null,flipped:false,paused:false,
  sel:-1,legal:[],thinking:0,promoPending:null,
  busyUntil:0,evalW:0,mateW:0,
  army:false,pick:false,botRand:false,start:'',skinSides:null,undos:0,paid:0,replies:{},away:false,
  mode2:null,sum:[],sumPick:-1,bump:-1, /* skill input: 'bind' or 'summon', chosen summon pairs, piece being placed */
};
/* the siege: white storms the castle, black holds it */
const siege=()=>G.v&&G.v.siege||null;
const roleName=c=>c==='w'?'ฝ่ายบุก':'ฝ่ายป้องกัน';
const siegeLeft=()=>Math.max(0,siege().N-G.st.full+1); /* moves the defenders still have to make */
const onThrone=()=>siege()?siege().T.find(q=>{const p=G.st.board[q];return p&&C.isW(p)}):undefined;
/* the sinking island: the water level now (0 to 4) with its ring of cracked squares, and the moves left before it rises (or, at the last level, before the count) */
const isle=()=>G.v&&G.v.isle?G.st.v.isle:null;
const tideLeft=()=>isle().n<4?C.TIDE-G.st.pn%C.TIDE:C.TIDE_END-G.st.pn;
const RINGS=['แถวตั้ง a และ h','แถวนอน 1 และ 8','แถวตั้ง b และ g','แถวนอน 2 และ 7'];
/* three kings (white) against a double army (black) */
const trio=()=>G.v&&G.v.trio||null;
/* the horde: White alone against zombies; a turn of theirs is one move of them all (flag ~) */
const horde=()=>G.v&&G.v.horde||null;
const hordeLeft=()=>Math.max(0,G.st.hz.n-G.st.full+1); /* turns still to live through */
const hordeWave=()=>{const z=G.st.hz,E=C.HZ[z.lv].every,n=Math.ceil(G.st.full/E)*E;return n<z.n?n-G.st.full:-1}; /* turns until a big wave, -1 when none is left */
/* what a turn of the horde did: moves and lunges [from, to], pieces gone [square, piece], squares where one came up, those that rose from the bitten, a blast.
   who: the board before, as id -> [square, piece] */
const whoIs=st=>{const m=new Map();st.board.forEach((p,q)=>{if(p)m.set((C.isW(p)?'w':'b')+st.id[q],[q,p])});return m};
function hordeNews(was,u){
  const st=G.st,now=whoIs(st),n={mv:[],lg:[],gone:[],rise:[],inf:[],boom:false,ate:[]},infAt=new Set(u.ops.filter(o=>o[0]===1).map(o=>o[2]));
  for(const[k,[q,p]]of was){const x=now.get(k);if(!x)n.gone.push([q,p]);else if(x[0]!==q)n.mv.push([q,x[0]])}
  for(const[k,[q]]of now)if(!was.has(k))(infAt.has(q)?n.inf:n.rise).push(q);
  for(const[o,m,x]of u.ops){if(o||m.flag==='p')continue;
    if(x.boom)n.boom=true;if(x.bump)n.gone.push([x.bump.sq,'I']);
    if(m.captured&&now.has('b'+st.id[m.from])&&st.board[m.from]==='þ'&&!n.mv.some(y=>y[1]===m.from))n.lg.push([m.from,m.to])}
  n.ate=n.gone.filter(x=>C.isW(x[1])).map(x=>C.typ(x[1]));
  if(G.over&&G.over.reason==='bitten')n.king=st.kw,n.bite=st.pl.b.filter(q=>st.board[q]==='þ'&&!st.fz[q]&&cheb(q,st.kw)===1);
  return n;
}
const trioRole=c=>c==='w'?'สามราชา':'กองทัพใหญ่';
const TRIO_ASK=20; /* turns between two offers to end and count */
const offThai=n=>/^[A-Za-z]/.test(n)?` ${n} `:n; /* a name in Latin letters stands off the Thai around it */
const kingName=t=>t==='k'?'คิง':KINGS[t].name.replace(/ \(.*\)$/,'');
/* the white kings already taken */
const trioLost=()=>G.kings?[...G.kings].filter(t=>!C.kof(G.st,'w',t)):[];
/* each side's upgraded king as a move may change it; of three, only Void Monarch changes by itself */
const kxCopy=st=>({w:{...(st.trio?C.kof(st,'w','v')||st.kx.w:st.kx.w)},b:{...st.kx.b}});
const colorName=c=>siege()?roleName(c):c==='w'?'ฝ่ายขาว':'ฝ่ายดำ';
const isBot=c=>G.mode==='bvb'||(G.mode==='tut'&&c!=='w')||(G.mode==='bot'&&c!==G.human)||(G.mode==='team'&&!!G.st&&c===G.st.turn&&!!T.bots[teamCtrl()]);
const isBotTurn=()=>isBot(G.st.turn);
const canAct=()=>!G.over&&!G.asking&&!G.thinking&&!isBotTurn()&&!G.promoPending&&(G.mode!=='team'||teamCtrl()===T.me);
const clockRuns=()=>G.tc&&!G.over&&G.hist.length>0&&!G.paused&&!G.away&&!G.asking&&performance.now()>=G.busyUntil; /* the clock waits while a move is being shown */
function parseTC(tc){if(!tc||tc==='0')return null;const[m,i]=tc.split('+').map(Number);return{base:m*60000,inc:i*1000}}

function newGame(o=settings){
  Tut.drop();
  cancelBot();
  if(o.army==='pick'&&!o.start&&o.mode!=='team'){openPick(o);return} /* Pick Lock: the draft comes first */
  if(o.variant==='horde')o={...o,mode:'bot',side:'w',level:o.hordeLv}; /* one player, always White */
  G.mode=o.mode;G.tc=parseTC(o.tc);
  G.human=o.mode==='bot'?(o.side==='r'?(Math.random()<.5?'w':'b'):o.side):o.mode==='team'?myColor():'w';
  const sg=['siege','isle','trio'].includes(o.variant)&&o.army!=='pick',hz=o.variant==='horde'&&o.army!=='pick',tr=o.variant==='trio'&&sg;
  G.variant=o.army==='pick'?'classic':o.variant;G.army=o.army==='k';G.pick=o.army==='pick'&&!!o.start;
  const aV=armyVar(G.variant),bots=hz?[]:o.mode==='bot'?[G.human==='w'?'b':'w']:o.mode==='bvb'?['w','b']:[],std={back:STD_BACK[aV],front:STD_FRONT[aV],king:'k'};
  /* three kings: the army's own king stays home */
  const mine=G.army?{back:K.army[aV],front:K.front[aV],king:tr?'k':K.king[aV]}:std,mst=mine.king==='v'?mLv():0,cost=G.army?armyCost(mine)+M_COST[mst]:0;
  /* the bot's army: 'std' is the standard one, 'fair' is random and costs no more than ours (a standard army meets a standard one), 'rand' is any */
  G.botRand=!G.pick&&bots.length>0&&(o.botArmy==='rand'?'rand':cost>0&&['std','fair'].includes(o.botArmy)&&o.botArmy);if(G.botRand==='rand'&&G.mode==='bvb')G.army=false; /* both bots bring their own */
  G.v=C.VARIANTS[(!hz&&o.variant!=='siege'&&!tr&&(G.army||G.pick||G.botRand)?'k':'')+G.variant];
  G.kings='';G.lure=null;G.grd=null;G.lostK=null;G.askAt=0;G.asking=false;G.lead=0;G.undos=0;G.paid=0;G.replies={};
  G.mid=Mastery.gid(); /* names the game, so that its quests are credited once */
  if(tr)G.kings=o.trioPick==='pick'&&trioOK(o.trioK)?o.trioK:trioRand();
  if(G.pick)G.start=o.start;
  else if(hz)G.start=C.hordeStart(mine.back,mine.front,{king:mine.king,ms:mst,lv:o.hordeLv,n:o.hordeN,seed:1+Math.floor(Math.random()*999999)});
  else if(!G.v.kd)G.start=G.v.start;
  else{ /* each side brings its own army: the kingdom's, the standard one, or a bot's random one */
    const cap=t=>UNITS[t]?UNITS[t].cap:9,ms={w:mst,b:mst}; /* a bot with the same king has the same Mastery */
    const set=(w,b)=>G.v.trio?C.trioStart([...G.kings],o.mode==='bot'&&G.human==='b'?0:mLv(),w,b,cap):G.v.siege?C.siegeStart(w,b,ms):C.startFrom(G.v,w.back,w.front,b.back,b.front,{w:w.king,b:b.king,mw:mst,mb:mst});
    const meB=G.mode==='bot'&&G.human==='b'&&(G.v.siege||G.v.trio); /* these modes differ by side */
    /* FATE SEALER is for people only: a bot that copies the army gets Void Monarch instead */
    const arm=c=>!bots.includes(c)?mine:G.botRand==='rand'?randArmy(aV,mine,Infinity,tr):G.botRand&&(c==='b'||bots.length===1)?G.botRand==='std'?std:fairArmy(aV,mine,cost,G.v,(m,x)=>meB?set(x,m):set(m,x),tr):mine.king==='f'?{...mine,king:'v'}:mine,w=arm('w'),b=arm('b');
    G.start=set(w,b);
  }
  if(cost>0&&G.mode!=='bvb')store.set('chess.fielded',true);
  G.levels=G.mode==='bvb'?{w:o.levelW,b:o.levelB}:{w:o.level,b:o.level};
  G.st=C.fromFEN(G.start,G.v);G.hist=[];G.keys=[C.key(G.st)];G.flow=null;G.ghost=null;G.flowSeen={};
  if(G.mode==='team'){T.own=teamOwners(G.st);T.next='L'}
  G.skinSides=G.mode==='bot'||G.mode==='team'?[G.human]:['w','b'];G.away=false;clearSkill();
  G.clocks={w:G.tc?G.tc.base:0,b:G.tc?G.tc.base:0};G.lastTick=performance.now();
  G.over=null;G.sel=-1;G.promoPending=null;G.paused=false;$('#promo').hidden=true;
  G.flipped=G.mode==='bot'||G.mode==='team'?G.human==='b':false;
  G.legal=C.legalMoves(G.st);
  $('#modeTag').textContent=G.mode==='team'?'ออนไลน์ 2v1':armyTag();
  G.busyUntil=0;G.evalW=0;G.mateW=0;if(G.v.kd&&(G.st.ms.w.lv||G.st.ms.b.lv))Mastery.fonts();mountBoard();
  render();saveGame();
  if(G.mode==='bvb')Caster.intro();
  else if((sg||hz)&&!store.get(rulesKey(),false)&&document.body.dataset.view==='game')modeRules();
  maybeBot();
}

/* the page set up for the game in G */
function mountBoard(){
  const v=G.v;boardEl.style.setProperty('--w',v.W);boardEl.style.setProperty('--h',v.H);
  document.body.dataset.variant=G.variant;document.body.dataset.mode=G.mode;
  Show.reset();Caster.reset();
}

/* ---------- The running game is kept on this device, so a refresh does not lose it (online games and lessons are not) ---------- */
const SAVE='chess.game',SAVED=['mode','human','variant','army','pick','botRand','kings','start','levels','tc','clocks','skinSides','flipped','askAt','lead','evalW','mateW','undos','paid','replies','flowSeen','paused','mid'];
function saveGame(){
  if(Tut.on||G.mode==='team'||!G.st)return;
  if(G.over||!G.hist.length){store.del(SAVE);return}
  const g={},flow={};for(const k of SAVED)g[k]=G[k];
  for(const c in G.flow||{}){const f=G.flow[c];flow[c]={pool:flowLeft(c),on:false,since:0,cd:f.on?2:f.cd}} /* an open Flow is closed by leaving */
  store.set(SAVE,{v:1,id:G.v.id,g,flow,st:C.toFEN(G.st),hist:G.hist});
}
function loadGame(){
  const s=store.get(SAVE,null);if(!s)return false;
  try{
    const v=C.VARIANTS[s.id],st=C.fromFEN(s.st,v),keys=[...s.hist.map(h=>C.key(C.fromFEN(h.fen,v))),C.key(st)],legal=C.legalMoves(st);
    if(s.v!==1||!legal.length)throw 0;
    Object.assign(G,{replies:{},undos:0,paid:0},s.g,{v,st,keys,legal,hist:s.hist,flow:s.flow,flowSeen:s.g.flowSeen||{},ghost:null,lure:null,lostK:null,asking:false,over:null,promoPending:null,paused:!!s.g.paused,thinking:0,endPending:false,busyUntil:0,away:true,lastTick:performance.now()});
  }catch(e){store.del(SAVE);return false}
  clearSkill();G.sel=isBot(G.st.turn)?-1:G.st.ext>=0?G.st.ext:G.st.chain>=0?G.st.chain:-1;
  $('#modeTag').textContent=armyTag();mountBoard();return true;
}
addEventListener('pagehide',()=>{if(G.st&&!G.over&&!G.away)tickClock();saveGame()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveGame()});

/* ---------- Moves ---------- */
/* a vanished assassin: its owner sees a shadow (both players share one device: both do); a bot's is hidden from the person */
const seeHid=c=>G.mode!=='bot'||c===G.human;
const hidAt=sq=>{const st=G.st;if(!G.v.kd)return null;for(const c of['w','b']){const H=st.hid[c];if(H&&H.sq===sq&&seeHid(c))return c==='w'?'I':'i'}return null};
const pcAt=sq=>G.st.board[sq]||hidAt(sq);
/* a side's traps: its owner sees them, people watching two bots see all, two players on one device see theirs on their own turn */
const seeTr=c=>G.mode==='bvb'||(G.mode==='2p'?G.st.turn===c||!!G.over:c===(G.mode==='team'?myColor():G.human));
/* run fn on the position after m as the mover expects it: a trap it does not know of must not show in a hint */
function peek(st,m,fn){st.noT=1;const u=C.make(st,m);let r;try{r=fn()}finally{C.unmake(st,m,u);st.noT=0}return r}
/* says what changed for an Equinox, after the move's own words; the first awakening on this device uncovers 無 */
function eqTell(L,plan){
  const first=G.mode!=='tut'&&!eqSeen()&&L.some(e=>e.woke);if(first){store.set('chess.zeroSeen',true);eqText()}
  if(G.mode==='bvb'||G.over)return;
  const e=L.find(x=>x.woke)||L.find(x=>x.rd)||L[0],mine=G.mode!=='bot'||e.c===G.human,who=G.mode==='bot'?mine?'ของคุณ':'ศัตรู':side(e.c),wait=plan&&plan.dur?e.woke?wakeAt(plan)+500:plan.delay+plan.dur+350:350;
  const t=e.woke?first?'EQUINOX AWAKENED! 無 เผยแล้ว: The Zero แตะ Equinox เพื่อดูเงื่อนไข 3 ข้อ':`Equinox ${who}ตื่นแล้ว! เหลือบททดสอบก่อนยิง The Zero`
    :e.rd?mine?'無 The Zero พร้อมยิงแล้ว!':`ระวัง! Equinox ${who}พร้อมยิง The Zero แล้ว`:e.a?`Equinox ${who}ผ่านบททดสอบ The Sacrifice แล้ว`:`Equinox ${who}ผ่านบททดสอบ The Vulnerability แล้ว`;
  Show.later(()=>toast(t),wait);
}
/* each side's Equinox before a move, and what the move did for it: woke, passed trials (a The Sacrifice, u The Vulnerability), ready to fire */
const eqSnap=()=>{const st=G.st;if(!G.v.kd||!st.qx.w&&!st.qx.b)return null;const o={};for(const c of['w','b']){const s=st.qx[c]?C.eqAt(st,c):-1;o[c]=st.qx[c]?{x:st.qx[c],aw:C.awake(st.qx[c]),rd:s>=0&&!st.nu[s]&&C.zeroReady(st,c,s)}:null}return o};
function eqNews(was){
  if(!was)return null;const now=eqSnap();if(!now)return null;const out=[];
  for(const c of['w','b']){const p=was[c],n=now[c];if(!p||!n)continue;
    const e={c,sq:C.eqAt(G.st,c),woke:n.aw&&!p.aw,a:n.x.a&&!p.x.a,u:n.aw&&n.x.u===2&&p.x.u!==2,rd:n.rd&&!p.rd};
    if(e.woke||e.a||e.u||e.rd)out.push(e)}
  return out.length?out:null;
}
/* Mastery of the Void Monarch: what stands before a move, and what the move did. woke: the square of a piece that has just awakened (-1), shed: [square, piece] turned back
   by a first hit, held: who struck an Awakened lightning rod (-1), army: the side that called its Void Army, over: whose has run out, with gone the pieces that were
   awake in it, rdy: who may call it now, pop: who may as soon as the king is unsealed; fx: there is something to show */
const mstSnap=()=>{const st=G.st;return G.v.kd&&(st.ms.w.lv||st.ms.b.lv)?{w:st.ms.w,b:st.ms.b,rw:C.armyReady(st,'w'),rb:C.armyReady(st,'b'),pw:popDown(st,'w'),pb:popDown(st,'b')}:null};
const popDown=(st,c)=>{const x=C.kof(st,c,'v'),M=st.ms[c];return!!x&&x.l===1&&M.lv>2&&!M.u&&C.population(st,c).ready};
/* awakened by the last move: it cannot be taken before the other side has had its turn */
const fresh=(st,q)=>!!st.board[q]&&st.ms[C.isW(st.board[q])?'w':'b'].s===q+1;
const inArmy=(st,q)=>st.vd[q]!==3&&!st.life[q]&&!st.nu[q]&&(C.AWP+C.AWH).includes(C.typ(st.board[q]));
function mstNews(was,u,m,mover){
  if(!was||!u)return null;if(u.ops){const L=u.ops.filter(o=>!o[0]).map(o=>o[2]);u={awkn:0,rv:L.flatMap(x=>x.rv),frz:(L.find(x=>x.frz>=0)||{frz:-1}).frz}} /* a turn of the horde: all its moves together */
  const st=G.st,over=['w','b'].find(c=>was[c].a&&!st.ms[c].a)||'';
  const n={woke:u.awkn&&st.vd[m.to]===3?m.to:-1,shed:u.rv.filter(r=>r[3]===3&&st.board[r[0]]).map(r=>[r[0],r[1]]),held:u.frz,army:m.flag==='K'?mover:'',over,gone:over?st.pl[over].filter(q=>inArmy(st,q)):[],rdy:['w','b'].find(c=>!was['r'+c]&&C.armyReady(st,c))||'',pop:['w','b'].find(c=>!was['p'+c]&&popDown(st,c))||''};
  n.fx=n.woke>=0||n.shed.length>0||!!n.army||!!over;return n.fx||n.held>=0||n.rdy||n.pop?n:null;
}
function mstPlan(plan,n,u){
  plan.mn=n;plan.alive=!!(u&&plan.m.flag==='l'&&plan.m.captured&&!u.ammo);plan.flew=!!(u&&u.flew);
  if(n&&plan.dur)plan.total=Math.max(plan.total,plan.delay+plan.dur*.86+(n.woke>=0?ARISE_MS:n.shed.length?SHED_MS:n.over?500:0));
}
/* word that a Void Army may be called (or will be, once the king is unsealed). It waits until no other message is up, for as long as it is still true */
function readyTell(c,now,plan){
  const mid=G.mid,two=G.mode==='2p',ours=two||c===G.human,f=two?'ฝ่าย'+side(c):'',t=now?ours?`Void Army พร้อมแล้ว! แตะราชา${f}เพื่อเรียก`:'ระวัง! ศัตรูเรียก Void Army ได้แล้ว':`ศัตรูลดถึงเป้าแล้ว ปลดผนึกราชา${f}เมื่อไรเรียก Void Army ได้`;if(!now&&!ours)return;
  const go=()=>{
    if(G.mid!==mid||G.over||!(now?C.armyReady(G.st,c):popDown(G.st,c)))return;
    if(performance.now()<(toast.till||0)||performance.now()<G.busyUntil){setTimeout(go,150);return}
    toast(t);if(now)Show.word(G.st.board.findIndex((p,q)=>p&&C.typ(p)==='k'&&C.isW(p)===(c==='w')&&(monOf(p,q)||{}).t==='v'),'Void Army',0);
  };
  setTimeout(go,plan&&plan.dur?plan.total:60);
}
function mstTell(n,mover,plan){
  if(G.mode==='bvb'||G.over)return;const st=G.st,who=c=>G.mode==='2p'?`ฝ่าย${side(c)}`:c===G.human?'ของเรา':'ของศัตรู',N=q=>TYPE_NAME[C.typ(st.board[q])];let t='';
  if(n.army)t=`VOID ARMY! หมาก${who(n.army)}ตื่นทุกตัว ${st.ms[n.army].a} ตา${n.army===G.human||G.mode==='2p'?' เดินต่อได้เลย':''}`;
  else if(n.woke>=0)t=`${N(n.woke)}${who(mover)}ตื่นแล้ว! ${fresh(st,n.woke)?'กินไม่ได้ 1 ตา ':''}${AWAKE[C.typ(st.board[n.woke])][1]}`;
  else if(n.shed.length)t=`${N(n.shed[0][0])}เสียร่าง Awakened กลับเป็นตัวเดิม ยังติด Void อยู่`;
  else if(n.held>=0)t=`โดนสายล่อฟ้าที่ตื่นแล้ว! ${N(n.held)}ขยับไม่ได้ 2 ตา`;
  else if(n.over)t=`Void Army ${who(n.over)}หมดเวลาแล้ว`;
  if(n.rdy||n.pop)readyTell(n.rdy||n.pop,!!n.rdy,plan);
  if(!t)return;const at=plan&&plan.dur&&!n.army?plan.delay+plan.dur*.86:0;if(at)Show.later(()=>toast(t),at);else toast(t);
}
function play(m,animate=true,score=null){
  Zoom.out();
  if(G.mode==='tut'&&!Tut.gate(m))return;
  if(G.v.kd&&!Net.applying&&!isBot(G.st.turn)&&flowOn(G.st.turn)&&!G.flowCommit){trial(m);return} /* Flow Mode: the move is tried on the ghost board */
  if(G.v.kd&&flowOn(G.st.turn)){if(isBot(G.st.turn))botFlowSpend(G.st.turn,performance.now()-(G.botStart||performance.now()));else if(!(trio()&&G.st.turn==='w'&&!G.st.sb&&G.st.full>1))stopFlow(G.st.turn,true)} /* of two moves a turn, Flow Mode lasts through both */
  G.ghost=null;
  const cut=G.v.kd&&C.sprung(G.st,m);if(cut)m=cut; /* a trap on the way stops the piece there */
  const hw=m.flag==='~'?whoIs(G.st):null,san=C.san(G.st,m,G.legal),ammo=m.flag==='l'?G.st.board[m.via]:'';
  const mover=G.st.turn,prev=G.hist.length?G.hist[G.hist.length-1].move:null,foeHid=G.v.kd?G.st.hid[mover==='w'?'b':'w']:null;
  tickClock();
  if(G.over)return;
  if(G.mode==='team'){teamPre(m);if(!Net.applying)Net.sendMove(m,G.hist.length)}
  G.hist.push({fen:C.toFEN(G.st),move:m,san,mover:G.st.turn,clocks:{...G.clocks}});
  Show.endPhase();
  G.lostK=trio()&&m.captured==='K'&&m.flag!=='d'?{...monOf('K',m.to)}:null;
  const kx0=G.v.kd?kxCopy(G.st):null,mi0=G.v.kd?{...G.st.mi}:null;
  const ms0=mstSnap(),qx0=eqSnap(),ln0=G.v.kd&&G.st.cn?C.chainsOf(G.st):null,u=C.make(G.st,m),eq=eqNews(qx0),mn=mstNews(ms0,u,m,mover);
  G.bump=u&&u.bump?u.bump.sq:-1;
  if(G.bump>=0&&!foeHid)G.bump=-1;
  G.trap=u&&u.trap||null;G.boom=u&&u.boom||null;G.land=u&&u.land||null;G.sunk=u&&u.sunk?{list:u.sunk,ring:u.v.isle.ring}:null;const grd=guarded(),lure=lured(),sp=u&&u.sp||[],drag=u&&u.drag||null,free=ln0?unbound(ln0):[],drop=!animate&&!cut&&!!(drag||u&&(u.pinch||u.jail)||lure||G.trap||sp.length||G.boom||G.land||G.sunk||mn&&mn.fx);
  const streak=G.st.turn===mover; /* a barbarian's kill streak keeps the turn */
  if(!streak&&G.flow&&G.flow[G.st.turn]&&G.flow[G.st.turn].cd>0)G.flow[G.st.turn].cd--; /* Flow Mode's wait counts the side's turns */
  if(G.tc&&!streak)G.clocks[mover]+=G.tc.inc;
  G.lastTick=performance.now();
  G.keys.push(C.key(G.st));
  G.sel=-1;clearSkill();G.legal=C.legalMoves(G.st);
  if(streak&&!isBot(mover))G.sel=G.st.ext>=0?G.st.ext:G.st.chain;
  checkEnd();const hn=hw&&hordeNews(hw,u);if(hn)G.hist[G.hist.length-1].san=hn.ate.length?`กิน ${hn.ate.map(t=>TYPE_NAME[t].trim()).join(' ')}`:'เข้ามา';
  if(G.mode==='2p'&&settings.autoFlip&&!G.over)G.flipped=G.st.turn==='b';
  const ev=describe(m,mover,san,prev,score,{drag,free,crown:u&&u.crown,pinch:u&&u.pinch,jail:u&&u.jail,zap:u&&u.zap,eq,ammo,lure,mn,sac:u&&u.sac});
  const kx1=kx0&&kxCopy(G.st),ph=phaseChanges(kx0,kx1);
  const plan=animate||cut||drop?Show.plan(m,ev,ph,G.trap,sp,G.boom):null;
  if(plan&&hn){plan.hn=hn;if(plan.dur){plan.dur=400;plan.total=Math.max(plan.total,hn.king>=0?1500:hn.rise.length||hn.inf.length?950:480)}}
  if(plan){plan.ammo=ammo;plan.lure=lure;if(lure&&plan.dur)plan.total=Math.max(plan.total,plan.delay+plan.dur+LURE_MS);plan.zap=u&&u.zap;plan.woke=eq&&eq.find(e=>e.woke)||null;if(plan.woke&&plan.dur)plan.total=Math.max(plan.total,wakeAt(plan)+WAKE_MS);plan.drop=drop;plan.sunk=G.sunk;if(plan.dur&&(G.sunk||G.over&&G.over.reason==='drown'))plan.total=Math.max(plan.total,plan.delay+plan.dur+SINK_MS);plan.land=G.land;if(G.land)plan.total=Math.max(plan.total,plan.delay+plan.dur*.86+LAND_AT+(G.boom?BOOM_AT+300:0)+750);plan.pinch=u&&u.pinch;plan.jail=u&&u.jail;if(plan.pinch&&plan.dur)plan.total=Math.max(plan.total,pinAt(plan)+640);if(plan.jail&&plan.dur)plan.total=Math.max(plan.total,plan.delay+plan.dur+JAIL_MS);plan.drag=drag;plan.free=free;plan.crown=u&&u.crown;if(drag&&plan.dur)plan.total=Math.max(plan.total,dragAt(plan)+950);plan.dec=u&&u.dec?u.dec.filter(d=>d[2]):[];plan.bump=G.bump;plan.sac=u&&u.sac?[u.sac[0],u.sac[1]]:null;plan.spb=u&&u.spb||[];plan.morph=morphs(mi0,G.st);mstPlan(plan,mn,u)}
  const fx={forge:!!kx0&&C.typ(m.piece)!=='v'&&'Vv'.includes(G.st.board[m.to]||'-')&&m.flag!=='u'};
  for(const[c,,l]of ph){
    fx[l===2?'unseal':'spent']=true;if(G.mode!=='bvb')toast(`Void Monarch ฝ่าย${c==='w'?'ขาว':'ดำ'}: ${l===2?'ปลดผนึก! พลังกลับมาแล้ว':'หมดพลัง เหลือร่างอ่อน'}`)}
  if(kx0&&G.mode!=='bvb')for(const c of['w','b'])if(kx0[c].t==='v'&&kx1[c].t==='v'&&kx0[c].r===1&&kx1[c].r===2)toast(`Void Monarch ฝ่าย${c==='w'?'ขาว':'ดำ'}: Void ตายหมด เลือกใหม่ได้ 1 ตัวภายใน 3 ตา`);
  if(kx0&&kx0[mover].t==='v'&&kx0[mover].e===1&&!(kx0[mover].r&1)&&kx1[mover].t==='v'&&kx1[mover].r&1&&m.flag!=='z')fx.bind=true;
  if(fx.bind&&G.mode!=='bvb')toast('ครบ 3 ตา: เลือกลูกน้องที่ใกล้ที่สุดเป็น Void ให้แล้ว');
  if(G.bump>=0&&G.mode!=='bvb'&&!(G.land&&G.land.sq===G.bump))toast(mover===G.human||G.mode==='2p'?'เดินทับแอสซาซินที่ซ่อนอยู่! กำจัดได้แล้ว':'แอสซาซินที่ซ่อนอยู่ถูกเดินทับตาย');
  fx.pinch=u&&u.pinch;fx.jail=u&&u.jail;fx.drag=drag;fx.free=free.length;fx.crown=u&&u.crown;fx.sunk=G.sunk;fx.trap=G.trap;fx.sp=sp.length>0;fx.boom=G.boom;fx.land=G.land;fx.zap=u&&u.zap;fx.lure=lure;fx.woke=!!(eq&&eq.some(e=>e.woke));fx.mn=mn;
  fx.hn=hn;
  if(G.mode!=='bvb'){
    const T=G.trap;
    if(G.lostK)toast(`เสีย ${kingName(G.lostK.t)} แล้ว! สกิลหายไปด้วย${trioLost().length<3?` เหลือราชาอีก ${3-trioLost().length} ตัว`:' ราชาหมดแล้ว'}${trioLost().length===2?' ถ้าเสียอีกตัวแพ้ทันที':''}`);
    else if(trio()&&m.captured==='k')toast(`กินคิงดำได้แล้ว! ${G.st.board.includes('k')?'เหลืออีก 1 ตัว กินได้คือชนะ':'หมดทั้งสองตัว'}`);
    else if(trio()&&G.waited===m)toast('ไม่มีหมากที่เดินได้ ข้ามตานี้ไป');
    else if(T)toast(T.dead?`${TYPE_NAME[C.typ(T.piece)]}โดนกับดักซ้ำ ตายทันที!`:C.typ(T.piece)==='v'&&G.st.board[T.sq]&&C.typ(G.st.board[T.sq])!=='v'?'Void Knight โดนกับดักซ้ำ เสียร่างไป 1 ชีวิต':`${TYPE_NAME[C.typ(T.piece)]}ติดกับดัก! ขยับไม่ได้ 2 ตา`);
    else if(drag)toast(drag.map(d=>d.dead?`โซ่วิญญาณตาย ลาก${TYPE_NAME[C.typ(d.piece)]}ตายตามไปด้วย!`:`โซ่วิญญาณตาย แต่${TYPE_NAME[C.typ(d.piece)]}รอดมาได้`)[0]);
    else if(u&&u.pinch){const D=u.pinch.filter(x=>x.dead),x=u.pinch[0];toast(D.length>1?`หนีบทีเดียวตาย ${D.length} ตัว!`:D.length?`หนีบ! ${TYPE_NAME[C.typ(D[0].piece)]}ที่ ${C.sqName(G.v,D[0].sq)} ตายทันที`:`${TYPE_NAME[C.typ(x.piece)]}ที่ ${C.sqName(G.v,x.sq)} โดนหนีบ แต่รอดมาได้`)}
    else if(u&&u.jail)toast(`จับ${TYPE_NAME[C.typ(u.jail[u.jail.length-1].piece)]}เข้าคุก${isBot(mover)?'ของศัตรู':''} ตอนนี้มีเชลย ${G.st.jl[mover].length} จาก 2 ตัว`);
    else if(m.flag==='U')toast(`ปล่อย${TYPE_NAME[C.typ(m.put)]}ออกจากคุกที่ ${C.sqName(G.v,m.to)} มาเป็นหมาก${isBot(mover)?'ศัตรู':G.mode==='2p'?`ฝ่าย${mover==='w'?'ขาว':'ดำ'}`:'ของเรา'} ปล่อยได้อีก ${3-(C.kof(G.st,mover,'j')||{r:3}).r} ครั้ง`);
    else if(m.flag==='C')toast(`โซ่วิญญาณผูก${TYPE_NAME[C.typ(G.st.board[m.to])]}ที่ ${C.sqName(G.v,m.to)} แล้ว ถ้าโซ่ตาย มันตายด้วย`);
    else if(m.flag==='T'&&(G.mode==='2p'||!seeTr(mover)))toast(`${G.mode==='2p'?'ฝ่าย'+(mover==='w'?'ขาว':'ดำ'):'อีกฝ่าย'}วางกับดักแล้ว ตอนนี้มี ${G.st.tr[mover].length} อัน`);
    else if(m.flag==='l'){const N=TYPE_NAME[C.typ(ammo)],q=C.sqName(G.v,m.to);toast(!m.captured?`เหวี่ยง${N}ไปลงที่ ${q}`:G.st.board[m.to]&&!C.isW(G.st.board[m.to])===!C.isW(m.captured)&&!sp.includes(m.to)?`เหวี่ยง${N}ใส่${TYPE_NAME[C.typ(m.captured)]}ที่ ${q} แต่มันรอดมาได้`:!u.ammo?`ตูม! เหวี่ยง${N}ใส่${TYPE_NAME[C.typ(m.captured)]}ที่ ${q} ตาย ส่วน${N}ไม่เป็นอะไร`:`ตูม! เหวี่ยง${N}ใส่${TYPE_NAME[C.typ(m.captured)]}ที่ ${q} ตายทั้งคู่${sp.length?' สไลม์แตกตัว':''}`)}
    else if(m.flag==='Q')toast(`ประตูหมุน${m.turn>0?'ตามเข็ม':'ทวนเข็ม'} ${Math.abs(m.turn)} ช่อง ขยับหมาก ${C.ringOf(G.v,m.from).filter(q=>G.st.board[q]).length} ตัว`);
    if(lure&&!G.over&&!G.boom&&!G.land&&!T&&!ev.check&&'lQ'.indexOf(m.flag)<0){const n=lure.length,mine=G.mode==='bot'?G.st.turn===G.human:true,a=`${TYPE_NAME[C.typ(G.st.board[lure[0].b])]}ที่ ${C.sqName(G.v,lure[0].b)}`;toast(mine?`${n>1?`หมาก ${n} ตัว`:a} ถูกสายล่อฟ้าล่อ ตานี้กินได้แค่สายล่อฟ้า`:`ล่อ${n>1?`ศัตรู ${n} ตัว`:a} ไว้แล้ว ตานี้มันกินได้แค่สายล่อฟ้า`)}
    if(G.boom){const B=G.boom,n=B.dead.filter(x=>C.typ(x[1])!=='d').length,self=B.eat>=0&&B.dead.some(x=>x[0]===B.eat);
      toast(B.eat>=0?`${TYPE_NAME[C.typ(m.piece)]}เหยียบถังดินปืน ตูม! ${self?n>1?`ตายพร้อมพวกเดียวกันอีก ${n-1} ตัว`:'ตายไปด้วย':n?`พวกเดียวกันตาย ${n} ตัว`:'แต่รอดมาได้'}`:`ตูม! ถังดินปืนระเบิด ${n?`หมากตายไป ${n} ตัว`:'ไม่โดนใครเลย'}`)}
    else if(G.land&&!T){const L=G.land,who=G.mode==='2p'?`ฝ่าย${mover==='w'?'ขาว':'ดำ'}`:isBot(mover)?'ศัตรู':'ของเรา';if(L.hit||L.back)toast(L.hit?`ตูม! ทั่งฟ้า${who}ตกใส่${TYPE_NAME[C.typ(L.hit)]}ที่ ${C.sqName(G.v,L.to)}`:`ทั่งฟ้า${who}ลงที่ ${C.sqName(G.v,L.to)} ไม่ได้ กลับไปที่ ${L.sq>=0?C.sqName(G.v,L.sq):'เดิม'}`)}
    else if(m.flag==='S'&&!G.over)toast(isBot(mover)?`ทั่งฟ้าศัตรูจะตกที่ ${C.sqName(G.v,m.to)} หลังคุณเดินตานี้ แล้วศัตรูเดินอีก 1 ตา`:`ทั่งฟ้าจะตกที่ ${C.sqName(G.v,m.to)} หลังฝ่าย${mover==='w'?'ขาว':'ดำ'}เดินตาถัดไป`);
    else if(m.flag==='E'){const t=C.typ(G.st.board[m.to]);toast(`กฎใหม่: ห้าม${TYPE_NAME[t]}เดินทั้งสองฝ่าย ฝ่ายละ ${t==='q'?1:2} ตา`)}
    else if('YVOZ'.includes(m.flag||'-')){
      const at=q=>`${TYPE_NAME[C.typ(G.st.board[q])]}ที่ ${C.sqName(G.v,q)}`,n=m.flag==='V'?C.permMap(m.perm).filter(([x,y])=>x!==y).length:u.zap?u.zap.length:0;
      const say=m.flag==='Y'?`陽 สลับที่แล้ว: ${at(m.to)} กับ${at(m.via)}`:m.flag==='V'?`衡 หมาก${isBot(mover)&&G.mode==='bot'?'ของคุณ':side(mover==='w'?'b':'w')}สลับตำแหน่งกัน ${n} ตัว!`:m.flag==='O'?`陰 ${at(m.to)} ถูกล้างพลัง ใช้สกิลไม่ได้ตลอดเกม`:n?`無 The Zero! หมากหายไป ${n} ตัว`:'無 The Zero ไม่โดนหมากตัวไหน';
      if(plan&&plan.dur)Show.later(()=>toast(say),plan.delay+plan.dur*.8);else toast(say); /* told once it has been seen */
    }
    else if(m.flag==='X'){const x=C.kof(G.st,mover,'s');toast(`ราชาไพ่สลับที่กับ${TYPE_NAME[C.typ(G.st.board[m.from])]} ${x.n?`เหลืออีก ${x.n} ครั้ง`:'ใช้ครบแล้ว'}`)}
    else if(m.flag==='p'&&m.from===m.to&&C.typ(m.piece)==='k'&&!streak&&G.waited===m)toast('ไม่มีตาให้เดินเพราะถูกกฎห้ามอยู่ ข้ามตานี้ไป');
    else if(isle()&&!G.over){
      const n=G.sunk?G.sunk.list.length:0,left=tideLeft(),wet=C.awash(G.st,G.st.turn),own=G.mode==='bot'?G.st.turn===G.human:true;
      if(G.sunk)toast(`น้ำขึ้นแล้ว! ${n?`หมากจมไป ${n} ตัว`:'ไม่มีหมากตัวไหนจม'}${isle().n===4?` เหลืออีก ${left} ครั้งเดินก่อนนับแต้ม`:''}`);
      else if(wet&&own)toast(`คิง${G.mode==='bot'?'ของคุณ':G.st.turn==='w'?'ขาว':'ดำ'}ยืนบนช่องร้าว! ต้องหนีน้ำในตานี้`);
      else if(left===4)toast(isle().n<4?'อีก 4 ครั้งเดินน้ำจะขึ้น ย้ายหมากออกจากช่องร้าว':'อีก 4 ครั้งเดินจะนับแต้มหมาก');
    }
    else if(hn){if(hn.boom)toast('ตูม! ถังดินปืนระเบิดกลางฝูงซอมบี้');else if(!G.over){const w=hordeWave(),W=G.st.hz.n>G.st.full-1&&(G.st.full-1)%C.HZ[G.st.hz.lv].every===0;
      if(hn.ate.length)toast(`โดนกิน ${hn.ate.map(t=>TYPE_NAME[t].trim()).join(' ')}${hn.inf.length?' แล้วลุกขึ้นมาเป็นซอมบี้!':''}`);else if(W&&G.st.full>1)toast('คลื่นใหญ่มาแล้ว!');else if(w===1)toast('คลื่นใหญ่กำลังมาใน 1 ตา');else if(hordeLeft()===1)toast('ตาสุดท้าย! รอดตานี้คือชนะ')}}
    else if(siege()&&!G.over){
      const q=C.sqName(G.v,m.to),left=siegeLeft(),wx=m.captured==='{';
      if(onThrone()>=0&&mover==='w')toast(G.mode==='bot'?(G.human==='w'?'ขึ้นบัลลังก์แล้ว! ถ้ารอดตานี้ คุณชนะ':'ผู้บุกรุกขึ้นบัลลังก์แล้ว! ต้องกินให้ได้ในตานี้'):'ฝ่ายบุกขึ้นบัลลังก์แล้ว! ฝ่ายป้องกันเหลือตาเดียว');
      else if(mover==='b'&&m.captured&&siege().T.includes(m.to))toast('ไล่ผู้บุกรุกลงจากบัลลังก์ได้แล้ว');
      else if(wx)toast(m.flag==='B'?`กำแพงที่ ${q} ร้าวแล้ว ตีอีกครั้งจะพัง`:`กำแพงที่ ${q} แตกแล้ว!`);
      else if(mover==='b'&&(left===10||left===5||left===3||left===1))toast(`เหลืออีก ${left} ตา ปราสาทก็จะรอด`);
    }
    else if(m.flag==='F'&&!G.over)toast(isBot(G.st.turn)?'จุดชนวนแล้ว! จะระเบิดหลังอีกฝ่ายเดิน 1 ตา':`ถังดินปืนที่ ${C.sqName(G.v,m.from)} ติดไฟแล้ว! จะระเบิดหลังคุณเดินตานี้`+(ev.check?' และจะเปิดทางรุกคิง ต้องแก้ตอนนี้':''));
  }
  if(G.mode!=='bvb'&&free.length&&!drag&&!G.over)toast(`โซ่ขาดแล้ว! ${TYPE_NAME[C.typ(G.st.board[free[0].b])]}หลุดจากโซ่วิญญาณ`);
  if(G.mode!=='bvb'&&u&&u.crown)toast('หมากฮอสถึงแถวสุดท้าย กลายเป็นฮอสแล้ว!');
  if(eq)eqTell(eq,plan);
  if(mn)mstTell(mn,mover,plan);
  G.busyUntil=performance.now()+(plan?plan.total:0);
  render(plan);saveGame();
  Sfx.onMove(m,ev,plan,fx);
  if(grd>=0)Show.tag(C.shieldOf(G.v,G.st.board,grd),fresh(G.st,grd)?'กินไม่ได้ 1 ตา':'โล่กันไว้!',plan?plan.total*(fresh(G.st,grd)?1:.75):0);
  if(lure)Show.tag(lure[0].a,'ล่อไว้!',plan?plan.total*.75:0);
  if(G.mode==='bvb'){Caster.say(ev.lines);if(G.over)Caster.end()}
  if(G.mode==='tut')Tut.after(m,plan?plan.total:0);
  else if(G.over)setTimeout(showEnd,(plan?plan.total:0)+(G.mode==='bvb'?900:250));
  else if(!askShare(plan?plan.total:0))maybeBot();
}
/* pieces of the side now to move that a lightning rod has just begun to taunt: [{a: the rod, b: the piece}]; null when none is new */
const rodOf=(st,c)=>st.pl[c].find(q=>C.typ(st.board[q])==='ï'&&!st.nu[q]);
function lured(){
  const st=G.st;if(!G.v.kd||G.over)return null;const c=st.turn,a=rodOf(st,c==='w'?'b':'w');G.lure=G.lure||{w:[],b:[]};if(a==null){G.lure[c]=[];return null}
  const L=C.taunted(st),was=G.lure[c];G.lure[c]=L.map(q=>st.id[q]);const n=L.filter(q=>!was.includes(st.id[q])).map(b=>({a,b}));return n.length?n:null;
}
/* a piece the paladins of the side that has just moved now save from being taken, for the first time: its square, or -1 */
function guarded(){
  const st=G.st;if(!G.v.kd||G.over)return-1;const c=st.turn,o=c==='w'?'b':'w';G.grd=G.grd||{w:[],b:[]};
  const L=st.pl[o].filter(q=>C.shielded(G.v,st.board,q)&&C.attacked(G.v,st.board,q,c,st.life)),was=G.grd[o];G.grd[o]=L.map(q=>st.id[q]);
  return L.filter(q=>!was.includes(st.id[q])).sort((a,b)=>VAL[C.typ(st.board[b])]-VAL[C.typ(st.board[a])])[0]??-1;
}
/* soul chains that came off in a move with both ends still on the board: the piece walked too far, or grew */
function unbound(was){const st=G.st,now=C.chainsOf(st);return was.filter(([c,id])=>!now.some(x=>x[0]===c&&x[1]===id)).map(([c,id,h])=>({a:C.whereIs(st,c,id),b:C.whereIs(st,c==='w'?'b':'w',h),w:c==='w'})).filter(x=>x.a>=0&&x.b>=0)}
/* mimics that a move turned into something else: [square, the type before] */
function morphs(a,st){const o=[];if(a)for(const c of['w','b'])if(a[c]&&st.mi[c]&&a[c]!==st.mi[c])st.board.forEach((p,q)=>{if(p===(c==='w'?'E':'e'))o.push([q,a[c]])});return o}
/* Void Monarchs whose phase a move changed, unsealing first: [side, phase before, phase after] */
function phaseChanges(a,b){
  return a?['w','b'].filter(c=>a[c].t==='v'&&b[c].t==='v'&&a[c].l!==b[c].l).map(c=>[c,a[c].l,b[c].l]).sort((x,y)=>x[2]-y[2]):[];
}
function checkEnd(){
  if(G.mode==='tut')return; /* a lesson's position may be a bare or lost one */
  const st=G.st;
  if(trio()){const e=C.trioEnd(st);if(e)finish(e.winner,e.reason);return} /* no check, no draws: the last army standing */
  if(isle()){ /* neither repetition nor bare kings end it: the water does */
    if(!G.legal.length)return finish(st.turn==='w'?'b':'w',C.exposed(st,st.turn)?'mate':C.awash(st,st.turn)?'drown':'nomove');
    const e=C.isleEnd(st);if(e)finish(e.winner,e.reason);
    return;
  }
  if(horde()){const e=C.hordeEnd(st);if(e)finish(e.winner,e.reason);else if(!G.legal.length)finish('b',C.inCheck(st)?'bitten':'nomove');return} /* dawn, or the king has nowhere left to go */
  if(siege()){ /* no draws here */
    if(!G.legal.length)return finish(st.turn==='w'?'b':'w',C.inCheck(st)?'mate':'nomove');
    const e=C.siegeEnd(st);if(e)return finish(e.winner,e.reason);
    const k=G.keys[G.keys.length-1];if(C.inCheck(st)&&G.keys.filter(x=>x===k).length>=3)return finish(st.turn,'perp');
    return;
  }
  if(!G.legal.length){
    if(C.inCheck(st))return finish(st.turn==='w'?'b':'w','mate');
    return finish(null,'stalemate');
  }
  if(C.insufficient(st))return finish(null,'insufficient');
  if(st.half>=100)return finish(null,'fifty');
  const k=G.keys[G.keys.length-1];
  if(G.keys.filter(x=>x===k).length>=3)return finish(null,'repetition');
}
/* three kings: from turn 80, and every 20 turns after a no, the players may end the game: the side that has kept the larger share of its army wins.
   Two bots: the people watching have 20 seconds to let it run on */
const shareTxt=()=>`ขาวเหลือทัพ ${C.trioPct(G.st,'w',G.start)}% ดำเหลือทัพ ${C.trioPct(G.st,'b',G.start)}%`;
function askShare(wait){
  const T=trio(),st=G.st;if(!T||st.turn!=='w'||st.sb||G.over)return false;
  const at=G.askAt||T.N;if(st.full<=at)return false;
  G.askAt=st.full-1+TRIO_ASK;G.asking=true;const st0=G.st,mine=()=>G.st===st0&&G.asking;renderPanels();
  const open=async()=>{
    if(!mine())return;
    if(document.body.dataset.view!=='game'||document.querySelector('dialog[open]')){setTimeout(open,400);return}
    let n=20,iv=0;const base=()=>`${shareTxt()} ถ้าจบตอนนี้ ใครเหลือมากกว่าชนะ ถ้าเล่นต่อ จะถามอีกครั้งใน ${TRIO_ASK} ตา`;
    if(G.mode==='bvb'){const t=()=>{$('#askText').textContent=`${base()} (จบเองใน ${n} วินาที)`};iv=setInterval(()=>{if(--n<=0){clearInterval(iv);$('#dlgAsk').close('yes')}else t()},1000)}
    const yes=await ask(`ครบ ${st.full-1} ตาแล้ว จบเกมเลยไหม?`,base()+(iv?` (จบเองใน ${n} วินาที)`:''),'จบและนับ %','เล่นต่อ');
    clearInterval(iv);if(!mine())return;G.asking=false;G.lastTick=performance.now();
    if(yes){const w=C.trioPct(st,'w',G.start),b=C.trioPct(st,'b',G.start);finish(w>b?'w':b>w?'b':null,'share');render();if(G.mode==='bvb')Caster.end();setTimeout(showEnd,250)}
    else{render();maybeBot()}
  };
  setTimeout(open,wait+350);return true;
}
function finish(winner,reason){G.over={winner,reason};cancelBot();saveGame();Mastery.end()}

const humanHasMoved=()=>G.mode==='bot'?G.hist.some(h=>C.fromFEN(h.fen,G.v).turn===G.human):G.hist.length>0;
function undo(){
  if(G.mode==='tut'||!G.hist.length||G.promoPending||G.asking||G.mode==='bvb'||!humanHasMoved())return;
  cancelBot();Show.endPhase();
  const pop=()=>{const h=G.hist.pop();G.keys.pop();G.st=C.fromFEN(h.fen,G.v);G.clocks={...h.clocks}};
  pop();
  if(G.mode==='bot')while(G.hist.length&&G.st.turn!==G.human)pop();
  G.over=null;G.sel=-1;G.lure=null;G.grd=null;G.lostK=null;G.asking=false;if(trio()&&G.st.full<=G.askAt-TRIO_ASK+1)G.askAt=G.askAt-TRIO_ASK>trio().N?G.askAt-TRIO_ASK:0;clearSkill();G.lastTick=performance.now();
  G.legal=C.legalMoves(G.st);
  if(G.mode==='2p'&&settings.autoFlip)G.flipped=G.st.turn==='b';
  if(G.mode==='bot'){G.undos=(G.undos|0)+1;if(G.undos===1)toast('ย้อนตาแล้ว รางวัลตอนชนะลดครั้งละ 5 เหรียญ')}
  Mastery.back(); /* a finished game gives back its quest progress */
  closeDialog('#dlgEnd');
  render();saveGame();
  maybeBot();
}

/* ---------- Foresight: Flow Mode (a pool of real time, a ghost board to try moves on, danger and chance marks) ---------- */
const FLOW_POOL=90000,FLOW_MAX=30000,FLOW_MIN=3000;
const isFlowKing=c=>!!(G.v&&G.v.kd&&G.st&&C.kof(G.st,c,'o'));
const flowOf=c=>{G.flow=G.flow||{};return G.flow[c]||(G.flow[c]={pool:FLOW_POOL,on:false,since:0,cd:0})};
const flowOn=c=>!!(G.flow&&G.flow[c]&&G.flow[c].on);
const flowLeft=c=>{const f=flowOf(c);return f.on&&!f.bot&&G.mode!=='tut'?Math.max(0,f.pool-(performance.now()-f.since)):f.pool};
const flowSpan=c=>{const f=flowOf(c);if(G.mode==='tut')return FLOW_MAX;return f.on?Math.min(FLOW_MAX,f.pool)-(performance.now()-f.since):0};
function startFlow(c){
  const f=flowOf(c);if(!isFlowKing(c)||f.on||f.cd>0||f.pool<=0||!canAct())return;
  f.on=true;f.since=performance.now();G.ghost=null;
  boardEl.classList.remove('flowwave');void boardEl.offsetWidth;boardEl.classList.add('flowwave');Sfx.chime(0);
  if(G.mode==='team')Net.flow(c,true);
  render();
}
function stopFlow(c,quiet){
  const f=flowOf(c);if(!f.on)return;
  f.pool=Math.max(0,f.pool-Math.max(FLOW_MIN,performance.now()-f.since));f.on=false;f.cd=2;G.ghost=null;
  if(G.mode==='team')Net.flow(c,false);
  if(!f.pool&&!quiet)toast('เวลา Flow หมดแล้ว ญาณทัศน์ไม่มีสกิลเหลือ');
  if(!quiet)render();
}
/* a bot with Foresight has the same 1:30 pool. It opens Flow in a tight spot (in check, or a rook or better under attack):
   one level higher for up to 30 seconds of its own thinking time, then a turn's wait; none once the pool is spent (no effect at the top level) */
function botFlow(c){
  if(!isFlowKing(c)||G.levels[c]>=LEVELS.length)return 0;
  const f=flowOf(c),st=G.st,foe=c==='w'?'b':'w';
  if(f.on)return 1;
  if(f.cd>0||f.pool<=0)return 0;
  let tight=C.inCheck(st);
  if(!tight)for(const q of st.pl[c]){const t=C.typ(st.board[q]);if(t!=='k'&&C.PTS[t]>=5&&C.attacked(G.v,st.board,q,foe,st.life)){tight=true;break}}
  if(!tight)return 0;
  f.on=true;f.bot=true;f.span=Math.min(FLOW_MAX,f.pool);f.used=0;G.flowSeen[c]=true;
  if(G.mode!=='bvb'||settings.speed!=='fast')toast(`บอท${c==='w'?'ขาว':'ดำ'}เปิด Flow Mode! คิดเก่งขึ้น 1 ระดับ 30 วินาที`);
  return 1;
}
/* a bot's move spends its Flow by the time it took to think */
function botFlowSpend(c,ms){
  const f=G.flow&&G.flow[c];if(!f||!f.on||!f.bot)return;
  f.pool=Math.max(0,f.pool-ms);f.span-=ms;f.used+=ms;
  if(f.span<=0||f.pool<=0){if(f.used<FLOW_MIN)f.pool=Math.max(0,f.pool-(FLOW_MIN-f.used));f.on=false;f.bot=false;f.cd=2;G.flowSeen[c]=false}
}
/* try a move on a copy of the board; the other side answers with the bot's best move */
function trial(m){
  const c=G.st.turn,foe=c==='w'?'b':'w';
  const gs=C.fromFEN(C.toFEN(G.st,foe),G.v),gm=C.legalMoves(gs).find(x=>C.uid(x)===C.uid(m));
  if(!gm){toast('ท่านี้จำลองไม่ได้');return}
  C.make(gs,gm);const g={st:gs,m,my:[m.from,tgtOf(m)],rep:[],note:''};
  if(gs.turn!==c&&C.legalMoves(gs).length){
    const lv=LEVELS[Math.min(4,Math.max(3,G.levels[foe]||3))-1][G.variant];
    const r=C.think(C.toFEN(gs,c),Object.assign({variant:G.v.id},lv,{timeMs:Math.min(600,lv.timeMs||600)}));
    const rm=r&&r.move&&C.legalMoves(gs).find(x=>C.uid(x)===C.uid(r.move));
    if(rm&&rm.flag==='~'){const w=whoIs(gs);C.make(gs,rm);const n=[...whoIs(gs)],lost=[...w].filter(([k])=>k[0]==='w'&&!n.some(x=>x[0]===k));g.rep=n.filter(([k,[q]])=>k[0]==='b'&&(!w.has(k)||w.get(k)[0]!==q)).map(x=>x[1][0]);g.note=lost.length?'กิน '+lost.map(x=>TYPE_NAME[C.typ(x[1][1])].trim()).join(' '):'ไม่ได้กินตัวไหน'}
    else if(rm){g.note=C.san(gs,rm,C.legalMoves(gs));g.rep=[rm.from,rm.to];C.make(gs,rm)}
  }else if(gs.turn!==c)g.note='อีกฝ่ายไม่มีท่าเดิน';
  else if(gs.sb)g.half=true;
  G.ghost=g;G.sel=-1;clearSkill();if(G.mode==='tut')Tut.did('try');render();
}
function renderFlow(){
  const el=$('#flowBar');if(!el)return;
  const c=G.st&&G.st.turn,show=G.v&&G.v.kd&&!G.over&&isFlowKing(c)&&!isBot(c)&&(G.mode!=='team'||teamCtrl()===T.me);
  if(!show){el.hidden=true;return}
  el.hidden=false;
  const f=flowOf(c),left=flowLeft(c);
  let btns='';
  if(f.on){btns=G.ghost?`<button class="btn" data-fl="reset">ลองใหม่</button><button class="btn primary" data-fl="commit">เดินท่านี้จริง</button>`:'';btns+=`<button class="btn" data-fl="stop">หยุด Flow</button>`}
  else btns=`<button class="btn primary" data-fl="start"${f.cd>0||left<=0||!canAct()?' disabled':''}>เปิด Flow Mode</button>`;
  const info=f.on?(G.ghost?`จำลอง: ${G.ghost.half?'ครั้งแรกของตานี้ อีกฝ่ายยังไม่ตอบ':G.ghost.note?'อีกฝ่ายตอบ <b>'+G.ghost.note+'</b>':'ท่าของเรา'}`:'ลากหมากเพื่อลองเดิน ช่องแดง: ไปแล้วโดนกิน ช่องทอง: กินหมากสำคัญ'+(trio()?'':'หรือรุก'))
    :left<=0?'เวลา Flow หมดแล้ว':f.cd>1?"พัก 1 ตา แล้วเปิดได้อีก":f.cd>0?"ตานี้พัก เปิดได้ตาหน้า":'ญาณทัศน์: เปิดเพื่อจำลองท่าเดิน';
  el.innerHTML=`<div class="fl-head"><span class="fl-ring${f.on?' on':''}"></span><b class="fl-time">${fmt(left)}</b>${f.on?`<small class="fl-span">รอบนี้เหลือ ${Math.max(0,Math.ceil(flowSpan(c)/1000))} วิ</small>`:''}</div><p class="fl-info">${info}</p><div class="fl-btns">${btns}</div>`;
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-fl]');if(!b)return;const c=G.st.turn;
  if(G.mode==='tut'&&!Tut.flowGate(b.dataset.fl))return;
  if(b.dataset.fl==='start')startFlow(c);
  else if(b.dataset.fl==='stop')stopFlow(c);
  else if(b.dataset.fl==='reset'){G.ghost=null;render()}
  else if(b.dataset.fl==='commit'&&G.ghost&&canAct()){const m=G.ghost.m;G.ghost=null;G.flowCommit=true;try{play(m)}finally{G.flowCommit=false}}
  if(G.mode==='tut')Tut.did(b.dataset.fl);
});
setInterval(()=>{
  if(!G.flow||!G.st)return;
  for(const c of['w','b']){const f=G.flow[c];if(!f||!f.on||f.bot)continue;
    if(G.over||!isFlowKing(c)||flowSpan(c)<=0||flowLeft(c)<=0){stopFlow(c);continue}
    const t=$('#flowBar .fl-time'),sp=$('#flowBar .fl-span');if(t)t.textContent=fmt(flowLeft(c));if(sp)sp.textContent=`รอบนี้เหลือ ${Math.max(0,Math.ceil(flowSpan(c)/1000))} วิ`}
},200);

/* ---------- Clock ---------- */
function tickClock(){
  const now=performance.now(),dt=now-G.lastTick;G.lastTick=now;
  if(!clockRuns())return;
  const c=G.st.turn;G.clocks[c]=Math.max(0,G.clocks[c]-dt*(flowOn(c)?.5:1)); /* Flow Mode: the main clock runs at half speed */
  if(G.clocks[c]<=0){
    const opp=c==='w'?'b':'w';
    finish(siege()||isle()||trio()||horde()||C.canMate(G.st,opp)?opp:null,'timeout');
    if(G.mode==='bvb')Caster.end();
    render();setTimeout(showEnd,250);
  }
}
function fmt(ms){
  if(ms<10000){const s=Math.max(0,ms)/1000;return`0:0${s.toFixed(1)}`}
  const t=Math.ceil(ms/1000),m=Math.floor(t/60),s=t%60;return`${m}:${String(s).padStart(2,'0')}`;
}
setInterval(()=>{
  if(!clockRuns()){G.lastTick=performance.now();return} /* time spent showing a move is nobody's */
  tickClock();renderClocks();
  /* under ten seconds: a tick each second, sharper for the last three */
  const ms=G.clocks[G.st.turn];
  if(!G.over&&ms>0&&ms<10000){const sec=Math.ceil(ms/1000);if(sec!==G.tickSec){G.tickSec=sec;Sfx.tick(sec<=3)}}else G.tickSec=0;
},100);

/* ---------- Bot ---------- */
let worker=null,workerOK=true,seq=0;
function getWorker(){
  if(!workerOK)return null;
  if(worker)return worker;
  try{
    worker=new Worker('engine.js?v=20261225a');
    worker.onmessage=e=>onBotMove(e.data);
    worker.onerror=()=>{workerOK=false;worker=null;if(G.thinking)runBotSync(G.thinking)};
  }catch(e){workerOK=false;worker=null}
  return worker;
}
function cancelBot(){
  if(!G.thinking)return;
  G.thinking=0;
  if(worker){worker.terminate();worker=null}
}
function botOptions(boost){
  const o=Object.assign({variant:G.v.id},LEVELS[Math.min(LEVELS.length,G.levels[G.st.turn]+(boost||0))-1][G.variant]);
  if(trio()&&G.st.turn==='w'&&!G.st.sb&&o.depth<2)o.depth++; /* the first of two moves: look as far as the second */
  if(G.mode==='team'){const c=teamCtrl();if(c!=='S'){o.from=[];for(let q=0;q<G.v.N;q++)if(T.own[q]===SIDE_N[c])o.from.push(q)}}
  if(G.tc){const left=G.clocks[G.st.turn];o.timeMs=Math.max(150,Math.min(o.timeMs,left/30+G.tc.inc*.7))}
  return o;
}
/* the bot does not see the other side's vanished assassin; from the middle level up it knows what a person would:
   where it vanished and how many turns ago, and is wary of it (more so the harder the level) */
const WARY=[0,0,.3,.6,1];
/* for each trap of c's still out, the squares it may lie on as the other side can work out: free ones beside the trapper when it
   was laid, less those that side's pieces have stood on since */
function trapGuess(c){
  const seen=new Set(),left=new Set(G.st.tr[c]),out=[];
  for(let i=G.hist.length-1;i>=0&&left.size;i--){
    const h=G.hist[i],m=h.move;
    if(h.mover!==c){seen.add(m.to);continue}
    if(m.flag!=='T'||!left.delete(m.to))continue;
    const s=C.fromFEN(h.fen,G.v),L=around(m.from).filter(q=>!s.board[q]&&!s.wl[q]&&!seen.has(q));if(L.length)out.push(L);
  }
  return out;
}
function botMsg(id){
  const us=G.st.turn,foe=us==='w'?'b':'w',opt=botOptions(botFlow(us)),H=G.v.kd&&G.st.hid[foe],lv=G.levels[us];
  if(H&&WARY[lv-1]){opt.ghost={sq:H.seen,age:5-H.n};opt.wary=WARY[lv-1]}
  let history=G.hist.map(h=>h.fen);
  if(G.v.kd&&G.st.tr[foe].length){
    history=history.map(f=>/\d[wb]/.test(f.split(' ')[6]||'')?C.toFEN(C.fromFEN(f,G.v),foe):f); /* the bot's own view, so that it still sees a repetition */
    if(WARY[lv-1]){opt.snare=trapGuess(foe);opt.wary=WARY[lv-1]}
  }
  return{id,fen:C.toFEN(G.st,foe),history,opt};
}
/* the only move left is a pass or a stop (of a commander's orders, a war flag's second move, a rampage): it is played by itself */
const replyKey=()=>G.mode==='bot'?G.hist.length+'|'+C.toFEN(G.st):''; /* taking a move back and playing it again gets the same answer: no rerolling for a blunder */
const waitMove=()=>G.v.kd&&G.legal.length===1&&G.legal[0].flag==='p'?G.legal[0]:null;
function maybeBot(){
  if(G.mode==='tut')return; /* a lesson moves the other side itself */
  /* nothing can move (held by a decree, or only the falling anvil is left): the turn passes by itself */
  const w0=waitMove();
  if(w0&&!G.over&&!G.away&&!G.paused&&canAct()){setTimeout(()=>{if(G.legal[0]===w0&&waitMove()&&!G.over&&canAct()&&document.body.dataset.view==='game'){const st=G.st,cut=st.cmd!==-1?'ไม่มีหมากให้เดินต่อ จบคำสั่งให้แล้ว':st.ext>=0?'เดินต่อไม่ได้ จบธงรุกให้แล้ว':st.chain>=0?'ไปต่อไม่ได้ บาบาเลี่ยนหยุดคลั่ง':'';if(!cut)G.waited=w0;play(w0);if(cut&&!G.over)toast(cut)}},Math.max(0,G.busyUntil-performance.now())+900);return}
  if(G.over||G.paused||G.away||G.asking||!isBotTurn()||G.thinking||(G.mode==='team'&&!Net.host))return;
  const id=++seq;G.thinking=id;G.botStart=performance.now();
  renderPanels();
  if(horde()){const d={id,move:{uid:C.uid(G.legal[0])}};setTimeout(()=>onBotMove(d),30);return}
  const old=G.replies&&G.replies[replyKey()];if(old){setTimeout(()=>onBotMove({...old,id}),30);return}
  const msg=botMsg(id),w=getWorker();
  if(w)w.postMessage(msg);else setTimeout(()=>runBotSync(id,msg),30);
}
function runBotSync(id,msg){
  if(G.thinking!==id)return;
  msg=msg||botMsg(id);
  const r=C.think(msg.fen,Object.assign({history:msg.history},msg.opt));
  const m=r&&r.move;
  onBotMove({id,move:m?{from:m.from,to:m.to,promo:m.promo,flag:m.flag,sum:m.sum||null,uid:C.uid(m)}:null,score:r&&r.score});
}
function onBotMove(d){
  if(d.id!==G.thinking)return;
  const bvb=G.mode==='bvb',pace=bvb?speed().ms:420,t0=performance.now();
  /* move once the bot's minimum pace has passed, the last move has finished playing out,
     and (watching at slow or normal speed) the commentator has finished the line */
  const ready=()=>{const now=performance.now();
    return now-G.botStart>=pace&&now>=G.busyUntil&&(!bvb||settings.speed==='fast'||!Voice.busy()||now-t0>7000)};
  const go=()=>{
    if(d.id!==G.thinking)return;
    if(!ready()){setTimeout(go,60);return}
    G.thinking=0;
    const dm=d.move;
    let m=dm&&G.legal.find(x=>C.uid(x)===dm.uid);
    /* the bot may summon two pieces at once: those moves are built rather than listed */
    if(!m&&dm&&dm.flag==='m'&&dm.sum)m=C.summonMove(G.st,dm.from,dm.sum[2]>=0?[[dm.sum[0],dm.sum[1]],[dm.sum[2],dm.sum[3]]]:[[dm.sum[0],dm.sum[1]]]);
    if(m){const k=horde()?'':replyKey();if(k)(G.replies=G.replies||{})[k]={move:dm,score:d.score};play(m,true,typeof d.score==='number'?d.score:null)}else render();
  };
  go();
}
function togglePause(){
  if(G.mode!=='bvb'||G.over)return;
  tickClock();
  G.paused=!G.paused;
  if(G.paused){cancelBot();Voice.stop()}
  saveGame();
  G.lastTick=performance.now();
  render();
  maybeBot();
}

/* ---------- Rendering ---------- */
let boardEl=$('#board'); /* a skill clip borrows it while it draws (see onStage) */
const disp=sq=>G.flipped?G.v.N-1-sq:sq; /* display index: row-major from top-left */
function render(plan){renderBoard(plan);kbMark();renderPanels();if(G.mode==='tut'){Tut.paint();fitSkill()}}
function renderPanels(){renderPlayers();renderStatus();renderSiege();renderSkill();renderFlow();renderMoves();renderButtons();renderEval()}
function renderBoard(plan){
  const fl=!!(G.v.kd&&!G.over&&!isBot(G.st.turn)&&flowOn(G.st.turn)); /* a bot's Flow shows on its king only: the page must not flash dark on every other turn */boardEl.classList.toggle('flowing',fl);document.documentElement.classList.toggle('flowdark',fl);
  if(!G.ghost){boardEl.classList.remove('gboard');renderBoard0(plan);return}
  const s0=G.st,l0=G.legal,sel=G.sel,m2=G.mode2;G.st=G.ghost.st;G.legal=[];G.sel=-1;G.mode2=null;
  try{renderBoard0(null)}finally{G.st=s0;G.legal=l0;G.sel=sel;G.mode2=m2}
  boardEl.classList.add('gboard');
  const mark=(q,c)=>{const e=boardEl.querySelector(`.sq[data-sq="${q}"]`);if(e)e.classList.add(c)};
  for(const q of G.ghost.my)mark(q,'gmine');for(const q of G.ghost.rep)mark(q,'greply');
}
/* beside a Void Monarch of Mastery III: how many more of the other side must fall before its own army may be called, or the turns that is still on the march */
function popMark(st,c,x){
  const M=st.ms[c];if(M.a)return`<b class="pop run" title="Void Army เหลืออีก ${M.a} ตา">${M.a} ตา</b>`;if(M.lv<3||M.u||x.l===3)return'';
  const P=C.population(st,c);return`<b class="pop${P.ready?' ok':''}${P.ready&&x.l===2?' rdy':''}" title="Population: ศัตรูเหลือ ${P.left} จาก ${P.full} ตัว ${P.ready?x.l===2?'เรียก Void Army ได้แล้ว':'ครบแล้ว รอปลดผนึก':`ตายอีก ${P.need-P.dead} ตัวจึงเรียก Void Army ได้`}">${P.ready?x.l===2?'พร้อม':'ครบ':`ขาด ${P.need-P.dead}`}</b>`;
}
function renderBoard0(plan){
  const st=G.st,v=G.v,W=v.W,b=st.board,last=G.hist.length?G.hist[G.hist.length-1].move:null;
  const chk=C.inCheck(st)?(st.turn==='w'?st.kw:st.kb):-1;
  const done=st.sb&&!G.over?st.sb.q:-1; /* three kings: the piece that has made White's first move rests */
  const came=last&&last.flag==='~'?1:0,nx=v.horde&&!G.over?new Map(C.hordeNext(st)):null;
  const targets=boardMarks(),vwarn=voidWarn(),zl=last&&last.flag==='Y'?new Set([last.via]):last&&last.flag==='Z'?new Set(C.beam(v,last)):null;
  const mine=canAct()?st.turn:null;
  const vth=v.kd&&['w','b'].some(c=>C.kof(st,c,'v')||C.kof(st,c,'f'))?voidThreats(st):null;
  const links=v.kd&&st.cn?C.chainsOf(st).map(([c,,h,a])=>({a,b:C.whereIs(st,c==='w'?'b':'w',h),w:c==='w'})).filter(x=>x.b>=0):[];
  const lit=v.kd?st.fu:null,fire=new Set();if(lit)for(let q=0;q<v.N;q++)if(lit[q]){fire.add(q);for(const x of around(q))fire.add(x)}
  const sea=st.v.isle||null,baited=v.kd&&!G.over?new Set(C.taunted(st)):new Set(),wheel=last&&last.flag==='Q'?new Set(C.ringOf(v,last.from)):null;
  let h='';
  for(let i=0;i<v.N;i++){
    const sq=G.flipped?v.N-1-i:i,r=(i/W)|0,f=i%W,p=b[sq];
    const sr=(sq/W)|0,sf=sq%W;
    let cls='sq',co='';
    if((sr+sf)&1)cls+=' d';
    if(last&&!came&&(sq===last.from||sq===last.to)&&(last.flag==='T'?sq===last.from||seeTr(C.isW(last.piece)?'w':'b'):seeHid(C.isW(last.piece)?'w':'b')||(last.flag==='i'?sq===last.from:last.flag!=='v')))cls+=' last';
    if(zl&&zl.has(sq))cls+=' last';
    if(last&&last.flag==='l'&&sq===last.via||wheel&&wheel.has(sq)&&p)cls+=' last';
    if(sq===G.sel)cls+=' sel';if(sq===G.peek)cls+=' peek';
    if(sq===chk)cls+=' check';if(sq===done)cls+=' rested';
    if(vwarn.includes(sq))cls+=' vwarn';
    if(targets.has(sq))cls+=' '+targets.get(sq);
    if(p&&mine&&(C.isW(p)===(mine==='w'))&&teamMine(sq)&&p!=='{')cls+=' own';
    if(sea){const a=sea.at[sq];if(a<=sea.n)cls+=' wet';else if(a===sea.n+1){cls+=' rim';co+=`<i class="rimc k${(sr*3+sf*5)%4}">${RIM_SVG}</i>`}}
    if(nx&&nx.has(sq)){cls+=' grv';co+=`<i class="grvm${nx.get(sq)?' arm':''}" title="ซอมบี้จะโผล่ตรงนี้ หลังฝูงเดิน">${GRAVE_SVG}</i>`}
    if(p==='{')cls+=' cwall'+(st.fl[sq]?'':' crk');
    if(G.mode==='team'&&T.me!=='S'&&p&&T.own[sq]===SIDE_N[T.me])cls+=' half';
    if(f===0)co+=`<span class="co r">${v.H-sr}</span>`;
    if(r===v.H-1)co+=`<span class="co f">${C.FILES[sf]}</span>`;
    const lv=p&&v.kd?st.life[sq]:0,life=lv?`<b class="life${lv===C.FOREVER?' ever':''}">${lv===C.FOREVER?'∞':lv}</b>`:'';
    if(lv&&C.typ(p)!=='u')cls+=' undead';
    const corpse=!p&&v.kd&&st.grave[sq]?`<div class="corpse">${pieceSVG(st.grave[sq])}</div>`:'';
    const num=G.mode2==='summon'?G.sum.findIndex(x=>x[1]===sq):G.mode2==='lW'?G.sum.indexOf(sq):-1;
    let hid='',extra='';
    if(v.siege&&v.siege.T.includes(sq)){cls+=' thr'+(p&&C.isW(p)?' hot':'');extra+=`<i class="thrn" title="บัลลังก์: หมากฝ่ายบุกอยู่ที่นี่จนถึงตาหน้าของตัวเอง ฝ่ายบุกชนะ">${THRONE_SVG}</i>`}
    const wl=v.kd&&st.wl?st.wl[sq]&15:0;
    if(wl){cls+=' walled';extra+=`<div class="wall${wl&8?' bw':''}" title="กำแพง หายไปใน ${wl&7} ตาของเจ้าของ"><b>${wl&7}</b></div>`}
    if(v.kd&&st.pz)for(const c of['w','b'])if(st.pz[c]>=0&&cheb(st.pz[c],sq)<=1){cls+=' prz '+(c==='w'?'pzw':'pzb')+(p&&C.isW(p)!==(c==='w')?' held':'');extra+=`<i class="prism" title="Prism: ${c==='w'?'ฝ่ายดำ':'ฝ่ายขาว'}เข้าหรือผ่านไม่ได้ 1 ตา ตัวที่อยู่ข้างในขยับไม่ได้">${CRYSTAL}</i>`}
    if(v.kd)for(const c of['w','b'])if(st.sky[c]&&st.sky[c].sq===sq){cls+=' skym';extra+=`<i class="skyt s${c}${p&&C.isW(p)!==(c==='w')?' hot':''}" title="ทั่งฟ้าของฝ่าย${c==='w'?'ขาว':'ดำ'}จะตกตรงนี้ หลังฝ่าย${c==='w'?'ขาว':'ดำ'}เดินตาถัดไป">${skyMark(c)}</i>`}
    if(v.kd)for(const c of['w','b'])if(st.tr[c].includes(sq)&&seeTr(c)){cls+=' trapped';extra+=`<i class="trap t${c}" title="กับดักของฝ่าย${c==='w'?'ขาว':'ดำ'} อีกฝ่ายมองไม่เห็น">${TRAP}</i>`}
    if(p&&v.kd&&st.tk[sq])extra+=`<i class="tkm${st.fz[sq]?' on':''}" title="เคยติดกับดักแล้ว โดนอีกครั้งตายทันที">${TRAP}</i>`;
    if(v.kd&&!p){
      const hp=hidAt(sq);
      if(hp){const n=st.hid[C.isW(hp)?'w':'b'].n;hid=`<div class="pc shadow">${pieceSVG(hp)}</div>`;extra=`<b class="life hidn">${n}</b>`;if(mine&&C.isW(hp)===(mine==='w'))cls+=' own'}
      else for(const c of['w','b']){const H=st.hid[c];if(H&&!seeHid(c)&&H.seen===sq)hid=`<div class="seen" title="เห็นครั้งสุดท้ายตรงนี้">${pieceSVG(c==='w'?'I':'i')}</div>`}
    }
    if(v.kd)for(const c of['w','b'])if(st.fr[c].includes(sq)){cls+=' burn';extra+=`<i class="flm" title="ไฟของฝ่าย${c==='w'?'ขาว':'ดำ'}: หมากฝ่าย${c==='w'?'ดำ':'ขาว'}เข้าหรือผ่านไม่ได้ 1 ตา (คิงลุยได้)">${FLAME}</i>`}
    if(fire.has(sq))cls+=' fire';
    if(lit&&lit[sq]&&p){cls+=' lit';extra+=`<i class="fuse" title="จุดชนวนแล้ว: ระเบิด 3x3 หลังฝ่าย${C.isW(p)?'ดำ':'ขาว'}เดิน">${SPARK}</i>`}
    if(p&&baited.has(sq)){cls+=' baited';extra+=`<i class="bolt" title="ถูกสายล่อฟ้าล่อ: ตานี้กินได้แค่สายล่อฟ้า">${BOLT}</i>`}
    if(p&&v.kd&&(C.typ(p)==='æ'||C.typ(p)==='ü')&&!st.nu[sq]){const n0=st.cd[C.isW(p)?'w':'b'][C.typ(p)==='æ'?'h':'t'],n=n0===3&&C.typ(p)==='ü'&&C.awk(st,sq)?0:n0;if(n)extra+=`<b class="wait" title="พักอยู่ ใช้สกิลได้อีกครั้งหลัง ${n} ตา">${n}</b>`}
    if(p&&v.kd&&st.nu[sq]){cls+=' nul';extra+=`<i class="nulm" title="ถูก Equinox ล้างพลัง ใช้สกิลไม่ได้ตลอดเกม">${eqSign('yin')}</i>`}
    if(p&&v.kd&&C.typ(p)==='ë'&&!st.nu[sq]&&C.awake(st.qx[C.isW(p)?'w':'b'])&&!st.qx[C.isW(p)?'w':'b'].z)cls+=' eqaw'+(C.zeroReady(st,C.isW(p)?'w':'b',sq)?' eqrd':'');
    if(p&&v.kd&&C.shielded(v,b,sq))extra+=fresh(st,sq)?`<i class="shd new" title="เพิ่งตื่น: กินไม่ได้จนกว่าฝ่าย${C.isW(p)?'ดำ':'ขาว'}จะเดิน">${SHIELD}</i>`:`<i class="shd" title="พาลาดินคุ้มกัน กินไม่ได้">${SHIELD}</i>`;
    if(p&&v.kd&&st.vd[sq]){cls+=' voided'+(st.vd[sq]===2?' vd2':st.vd[sq]===3?' vd3':'');extra+=`<i class="vdm" title="${st.vd[sq]===3?'Awakened: ตายครั้งแรกกลับเป็นร่างเดิม':st.vd[sq]===2?'Void จากการเลื่อนขั้น เป็น Void Knight ไม่ได้':'Void'}"></i>`}
    if(p&&v.kd&&C.awk(st,sq))cls+=' awk';
    if(p&&v.kd&&C.typ(p)==='k'){const x=monOf(p,sq);
      if(x.t==='j'&&st.jl[C.isW(p)?'w':'b'])extra+=`<b class="kt jc" title="เชลยในคุก">${st.jl[C.isW(p)?'w':'b'].length}</b>`;
      if(x.t==='f')extra+=`<b class="kt vm fs${x.l===2?' l2':''}" title="${KINGS.f.name} ชีวิตที่ ${x.l}">${3-x.l}</b>`;
      else if(x.t==='v')extra+=`<b class="kt vm ph${x.l}" title="Void Monarch ${PHASE[x.l]}">${['','I','II','III'][x.l]}</b>`+popMark(st,C.isW(p)?'w':'b',x)}
    /* a Void piece, Void Knight or unroyal monarch under attack gets a purple edge */
    if(p&&v.kd&&vth&&vth[C.isW(p)?'w':'b'].has(sq)){cls+=' vthreat';extra+='<i class="vthr" title="Void ถูกขู่ อาจถูกกิน"></i>'}
    if(p&&p!=='{'&&p!=='þ'&&v.kd&&st.fl&&st.fl[sq]){const fv=st.fl[sq];if(fv&1)extra+='<i class="wflag fd" title="ธงรับ: ถูกกินครั้งแรกไม่ตาย"></i>';if(fv&2)extra+='<i class="wflag fa" title="ธงรุก: กินแล้วเดินต่อได้อีก 1 ครั้ง"></i>'}
    if(links.length&&links.some(x=>x.b===sq))extra+=`<i class="bnd" title="ถูกโซ่วิญญาณผูก: ถ้าโซ่ตาย ตัวนี้ตายด้วย เดินห่างเกิน 4 ช่องโซ่ขาด">${BOND}</i>`;
    if(p&&v.kd&&st.ext===sq)cls+=' extmv';
    if(p&&v.kd&&C.typ(p)==='k'&&monOf(p,sq).t==='o'&&(flowOn(C.isW(p)?'w':'b')||G.flowSeen[C.isW(p)?'w':'b']))cls+=' flowk';
    if(p&&v.kd&&st.fz[sq]){const law=lawHeld(sq);cls+=' frozen'+(law?' law':'');extra+=law?`<b class="frz law" title="ถูกกฎห้าม เดินไม่ได้อีก ${st.fz[sq]} ตา">${st.fz[sq]}</b>`:`<b class="frz" title="ถูกตรึง เดินไม่ได้อีก ${st.fz[sq]} ตา">${st.fz[sq]}</b>`}
    if(p&&v.kd&&C.typ(p)==='y'){if(st.chain===sq)extra+=`<b class="rage" title="คลั่ง">${st.rage}</b>`;else if(st.tired[C.isW(p)?'w':'b']===sq)extra+='<b class="tired" title="หมดแรง ตาหน้าขยับไม่ได้">z</b>'}
    h+=`<div class="${cls}" data-sq="${sq}">${co}${corpse}${hid}${p?`<div class="pc">${pieceSVG(p,sq)}</div>`:''}${life}${extra}${num>=0?`<b class="sumn">${num+1}</b>`:''}</div>`;
  }
  if(sea){ /* the foam where the land meets the water */
    const x=sea.n>2?2:sea.n>0?1:0,y=sea.n>3?2:sea.n>1?1:0,left=C.TIDE-st.pn%C.TIDE;
    if(sea.n)h+=`<i class="shore" style="inset:${y*12.5}% ${x*12.5}%"></i>`;
    boardEl.classList.toggle('tide',left<=6);boardEl.classList.toggle('tide2',left<=2&&!G.over);
  }
  for(const x of links)h+=chainSVG(x.a,x.b,x.w);
  if(G.mode2==='trn'&&G.callK>=0&&G.sel>=0)h+=turnSVG(G.sel,C.TURNS[G.callK]);
  boardEl.innerHTML=h;
  if(boardEl.querySelector('.lumf,.eqo'))for(const a of boardEl.getAnimations({subtree:true}))if(/^(lum|eqo)/.test(a.animationName||''))a.startTime=0; /* one clock for the floating, so a redraw does not make it jump */
  boardEl.classList.toggle('can',!!mine);
  if(plan)Show.run(plan);
}
const cheb=(a,b)=>Math.max(Math.abs(a%G.v.W-b%G.v.W),Math.abs(((a/G.v.W)|0)-((b/G.v.W)|0)));
/* a piece held by a Lawgiver's decree, not by a trap: the decree is under two turns old */
const lawOn=()=>!!G.st.kx&&['w','b'].some(c=>{const x=C.kof(G.st,c,'e');return x&&x.r>=4});
function lawHeld(q){const st=G.st,p=st.board[q];if(!p||!st.fz[q]||!lawOn())return false;return!st.tk[q]||st.board.some((x,i)=>x&&i!==q&&C.typ(x)===C.typ(p)&&st.fz[i]&&!st.tk[i])}
/* where an anvil will come down: a ring of ticks round a small anvil */
const skyMark=c=>`<svg viewBox="0 0 40 40"><g class="rg"><circle cx="20" cy="20" r="16.5"/><path d="M20 .8v7M20 32.2v7M.8 20h7M32.2 20h7"/></g><path class="an" d="M15.3 14.8h12.2v3c-2 .1-3.3.7-3.7 1.8-.2 1.3.5 2.2 1.8 2.6v2.3H15.4v-2.3c1.3-.4 2-1.3 1.8-2.6-.3-.9-1-1.4-2.3-1.5-2.6-.1-4.7-1.1-5.7-2.9z"/></svg>`;
/* the Jailer's cage */
const CAGE='<svg viewBox="0 0 40 44"><path class="b" d="M5 38V19C5 10 11 5 20 5s15 5 15 14v19z"/><g class="o"><path d="M5 38V19C5 10 11 5 20 5s15 5 15 14v19M20 5v33M12.500 38V18c0-6 3-11 7.500-13 4.500 2 7.500 7 7.500 13v20M5 21h30"/><path d="M3 39h34"/></g><g class="i"><path d="M5 38V19C5 10 11 5 20 5s15 5 15 14v19M20 5v33M12.500 38V18c0-6 3-11 7.500-13 4.500 2 7.500 7 7.500 13v20M5 21h30"/><path d="M3 39h34"/></g></svg>';
/* an open jaw trap; when it snaps (.shut) the two halves close */
const TRAP='<svg viewBox="0 0 40 40"><g class="ja"><path d="M37.0 20.0A17 14.5 0 0 0 3.0 20.0L5.8 20.0L12.0 18.1L8.5 13.1L15.1 15.0L15.6 8.8L20.0 13.8L24.4 8.8L24.9 15.0L31.5 13.1L28.0 18.1L34.2 20.0z"/></g><g class="jb"><path d="M37.0 20.0A17 14.5 0 0 1 3.0 20.0L5.8 20.0L12.0 21.9L8.5 26.9L15.1 25.0L15.6 31.2L20.0 26.2L24.4 31.2L24.9 25.0L31.5 26.9L28.0 21.9L34.2 20.0z"/></g><circle cx="20" cy="20" r="3.4"/></svg>';
/* three tongues of flame, an outer and an inner one each */
const FLAME='<svg viewBox="0 0 40 40"><g class="f1"><path d="M8 39C1 34 1 27 6 21C7 25 9 25 10 23C11 18 9 15 11 10C16 15 19 21 17 28C18 33 16 37 14 39z"/><path class="n" d="M9 39C5 36 6 31 9 28C10 31 13 31 13 35C13 37 12 38 11 39z"/></g><g class="f2"><path d="M14 39C7 33 9 24 15 17C17 12 16 7 17 2C24 8 29 17 27 26C30 32 28 37 25 39z"/><path class="n" d="M17 39C13 35 14 29 19 24C20 20 20 17 21 14C25 21 25 28 23 32C25 35 24 38 23 39z"/></g><g class="f3"><path d="M26 39C22 34 23 28 27 23C29 19 29 15 30 12C35 17 38 23 36 29C39 33 37 37 34 39z"/><path class="n" d="M28 39C26 36 27 32 30 29C32 32 34 34 32 39z"/></g></svg>';
/* a chain of links from square a to square b, under the pieces; red when one more step would snap it */
const LINK_D=['M-.075-.062h.15a.062.062 0 0 1 0 .124h-.15a.062.062 0 0 1 0-.124z','M-.09 0h.18'];
function chainSVG(a,b,w,cls=''){
  const W=G.v.W,p=q=>{const d=disp(q);return[d%W+.5,((d/W)|0)+.5]},[x,y]=p(a),[X,Y]=p(b),n=Math.hypot(X-x,Y-y),k=Math.max(3,Math.round((n-.36)/.19)),ang=Math.atan2(Y-y,X-x)*180/Math.PI;let h='';
  for(let i=0;i<k;i++){const d=LINK_D[i%2],r=(.18+(n-.36)*(i+.5)/k).toFixed(3);h+=`<g transform="translate(${r} 0)"><g class="l"><path class="o" d="${d}"/><path class="i" d="${d}"/></g></g>`}
  return`<svg class="chl ${w?'w':'b'}${cheb(a,b)>=4?' taut':''} ${cls}" data-a="${a}" data-b="${b}" viewBox="0 0 ${W} ${G.v.H}" aria-hidden="true"><g transform="translate(${x} ${y}) rotate(${ang.toFixed(2)})">${h}</g></svg>`;
}
/* the mark of a taunted piece */
const BOLT='<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="9"/><path d="M11.6 2.8L4.8 11.2h4.4l-1.2 6 7.2-8.8h-4.6z"/></svg>';
/* what a turn of the turnstile on s will do: an arrow from every piece round it to where it will stand */
function turnSVG(s,d){
  const W=G.v.W,H=G.v.H,b=G.st.board,R=C.ringOf(G.v,s),at=q=>{const x=disp(q);return[x%W+.5,((x/W)|0)+.5]},us=C.isW(b[s]);if(!R)return'';let h='';
  R.forEach((q,i)=>{const p=b[q];if(!p)return;const P=[];for(let k=0;Math.abs(k)<=Math.abs(d);k+=Math.sign(d))P.push(at(R[(i+k+8)%8]));
    const n=P.length,A=P[0],B=P[n-1],M=P[1],u=(a,c,t)=>[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t],f=u(A,P[1],.26),e=u(B,P[n-2],.24),g=Math.atan2(B[1]-P[n-2][1],B[0]-P[n-2][0])*180/Math.PI;
    h+=`<g class="${C.isW(p)===us?'my':'op'}"><path class="ln" d="M${f}${n>2?`L${u(M,A,.2)}Q${M} ${u(M,B,.2)}L${e}`:`L${e}`}"/><path class="hd" d="M.2 0L-.12-.2V.2z" transform="translate(${e}) rotate(${g.toFixed(1)})"/></g>`});
  return`<svg class="trnp" viewBox="0 0 ${W} ${H}" aria-hidden="true">${h}</svg>`;
}
const BOND='<svg viewBox="0 0 20 20"><path class="o" d="M7.5 6.5h5a3.5 3.5 0 0 1 0 7h-5a3.5 3.5 0 0 1 0-7zM1 10h5M14 10h5"/><path class="i" d="M7.5 6.5h5a3.5 3.5 0 0 1 0 7h-5a3.5 3.5 0 0 1 0-7zM1 10h5M14 10h5"/></svg>';
const SPARK='<svg viewBox="-10 -10 20 20"><path d="M0-9L1.8-3 7-6 3.3-1 9 .8 3 2.3 5 8 .3 4.2-3.5 8.5-2.7 2.7-9 2-3.5-1-6.5-6.5-1.6-3z"/><circle r="2.4"/></svg>';
const CRYSTAL='<svg viewBox="0 0 40 40"><path class="a" d="M7 38l-4-9 4-8 5 7-1 10z"/><path class="b" d="M33 38l4-11-4-9-5 9 1 11z"/><path class="c" d="M15 39l-3-12 5-10 5 10-2 12z"/></svg>';
/* Luminosity's skills: how each is aimed (G.mode2) and the flag of its move */
const LUM={lW:'W',lP:'P',lL:'L',lR:'R',lN:'N'};
/* the squares a straight move or beam crosses, both ends left out */
function between(a,b){const W=G.v.W,dr=((b/W)|0)-((a/W)|0),dc=b%W-a%W,n=Math.max(Math.abs(dr),Math.abs(dc)),d=Math.sign(dr)*W+Math.sign(dc),o=[];for(let i=1;i<n;i++)o.push(a+d*i);return o}
const PHASE=['','เฟส 1 ถูกผนึก','เฟส 2 พลังกลับมา','เฟส 3 หมดพลัง'];
/* which of these squares could `them` take with its next move, by any move or skill: the position as `them` sees it
   (its own vanished assassin hidden from the other side), with `them` to move. Taken means gone, or knocked out of its Void form:
   one that is only put elsewhere (Equinox, a magnet, a turnstile) lives */
function threatened(st,them,sqs){
  const out=new Set();
  const f=C.toFEN(st,them).split(' ');if(f[1]!==them){f[1]=them;f[3]='-'}
  let s;try{s=C.fromFEN(f.join(' '),st.v)}catch(e){return out}
  const b=s.board,want=sqs.filter(q=>b[q]);if(!want.length)return out;
  const was=want.map(q=>[C.isW(b[q])?'w':'b',s.id[q],b[q],s.vd[q]]);
  for(const m of C.legalMoves(s)){
    const u=C.make(s,m);want.forEach((q,i)=>{const[c,id,p,vd]=was[i],at=C.whereIs(s,c,id);if(at<0||b[at]!==p||vd===3&&s.vd[at]===1)out.add(q)});C.unmake(s,m,u);
    if(out.size===want.length)break;
  }
  return out;
}
let threatMemo={k:'',w:new Set(),b:new Set()};
function voidThreats(st){ /* Void pieces of each side the other could take next move, worked out once per position */
  const k=C.toFEN(st);if(threatMemo.k===k)return threatMemo;
  const r={k,w:new Set(),b:new Set()};
  for(const c of['w','b']){const sq=st.pl[c].filter(q=>{const p=st.board[q];return p&&(st.vd[q]||C.typ(p)==='v'||C.typ(p)==='k'&&(st.trio?monOf(p,q).t==='v':C.shell(st.board,c)))});if(sq.length)r[c]=threatened(st,c==='w'?'b':'w',sq)}
  return threatMemo=r;
}
/* the sealed or spent Void Monarch's stance: a plus or an x, switched on a move but not two turns running */
const stanceTxt=x=>`ท่า<b>${x.d?'x (ทแยง)':'+ (ตรง)'}</b> `+(x.h?'<b>ตานี้สลับท่าไม่ได้</b> (เพิ่งสลับ)':'สลับเป็น'+(x.d?'แบบ + ':'แบบ x ')+'ได้ตอนเดิน (ช่องขอบประ)');
/* Void pieces of the side to move that the other side could take now (only while its monarch has its power) */
function voidWarn(){
  const st=G.st,v=G.v,us=st.turn,out=[];
  if(!v.kd||G.over||!(st.trio?(C.kof(st,us,'v')||{l:3}).l<3:C.voidL1(st.board,us)))return out;
  for(const s of st.pl[us])if(st.vd[s]&&C.attacked(v,st.board,s,us==='w'?'b':'w',st.life)&&!C.shielded(v,st.board,s))out.push(s);
  return out;
}
/* what the selected piece can do, as a class per square */
const tgtOf=m=>m.via!=null?m.via:m.to;
function boardMarks(){
  const st=G.st,v=G.v,out=new Map(),sel=G.sel;
  if(sel<0)return out;
  const p=st.board[sel],t=p&&C.typ(p),us=st.turn;
  if(v.kd&&t==='a'){ /* the partner, the ring it covers, and squares already spent */
    for(let s=0;s<v.N;s++)if(st.shot[us][s])out.set(s,'spent');
    const ps=C.partnerOf(st,us,sel);
    if(ps>=0){for(const s of around(ps))if(!out.has(s))out.set(s,'range');out.set(ps,'partner')}
  }
  if(G.mode2==='bind'){for(const m of G.legal)if(m.from===sel&&m.flag==='a')out.set(m.to,'tgt bind');return out}
  if(G.mode2==='hide'){for(const m of G.legal)if(m.from===sel&&m.flag==='i')out.set(m.to,'tgt warp');return out}
  if(G.mode2==='void'){for(const m of G.legal)if(m.from===sel&&m.flag==='z')out.set(m.to,'tgt bind');return out}
  if(G.mode2==='flagD'||G.mode2==='flagA'){const F=G.mode2==='flagD'?'D':'A';for(const m of G.legal)if(m.from===sel&&m.flag===F)out.set(m.to,'tgt bind');return out}
  if(G.mode2==='mag'){ /* magnet: the pieces it can drag, then where the chosen one can go */
    for(const m of G.legal)if(m.from===sel&&m.flag==='H'){if(G.callK<0)out.set(m.via,'pick');else if(m.via===G.callK)out.set(m.to,'tgt spot')}
    if(G.callK>=0)out.set(G.callK,'picking');
    return out;
  }
  if(G.mode2==='thr'){ /* trebuchet: the pieces it can throw and where each comes down */
    for(const m of G.legal)if(m.from===sel&&m.flag==='l'){const on=G.callK===m.via;out.set(m.via,on?'picking':'pick');if(G.callK<0||on)out.set(m.to,m.captured?'tgt stab':'tgt spot')}
    return out;
  }
  if(G.mode2==='trn'){const R=C.ringOf(v,sel);if(R)for(const q of R)if(st.board[q])out.set(q,'pick');return out}
  if(G.mode2==='sky'){for(const m of G.legal)if(m.from===sel&&m.flag==='S')out.set(m.to,st.board[m.to]?'tgt stab':'tgt spot');return out}
  if(G.mode2==='law'){const T=new Set(G.legal.filter(m=>m.from===sel&&m.flag==='E').map(m=>C.typ(st.board[m.to])));for(let q=0;q<v.N;q++)if(st.board[q]&&T.has(C.typ(st.board[q])))out.set(q,'tgt bind');return out}
  if(G.mode2==='swap'){for(const m of G.legal)if(m.from===sel&&m.flag==='X')out.set(m.to,'tgt bind');return out}
  if(G.mode2==='free'){for(const m of G.legal)if(m.from===sel&&m.flag==='U'&&m.slot===G.callK)out.set(m.to,'tgt spot');return out}
  if(G.mode2==='eqP'){ /* Polarity Exchange: any piece that has one to trade with, then those */
    for(const m of G.legal)if(m.from===sel&&m.flag==='Y')for(const[x,y]of[[m.to,m.via],[m.via,m.to]]){if(G.callK<0)out.set(x,'pick');else if(x===G.callK)out.set(y,'tgt bind')}
    if(G.callK>=0)out.set(G.callK,'picking');return out;
  }
  if(G.mode2==='eqV'){if(G.legal.some(m=>m.flag==='V'))for(const q of st.pl[us==='w'?'b':'w'])if(st.board[q]!=='{')out.set(q,'eqv');return out}
  if(G.mode2==='eqN'){for(const m of G.legal)if(m.from===sel&&m.flag==='O')out.set(m.to,'tgt bind');return out}
  if(G.mode2==='eqZ'){ /* The Zero: every lane it may fire along, and the chosen one with what dies in it */
    const Z=G.legal.filter(m=>m.from===sel&&m.flag==='Z'),on=eqAim();
    for(const m of Z)for(const q of C.beam(v,m))if(!out.has(q))out.set(q,'zway');
    if(on)for(const q of C.beam(v,on)){const x=st.board[q];out.set(q,'zbeam'+(x&&C.typ(x)!=='k'?' zdie':''))}
    return out;
  }
  if(G.mode2==='chain'){for(const m of G.legal)if(m.from===sel&&m.flag==='C')out.set(m.to,'tgt bind');return out}
  if(G.mode2==='wall'||G.mode2==='trap'){const F=G.mode2==='trap'?'T':'f';for(const m of G.legal)if(m.from===sel&&m.flag===F)out.set(m.to,'tgt spot');return out}
  if(LUM[G.mode2]){
    const F=LUM[G.mode2],ms=G.legal.filter(m=>m.from===sel&&m.flag===F);
    if(F==='P'){
      if(G.sum.length)for(let q=0;q<v.N;q++)if(cheb(q,G.sum[0])<=1)out.set(q,'pzprev'+(q===G.sum[0]?' tgt spot':''));
      for(const m of ms)if(!out.has(m.to))out.set(m.to,'tgt spot');
    }else if(F==='W'){for(const m of ms){out.set(m.to,'tgt stab');if(m.capSq>=0)out.set(m.capSq,'tgt stab')}for(const q of G.sum)out.set(q,'tgt stab picking')}
    else if(F==='R'){for(const m of ms){for(const q of between(sel,m.to))out.set(q,'beamlit');out.set(m.to,'tgt stab beamlit')}}
    else for(const m of ms)out.set(m.to,F==='L'?'tgt spot':'tgt stab');
    return out;
  }
  if(G.mode2==='call'){
    for(const m of G.legal)if(m.flag==='u'){if(G.callK<0)out.set(m.from,'pick');else if(m.from===G.callK)out.set(m.to,'tgt spot')}
    if(G.callK>=0)out.set(G.callK,'picking');
    return out;
  }
  if(G.mode2==='summon'){
    const used=new Set(G.sum.map(x=>x[0])),spots=new Set(G.sum.map(x=>x[1]));
    for(const[a,b]of G.sum){out.set(a,'picked');out.set(b,'placed')}
    for(const{sum:[f,to]}of sumNext()){
      if(G.sumPick<0){if(!used.has(f))out.set(f,'pick')}
      else if(f===G.sumPick&&!spots.has(to))out.set(to,'tgt spot');
    }
    if(G.sumPick>=0)out.set(G.sumPick,'picking');
    return out;
  }
  for(const m of G.legal){
    if(m.from!==sel||m.flag==='a'||m.flag==='m'||m.flag==='i'||m.flag==='p'||m.flag==='z'||m.flag==='u'||m.flag==='f'||m.flag==='D'||m.flag==='A'||'WPLRNTHFSEXCUYVOZlQK'.includes(m.flag))continue;
    const f=m.flag;
    out.set(tgtOf(m),f==='B'?'tgt stab':f==='s'?'tgt shoot':f==='r'||f==='g'||f==='M'?'tgt raise':f==='t'||f==='x'||f==='o'?'tgt stab':f==='h'||f==='w'?'tgt warp':(m.captured?'tgt cap':'tgt')+(m.sw?' swk':''));
    if(f==='t'&&m.capSq>=0)out.set(m.capSq,'tgt stab');
    if(f==='o')out.set(m.to,'stabnear');
    if(f==='J')for(const q of m.caps)if(!out.has(q))out.set(q,'stabnear');
    if(t==='ï'){const L=peek(st,m,()=>st.turn!==us?C.taunted(st):[]);if(L.length){out.set(m.to,out.get(m.to)+' lureq');for(const q of L)if(!out.has(q))out.set(q,'lurev')}} /* a lightning rod: whom it would taunt from there */
    if(m.pin){out.set(tgtOf(m),out.get(tgtOf(m))+' pinq');for(const q of C.pinned(st,m.to,us,m.caps?[m.from,...m.caps]:[m.from,m.capSq]))if(!out.has(q))out.set(q,'pinv');else if(!/pinv/.test(out.get(q)))out.set(q,out.get(q)+' pinv')} /* Pincer King: this square closes on someone */
  }
  /* Flow Mode: red where the piece would be taken, gold where it takes a piece worth 3 or more, or gives check */
  if(v.kd&&flowOn(us)&&!G.ghost){
    const them=us==='w'?'b':'w';
    for(const m of G.legal){
      if(m.from!==sel||C.SPEC[m.flag]&&m.flag!=='x')continue;const to=tgtOf(m);if(!out.has(to))continue;
      const gold=m.captured&&C.PTS[C.typ(m.captured)]>=3;
      const[chk,die]=peek(st,m,()=>[st.turn!==us&&C.inCheck(st),st.board[m.to]&&threatened(st,them,[m.to]).size>0]);
      if(die)out.set(to,out.get(to)+' fdie');else if(gold||chk)out.set(to,out.get(to)+' fgold');
    }
  }
  /* death lines: a Void piece, a Void Knight or a monarch that is not royal sees where it would be taken,
     by any move or skill of the enemy (not just plain attacks), its vanished assassin left out */
  if(v.kd&&(st.vd[sel]||t==='v'||(t==='k'&&(st.trio?us==='w':C.shell(st.board,us))))){
    const them=us==='w'?'b':'w';
    for(const m of G.legal){
      if(m.from!==sel||!out.has(m.to)||C.SPEC[m.flag])continue;
      const hit=peek(st,m,()=>threatened(st,them,[m.to]).size>0);
      if(hit)out.set(m.to,out.get(m.to)+' vdie');
    }
  }
  return out;
}
function around(sq){const v=G.v,W=v.W,c=sq%W,r=(sq/W)|0,o=[];for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){if(!dr&&!dc)continue;const x=c+dc,y=r+dr;if(x>=0&&x<W&&y>=0&&y<v.H)o.push(y*W+x)}return o}
const startCount={};
function startPieces(){ /* piece counts per colour at the start of this variant */
  if(startCount[G.start])return startCount[G.start];
  const s=C.fromFEN(G.start,G.v),z=()=>Object.fromEntries([...'pnbrqaczsuwylivtmjgdefohxçøæïüëþ{'].map(t=>[t,0])),out={w:z(),b:z()};
  for(const p of s.board)if(p&&C.typ(p)!=='k')out[C.isW(p)?'w':'b'][C.typ(p)]++;
  return startCount[G.start]=out;
}
function captured(color){ /* pieces of `color` taken by the other side */
  const start=startPieces()[color],left=Object.fromEntries([...'pnbrqaczsuwylivtmjgdefohxçøæïüëþ{'].map(t=>[t,0]));
  G.st.board.forEach((p,q)=>{if(p&&C.isW(p)===(color==='w')&&C.typ(p)!=='k')left[C.typ(p)==='v'?C.OGT[G.st.og[q]]||'p':C.typ(p)==='ö'?'ø':C.typ(p)]++}); /* a Void Knight and a crowned draughtsman count as what they were */
  if(G.v.kd&&G.st.hid[color])left.i++;
  if(G.v.kd&&G.st.sky[color])left.f++;
  const out=[];
  for(const t of['{','p','w','n','b','y','t','m','d','r','l','g','f','o','h','x','ç','ø','ï','æ','ü','ë','q','a','c','z','s','i','e']){const n=Math.max(0,start[t]-left[t]);if(n)out.push([t,n])}
  return out;
}
const VAL={þ:2,æ:4,ï:3,ü:4,ë:7,p:1,n:3,b:3,r:5,q:9,k:0,a:2,c:5,z:3,s:5,u:1,w:3,y:3,l:4,i:5,v:6,t:3,m:3,j:1,g:4,d:3,e:5,f:4,o:4,h:4,x:4,ç:3,ø:3,ö:5,'{':1};
function material(c){let s=G.v.kd?(G.st.hid[c]?VAL.i:0)+(G.st.sky[c]?VAL.f:0):0;for(const p of G.st.board)if(p&&C.isW(p)===(c==='w')&&C.typ(p)!=='k')s+=VAL[C.typ(p)];return s}
const lvName=c=>`<small>${LEVELS[G.levels[c]-1].name}</small>`;
function playerName(c){
  if(horde()&&c==='b')return`ฝูงซอมบี้ <small>${HLV[G.st.hz.lv-1].name}</small>`;
  if(G.mode==='team'){
    if(c!==T.team)return esc(T.names.S||'เดี่ยว')+(T.me==='S'?' <small>(คุณ)</small>':'');
    const ct=G.st.turn===T.team&&!G.over?teamCtrl():'',nm=x=>`<span class="tm${ct===x?' now':''}">${esc(T.names[x]||'?')}${T.me===x?' (คุณ)':''}</span>`;
    return`${nm('L')} + ${nm('R')}`;
  }
  if(G.mode==='2p')return colorName(c);
  const role=siege()||trio()?` <small class="role ${c}">${siege()?roleName(c):trioRole(c)}</small>`:'';
  if(G.mode==='bvb')return`บอท${c==='w'?'ขาว':'ดำ'} ${lvName(c)}${role}`;
  return(c===G.human?myName+(G.v.kd&&!G.v.trio&&G.st.kx[c].t==='v'&&regal()?` <small class="ttl" lang="en">${Mastery.title}</small>`:''):`บอท ${lvName(c)}`)+role;
}
function renderPlayers(){
  const top=G.flipped?'w':'b',bot=G.flipped?'b':'w';
  for(const[el,c]of[[$('#pTop'),top],[$('#pBot'),bot]]){
    const opp=c==='w'?'b':'w',caps=horde()&&opp==='b'?G.st.hz.k?[['þ',G.st.hz.k]]:[]:captured(opp),adv=siege()||trio()||horde()?0:material(c)-material(opp); /* a siege starts uneven: no lead to show */
    const lostK=trio()?opp==='w'?trioLost():Array(Math.max(0,2-G.st.board.filter(p=>p==='k').length)).fill('k'):[];
    const cap=t=>{const p=opp==='w'?t.toUpperCase():t;return t==='e'?rawSVG(p,skinOf(p)):pieceSVG(p)},capHTML=caps.map(([t,n])=>`<span class="grp">${n>3?cap(t)+`<em>${n}</em>`:Array(n).fill(cap(t)).join('')}</span>`).join('')+lostK.map(t=>`<span class="grp" title="${kingName(t)}">${KING_SVG[t]?kingSVG(t,opp==='w',1,''):rawSVG(opp==='w'?'K':'k','classic')}</span>`).join('');
    const think=G.thinking&&G.st.turn===c&&!horde()?'<span class="thinking">กำลังคิด<i></i><i></i><i></i></span>':'';
    el.innerHTML=`<div class="avatar ${c}">${horde()&&c==='b'?rawSVG('þ'):trio()?rawSVG(c==='w'?'K':'k',skinOf(c==='w'?'K':'k')):pieceSVG(c==='w'?'K':'k')}</div>
      <div class="pinfo"><div class="pname">${playerName(c)}${think}</div><div class="caps">${capHTML}${adv>0?`<b>+${adv}</b>`:''}${G.v.kd&&G.st.tr[c].length?`<span class="trn" title="กับดักที่วางอยู่บนกระดาน">${TRAP}กับดัก ${G.st.tr[c].length}</span>`:''}${G.v.kd&&G.st.jl&&G.st.jl[c]?`<span class="jlb" title="เชลยในคุก">${CAGE}${[...G.st.jl[c]].map(t=>pieceSVG(opp==='w'?t.toUpperCase():t)).join('')}</span>`:''}</div></div>
      ${G.tc&&!(horde()&&c==='b')?`<div class="clock" data-c="${c}"></div>`:''}`;
  }
  renderClocks();
}
function renderClocks(){
  for(const el of $$('.clock')){
    const c=el.dataset.c,ms=G.clocks[c];
    el.textContent=fmt(ms);
    el.classList.toggle('on',!G.over&&G.hist.length>0&&G.st.turn===c&&!G.paused);
    el.classList.toggle('low',ms<20000);
  }
}
const REASON={mate:'รุกจน',stalemate:'อับ: ฝ่ายที่ต้องเดินไม่มีตาเดิน แต่ไม่ได้ถูกรุก',insufficient:'หมากเหลือไม่พอจะรุกจน',fifty:'เดินครบ 50 ตาโดยไม่มีการกินหรือเดินเบี้ย',repetition:'ตำแหน่งเดิมซ้ำ 3 ครั้ง',timeout:'หมดเวลา',resign:'ยอมแพ้',agreed:'ตกลงเสมอกัน',
  bitten:'คิงโดนซอมบี้กิน',
  wiped:'กินหมากอีกฝ่ายหมดทั้งกระดาน',kings:'ราชาอีกฝ่ายตายหมดแล้ว',
  drown:'คิงหนีน้ำไม่ทัน',throne:'ฝ่ายบุกยึดบัลลังก์ได้',held:'ฝ่ายป้องกันต้านได้ครบเวลา',nomove:'ฝ่ายที่ต้องเดินไม่มีตาเดิน โหมดนี้นับเป็นแพ้',perp:'รุกวนจนตำแหน่งเดิมครบ 3 ครั้ง ฝ่ายที่รุกแพ้'};
function resultTitle(){
  const o=G.over;if(o.reason==='left')return'เกมจบ';if(!o.winner)return'เสมอ';
  if(horde())return o.winner==='w'?'รอดแล้ว':'ไม่รอด';
  if(G.mode==='bot')return o.winner===G.human?'คุณชนะ':'บอทชนะ';
  if(G.mode==='bvb')return siege()?`บอท${roleName(o.winner)}ชนะ`:`บอท${o.winner==='w'?'ขาว':'ดำ'}ชนะ`;
  if(G.mode==='team')return o.winner===myColor()?(T.me==='S'?'คุณชนะ':'ทีมคุณชนะ'):(T.me==='S'?'คุณแพ้':'ทีมคุณแพ้');
  return`${colorName(o.winner)}ชนะ`;
}
function resultReason(){
  const o=G.over;
  if(o.reason==='timeout'&&!horde())return o.winner?`${colorName(o.winner==='w'?'b':'w')}หมดเวลา`:'หมดเวลา แต่อีกฝ่ายมีหมากไม่พอจะรุกจน จึงเสมอ';
  if(o.reason==='resign'&&!horde())return G.mode==='team'?`${esc(o.by||colorName(o.winner==='w'?'b':'w'))} ยอมแพ้`:`${colorName(o.winner==='w'?'b':'w')}ยอมแพ้`;
  if(o.reason==='left')return'เจ้าของห้องออกจากห้อง เกมจึงจบ';
  if(horde()){const z=G.st.hz,k=`ล้มซอมบี้ไป ${z.k} ตัว`;return o.reason==='dawn'?`ฟ้าสางแล้ว รอดครบ ${z.n} ตา ${k}`:`${o.reason==='bitten'?'คิงโดนซอมบี้กิน':o.reason==='nomove'?'ไม่มีตาเดินแล้ว':REASON[o.reason]||'หมดเวลา'} ในตาที่ ${Math.min(G.st.full,z.n)} จาก ${z.n} ${k}`}
  if(o.reason==='points')return`ครบ ${C.TIDE_END} ครั้งเดิน นับแต้มหมาก ขาว ${C.points(G.st,'w')} ดำ ${C.points(G.st,'b')}`;
  if(o.reason==='share')return`ตกลงจบเกมหลังครบ ${G.st.full-1} ตา ${shareTxt()}`;
  return REASON[o.reason];
}
function renderStatus(){
  const el=$('#status');el.className='status';
  if(G.over){el.classList.add('over');el.innerHTML=`${resultTitle()}: ${resultReason()}`;return}
  const t=G.st.turn,chk=C.inCheck(G.st);
  let who;
  if(G.mode==='bvb')who=G.paused?'หยุดชั่วคราว':`บอท${t==='w'?'ขาว':'ดำ'}กำลังคิด`;
  else if(G.mode==='bot')who=t===G.human?'ตาของคุณ':horde()?'ฝูงซอมบี้กำลังเดิน':'บอทกำลังคิด';
  else if(G.mode==='team'){const c=teamCtrl();who=c===T.me?'ตาของคุณ':`ตาของ ${esc(T.names[c]||'?')}`}
  else who=`ตา${colorName(t)}`;
  if(chk)el.classList.add('check');
  const vw=voidWarn().length;if(vw&&!chk)el.classList.add('check');
  el.innerHTML=`<i class="dot ${t}"></i>${who}${chk?(C.exposed(G.st,t)||!C.awash(G.st,t)?': ถูกรุก':': คิงต้องหนีน้ำ'):''}${vw?`: Void ถูกเล็ง${vw>1?' '+vw+' ตัว':''}`:''}${G.v.kd&&G.st.chain>=0?`: บาบาเลี่ยนคลั่ง ระดับ ${G.st.rage}`:''}${G.v.kd&&G.st.ext>=0?': ธงรุก เดินต่อได้อีก 1 ครั้ง':''}${G.v.kd&&(flowOn(G.st.turn)||G.flowSeen[G.st.turn])?': Flow Mode':''}${G.v.kd&&G.st.cmd!==-1?(G.st.cmd===-2?': สั่งการ เดินหมากตัวแรก':': สั่งการ เดินหมากตัวที่สอง (ห้ามกิน ห้ามรุก)'):''}${skyTxt()}${lawTxt()}${trio()&&t==='w'&&G.st.cmd===-1&&G.st.ext<0?G.st.sb?': เดินได้อีก 1 ครั้ง':G.st.full===1?': ตาแรกเดินได้ 1 ครั้ง':': เดินได้ 2 ครั้ง':''}${onThrone()>=0&&t==='b'?`: ผู้บุกรุกอยู่บนบัลลังก์ที่ ${C.sqName(G.v,onThrone())}`:''}${G.mode==='tut'?'':goalChip()}`;
  if(onThrone()>=0&&t==='b')el.classList.add('check');
  if(G.mode==='bvb')el.insertAdjacentHTML('beforeend',`<button class="btn sm pass" type="button" data-sg="pause">${G.paused?`${PLAY_ICON}เล่นต่อ`:`${PAUSE_ICON}หยุด`}</button>`);
  if(trio()&&canAct()&&G.st.sb&&G.st.cmd===-1&&G.st.ext<0&&G.legal.some(m=>m.flag==='p'&&m.from===G.st.sb.q))el.insertAdjacentHTML('beforeend','<button class="btn sm pass" type="button" data-sg="pass" title="ไม่เดินครั้งที่ 2">จบตา</button>');
}
/* on phones the count of the mode sits in the status line too: its own bar may lie below the screen */
function goalChip(){
  const t=horde()?`รอดอีก ${hordeLeft()} ตา`:trio()?`ตาที่ ${G.st.full}/${trio().N}`:isle()?`${isle().n===4?'นับแต้มใน':'น้ำขึ้นใน'} ${Math.max(0,tideLeft())}`:siege()?`เหลือ ${siegeLeft()} ตา`:'';
  return t?`<span class="st-goal">${t}</span>`:'';
}
/* the siege: how long the castle must still hold, and what the side at the bottom of the board is after */
function renderSiege(){
  const el=$('#siegeBar'),S=siege();el.hidden=!S&&!isle()&&!trio()&&!horde()||G.mode==='tut';if(el.hidden)return;
  if(horde())return renderHorde(el);
  if(trio())return renderTrio(el);
  if(isle())return renderTide(el);
  const left=siegeLeft(),q=onThrone(),me=G.mode==='bot'?G.human:'';
  const goal=G.over?'':q>=0?'ต้องกินผู้บุกรุกบนบัลลังก์ในตานี้ ไม่งั้นฝ่ายบุกชนะ':me==='w'?'ส่งหมากขึ้นบัลลังก์แล้วรอด 1 ตา หรือรุกจน':me==='b'?'ต้านให้ครบ อย่าให้ใครค้างบนบัลลังก์':'บุก: ยึดบัลลังก์หรือรุกจน | ป้องกัน: ต้านให้ครบ';
  el.className='siege-bar'+(q>=0&&!G.over?' hot':left<=5?' late':'');
  el.innerHTML=`<div class="sg-head"><i class="sg-ic">${THRONE_SVG}</i><span>ปราสาทต้องต้านอีก</span><b>${left}</b><span>ตา</span><button class="btn sm" type="button" data-sg="rules">กติกา</button></div><div class="sg-track"><i style="width:${(100*(S.N-left)/S.N).toFixed(1)}%"></i></div>${goal?`<p>${goal}</p>`:''}`;
}
/* three kings: the turn, how much of each army is left, and the button that gives up the second move */
function renderTrio(el){
  const st=G.st,N=trio().N,T=Math.min(st.full,G.over?st.full:1e9),at=(G.askAt||N);
  const row=c=>{const p=C.trioPct(st,c,G.start);return`<div class="tr-row"><span><i class="dot ${c}"></i>${side(c)} ${st.pl[c].length} ตัว</span><span class="sg-track ${c}"><i style="width:${p}%"></i></span><b>${p}%</b></div>`};
  el.className='siege-bar trio';
  el.innerHTML=`<div class="sg-head"><span>ตาที่</span><b>${T}</b><span>${T>N?'':`จาก ${N}`}</span><button class="btn sm" type="button" data-sg="rules">กติกา</button></div>${row('w')}${row('b')}${G.over?'':`<p>${G.asking?'รอคำตอบว่าจะจบเกมไหม':`ครบ ${at} ตาจะถามว่าจะจบแล้วนับ % ไหม`}</p>`}`;
}
/* the horde: turns to dawn, how many are on the board, and the next big wave */
function renderHorde(el){
  const st=G.st,z=st.hz,left=hordeLeft(),w=hordeWave(),on=st.pl.b.length,chk=!G.over&&C.inCheck(st);
  const goal=G.over?'':chk?'คิงโดนล้อม ต้องหนีหรือกินตัวที่ติดคิงในตานี้':w===0?'ตานี้คลื่นใหญ่จะโผล่ ดูช่องดินแตกที่ขอบ':w>0?`คลื่นใหญ่ในอีก ${w} ตา ดินแตกคือช่องที่ซอมบี้จะโผล่`:'ไม่มีคลื่นใหญ่แล้ว ประคองให้ถึงเช้า';
  el.className='siege-bar hz'+(chk?' hot':'');
  el.innerHTML=`<div class="sg-head"><i class="sg-ic">${rawSVG('þ')}</i><span>รอดอีก</span><b>${left}</b><span>ตา</span><button class="btn sm" type="button" data-sg="rules">กติกา</button></div><div class="sg-track"><i style="width:${(100*(z.n-left)/z.n).toFixed(1)}%"></i></div><p>${goal?goal+'<br>':''}ซอมบี้บนกระดาน ${on} | ล้มแล้ว ${z.k}</p>`;
}
function renderTide(el){
  const I=isle(),left=Math.max(0,tideLeft()),me=G.mode==='bot'?G.human:'',t=G.st.turn,last=I.n===4,wet=!G.over&&C.awash(G.st,t),span=C.TIDE;
  const mine=me?t===me?Math.ceil(left/2):left>>1:0,pt=c=>C.points(G.st,c);
  const goal=G.over?'':wet&&(!me||t===me)?'คิงยืนบนช่องร้าว ต้องหนีในตานี้ ไม่งั้นแพ้'
    :last?`แต้มหมากตอนนี้ ขาว ${pt('w')} ดำ ${pt('b')} ใครมากกว่าชนะ`:`รอบหน้าจม: ${RINGS[I.n]}${me?mine?` | คุณเดินได้อีก ${mine} ตา`:' | คุณไม่มีตาเดินก่อนน้ำขึ้นแล้ว':''}`;
  el.className='siege-bar tide'+(wet?' hot':left<=4&&!G.over?' late':'');
  el.innerHTML=`<div class="sg-head"><i class="sg-ic">${WAVE_SVG}</i><span>${last?'นับแต้มในอีก':'น้ำขึ้นในอีก'}</span><b>${left}</b><span>ครั้งเดิน</span><button class="btn sm" type="button" data-sg="rules">กติกา</button></div><div class="sg-track"><i style="width:${(100*(span-left)/span).toFixed(1)}%"></i></div>${goal?`<p>${goal}</p>`:''}`;
}
/* the rules of a mode with rules of its own: shown before the first game of it, and from the button in its bar */
const rulesKey=()=>horde()?'chess.hordeSeen':trio()?'chess.trioSeen':isle()?'chess.isleSeen':'chess.siegeSeen';
const modeRules=()=>horde()?hordeRules():trio()?trioRules():isle()?isleRules():siegeRules();
function openRules(title,html,rest){const d=$('#dlgSiege');$('#siegeTitle').textContent=title;$('#siegeText').innerHTML=html;$('#siegeRest').innerHTML=rest;$('#siegeMore').open=false;d.dataset.key=rulesKey();if(!d.open)d.showModal()}
const ruleLi=(ic,t,x)=>`<li><span>${ic}</span><p><b>${t}</b> ${x}</p></li>`;
function trioRules(){
  const ic=p=>`<i>${rawSVG(p,'classic')}</i>`,kg=t=>`<i>${kingSVG(t,true,1,'')}</i>`,N=trio().N;
  openRules('สามราชา',ruleLi(ic('k'),'ชนะ','เมื่อกินราชาของอีกฝ่ายหมด (ขาวมี 3 ดำมี 2) ไม่มีรุก คิงโดนกินได้เหมือนหมากทั่วไป')
    +ruleLi(ic('Q')+ic('N'),'ขาวเดินตาละ 2 ครั้ง','ต้องเป็นหมากคนละตัว ดำเดินตาละ 1 ครั้ง')
    +`<li><span class="k3">${[...G.kings].map(kg).join('')}</span><p><b>ราชาของขาว</b> ${[...G.kings].map(kingName).join(', ')} ใช้สกิลได้ตาละ 1 ครั้ง</p></li>`,
    ruleLi(ic('q')+ic('r'),'สองทัพ',`ขาว 18 ตัว ดำ 37 ตัว ${G.army||G.botRand?'คือทัพสองเท่า':'(ควีน 2 เรือ 4 ม้า 4 บิชอป 4 คิง 2 เบี้ย 21)'}`)
    +ruleLi(ic('N'),'การเดิน','ตาแรกของเกมขาวเดินได้ครั้งเดียว หยุดหลังครั้งแรกก็ได้ เดินไม่ได้คือข้ามตา ไม่มีกินผ่าน')
    +ruleLi(ic('k'),'ราชาที่ตาย','ใช้สกิลไม่ได้อีก กำแพงและธงที่วางไว้แล้วยังอยู่ เชลยในคุกหายไป')
    +ruleLi(ic('p'),`ครบ ${N} ตา`,'จะถามว่าจะจบไหม ถ้าจบ ใครเหลือทัพเป็น % มากกว่าชนะ ไม่มีเสมอจากตำแหน่งซ้ำ'));
}
function hordeRules(){
  const z=G.st.hz,ic=p=>`<i>${rawSVG(p,'classic')}</i>`,E=C.HZ[z.lv].every;
  openRules('ซอมบี้',ruleLi(ic('K'),'ชนะ',`เมื่อคิงรอดครบ ${z.n} ตา คิงโดนกินคือแพ้`)
    +ruleLi(ic('þ'),'ซอมบี้','เดินและกิน 1 ช่องรอบตัว เราเดิน 1 ครั้ง แล้วทั้งฝูงเดินพร้อมกัน')
    +ruleLi(`<i class="grvd">${GRAVE_SVG}</i>`,'ดินแตก',`คือช่องที่ซอมบี้จะโผล่ ทุก ${E} ตามีคลื่นใหญ่`),
    ruleLi(ic('þ'),'เป้าหมายของฝูง','เข้าหาหมากที่ใกล้ที่สุด ถ้ากินได้จะกินตัวที่แพงที่สุด กินซอมบี้ให้หมดไม่ได้ มันมาเรื่อยๆ')
    +ruleLi(`<i class="grvd">${GRAVE_SVG}</i>`,'กันช่องดินแตก','ถ้ามีหมากยืนทับหรืออยู่ติดกัน มันย้ายไปโผล่ช่องอื่น')
    +ruleLi(`<i>${armSVG('þ')}</i>`,'ใส่เกราะ','(ระดับกลางและยาก) ตีครั้งแรกแค่เกราะหลุด ตัวที่ตีเด้งกลับ')
    +ruleLi(ic('N')+ic('þ'),'ติดเชื้อ','(ระดับยากเท่านั้น) หมากเราที่โดนกินลุกขึ้นมาเป็นซอมบี้ตรงนั้น')
    +ruleLi(ic('P'),'อื่น ๆ','เบี้ยเดินทีละ 1 ช่อง ไม่มีเข้าป้อม ไม่มีเสมอ ไม่มีตาเดินคือแพ้')
    +(K.kings.some(t=>t==='v'||t==='f')?ruleLi(`<i>${kingSVG('v',true,1,'')}</i>`,'ราชา Void','เรียก Void Army ได้เมื่อล้มซอมบี้ครบ 8 ตัว เควส Mastery ไม่นับในโหมดนี้'):''));
}
function isleRules(){
  const ic=p=>`<i>${rawSVG(p,'classic')}</i>`,rim=`<i class="rimd">${RIM_SVG}</i>`,sea=`<i>${WAVE_SVG}</i>`;
  openRules('เกาะจม',ruleLi(ic('q'),'ชนะ',`เมื่อรุกจน หรือมีแต้มหมากมากกว่าตอนครบ ${C.TIDE_END} ครั้งเดิน`)
    +ruleLi(sea,'น้ำขึ้น',`ทุก ${C.TIDE} ครั้งเดิน (นับสองฝ่ายรวมกัน) ขอบกระดานจม หมากที่ยืนอยู่หายไป`)
    +ruleLi(rim,'ช่องร้าว','คือช่องที่จะจมรอบหน้า พาคิงออกมาให้ทัน ไม่งั้นแพ้'),
    ruleLi(sea,'ลำดับที่จม','a h, 1 8, b g, 2 7 จนเหลือ 4x4 ช่องน้ำยืนและเดินผ่านไม่ได้ แต่ม้ากระโดดข้ามได้')
    +ruleLi(ic('K'),'คิง','ในตาสุดท้ายของคุณก่อนน้ำขึ้น คิงบนช่องร้าวนับว่าถูกรุก หนีไม่ได้แพ้')
    +ruleLi(ic('P'),'เบี้ย','เลื่อนขั้นเมื่อเดินถึงแถวสุดท้ายที่ยังไม่จม ตัวที่ยืนแถวนั้นอยู่ก่อนน้ำขึ้นจะเดินต่อไม่ได้')
    +ruleLi(ic('q'),'จบเกม','อีกฝ่ายไม่มีตาเดินก็ชนะทันที นับแต้มแล้วเท่ากันเสมอ'));
}
function siegeRules(){
  const w=c=>`<i class="cw${c?' crk':''}">${WALL_SVG}</i>`,ic=p=>`<i>${rawSVG(p,'classic')}</i>`,N=C.VARIANTS.siege.siege.N,me=G.mode==='bot'?G.human:'';
  const atk=ruleLi(ic('Q')+`<i>${THRONE_SVG}</i>`,`${me==='w'?'คุณบุก':'ฝ่ายบุก'} (ขาว)`,'ชนะเมื่อหมากขึ้นบัลลังก์ d9 หรือ e9 แล้วรอด 1 ตา หรือรุกจน'),def=ruleLi(ic('k'),`${me==='b'?'คุณป้องกัน':'ฝ่ายป้องกัน'} (ดำ)`,`ชนะเมื่อต้านครบ ${N} ตา หรือรุกจน`);
  openRules('ศึกชิงบัลลังก์',(me==='b'?def+atk:atk+def)+ruleLi(w(0)+w(1),'กำแพง','ต้องตี 2 ครั้งถึงพัง ม้าข้ามได้'),
    ruleLi(w(1),'ตีกำแพง','ครั้งแรกร้าว ตัวที่ตีอยู่ที่เดิม ครั้งที่สองพังและเข้าไปยืนแทน กำแพงบังทั้งสองฝ่าย')
    +ruleLi(`<i>${THRONE_SVG}</i>`,'บัลลังก์','หมากฝ่ายป้องกันขึ้นได้ตอนกินผู้บุกรุกเท่านั้น ยกเว้นคิงที่ขึ้นได้เสมอ')
    +ruleLi(ic('p'),'อื่น ๆ','เบี้ยเดินทีละ 1 ช่อง ไม่มีเข้าป้อม ไม่มีเสมอ ใครไม่มีตาเดินแพ้ รุกวนตำแหน่งเดิมครบ 3 ครั้ง ฝ่ายที่รุกแพ้'));
}
$('#dlgSiege').addEventListener('close',()=>store.set($('#dlgSiege').dataset.key,true));
$('#siegeBar').addEventListener('click',e=>{if(e.target.closest('[data-sg="rules"]'))modeRules()});
$('#status').addEventListener('click',e=>{if(e.target.closest('[data-sg="pause"]')){togglePause();return}if(e.target.closest('[data-sg="pass"]')&&canAct()&&G.st.sb){const m=G.legal.find(x=>x.flag==='p'&&x.from===G.st.sb.q);if(m){G.ghost=null;G.flowCommit=true;try{play(m)}finally{G.flowCommit=false}}}});
/* the status line's word on anvils in the sky, and on the type a decree holds */
const skyTxt=()=>G.v.kd?['w','b'].filter(c=>G.st.sky[c]).map(c=>`: ทั่งฟ้า${c==='w'?'ขาว':'ดำ'}จะตกที่ ${C.sqName(G.v,G.st.sky[c].sq)}${c===G.st.turn?' หลังตานี้':''}`).join(''):'';
const lawTxt=()=>{if(!G.v.kd||!lawOn())return'';const q=G.st.board.findIndex((p,i)=>p&&lawHeld(i));return q<0?'':`: กฎห้าม${TYPE_NAME[C.typ(G.st.board[q])]}เดิน`};
/* ---------- Skill card: what a hired unit can do, and the buttons for bind and summon ---------- */
const SHIELD='<svg viewBox="0 0 20 22" aria-hidden="true"><path d="M10 1 18.5 4v7c0 5-3.6 8.3-8.5 10C5.1 19.3 1.5 16 1.5 11V4Z" fill="#E9B93C" stroke="#fff" stroke-width="1.6"/><path d="M10 5v11M5.8 9.5h8.4" stroke="#6B4A0B" stroke-width="2" stroke-linecap="round"/></svg>';
function clearSkill(){G.mode2=null;G.sum=[];G.sumPick=-1;G.callK=-1;G.peek=-1;G.skOpen=false}
function setSel(sq){G.sel=sq;clearSkill()}
/* the card's words in the three-kings mode: no check there, and a skill is one of the turn's two moves */
const trioSay=s=>[[' ใช้หนีการรุกได้',''],['ถูกรุกได้ ',''],['ไม่ถูกรุก ',''],[' ถูกรุกจนแล้วแพ้',''],['ห้ามกินและห้ามรุก','ห้ามกิน'],['(ห้ามกิน ห้ามรุก)','(ห้ามกิน)'],['ไกล 4 ช่องรุกคิงศัตรูได้','ไกล 4 ช่อง'],['ใช้แก้การรุกได้ ',''],['ใช้หนีการรุกได้ ',''],['หนีการรุกได้หลายทาง','หลบได้หลายทาง'],['เดิน กิน และรุกไม่ได้','เดินและกินไม่ได้'],[' และรุกคิงได้ตราบใดที่ยังไม่ใช้',''],['กำแพงบังการรุกได้ ',''],['(กินหมากสำคัญหรือรุกได้)','(กินหมากสำคัญ)'],[': ไม่ถูกรุก ',': '],['ต้องรอ 4 ตาจึงปักใหม่','ต้องรอ 6 ตาจึงปักใหม่'],['ใช้ 1 ตา','ใช้ 1 ครั้งเดิน'],['ใช้ตานี้','ใช้ 1 ครั้งเดิน'],['ตั้งแต่แถว 6','ตั้งแต่แถว '+(C.VARIANTS.trio.H-2)]].reduce((a,[x,y])=>a.split(x).join(y),s);
function renderSkill(){skillHTML();moreSkill();if(G.tc)renderClocks();fitSkill()}
/* a long text is cut to four lines, with a button that opens it whole */
function moreSkill(){
  const el=$('#skillCard'),t=el.querySelector('.sk-txt');if(el.hidden||!t)return;
  t.classList.toggle('open',!!G.skOpen);const long=G.skOpen||t.scrollHeight>t.clientHeight+3;t.classList.toggle('cut',long&&!G.skOpen);
  if(long)t.insertAdjacentHTML('afterend',`<button class="sk-more" data-sk="more" aria-expanded="${!!G.skOpen}">${G.skOpen?'ย่อ':'อ่านต่อ'}</button>`);
}
/* tapping a special piece of the other side: its card, to read only */
const PEEK={þ:'ซอมบี้: เดินและกิน 1 ช่องรอบตัว ทั้งฝูงเดินพร้อมกันหลังตาของเรา ชอบกินตัวที่แพงที่สุด',j:'สไลม์จิ๋ว: เดินหน้าหรือไปข้างๆ 1 ช่อง กินทแยงหน้า เจอกันอีกตัวแล้วรวมร่างเป็นสไลม์',u:'ทหารคืนชีพ: เดินแบบเบี้ย อยู่ได้ไม่กี่ตา',v:'Void Knight: หมากของราชาสาย Void ตายครั้งแรกจะกลับเป็นตัวเดิม'};
function peekable(q){const p=q>=0&&G.v&&G.v.kd&&pcAt(q);if(!p||p==='{')return false;const t=C.typ(p),st=G.st;
  return t==='k'?monOf(p,q).t!=='k':!'pnbrq'.includes(t)||!!(st.board[q]&&(st.fl[q]||st.nu[q]||st.fz[q]||st.vd[q]||C.shielded(G.v,st.board,q)))}
function setPeek(q){const was=G.peek;setSel(-1);if(q!==was&&G.mode!=='tut'&&!G.ghost&&peekable(q))G.peek=q;render()}
function peekHTML(el){
  const q=G.peek,st=G.st,p=pcAt(q),t=C.typ(p),kg=t==='k'?monOf(p,q):null,u=kg?KINGS[kg.t]:UNITS[t==='ö'?'ø':t],b=[];
  if(fresh(st,q))b.push('<b>เพิ่งตื่น</b> ตานี้กินไม่ได้ ตาหน้ากินได้');
  else if(C.shielded(G.v,st.board,q))b.push('<b>พาลาดินคุ้มกันอยู่</b> ตัวนี้กินไม่ได้ ต้องกินพาลาดินก่อน');
  if(t==='þ'&&st.fl[q]&1)b.push('<b>ใส่เกราะ</b>: ตีครั้งแรกแค่เกราะหลุด ตัวที่ตีเด้งกลับ');else if(st.fl[q]&1)b.push('<b>ธงรับ</b>: กินครั้งแรกไม่ตาย ตัวที่กินเด้งกลับ');if(st.fl[q]&2)b.push('<b>ธงรุก</b>: กินแล้วเดินต่อได้อีก 1 ครั้ง');
  if(st.fu[q])b.push('<b>จุดชนวนแล้ว!</b> จะระเบิด 3x3 หลังเราเดินตานี้ หมากเราที่ติดถังหนีได้แค่ 1 ช่อง');
  if(st.nu[q])b.push('<b>ถูกล้างพลัง</b> ใช้สกิลไม่ได้แล้ว');if(st.fz[q])b.push(`<b>เดินไม่ได้อีก ${st.fz[q]} ตา</b>`);if(st.vd[q]&&st.vd[q]!==3&&t!=='v')b.push('<b>ติด Void</b>');
  if(st.board[q]&&C.awk(st,q))b.unshift(awkSay(st,q));if(PEEK[t])b.push(PEEK[t]);else if(u)b.push('<b>เดิน:</b> '+u.move,'<b>สกิล:</b> '+u.skill);
  el.className='skill-card peek';el.innerHTML=`<div class="sk-ic">${pieceSVG(p,q)}</div><div class="sk-txt"><b>${kg?u.name:TYPE_NAME[t]} <small>ฝ่ายตรงข้าม</small></b><span>${trio()?trioSay(b.join('<br>')):b.join('<br>')}</span></div>`;
}
/* phones: the card is fixed to the bottom, so the page moves up when it would cover the board (or a lesson's text), as far as the board's top edge;
   a board too tall for that keeps the chosen piece in sight */
const onSide=()=>matchMedia('(orientation:landscape) and (max-height:520px),(orientation:landscape) and (max-width:900px)').matches;
function fitSkill(){
  const el=$('#skillCard');if(!el.hidden&&onSide()){$('.side').scrollTop=0;return}
  if(el.hidden||!matchMedia('(max-width:900px)').matches||document.body.dataset.view!=='game')return;
  const h=el.offsetHeight,lim=innerHeight-h-6,bd=wrapEl.getBoundingClientRect(),low=(G.mode==='tut'?$('#tutCard'):wrapEl).getBoundingClientRect().bottom;
  document.documentElement.style.setProperty('--skh',h+'px');
  let by=low-lim;if(by<=0)return;
  const e=boardEl.querySelector(`.sq[data-sq="${G.sel>=0?G.sel:G.peek}"]`),need=e?e.getBoundingClientRect().bottom-lim:0;
  by=Math.max(Math.min(by,bd.top-4),need);if(by>1)scrollBy({top:by,behavior:'instant'});
}
function skillHTML(){
  const el=$('#skillCard');if(G.sel<0&&G.peek>=0&&canAct()&&peekable(G.peek)){el.hidden=false;peekHTML(el);return}
  el.classList.remove('peek');const st=G.st,sel=G.sel,p=sel>=0&&pcAt(sel),t=p&&C.typ(p);
  const lf=G.v.kd&&p?st.life[sel]:0;
  const kg=t==='k'&&G.v.kd?monOf(p,sel):null,kup=!!kg&&kg.t!=='k',rst=!!st.sb&&st.sb.q===sel; /* rst: it has moved this turn already */
  const vdp=G.v.kd&&p&&st.vd[sel],fzn=G.v.kd&&p?st.fz[sel]:0,hld=G.v.kd&&p&&st.pz[C.isW(p)?'b':'w']>=0&&cheb(st.pz[C.isW(p)?'b':'w'],sel)<=1,flg=G.v.kd&&p&&st.fl?st.fl[sel]:0,ext=G.v.kd&&st.ext>=0&&st.ext===sel;
  const bnd=G.v.kd&&p&&st.cn&&st.board[sel]?(x=>x?x[3]:-1)(C.chainsOf(st).find(x=>x[2]===st.id[sel]&&(x[0]==='w')!==C.isW(p))):-1; /* the enemy chain that holds this piece */
  const nul=G.v.kd&&p&&!!st.nu[sel],ak=G.v.kd&&p&&!!st.board[sel]&&C.awk(st,sel),lure=G.v.kd&&p&&!!st.board[sel]&&C.taunted(st).includes(sel);
  if(!G.v.kd||!p||!canAct()||!('aczsuwylivtmjgdefohxçøöëæïü'.includes(t)||nul||ak||lure||bnd>=0||C.fused(st,sel)||st.tk[sel]||lf||kup||vdp||fzn||hld||flg||ext||rst)){el.hidden=true;return}
  el.hidden=false;
  const mv=f=>G.legal.some(m=>m.from===sel&&m.flag===f),nm=s=>C.sqName(G.v,s);
  let body='',btns='';
  if(ext){body='ธงรุกทำงาน! เดินตัวนี้ต่อได้อีก 1 ครั้ง (ห้ามกิน) หรือหยุด';btns=`<button class="btn" data-sk="rest">หยุด</button>`}
  else if(t==='a'){
    const ps=C.partnerOf(st,st.turn,sel);
    if(G.mode2==='bind'){body='แตะหมากฝั่งเราที่จะเป็นคู่หู (ใช้ 1 ตา)';btns=`<button class="btn" data-sk="cancel">ยกเลิก</button>`}
    else{
      body=ps>=0?`คู่หู: <b>${TYPE_NAME[C.typ(st.board[ps])]} ${nm(ps)}</b> แตะเป้ารอบตัวคู่หูเพื่อยิง`:'ยังไม่มีคู่หู เลือกคู่หูก่อนจึงจะยิงได้';
      btns=`<button class="btn" data-sk="bind"${mv('a')?'':' disabled'}>${ps>=0?'เปลี่ยนคู่หู':'เลือกคู่หู'}</button>`;
    }
  }else if(t==='s'){
    if(G.mode2==='summon'){
      body=G.sumPick>=0?'แตะช่องว่างรอบซัมมอนเนอร์เพื่อวางหมากตัวนี้':`แตะหมากฝั่งเราที่จะวาปมา (เลือกแล้ว ${G.sum.length} จาก 2)`;
      btns=`<button class="btn" data-sk="cancel">ยกเลิก</button><button class="btn primary" data-sk="go"${G.sum.length?'':' disabled'}>ซัมมอน ${G.sum.length||''}${G.sum.length?' ตัว':''}</button>`;
    }else{body=UNITS.s.skill;btns=`<button class="btn primary" data-sk="summon"${mv('m')?'':' disabled'}>ซัมมอน</button>`}
  }else if(t==='z')body=`${UNITS.z.skill} (แตะเป้าเพื่อแทง ลากตัวไปเพื่อเดินกิน)`;
  else if(t==='c'){const n=G.legal.filter(m=>m.from===sel&&m.flag==='g').length;body=`${UNITS.c.skill}`+(n?` (ปลุกศพได้ ${n} ช่อง: แตะศพเพื่อปลุก ลากตัวไปเพื่อเดิน)`:'')}
  else if(t==='u')body=`ทหารคืนชีพ เดินแบบเบี้ย`;
  else if(t==='t'){
    const n=st.tr[st.turn].length;
    if(G.mode2==='trap'){body='แตะช่องว่างติดตัวเพื่อวางกับดัก (ใช้ 1 ตา) ศัตรูจะรู้แค่ว่าวางแล้ว';btns=`<button class="btn" data-sk="cancel">ยกเลิก</button>`}
    else{body=`เดินและกิน 1 ช่องแบบ + กับดักที่วางอยู่ <b>${n} จาก ${ak?3:2}</b> ศัตรูที่เหยียบหรือวิ่งผ่านติด 2 ตา โดนซ้ำตายทันที`;
      btns=`<button class="btn primary" data-sk="trap"${mv('T')?'':' disabled'}>วางกับดัก</button>`}
  }
  else if(t==='g'){
    if(G.mode2==='mag'){body=G.callK<0?'แตะหมากที่จะดูดหรือผลัก (ในแนวตรงหรือทแยง ห่างไม่เกิน 4 ช่อง)':'แตะช่องที่จะให้ไปอยู่: เข้าใกล้คือดูด ออกไปคือผลัก (ใช้ 1 ตา)';btns=`<button class="btn" data-sk="cancel">ยกเลิก</button>`}
    else{body='เดิน 1 ช่องรอบตัว กินไม่ได้ ดูดหรือผลักหมากตัวแรกในแนวได้ 1 ถึง 2 ช่อง ทั้งศัตรูและพวกเรา (ยกเว้นคิง)';btns=`<button class="btn primary" data-sk="mag"${mv('H')?'':' disabled'}>ดูดหรือผลัก</button>`}
  }
  else if(t==='f'){
    const K=st.sky[st.turn];
    if(G.mode2==='sky'){body='แตะช่องที่จะให้ทั่งตกลงมา (ห่าง 2 หรือ 3 ช่อง ตรงหรือทแยง) ศัตรูมีเวลา 1 ตา แล้วทั่งตกหลังเราเดินตาถัดไป';btns=`<button class="btn" data-sk="cancel">ยกเลิก</button>`}
    else{body='เดินและกิน 1 ช่องรอบตัว หรือลอยขึ้นฟ้าแล้วตกลงมาทับช่องที่ห่าง 2 หรือ 3 ช่อง'+(K?' <b>มีทั่งลอยอยู่แล้ว 1 อัน</b>':lf?' <b>ตัวที่คืนชีพลอยไม่ได้</b>':'');btns=`<button class="btn primary" data-sk="sky"${mv('S')?'':' disabled'}>ลอยขึ้นฟ้า</button>`}
  }
  else if(t==='æ'){
    const n=st.cd[st.turn].h;
    if(G.mode2==='thr'){const m=G.callK>=0&&G.legal.find(x=>x.flag==='l'&&x.from===sel&&x.via===G.callK);
      body=m?`${TYPE_NAME[C.typ(st.board[m.via])]} ${nm(m.via)} จะตกที่ <b>${nm(m.to)}</b>${m.captured?` ใส่${TYPE_NAME[C.typ(m.captured)]} ตายทั้งคู่`:''} แตะช่องนั้นเพื่อเหวี่ยง`:'แตะหมากที่จะเหวี่ยง หรือแตะจุดตกได้เลย (ใช้ 1 ตา)';btns=`<button class="btn" data-sk="cancel">ยกเลิก</button>`}
    else{body='เดินและกิน 1 ช่องรอบตัว เหวี่ยงพวกเราที่ติดกันข้ามหัวไปทิศตรงข้าม: 1 แต้มไป 4 ช่อง 2 ถึง 3 แต้มไป 3 ช่อง 4 ถึง 5 แต้มไป 2 ช่อง'+(n?' <b>เพิ่งเหวี่ยงไป ตานี้ต้องพัก</b>':mv('l')?'':' <b>ตานี้ยังไม่มีอะไรให้เหวี่ยง</b>');btns=`<button class="btn primary" data-sk="thr"${mv('l')?'':' disabled'}>เหวี่ยง</button>`}
  }
  else if(t==='ü'){
    const n0=st.cd[st.turn].t,n=ak&&n0===3?0:n0,ok=i=>G.legal.some(m=>m.from===sel&&m.flag==='Q'&&m.slot===i);
    if(G.mode2==='trn'){const B=(i,x)=>`<button class="btn${G.callK===i?' on':''}" data-sk="trn${i}" aria-pressed="${G.callK===i}"${ok(i)?'':' disabled'}>${x}</button>`;
      body=G.callK<0?'เลือกทิศที่จะหมุน ลูกศรจะบอกว่าใครไปอยู่ตรงไหน (ใช้ 1 ตา)':'ลูกศรฟ้าคือพวกเรา ลูกศรแดงคือศัตรู พอใจแล้วกดหมุนเลย';
      btns=B(3,'ทวนเข็ม 2')+B(1,'ทวนเข็ม 1')+B(0,'ตามเข็ม 1')+B(2,'ตามเข็ม 2')+`<button class="btn" data-sk="cancel">ยกเลิก</button><button class="btn primary" data-sk="trngo"${G.callK<0?' disabled':''}>หมุนเลย</button>`}
    else{const J=C.ringState(st,sel);
      body='เดินและกิน 1 ช่องรอบตัว หรือเดินตรง 2 ช่อง หมุนทุกตัวรอบประตูไป 1 หรือ 2 ช่อง ทั้งสองฝ่าย'+(n?' <b>เพิ่งหมุนไป ตานี้หมุนไม่ได้</b>':!J.R?' <b>อยู่ชิดขอบ หมุนไม่ได้</b>':J.bad.length?` <b>ติดขัดที่ ${J.bad.map(nm).join(' ')} หมุนไม่ได้</b>`:!J.R.some(q=>st.board[q])?' <b>รอบตัวยังว่าง</b>':mv('Q')?'':' <b>ตานี้หมุนไม่ได้</b>');
      btns=`<button class="btn primary" data-sk="trn"${mv('Q')?'':' disabled'}>หมุนประตู</button>`}
  }
  else if(t==='ï')body='เดิน 1 ช่องรอบตัว กินไม่ได้ ศัตรูที่กินสายล่อฟ้าได้จะกินตัวอื่นไม่ได้ (คิงไม่ติดล่อ) ช่องขอบเหลืองคือเดินไปแล้วล่อได้';
  else if(t==='o')body=`เดินและกินแนวตรง 1 ช่อง หรือทแยงไม่เกิน ${G.v.W>8?6:3} ช่อง ขอบซ้ายกับขอบขวาต่อกัน ออกขอบหนึ่งแล้วโผล่อีกขอบ`;
  else if(t==='h'){const n=G.legal.filter(m=>m.from===sel&&m.captured).length;body='เดินตรง 1 ถึง 3 ช่องแต่กินไม่ได้ ยิงศัตรูในแนวตรงที่ห่างไม่เกิน 7 ช่อง เมื่อมีหมากเราคั่นอยู่ตัวเดียว แล้วไปยืนช่องนั้น'+(n?` <b>ตอนนี้ยิงได้ ${n} เป้า</b>`:' <b>ตอนนี้ยังไม่มีเป้า</b>')}
  else if(t==='x')body='เดินและกินแนวตรง 1 ถึง 3 ช่อง ช่องที่ออกมาและช่องที่กลิ้งผ่านติดไฟ 1 ตา หมากศัตรูเข้าหรือวิ่งผ่านไม่ได้ (ยกเว้นตัวที่กระโดดกับคิง)';
  else if(t==='ç'){
    const L=C.chainsOf(st).filter(x=>x[3]===sel).map(x=>C.whereIs(st,st.turn==='w'?'b':'w',x[2])).filter(x=>x>=0),q=L.length?L[0]:-1;
    if(G.mode2==='chain'){body='แตะศัตรูที่จะผูก (ห่างไม่เกิน 3 ช่อง ใช้ 1 ตา)';btns=`<button class="btn" data-sk="cancel">ยกเลิก</button>`}
    else{body='เดินและกิน 1 ช่องรอบตัว '+(q>=0?`ผูกอยู่กับ ${L.map(x=>`<b>${TYPE_NAME[C.typ(st.board[x])]} ${nm(x)}</b> ห่าง ${cheb(sel,x)} ช่อง`).join(' และ ')} (เกิน 4 โซ่ขาด) โซ่ตายเมื่อไร มันตายด้วย`:'<b>ยังไม่ได้ผูกใคร</b> ผูกศัตรูในระยะ 3 ช่อง แล้วถ้าโซ่ตาย มันตายตามทันที');
      btns=`<button class="btn primary" data-sk="chain"${mv('C')?'':' disabled'}>${ak&&L.length===1?'ผูกตัวที่ 2':q>=0?'เปลี่ยนตัวที่ผูก':'ผูกวิญญาณ'}</button>`}
  }
  else if(t==='ë'){
    const x=st.qx[st.turn],seen=eqSeen(),aw=C.awake(x),B=(k,g,f,n,left)=>`<button class="btn${f==='Z'?' zero':' primary'}" data-sk="${k}"${mv(f)?'':' disabled'}>${eqSign(g)}<span>${n}</span><small>${left}</small></button>`,no='<button class="btn" data-sk="cancel">ยกเลิก</button>';
    if(G.mode2==='eqP'){body=G.callK<0?'<b>陽 Polarity Exchange</b>: แตะหมากตัวแรก (ฝ่ายไหนก็ได้ ยกเว้นคิง)':`<b>陽 Polarity Exchange</b>: ${TYPE_NAME[C.typ(st.board[G.callK])]} ${nm(G.callK)} จะสลับที่กับตัวไหน (ฝ่ายเดียวกัน ใช้ 1 ตา)`;btns=no}
    else if(G.mode2==='eqV'){body='<b>衡 Great Reversal</b>: ศัตรูทุกตัวสุ่มสลับที่กันเองในช่องที่พวกมันยืนอยู่ รวมคิงและควีน หมากเราไม่ขยับ ใช้ได้ครั้งเดียวและย้อนไม่ได้';btns=no+'<button class="btn primary" data-sk="vgo">พลิกกระดาน</button>'}
    else if(G.mode2==='eqN'){body='<b>陰 Null Equilibrium</b>: แตะศัตรูที่จะล้างพลัง สกิลของมันหายไปตลอดเกม (ยกเว้นคิง Void Knight และ Equinox ใช้ 1 ตา)';btns=no}
    else if(G.mode2==='eqZ'){const on=eqAim(),n=on?C.beam(G.v,on).filter(q=>st.board[q]&&C.typ(st.board[q])!=='k'):[],own=n.filter(q=>C.isW(st.board[q])===(st.turn==='w')).length;
      body=on?`<b>無 The Zero</b>: จะทำลายศัตรู <b>${n.length-own}</b> ตัว${own?` และพวกเรา <b>${own}</b> ตัว`:''} แตะช่องอื่นเพื่อเปลี่ยนทิศหรือเปลี่ยนข้าง`:'<b>無 The Zero</b>: แตะทิศที่จะยิง ลำแสงกว้าง 2 ช่อง ทะลุทุกตัวสุดกระดาน ไม่เว้นพวกเรา ยกเว้นคิง';btns=no+`<button class="btn zero" data-sk="zgo"${on?'':' disabled'}>${eqSign('wu')}<span>ยิง</span></button>`}
    else{
      const done=(x.p<2)+(x.g<1)+(x.n<2),tr=(ok,n,d)=>`<span class="trl${ok?' ok':''}"><b>${n}</b>${d}</span>`;
      body=x.z?'เดินและกินได้ 2 ช่องรอบทิศ <b>ยิง The Zero ไปแล้ว</b>':!aw?`เดินและกินได้ 2 ช่องรอบทิศ ทุกสกิลใช้ 1 ตา <b>ใช้แล้ว ${done} จาก 3 สกิล</b> ใช้ครบแล้วจะตื่น`
        :'<b>EQUINOX AWAKENED</b> ผ่านบททดสอบให้ครบเพื่อยิง The Zero'+tr(x.a,'The Sacrifice','เดินไปกินศัตรู 1 ตัว')+tr(x.u===2,'The Vulnerability',x.u===1?'กำลังถูกเล็ง รอดตานี้ให้ได้':'ถูกศัตรูเล็งแล้วรอดมาได้')+tr(C.alone(st,sel),'The Isolation','ไม่มีพวกเราใน 8 ช่องรอบตัว');
      const L=n=>n?`เหลือ ${n}`:'ใช้ครบแล้ว';
      btns=B('eqP','yang','Y','Polarity Exchange',L(x.p))+B('eqN','yin','O','Null Equilibrium',L(x.n))+B('eqV','heng','V','Great Reversal',x.g?mv('V')?'1 ครั้ง':'ยังสลับไม่ได้':'ใช้แล้ว')+(seen||aw?B('eqZ','wu','Z','The Zero',x.z?'ใช้แล้ว':C.zeroReady(st,st.turn,sel)?'พร้อมยิง':'ยังล็อก'):B('eqZ','wu','Z',': ???','ยังไม่เผย'));
    }
  }
  else if(t==='ø'||t==='ö'){const n=G.legal.reduce((a,m)=>m.from===sel&&m.flag==='J'?Math.max(a,m.caps.length):a,0);
    body=(t==='ø'?'เดินทแยง 1 ช่อง กินโดยกระโดดข้ามศัตรูที่อยู่ติดกัน ต่อกันได้ 3 ตัว ถึงแถวสุดท้ายกลายเป็นฮอส':'เดินทแยงไกลแค่ไหนก็ได้ กระโดดข้ามศัตรูในแนวทแยงจากระยะไกล ลงช่องถัดไป ต่อกันได้ 3 ตัว')+(n?` <b>ตานี้กินได้สูงสุด ${n} ตัว</b>`:'')}
  else if(t==='d'){
    if(st.fu[sel])body='<b>จุดชนวนแล้ว!</b> ขยับไม่ได้ จะระเบิด 3x3 หลังศัตรูเดิน โดนแต่ศัตรู ศัตรูที่ติดถังหนีได้แค่ 1 ช่อง ใครเดินมากินก็ระเบิดทันที';
    else{body='เดินหน้าหรือไปข้างๆ 1 ช่อง กินไม่ได้ ใครเดินมากินจะระเบิด 3x3 ทันที หรือจุดชนวนให้ระเบิดหลังศัตรูเดิน 1 ตา โดนแต่ศัตรู ยกเว้นคิง';btns=`<button class="btn primary" data-sk="fuse"${mv('F')?'':' disabled'}>จุดชนวน</button>`}
  }
  else if(t==='e'){
    const f=st.mi[st.turn]||'p',far=Math.max(1,Math.floor(.3*(G.v.W-1)));
    body=`ตอนนี้เป็น <b>${TYPE_NAME[f]}</b> `+('brq'.includes(f)?`แต่ไปได้ไกลแค่ ${far} ช่อง`:'gda'.includes(f)?'เดินได้แต่กินไม่ได้':'เดินและกินแบบนั้นได้')+' เปลี่ยนตามหมากที่ศัตรูเพิ่งใช้ ไม่ได้สกิล';
  }
  else if(t==='j')body='เดินหน้าหรือไปข้างๆ 1 ช่อง กินทแยงหน้า เดินไปทับสไลม์จิ๋วอีกตัวเพื่อรวมร่าง'+(mv('M')?' <b>ตานี้รวมร่างได้</b>':'');
  else if(t==='y'&&st.chain===sel){
    body=`คลั่งระดับ <b>${st.rage}</b>! พุ่งได้ไกล ${Math.min(3,st.rage+1)} ช่อง: กินศัตรูที่ไม่มีพวกคุ้มกันเพื่อคลั่งต่อ ถอยไปช่องว่าง หรือหยุด (จบคอมโบแล้วตาหน้าหมดแรง)`
      +(G.legal.some(m=>m.flag==='o')?' แตะคิงศัตรู: คิงไม่ตาย แต่หมากที่อยู่ใกล้คิงที่สุด (ช่องที่มีกรอบ) ตายแทน':'');
    btns=`<button class="btn" data-sk="rest">หยุดคลั่ง</button>`;
  }
  else if(t==='y'&&st.tired[st.turn]===sel)body='หมดแรงหลังคลั่ง ตานี้ขยับไม่ได้ และไม่คุมช่องรอบตัว';
  else if(t==='i'){
    const H=st.hid[st.turn];
    if(H&&H.sq===sel)body=`ล่องหนอยู่ เหลืออีก <b>${H.n}</b> ตา เดินได้ 1 ช่องรอบตัว แตะศัตรูที่อยู่ติดกันเพื่อแทง (แทงคิงไม่ได้) ศัตรูเดินมาทับช่องนี้จะตาย`;
    else if(G.mode2==='hide'){body='แตะช่องที่จะไปซ่อน: ช่องเดิม หรือช่องว่างติดตัว (ศัตรูเห็นแค่ว่าหายไปจากช่องเดิม)';btns=`<button class="btn" data-sk="cancel">ยกเลิก</button>`}
    else{body=UNITS.i.skill+(st.stl[st.turn]?' <b>ล่องหนไปแล้ว กินหมากได้อีกตัวจึงจะล่องหนได้อีก</b>':'');btns=`<button class="btn primary" data-sk="hide"${mv('i')?'':' disabled'}>ล่องหน</button>`}
  }
  else if(kup){
    const x=kg;
    if(x.t==='p')body='เจ้าชาย: เดินแบบคิงหรือกระโดดแบบม้า แต่ต้องอยู่หลังแถวของหมากฝั่งเราที่ไปไกลที่สุด';
    else if(x.t==='o'){body='ญาณทัศน์: เดินแบบคิง กด "เปิด Flow Mode" เพื่อลองเดินบนกระดานจำลองก่อนเดินจริง ระหว่างนั้นช่องแดงคือไปแล้วโดนกิน ช่องทองคือได้กินหมากสำคัญหรือรุก';if(!flowOn(st.turn)){const f=flowOf(st.turn);btns=`<button class="btn primary" data-fl="start"${f.cd>0||flowLeft(st.turn)<=0?' disabled':''}>เปิด Flow Mode</button>`}}
    else if(x.t==='l'){
      const can=f=>mv(f)?'':' disabled',cd=(n,t)=>n?` <small>อีก ${n} ตา</small>`:t||'';
      if(G.mode2==='lW'){body=`<b>Blinding Witness</b>: แตะศัตรูรอบราชา เลือกได้ 2 ตัว (เลือกแล้ว ${G.sum.length})`;btns=`<button class="btn" data-sk="cancel">ยกเลิก</button><button class="btn primary" data-sk="lgo"${G.sum.length?'':' disabled'}>กำจัด ${G.sum.length||''} ตัว</button>`}
      else if(G.mode2==='lP'){body=G.sum.length?'<b>Prism</b>: กดวางคริสตัล หรือแตะจุดอื่นเพื่อย้าย':'<b>Prism</b>: แตะจุดกลางของพื้นที่ 3x3 ในระยะ 3 ช่อง (ไม่ทับช่องที่มีคิง) ศัตรูข้างในขยับไม่ได้ 1 ตา';btns=`<button class="btn" data-sk="cancel">ยกเลิก</button><button class="btn primary" data-sk="lgo"${G.sum.length?'':' disabled'}>วางคริสตัล</button>`}
      else if(LUM[G.mode2]){body={lL:'<b>Lightspeed</b>: แตะช่องว่างที่จะพุ่งไป (2 ช่อง ข้ามหมากไม่ได้)',lR:'<b>Brilliance</b>: แตะศัตรูตัวแรกในแนวลำแสง',lN:'<b>Annihilate</b>: แตะศัตรูที่อยู่ติดราชา ราชาไม่ขยับ'}[G.mode2];btns=`<button class="btn" data-sk="cancel">ยกเลิก</button>`}
      else{
        body='เดินแบบคิง หรือใช้ 1 สกิลแทนการเดิน'+(x.d?'':' <b>Brilliance ยังอยู่</b>: แนวตรงและทแยงไกล 4 ช่องรุกคิงศัตรูได้');
        const once=u=>u?' <small>ใช้แล้ว</small>':' <small>1 ครั้ง</small>';
        btns=`<button class="btn primary" data-sk="lW"${can('W')}>Blinding Witness${once(x.h)}</button><button class="btn primary" data-sk="lR"${can('R')}>Brilliance${once(x.d)}</button><button class="btn" data-sk="lN"${can('N')}>Annihilate${cd(x.n)}</button><button class="btn" data-sk="lL"${can('L')}>Lightspeed${cd(x.c)}</button><button class="btn" data-sk="lP"${can('P')}>Prism${cd(x.r)}</button>`;
      }
    }
    else if(x.t==='e'){
      if(G.mode2==='law'){body='แตะหมากชนิดที่จะห้าม หมากชนิดนั้นทั้งสองฝ่ายเดินไม่ได้ฝ่ายละ 2 ตา (ควีน 1 ตา)';btns=`<button class="btn" data-sk="cancel">ยกเลิก</button>`}
      else{body='ราชาผู้ตรากฎ: เดินแบบคิง หรือใช้ตานี้ห้ามหมาก 1 ชนิดที่ศัตรูมี ทั้งสองฝ่ายเดินไม่ได้ฝ่ายละ 2 ตา (ควีน 1 ตา)'+(x.r?` <b>ตรากฎได้อีกใน ${x.r} ตา</b>`:'');
        btns=`<button class="btn primary" data-sk="law"${mv('E')?'':' disabled'}>ตรากฎ</button>`}
    }
    else if(x.t==='s'){
      if(G.mode2==='swap'){body='แตะหมากของเราที่จะสลับที่กับราชา (ใช้ 1 ตา)';btns=`<button class="btn" data-sk="cancel">ยกเลิก</button>`}
      else{body='ราชาไพ่สลับ: เดินแบบคิง หรือใช้ตานี้สลับที่กับหมากของเราตัวไหนก็ได้ (ยกเว้นเบี้ยและหมากคืนชีพ) ใช้หนีการรุกได้ '+(x.n?`<b>เหลือ ${x.n} จาก 2 ครั้ง</b>`+(x.r?` <b>ใช้ได้อีกใน ${x.r} ตา</b>`:''):'<b>ใช้ครบ 2 ครั้งแล้ว</b>');
        btns=`<button class="btn primary" data-sk="swap"${mv('X')?'':' disabled'}>สลับที่</button>`}
    }
    else if(x.t==='n')body='ราชาหมากหนีบ: เดินแบบคิง หมากของเราเดินหรือกินแล้วขนาบศัตรูกับพวกเราอีกตัวในแนวตรง ศัตรูตรงกลางตายทันที (ยกเว้นคิงกับควีน) แตะหมากดูได้: ช่องที่มีแถบทองสองข้างคือเดินไปแล้วหนีบได้';
    else if(x.t==='j'){
      const J=st.jl[st.turn],left=Math.max(0,3-x.r);
      if(G.mode2==='free'){body=`แตะช่องว่างติดราชาที่จะปล่อย${TYPE_NAME[J[G.callK]]||'เชลย'}ออกมา (ใช้ 1 ตา)`;btns=`<button class="btn" data-sk="cancel">ยกเลิก</button>`}
      else{body='ราชาผู้คุมเชลย: ศัตรูแต้มไม่เกิน 3 ที่หมากเราเดินไปกินจะเข้าคุก ใช้ตานี้ปล่อยออกมาเป็นพวกเราข้างราชาได้ '+(left?`<b>คุก ${J.length}/2 ปล่อยได้อีก ${left} ครั้ง</b>`:'<b>ปล่อยครบ 3 ครั้งแล้ว</b>')+(J&&left?C.inCheck(st)?' <b>โดนรุกอยู่ ปล่อยไม่ได้</b>':'':'');
        btns=!left?'':J?[...J].map((t,i)=>i&&J[i-1]===t?'':`<button class="btn primary" data-sk="free${i}"${G.legal.some(m=>m.from===sel&&m.flag==='U'&&m.slot===i)?'':' disabled'}>ปล่อย${TYPE_NAME[t]}</button>`).join(''):'<button class="btn primary" data-sk="free0" disabled>ปล่อยเชลย</button>'}
    }
    else if(x.t==='c'){
      if(st.cmd!==-1){body=st.cmd===-2?'สั่งการอยู่: แตะหมากฝั่งเราตัวแรกที่จะเดิน (กินได้)':'สั่งการอยู่: แตะหมากอีกตัวที่จะเดิน (ห้ามกิน ห้ามรุก)';btns=`<button class="btn" data-sk="rest">หยุดคำสั่ง</button>`}
      else{body='จอมบัญชา: เดินแบบคิงแต่กินไม่ได้ ใช้ตานี้สั่งหมาก 2 ตัวเดินแทน ตัวแรกกินได้ ตัวที่สองห้ามกินและห้ามรุก'+(x.r?` <b>สั่งได้อีกใน ${x.r} ตา</b>`:'');
        btns=`<button class="btn primary" data-sk="order"${mv('G')?'':' disabled'}>สั่งการ</button>`}
    }
    else if(x.t==='h'){
      let hd=-1,ha=-1;for(const q of st.pl[st.turn]){if(st.fl[q]&1)hd=q;if(st.fl[q]&2)ha=q}
      if(G.mode2==='flagD'||G.mode2==='flagA'){body=G.mode2==='flagD'?'แตะหมากฝั่งเราที่จะปักธงรับ (ใช้ 1 ตา)':'แตะหมากฝั่งเราที่จะปักธงรุก (ใช้ 1 ตา)';btns=`<button class="btn" data-sk="cancel">ยกเลิก</button>`}
      else{body=`จอมทัพธงศึก: เดินแบบคิง ปักธงบนหมากฝั่งเรา ธงรับ: ถูกกินครั้งแรกไม่ตาย ตัวที่กินเด้งกลับ ธงรุก: กินแล้วเดินต่อได้อีก 1 ครั้ง (ห้ามกิน ปักบนควีนไม่ได้) ธงรับ: <b>${hd>=0?nm(hd):'ว่าง'}</b> ธงรุก: <b>${ha>=0?nm(ha):'ว่าง'}</b>`+(x.r?` <b>ปักธงได้อีกใน ${x.r} ตา</b>`:'');
        btns=`<button class="btn" data-sk="flagD"${mv('D')?'':' disabled'}>ปักธงรับ</button><button class="btn primary" data-sk="flagA"${mv('A')?'':' disabled'}>ปักธงรุก</button>`}
    }
    else if(x.t==='m'){
      const n=st.wln[st.turn];
      if(G.mode2==='wall'){body='แตะช่องว่างในระยะ 3 ช่องรอบราชาเพื่อวางกำแพง (ใช้ 1 ตา)';btns=`<button class="btn" data-sk="cancel">ยกเลิก</button>`}
      else{body=`ราชาผู้วางกำแพง: เดิน 1 ช่องแบบ + เท่านั้น (กินได้ทั้ง 8 ช่องรอบตัว) วางกำแพงบนช่องว่างในระยะ 3 ช่อง ไม่มีใครยืนหรือผ่านได้ อยู่ 3 ตาของเราแล้วพัง กำแพงตอนนี้ <b>${n}/2</b>`;
        btns=`<button class="btn primary" data-sk="wall"${mv('f')?'':' disabled'}>วางกำแพง</button>`}
    }
    else if(G.mode2==='void'){body=x.t==='f'?'แตะหมากข้างตัวที่จะทำให้เป็น Void (ใช้ 1 ตา ยกเว้นควีน)':'แตะหมากฝั่งเราตัวไหนก็ได้ที่จะทำให้เป็น Void (ใช้ 1 ตา ยกเว้นควีน แอสซาซิน หมากคืนชีพ)';btns=`<button class="btn" data-sk="cancel">ยกเลิก</button>`}
    else if(G.mode2==='call'){body=G.callK<0?`แตะ Void Knight ${st.ms[st.turn].lv?'หรือตัวที่ตื่นแล้ว':''}ที่จะเรียกมาข้างโมนาร์ค`:'แตะช่องว่างรอบโมนาร์คเพื่อวาง Void Knight (ใช้ 1 ตา)';btns=`<button class="btn" data-sk="cancel">ยกเลิก</button>`}
    else{
      const callB=(x.t==='f'||x.l===2)?`<button class="btn" data-sk="call"${G.legal.some(m=>m.flag==='u')?'':' disabled'}>เรียก Void Knight${x.c?` (อีก ${x.c} ตา)`:''}</button>`:'',M=st.ms[st.turn];
      const voidB=G.legal.some(m=>m.flag==='z')||(x.t==='v'&&x.l<3)||(x.t==='f'&&x.l===1)?`<button class="btn primary" data-sk="void"${mv('z')?'':' disabled'}>ทำให้เป็น Void</button>`:'';
      if(x.t==='f')body=x.l===2?'FATE SEALER ชีวิตที่สอง: คิงปกติที่เดินได้แค่รูป + ทีละช่อง ถูกรุกจนแล้วแพ้':`FATE SEALER ชีวิตแรก: เดินและกินแบบควีนไกล <b>${5+x.r}</b> ช่อง กินได้ไม่จำกัด ไม่ถูกรุก ใครกินมันตายตาม ทำ Void ได้อีก <b>${x.n}</b> ตัว`;
      else if(x.l===1)body=(x.e&&!(x.r&1)?`<b>${x.r?'Void ตายหมด! เลือกใหม่ได้ 1 ตัว ':'ต้องเลือก'}ภายใน ${x.e} ตา</b> ไม่งั้นได้ตัวที่ใกล้ที่สุด `:'')+'Void Monarch <b>เฟส 1 ถูกผนึก</b>: '+stanceTxt(x)+' ถูกรุกได้ เลือกลูกน้องตรงไหนก็ได้เป็น Void (มีได้ '+C.voidMax(st,st.turn)+' ตัว) พา Void เข้า 3 แถวหลังของศัตรู (ตั้งแต่แถว 6) เพื่อเป็น Void Knight '+(M.lv?'หรือตื่นเป็น Awakened ':'')+'แล้วให้มันฆ่าได้ 2 ตัวเพื่อปลดผนึก (ฆ่าแล้ว '+Math.min(x.r&1?x.e:0,2)+'/2)'
        +(x.r===3?' <b>ถ้า Void ตายหมดอีก จะหมดพลัง</b>':'')+(!x.n?' <b>Void ตายแล้ว ต้องให้ Void ฆ่าได้ก่อนจึงเลือกใหม่ได้</b>':'');
      else if(x.l===2)body='Void Monarch <b>เฟส 2 พลังกลับมา</b>: เดินและกินแบบควีนไกล 5 ช่อง ไม่ถูกรุก ใครกินมันถูกตรึง 2 ตา และ Void Knight ที่ใกล้ที่สุดตายแทน Void Knight หมดเมื่อไรเข้าเฟส 3'+(!x.n?' <b>Void ตายแล้ว ต้องให้ Void ฆ่าได้ก่อนจึงเลือกใหม่ได้</b>':'');
      else body='Void Monarch <b>เฟส 3 หมดพลัง</b>: '+stanceTxt(x)+' ไม่มีพลัง Void ถูกรุกจนแล้วแพ้';
      const P=x.t==='v'&&M.lv>2&&!M.u&&x.l<3?C.population(st,st.turn):null,armyB=P&&x.l===2?`<button class="btn army" data-sk="army"${mv('K')?'':' disabled'}>Void Army${P.ready?'':` <small>อีก ${P.need-P.dead} ตัว</small>`}</button>`:'';
      if(x.t==='v'&&M.a)body=`<b class="awt">VOID ARMY</b> หมากเราตื่นทุกตัว เหลืออีก <b>${M.a}</b> ตา `+body;
      else if(P)body='<b class="awt">Void Army</b> '+(P.ready?x.l===2?'<b>พร้อมแล้ว</b>: หมากเราตื่นทุกตัว 3 ตา (เกมละครั้ง ไม่เสียตา เรียกแล้วเดินต่อได้เลย)':'<b>ศัตรูลดถึงเป้าแล้ว</b> ปลดผนึกเมื่อไรเรียกได้':`<b>ขาดอีก ${P.need-P.dead} ตัว</b> (Population: ศัตรูเหลือ ${P.left})`)+'<br>'+body;
      btns=(x.t==='v'&&x.l===3)||(x.t==='f'&&x.l===2)?'':armyB+voidB+callB;
    }
  }
  else if(t==='v')body=`เดิน 1 ช่องรอบตัว หรือตรง 2 ช่อง (ข้ามหมากไม่ได้) ตายครั้งแรกจะกลับเป็น${TYPE_NAME[C.OGT[st.og[sel]]||'p']} (ยังติด Void) และตัวที่กินอยู่กับที่`;
  else if(UNITS[t])body=UNITS[t].skill;
  if(nul){btns='';body='<b>ถูก Equinox ล้างพลัง</b> '+({p:'หมากธรรมดา เดินและกินได้ตามปกติ',n:'หมากธรรมดา เดินและกินได้ตามปกติ',b:'หมากธรรมดา เดินและกินได้ตามปกติ',r:'หมากธรรมดา เดินและกินได้ตามปกติ',q:'หมากธรรมดา เดินและกินได้ตามปกติ',e:'เดินได้แบบเบี้ยอย่างเดียว',o:'เดินข้ามขอบกระดานไม่ได้แล้ว',ø:'กินได้ทีละ 1 ตัว และไม่กลายเป็นฮอส',ö:'กินได้ทีละ 1 ตัว',h:'ยิงไม่ได้ เหลือแค่เดิน',a:'ยิงไม่ได้ เหลือแค่เดิน',g:'ดูดและผลักไม่ได้ เหลือแค่เดิน',d:'จุดชนวนไม่ได้ เหลือแค่เดิน',ï:'ล่อศัตรูไม่ได้แล้ว เหลือแค่เดิน',æ:'เหวี่ยงไม่ได้ เหลือแค่เดินและกิน',ü:'หมุนไม่ได้ เหลือแค่เดินและกิน',ë:'ใช้สกิลไม่ได้ แต่ความคืบหน้ายังอยู่'}[t]??'ใช้สกิลไม่ได้ตลอดเกม เดินและกินได้ตามปกติ')}
  if(lf===C.FOREVER)body=(t==='u'?body:`${TYPE_NAME[t]}คืนชีพ`)+' ถาวร ตัวที่คืนชีพกินหมากที่แต้มสูงกว่าตัวมันเองไม่ได้';
  else if(lf)body=(t==='u'?body:`${TYPE_NAME[t]}คืนชีพ`)+` เหลืออีก <b>${lf}</b> ตาก่อนล้ม`;
  if(flg&&!ext)body+=(body?' ':'')+(flg&1?'<b>ธงรับ</b>: ถูกกินครั้งแรกไม่ตาย ตัวที่กินเด้งกลับ ':'')+(flg&2?'<b>ธงรุก</b>: กินแล้วเดินต่อได้อีก 1 ครั้ง (ห้ามกิน)':'');
  if(vdp&&t!=='v'&&t!=='k')body+=(body?' ':'')+(st.vd[sel]===2?'<b>ติด Void จากการเลื่อนขั้น</b>: เป็น Void Knight ไม่ได้':st.vd[sel]===3?awkSay(st,sel):'<b>ติด Void</b>: เข้า 3 แถวหลังของศัตรู (ตั้งแต่แถว 6) จะ'+(C.canAwk(st,st.turn,t)?`ตื่นเป็น Awakened Void ${AWAKE[t][0]}: ${AWAKE[t][1]}`:'กลายเป็น Void Knight'))+' ช่องคลื่นม่วงคือช่องที่ไปแล้วจะถูกกิน';
  else if(t==='v')body+=' ช่องคลื่นม่วงคือช่องที่ไปแล้วจะถูกกิน';
  if(ak&&st.vd[sel]!==3)body=awkSay(st,sel)+(body?'<br>'+body:'');
  if(trio()){body=trioSay(body);if(rst&&!ext&&st.cmd===-1)body='<b>เดินไปแล้วในตานี้</b> ครั้งที่ 2 ต้องใช้หมากตัวอื่น'+(body?' '+body:'');else if(kup&&st.sb&&C.POWER[st.sb.f])body='<b>ตานี้ใช้สกิลราชาไปแล้ว</b> เดินได้อย่างเดียว '+body}
  if(hld)body='<b>ถูกขังใน Prism</b> ตานี้ขยับ กิน หรือใช้สกิลไม่ได้';
  else if(fzn)body=`<b>${lawHeld(sel)?'ถูกกฎห้าม':'ถูกตรึง'}</b> เดินไม่ได้อีก <b>${fzn}</b> ตา และไม่คุมช่อง`+(body?' '+body:'');
  if(bnd>=0)body+=(body?' ':'')+`<b>ถูกโซ่วิญญาณที่ ${nm(bnd)} ผูกไว้</b> ถ้าโซ่ตาย ตัวนี้ตายด้วย เดินให้ห่างเกิน 4 ช่องเพื่อให้โซ่ขาด (ตอนนี้ ${cheb(sel,bnd)})`;
  if(C.fused(st,sel))body='<b>ติดถังดินปืนที่จุดชนวน!</b> หนีได้แค่ 1 ช่อง'+(body?' '+body:'');
  if(lure)body+=(body?' ':'')+'<b>ถูกสายล่อฟ้าล่อ</b> ตานี้กินได้แค่สายล่อฟ้า เดินไปช่องว่างได้ตามปกติ';
  if(st.tk[sel])body+=(body?' ':'')+'<b>เคยติดกับดักแล้ว</b> โดนอีกครั้งตายทันที';
  el.classList.toggle('lum',!!kup&&kg.t==='l');el.classList.toggle('eqx',t==='ë'&&!nul);el.classList.toggle('tstile',G.mode2==='trn');
  el.innerHTML=`<div class="sk-ic">${pieceSVG(p,sel)}</div><div class="sk-txt"><b>${kup?KINGS[kg.t].name:ak?`Awakened Void ${AWAKE[t][0]}`:TYPE_NAME[t]}${G.tc?`<i class="clock mini" data-c="${st.turn}"></i>`:''}</b><span>${body}</span></div>${btns?`<div class="sk-btns">${btns}</div>`:''}`;
}
$('#skillCard').addEventListener('click',e=>{
  const b=e.target.closest('[data-sk]');if(!b||!canAct())return;
  if(b.dataset.sk==='more'){G.skOpen=!G.skOpen;renderSkill();return}
  Zoom.out(); /* a skill may reach the whole board */
  const k=b.dataset.sk;
  if(k==='bind'){G.mode2='bind'}
  else if(k==='summon'){G.mode2='summon';G.sum=[];G.sumPick=-1}
  else if(k==='cancel')clearSkill();
  else if(k==='go'){commitSummon();return}
  else if(k==='hide'){G.mode2='hide'}
  else if(k==='void'){G.mode2='void'}
  else if(k==='wall'||k==='trap'||k==='sky'||k==='law'||k==='swap'||k==='chain'){G.mode2=k}
  else if(k.startsWith('free')){G.mode2='free';G.callK=+k[4]}
  else if(k==='mag'||k==='thr'||k==='trn'){G.mode2=k;G.callK=-1}
  else if(k==='trngo'){const m=G.legal.find(x=>x.flag==='Q'&&x.from===G.sel&&x.slot===G.callK);if(m){play(m);return}}
  else if(k.startsWith('trn'))G.callK=+k[3];
  else if(k==='eqP'||k==='eqV'||k==='eqN'||k==='eqZ'){G.mode2=k;G.callK=-1;G.sum=[]}
  else if(k==='vgo'){const m=G.legal.find(x=>x.flag==='V'&&x.from===G.sel);if(m){play(m);return}}
  else if(k==='zgo'){const m=eqAim();if(m){play(m);return}}
  else if(k==='fuse'){const m=G.legal.find(x=>x.flag==='F'&&x.from===G.sel);if(m){play(m);return}}
  else if(LUM[k]){G.mode2=k;G.sum=[]}
  else if(k==='lgo'){lumGo();return}
  else if(k==='flagD'||k==='flagA'){G.mode2=k}
  else if(k==='army'){const m=G.legal.find(x=>x.flag==='K'&&x.from===G.sel);if(m){play(m);return}}
  else if(k==='order'){const m=G.legal.find(x=>x.flag==='G'&&x.from===G.sel);if(m){play(m);return}}
  else if(k==='call'){G.mode2='call';G.callK=-1}
  else if(k==='rest'){const m=G.legal.find(x=>x.flag==='p'&&x.from===G.sel);if(m){play(m);return}}
  render();
});
/* Blinding Witness on the chosen one or two, or Prism on the chosen centre */
function lumGo(){
  const F=LUM[G.mode2],S=G.sum,m=G.legal.find(x=>x.from===G.sel&&x.flag===F&&(F==='P'?x.to===S[0]:S.length===(x.capSq>=0?2:1)&&S.includes(x.to)&&(x.capSq<0||S.includes(x.capSq))));
  if(m){play(m);return}
  toast(trio()?'ใช้แบบนี้ไม่ได้ ลองเลือกใหม่':'ใช้แบบนี้ไม่ได้ ราชายังโดนรุกอยู่ ลองเลือกใหม่');G.sum=[];render();
}
/* what may be summoned next, [piece, square]: with one placed, whatever goes with it (the first may be the one that stops a check) */
function sumNext(){
  if(!G.sum.length)return G.legal.filter(x=>x.from===G.sel&&x.flag==='m');
  if(G.sum.length>1)return[];
  const st=G.st,o=[];for(const f of st.pl[st.turn])if(f!==G.sel&&f!==G.sum[0][0]&&cheb(f,G.sel)>1&&C.PTS[C.typ(st.board[f])]<4)for(const t of around(G.sel))if(!st.board[t]&&t!==G.sum[0][1]&&C.summonMove(st,G.sel,[G.sum[0],[f,t]]))o.push({sum:[f,t]});
  return o;
}
function commitSummon(){
  const m=C.summonMove(G.st,G.sel,G.sum);
  if(!m){toast('ซัมมอนแบบนี้ไม่ได้: คิงเราโดนรุก หรือวางแล้วรุกคิงเขาทันที');G.sum=[];G.sumPick=-1;render();return}
  play(m);
}
/* the beam that is aimed now: G.sum holds its first two squares */
const eqAim=()=>G.sum.length===2&&G.legal.find(m=>m.flag==='Z'&&m.from===G.sel&&m.to===G.sum[0]&&m.via===G.sum[1])||null;
/* a tap while a skill is being aimed */
function skillTap(sq){
  if(G.mode2==='hide'){
    const m=G.legal.find(x=>x.from===G.sel&&x.flag==='i'&&x.to===sq);
    if(m){play(m);return}
    clearSkill();render();return;
  }
  if(G.mode2==='flagD'||G.mode2==='flagA'){
    const F=G.mode2==='flagD'?'D':'A',m=G.legal.find(x=>x.from===G.sel&&x.flag===F&&x.to===sq);
    if(m){play(m);return}
    clearSkill();render();return;
  }
  if(LUM[G.mode2]){
    const F=LUM[G.mode2],ms=G.legal.filter(x=>x.from===G.sel&&x.flag===F),hit=ms.find(x=>x.to===sq||F==='W'&&x.capSq===sq);
    if(!hit){clearSkill();render();return}
    if(F==='P'){if(G.sum[0]===sq){lumGo();return}G.sum=[sq]}
    else if(F==='W'){const i=G.sum.indexOf(sq);if(i>=0)G.sum.splice(i,1);else{if(G.sum.length>1)G.sum.shift();G.sum.push(sq);if(G.sum.length===2){lumGo();return}}}
    else{play(hit);return}
    render();return;
  }
  if(G.mode2==='law'){
    const p=G.st.board[sq],m=p&&G.legal.find(x=>x.from===G.sel&&x.flag==='E'&&C.typ(G.st.board[x.to])===C.typ(p));
    if(m){play(m);return}
    clearSkill();render();return;
  }
  if(G.mode2==='wall'||G.mode2==='trap'||G.mode2==='sky'||G.mode2==='swap'||G.mode2==='chain'){
    const F={trap:'T',wall:'f',sky:'S',swap:'X',chain:'C'}[G.mode2],m=G.legal.find(x=>x.from===G.sel&&x.flag===F&&x.to===sq);
    if(m){play(m);return}
    clearSkill();render();return;
  }
  if(G.mode2==='eqP'){
    const ms=G.legal.filter(x=>x.flag==='Y'&&x.from===G.sel&&(x.to===sq||x.via===sq)),m=G.callK>=0&&ms.find(x=>x.to===G.callK||x.via===G.callK);
    if(m&&sq!==G.callK){play(m);return}
    if(ms.length){G.callK=sq===G.callK?-1:sq;render();return}
    clearSkill();render();return;
  }
  if(G.mode2==='eqN'){
    const m=G.legal.find(x=>x.flag==='O'&&x.from===G.sel&&x.to===sq);
    if(m){play(m);return}
    if(C.typ(G.st.board[sq]||'-')==='ë'&&sq!==G.sel)toast('ล้างพลัง Equinox ด้วยกันไม่ได้');
    clearSkill();render();return;
  }
  if(G.mode2==='eqV'){clearSkill();render();return}
  if(G.mode2==='eqZ'){ /* a square on two beams: the next tap takes the other one */
    const ms=G.legal.filter(x=>x.flag==='Z'&&x.from===G.sel&&C.beam(G.v,x).includes(sq)),i=ms.indexOf(eqAim());
    if(!ms.length){clearSkill();render();return}
    const m=ms[(i+1)%ms.length];G.sum=[m.to,m.via];render();return;
  }
  if(G.mode2==='free'){
    const m=G.legal.find(x=>x.from===G.sel&&x.flag==='U'&&x.slot===G.callK&&x.to===sq);
    if(m){play(m);return}
    clearSkill();render();return;
  }
  if(G.mode2==='void'){
    const m=G.legal.find(x=>x.from===G.sel&&x.flag==='z'&&x.to===sq);
    if(m){play(m);return}
    clearSkill();render();return;
  }
  if(G.mode2==='thr'){
    const ms=G.legal.filter(x=>x.flag==='l'&&x.from===G.sel),m=ms.find(x=>x.to===sq&&(G.callK<0||x.via===G.callK));
    if(m){play(m);return}
    if(ms.some(x=>x.via===sq)){G.callK=sq===G.callK?-1:sq;render();return}
    clearSkill();render();return;
  }
  if(G.mode2==='trn'){ /* a tap on the ring goes through the turns that can be made */
    const S=[0,2,1,3].filter(i=>G.legal.some(x=>x.flag==='Q'&&x.from===G.sel&&x.slot===i));
    if(S.length&&(C.ringOf(G.v,G.sel)||[]).includes(sq))G.callK=S[(S.indexOf(G.callK)+1)%S.length];else clearSkill();
    render();return;
  }
  if(G.mode2==='mag'){
    const ms=G.legal.filter(x=>x.flag==='H'&&x.from===G.sel),m=G.callK>=0&&ms.find(x=>x.via===G.callK&&x.to===sq);
    if(m){play(m);return}
    if(ms.some(x=>x.via===sq)){G.callK=sq===G.callK?-1:sq;render();return}
    clearSkill();render();return;
  }
  if(G.mode2==='call'){
    if(G.legal.some(x=>x.flag==='u'&&x.from===sq)){G.callK=sq===G.callK?-1:sq;render();return}
    const m=G.callK>=0&&G.legal.find(x=>x.flag==='u'&&x.from===G.callK&&x.to===sq);
    if(m){play(m);return}
    clearSkill();render();return;
  }
  if(G.mode2==='bind'){
    const m=G.legal.find(x=>x.from===G.sel&&x.flag==='a'&&x.to===sq);
    if(m){play(m);return}
    clearSkill();render();return;
  }
  const singles=sumNext();
  const pi=G.sum.findIndex(x=>x[0]===sq||x[1]===sq);
  if(pi>=0){G.sum.splice(pi,1);G.sumPick=-1;render();return} /* tap a chosen piece again to take it back */
  if(G.sumPick>=0&&singles.some(x=>x.sum[0]===G.sumPick&&x.sum[1]===sq)&&!G.sum.some(x=>x[1]===sq)){
    G.sum.push([G.sumPick,sq]);G.sumPick=-1;
    if(G.sum.length>=2){commitSummon();return}
    render();return;
  }
  if(singles.some(x=>x.sum[0]===sq)){G.sumPick=sq===G.sumPick?-1:sq;render();return}
  if(sq===G.sel){clearSkill();render()}
}
let toastT=0;
function toast(t){const el=$('#toast');el.textContent=t;toast.till=performance.now()+2600;
  {const h=document.body.dataset.view==='game'&&!document.querySelector('dialog[open]')&&[...document.querySelectorAll('.top')].find(x=>x.offsetParent);el.style.setProperty('--tt',(h?Math.max(10,h.getBoundingClientRect().bottom+4):10)+'px')} /* on a phone: below the header, off its buttons */
  if(el.showPopover){el.popover='manual';if(el.matches(':popover-open'))el.hidePopover();el.showPopover()} /* the top layer: over an open dialog too */
  el.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('show'),2600)}
function renderMoves(){
  const ol=$('#moves'),H=G.hist;
  $('#moveCount').textContent=H.length?`${Math.ceil(H.filter((x,i)=>!i||x.mover!==H[i-1].mover).length/2)} ตา`:'';
  if(!H.length){ol.innerHTML=`<li class="empty">${G.mode==='bvb'?'บอทขาวกำลังเริ่มเกม':'ยังไม่มีการเดิน ขาวเดินก่อน'}</li>`;return}
  /* moves in one turn (a barbarian's kill streak) share a cell */
  const T=[];for(const x of H){const l=T[T.length-1];if(l&&l.mover===x.mover)l.san+=' '+x.san;else T.push({san:x.san,mover:x.mover})}
  let h='';
  for(let i=0;i<T.length;i+=2){
    h+=`<li><span class="n">${i/2+1}.</span><span class="m${i===T.length-1?' cur':''}">${T[i].san}</span><span class="m${i+1===T.length-1?' cur':''}">${T[i+1]?T[i+1].san:''}</span></li>`;
  }
  ol.innerHTML=h;ol.scrollTop=ol.scrollHeight;
}
const CAM_ICON='<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5M11 8.5v5M8.5 11h5"/></svg>';
const VOICE_ICON='<svg viewBox="0 0 24 24"><path d="M5 9.5h3l4-3.5v12l-4-3.5H5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>';
const MUTE_ICON='<svg viewBox="0 0 24 24"><path d="M5 9.5h3l4-3.5v12l-4-3.5H5z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/></svg>';
const PAUSE_ICON='<svg viewBox="0 0 24 24"><path d="M9 6v12M15 6v12"/></svg>',PLAY_ICON='<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10-6.5z"/></svg>';
function renderButtons(){
  const bvb=G.mode==='bvb';
  const team=G.mode==='team',show={btnPause:bvb,btnSpeed:bvb,btnCam:bvb,btnVoice:bvb,btnUndo:!bvb&&!team&&G.mode!=='tut',btnFlip:G.mode!=='tut',btnDraw:G.mode==='2p'&&!siege()&&!trio(),btnResign:!bvb&&G.mode!=='tut'};
  for(const id in show)$('#'+id).hidden=!show[id];
  $('#btnPause').innerHTML=G.paused?`${PLAY_ICON}เล่นต่อ`:`${PAUSE_ICON}หยุดชั่วคราว`;
  $('#btnPause').disabled=!!G.over;
  $('#btnCam').innerHTML=`${CAM_ICON}กล้อง: ${settings.cam?'เปิด':'ปิด'}`;
  $('#btnVoice').innerHTML=`${settings.voice?VOICE_ICON:MUTE_ICON}เสียงบรรยาย: ${settings.voice?'เปิด':'ปิด'}`;
  $('#btnSpeed').lastChild.textContent=`ความเร็ว: ${(SPEEDS.find(s=>s.id===settings.speed)||SPEEDS[1]).name}`;
  const pays=G.mode==='bot'&&!G.over;$('#btnUndo').lastChild.textContent=pays?'ย้อนตา -5':'ย้อนตา';$('#btnUndo').title=pays?'ย้อนตา 1 ครั้ง รางวัลตอนชนะลดลง 5 เหรียญ':'ย้อนตา';
  $('#btnUndo').disabled=!humanHasMoved()||!!G.promoPending;
  $('#btnResign').disabled=!!G.over||!!G.asking;
  $('#btnDraw').disabled=!!G.over||!G.hist.length;
  /* lay out whatever is visible: two columns on wide screens (odd one spans), one row on phones */
  const vis=Object.keys(show).filter(k=>show[k]),acts=$('.actions'),narrow=innerWidth<=900||onSide();
  acts.style.gridTemplateColumns=narrow?`repeat(${vis.length},minmax(0,1fr))`:'1fr 1fr';
  vis.forEach((id,i)=>{$('#'+id).style.gridColumn=!narrow&&vis.length%2&&i===vis.length-1?'1/-1':''});
}

/* ---------- Commentary: what each move means ---------- */
const TH=TYPE_NAME;
const side=c=>c==='w'?'ขาว':'ดำ';
const pick=a=>a[Math.floor(Math.random()*a.length)];
const SQ=s=>`[[${C.sqName(G.v,s)}]]`; /* squares are shown, not spoken */
const MATE_SCORE=100000;
const speed=()=>SPEEDS.find(s=>s.id===settings.speed)||SPEEDS[1];
function describe(m,mover,san,prev,score,ev0){
  const opp=mover==='w'?'b':'w',S=side(mover),O=side(opp),t=C.typ(m.piece),pc=trio()&&m.piece==='K'&&G.st.board[m.to]==='K'?kingName(monOf('K',m.to).t):TH[t]+S,ply=G.hist.length;
  const check=m.flag==='~'?C.inCheck(G.st):/[+#]$/.test(san),mate=!!(G.over&&G.over.reason==='mate');
  const capT=m.captured?C.typ(m.captured):null,capV=(capT?VAL[capT]:0)+(m.cap1?VAL[C.typ(m.cap1)]:0)+(m.cap2?VAL[C.typ(m.cap2)]:0)+(trio()&&capT==='k'?5:0);
  const recapture=!!(capT&&prev&&prev.captured&&prev.to===m.to);
  const prevW=G.evalW;let swing=0,mateIn=0;
  if(score!=null){
    const newW=mover==='w'?score:-score;
    swing=(newW-prevW)*(mover==='w'?1:-1);
    if(Math.abs(score)>MATE_SCORE-2000)mateIn=Math.ceil((MATE_SCORE-Math.abs(score))/2);
    G.evalW=newW;
  }
  if(mate)G.evalW=mover==='w'?MATE_SCORE:-MATE_SCORE;
  else if((siege()||isle()||trio())&&G.over)G.evalW=G.over.winner?G.over.winner==='w'?MATE_SCORE:-MATE_SCORE:0;
  const L=[],add=(t,p)=>L.push({t,p});
  if(G.mode!=='bvb')return{m,mover,san,check,mate,capT,prio:mate?3:capV>=5?2:check?1:0,lines:L};
  if(mate){
    add(pick([`รุกจน! จบเกม! บอท${S}ปิดเกมได้สวยงาม!`,`รุกจน! คิง${O}ไม่มีทางหนีแล้ว! บอท${S}คว้าชัย!`,`จบแล้ว! ${pc}ปิดฉากด้วยการรุกจน!`]),3);
  }else{
    if(m.promo){
      const pt=C.typ(m.promo);
      add(pt==='q'?pick([`เบี้ย${S}วิ่งสุดทาง กลายร่างเป็นควีน!`,`สุดทางแล้ว! ควีนตัวใหม่ของ${S}มาแล้ว!`]):`เบี้ย${S}เลื่อนขั้นเป็น${TH[pt]}!`,pt==='q'?3:2);
    }
    const sp=m.flag;
    if(sp==='s')add(pick([`นักธนู${S}ยิงโดน${TH[capT]}${O}ที่ ${SQ(m.to)}!`,`ลูกธนูพุ่งเข้าเป้า! ${TH[capT]}${O}ล่วงแล้ว`]),capV>=5?3:2);
    else if(sp==='g'){const raised=G.st.board[m.to],rt=raised?C.typ(raised):'u';add(pick([`เนโครแมนเซอร์${S}ปลุกศพที่ ${SQ(m.to)} ขึ้นมาเป็น${TH[rt]}!`,`ศพลุกขึ้นมาแล้ว! ${TH[rt]}ของ${S}อยู่ได้ 3 ตา`]),VAL[rt]>=3?2:1)}
    else if(sp==='r'){const rt=capT==='p'||capT==='u'||capV>=5?'u':capT;add(rt==='u'?pick([`เนโครแมนเซอร์${S}ปลุก${TH[capT]}${O}ขึ้นมาเป็นทหารของตัวเองถาวร!`,`คืนชีพ! ${TH[capT]}${O}กลายเป็นทหาร${S}ไปแล้ว`]):pick([`เนโครแมนเซอร์${S}ปลุก${TH[capT]}${O}ขึ้นมาสู้ให้ตัวเองถาวร!`,`คืนชีพ! ${TH[capT]}${O}ลุกขึ้นมาเป็นฝั่ง${S}แล้ว`]),capV>=5?3:2)}
    else if(sp==='t'&&!shot(m))add(m.cap1?`พลหอก${S}แทงทะลุสองตัว! ${TH[C.typ(m.cap1)]}และ${TH[capT]}${O}ล่วงพร้อมกัน`:`พลหอก${S}แทง${TH[capT]}${O}ที่ ${SQ(m.to)}!`,m.cap1||capV>=5?3:2);
    else if(sp==='m')add(`ซัมมอนเนอร์${S}วาปพวกมาข้างตัว ${m.sum[2]>=0?2:1} ตัว!`,2);
    else if(sp==='a')add(`นักธนู${S}จับคู่กับ${TH[C.typ(G.st.board[m.to])]}แล้ว ระวังลูกธนู!`,1);
    else if(sp==='h')add(`นักธนู${S}วาปกลับบ้าน`,1);
    else if(sp==='w')add(`เนโครแมนเซอร์${S}วาปไปจุดที่มีการตายล่าสุดที่ ${SQ(m.to)}!`,2);
    else if(sp==='i')add(pick([`แอสซาซิน${S}หายตัวไปแล้ว! ระวังให้ดี`,`แอสซาซิน${S}ล่องหน! ไม่มีใครรู้ว่ามันจะโผล่มาที่ไหน`]),2);
    else if(sp==='v')add(pick([`มีบางอย่างเคลื่อนไหวในเงา...`,`แอสซาซิน${S}ย่องเงียบ ๆ`]),0);
    else if(sp==='j')add(ev0&&ev0.mn&&ev0.mn.shed.length?`${pc}ฟัน${TH[C.typ(G.st.board[m.to])]}${O}ที่ตื่นแล้ว! มันเสียแค่ร่าง Awakened ยังไม่ตาย`:`${pc}ฟัน Void Knight${O}! แต่มันกลับร่างเป็น${TH[C.typ(G.st.board[m.to])]}และยังติด Void`,2);
    else if(sp==='u')add(`โมนาร์ค${S}เรียก${TH[C.typ(m.piece)]}มาข้างตัวที่ ${SQ(m.to)}`,1);
    else if(sp==='d'&&C.kof(G.st,opp,'v'))add(`${pc}ฟัน Void Monarch${O}! แต่ถูกตรึง 2 ตา และ${TH[ev0&&ev0.sac?C.typ(ev0.sac[1]):'v']}${O}สลายไปแทน`,3);
    else if(sp==='d')add(pick([`${pc}ฟัน FATE SEALER${O}! แต่ตัวเองสลายไปในความว่างเปล่า`,`FATE SEALER${O}เสียชีวิตแรก และลากหมาก${S}ที่กินมันไปด้วย!`]),3);
    else if(sp==='K')add(pick([`VOID ARMY! กองทัพ${S}ตื่นขึ้นพร้อมกันทั้งกระดาน!`,`All hail! หมาก${S}ทุกตัวลุกขึ้นในร่าง Awakened!`]),3);
    else if(sp==='W')add(m.cap1?`Blinding Witness! Luminosity${S}ลบ${TH[C.typ(m.cap1)]}และ${TH[capT]}${O}หายไปในแสงเดียว!`:`Blinding Witness! ${TH[capT]}${O}หายไปในแสงของ Luminosity${S}!`,3);
    else if(sp==='R')add(pick([`Brilliance! ลำแสงของ Luminosity${S}เผา${TH[capT]}${O}ที่ ${SQ(m.to)}!`,`แสงทะลุกระดาน! ${TH[capT]}${O}ที่ ${SQ(m.to)} ไม่เหลืออะไรเลย!`]),3);
    else if(sp==='N')add(`Annihilate! Luminosity${S}แทง${TH[capT]}${O}ที่ ${SQ(m.to)} โดยไม่ขยับจากที่`,capV>=5?3:2);
    else if(sp==='L')add(`Lightspeed! Luminosity${S}พุ่งไป ${SQ(m.to)} ในพริบตา`,1);
    else if(sp==='P')add(`Prism! คริสตัลของ Luminosity${S}ขึ้นปิดพื้นที่รอบ ${SQ(m.to)}`,2);
    else if(sp==='G')add(pick([`จอมบัญชา${S}ออกคำสั่ง! หมาก 2 ตัวจะเดินในตานี้`,`จอมบัญชา${S}ชูคทาสั่งทัพ!`]),1);
    else if(sp==='D'||sp==='A')add(`จอมทัพ${S}ปักธง${sp==='D'?'รับ':'รุก'}ให้${TH[C.typ(G.st.board[m.to])]}ที่ ${SQ(m.to)}`,1);
    else if(sp==='B'&&capT==='{')add(pick([`${pc}กระแทกกำแพงที่ ${SQ(m.to)} จนร้าว! อีกทีเดียวพัง!`,`ปึง! กำแพงที่ ${SQ(m.to)} ร้าวแล้ว!`]),1);
    else if(capT==='{')add(pick([`โครม! กำแพงที่ ${SQ(m.to)} แตกแล้ว! ${pc}บุกเข้าไปยืนแทน!`,`กำแพงพัง! ${pc}เปิดทางเข้าปราสาทที่ ${SQ(m.to)}!`]),2);
    else if(sp==='B')add(`${pc}พุ่งใส่${TH[C.typ(m.captured)]}${O} แต่ธงรับป้องกันไว้! เด้งกลับที่เดิม`,2);
    else if(sp==='f')add(pick([`ราชา${S}ยกกำแพงขึ้นที่ ${SQ(m.to)}!`,`ครืน! กำแพง${S}ผุดขึ้นที่ ${SQ(m.to)}`]),1);
    else if(sp==='z')add(`${KINGS[C.kof(G.st,mover,'v')?'v':'f'].name}${S}ประทับตรา Void ให้${TH[C.typ(G.st.board[m.to])]}ที่ ${SQ(m.to)}`,1);
    else if(sp==='T')add(pick([`นักวางกับดัก${S}ก้มลงวางอะไรบางอย่าง... ฝ่าย${O}ระวังเท้า!`,`กับดักของ${S}ถูกซ่อนไว้ที่ ${SQ(m.to)} แล้ว!`]),1);
    else if(sp==='H'){const q=G.st.board[m.to]||m.piece,own=C.isW(q)===(mover==='w');add(pick([`แม่เหล็ก${S}${cheb(m.from,m.to)<cheb(m.from,m.via)?'ดูด':'ผลัก'}${TH[C.typ(q)]}${own?S:O}ไปที่ ${SQ(m.to)}!`,`${TH[C.typ(q)]}${own?S:O}ขยับเองไม่ได้! แม่เหล็ก${S}ลากไป ${SQ(m.to)}`]),1)}
    else if(sp==='l'){const x=TH[C.typ(ev0.ammo)];add(capT?pick([`เหวี่ยง${x}ข้ามหัวไปใส่${TH[capT]}${O}ที่ ${SQ(m.to)}! ไปด้วยกันทั้งคู่!`,`ฟ้าผ่าหรือเปล่า! ${x}${S}ตกใส่${TH[capT]}${O}เต็มๆ!`]):pick([`${x}${S}บินข้ามสนามไปลงที่ ${SQ(m.to)}!`,`เครื่องเหวี่ยง${S}ส่ง${x}ไปถึง ${SQ(m.to)} ในตาเดียว!`]),capV>=5?3:2)}
    else if(sp==='Q'){const n=C.ringOf(G.v,m.from).filter(q=>G.st.board[q]).length;add(pick([`ประตูหมุน${S}ทำงาน! หมาก ${n} ตัวเปลี่ยนที่ยืนกันหมด!`,`หมุนติ้ว! แนวรบรอบ ${SQ(m.from)} ไม่เหมือนเดิมแล้ว!`]),2)}
    else if(sp==='S')add(pick([`ทั่งฟ้า${S}ลอยขึ้นไปแล้ว! เงามืดทาบลงที่ ${SQ(m.to)}!`,`เงยหน้ามองให้ดี! ทั่งฟ้า${S}เล็งไว้ที่ ${SQ(m.to)}`]),2);
    else if(sp==='E'){const x=TH[C.typ(G.st.board[m.to])];add(pick([`ปัง! ราชา${S}ตรากฎใหม่ ห้าม${x}เดินทั้งสองฝ่าย!`,`คำสั่งศักดิ์สิทธิ์จากราชา${S}! ${x}ทุกตัวหยุดนิ่ง!`]),3)}
    else if(sp==='X'){const x=TH[C.typ(G.st.board[m.from])];add(pick([`พลิกไพ่! ราชา${S}กับ${x}สลับที่กันแล้ว!`,`มายากลหรือเปล่า! ราชา${S}ไปโผล่ที่ ${SQ(m.to)} ${x}มายืนแทน!`]),3)}
    else if(sp==='Y'){const A=TH[C.typ(G.st.board[m.to])],B=TH[C.typ(G.st.board[m.via])],X=side(C.isW(G.st.board[m.to])?'w':'b');add(pick([`Equinox ${S}สลับขั้ว! ${A}กับ${B}${X}แลกที่ยืนกัน!`,`ขั้วบวกทำงาน! ${A}ไปโผล่ที่ ${SQ(m.to)} ${B}ไปอยู่ ${SQ(m.via)}!`]),3)}
    else if(sp==='V')add(pick([`Great Reversal! กองทัพ${O}ถูกสลับตำแหน่งทั้งกระดาน!`,`โลกกลับด้านแล้ว! แนวรบของ${O}ถูกรื้อใหม่ในพริบตา!`]),3);
    else if(sp==='O')add(pick([`Equinox ${S}ล้างพลัง${TH[C.typ(G.st.board[m.to])]}${O}ที่ ${SQ(m.to)} แล้ว!`,`ความว่างเปล่ากลืนพลังไปหมด! ${TH[C.typ(G.st.board[m.to])]}${O}ใช้สกิลไม่ได้อีก!`]),2);
    else if(sp==='Z'){const n=ev0&&ev0.zap?ev0.zap.length:0;add(n?pick([`The Zero! ลำแสงกวาดหมากหายไป ${n} ตัว!`,`บวกกับลบรวมเป็นศูนย์! ${n} ตัวหายไปจากกระดาน!`]):'The Zero ยิงออกไปแล้ว แต่ไม่โดนใครเลย!',3)}
    else if(sp==='U')add(pick([`ประตูคุกเปิดแล้ว! ${TH[C.typ(m.put)]}ย้ายมาอยู่ฝั่ง${S}ที่ ${SQ(m.to)}!`,`เชลยเปลี่ยนข้าง! ${TH[C.typ(m.put)]}ลงสนามให้${S}ที่ ${SQ(m.to)}`]),3);
    else if(sp==='C'){const x=TH[C.typ(G.st.board[m.to])];add(pick([`โซ่วิญญาณ${S}ผูก${x}${O}ที่ ${SQ(m.to)} ไว้แล้ว! ใครกล้ากินโซ่!`,`ชะตาผูกกันแล้ว! โซ่${S}ตายเมื่อไร ${x}${O}ตายด้วย!`]),2)}
    else if(sp==='J'){const n=m.caps.length;add(n>2?pick([`กระโดดสามตัวรวด! ${pc}กวาดเรียบ!`,`หนึ่ง สอง สาม! ${pc}เก็บสามตัวในตาเดียว!`]):n>1?pick([`${pc}กระโดดข้ามสองตัวซ้อน! ${TH[capT]}กับ${TH[C.typ(m.cap1)]}${O}ล่วง!`,`ต่อเนื่อง! ${pc}เก็บสองตัวในตาเดียว!`]):pick([`${pc}กระโดดข้าม${TH[capT]}${O}ไปลง ${SQ(m.to)}!`,`${pc}ข้ามหัว${TH[capT]}${O}แล้วเก็บไปเลย!`]),n>1||capV>=5?3:capV>=3?2:1)}
    else if(shot(m))add(pick([`ปืนใหญ่${S}ยิงข้ามหัวพวกเดียวกันโดน${TH[capT]}${O}ที่ ${SQ(m.to)}!`,`ตูม! ${TH[capT]}${O}ที่ ${SQ(m.to)} โดนปืนใหญ่เต็มๆ!`]),capV>=5?3:2);
    else if(t==='x'&&!capT&&cheb(m.from,m.to)>1)add(pick([`กงล้อไฟ${S}กลิ้งไป ${SQ(m.to)} ทิ้งทางไฟไว้ข้างหลัง!`,`ไฟลุกเป็นทาง! กงล้อ${S}ตัดกระดานเป็นสองฝั่ง`]),1);
    else if(sp==='F')add(pick([`ถังดินปืน${S}ติดไฟแล้ว! ฝ่าย${O}มีเวลาตาเดียว!`,`ฟู่! ชนวนที่ ${SQ(m.from)} ลุกแล้ว หนีเร็ว!`]),2);
    else if(sp==='M')add(`สไลม์จิ๋ว${S}สองตัวรวมร่างกลับเป็นสไลม์ตัวใหญ่!`,2);
    else if(sp==='o')add(`คิง${O}รอด แต่${TH[capT]}${O}ที่อยู่ใกล้คิงที่สุดตายแทน! บาบาเลี่ยน${S}ปิดคอมโบ`,3);
    else if(sp==='x')add(pick([`แอสซาซิน${S}โผล่มาแทง${TH[capT]}${O}!`,`ฉึก! แอสซาซิน${S}ปรากฏตัวพร้อมเก็บ${TH[capT]}${O}`]),capV>=5?3:2);
    else if(G.lostK)add(pick([`${kingName(G.lostK.t)}ล่วงแล้ว! ${pc}เก็บราชาพิเศษไปได้ สกิลหายไปด้วย!`,`ช็อกทั้งสนาม! ${pc}กิน${kingName(G.lostK.t)}ที่ ${SQ(m.to)}!`]),3);
    else if(trio()&&capT==='k')add(pick([`${pc}กินคิงดำที่ ${SQ(m.to)}! ${G.st.board.includes('k')?'เหลืออีกตัวเดียว!':'คิงดำหมดแล้ว!'}`,`คิงดำล่วงที่ ${SQ(m.to)}! ฝีมือ${pc}!`]),3);
    else if(capT==='q')add(pick([`ควีน${O}ล่วงแล้ว! ${pc}เก็บไปได้!`,`โอ้โห! ${pc}กินควีน${O}ไปแล้ว!`,`ช็อกทั้งสนาม! ควีน${O}โดนกิน!`]),3);
    else if(capT==='r')add(recapture?`กินเรือคืนทันที! ${pc}ไม่ยอมเสียเปรียบ`:pick([`${pc}กินเรือ${O}! เสียหายหนัก!`,`เรือ${O}โดนเก็บที่ ${SQ(m.to)}!`]),2);
    else if(capV===3)add(recapture?pick([`กินคืนทันที! แลกหมากกันดุเดือด`,`แลกกันตรง ๆ ไม่มีใครยอมใคร`]):pick([`${pc}กิน${TH[capT]}${O}ที่ ${SQ(m.to)}`,`${S}เก็บ${TH[capT]}${O}ไปหนึ่งตัว`]),1);
    else if(capT==='p'&&Math.random()<.5)add(recapture?`${S}กินเบี้ยคืน`:`${pc}เก็บเบี้ย${O}ไป`,0);
    const wetK=isle()&&!G.over&&C.awash(G.st,opp)&&!C.exposed(G.st,opp);
    if(wetK)add(pick([`คิง${O}ยืนอยู่บนช่องร้าว! ต้องหนีน้ำเดี๋ยวนี้!`,`น้ำมาแล้ว! คิง${O}มีเวลาตาเดียว!`]),2);
    else if(check){
      const cl=L.find(l=>l.p>=1);
      if(cl){cl.t+=' แถมรุกด้วย!';cl.p=Math.max(cl.p,2)}
      else add(pick([`รุก! คิง${O}ต้องหนีแล้ว!`,`รุกเข้าให้! ${pc}กดดันคิง${O}`,`${pc}รุก! คิง${O}อยู่ในอันตราย!`]),2);
    }
    if(G.st.chain>=0&&G.st.turn===mover)add(pick([`บาบาเลี่ยน${S}คลั่งแล้ว! ระดับ ${G.st.rage}`,`คอมโบ! บาบาเลี่ยน${S}ยังไม่หยุด`,`เลือดขึ้นหน้า! บาบาเลี่ยน${S}พุ่งต่อ`]),2);
    else if(m.captured&&C.typ(m.piece)==='y'&&G.v.kd&&G.st.tired[mover]>=0)add(pick([`บาบาเลี่ยน${S}หมดแรงแล้ว นี่คือจังหวะสวน!`,`คอมโบจบ บาบาเลี่ยน${S}หอบหนัก`]),1);
    if(sp==='p'&&trio()&&m.from===m.to){if(!(prev&&'G'.includes(prev.flag||'-')))add(G.waited===m?`${S}ไม่มีหมากที่เดินได้ ต้องปล่อยผ่าน!`:`${S}พอแค่ครั้งเดียว จบตา`,0)}
    else if(sp==='p'&&C.typ(m.piece)==='k'){if(G.st.turn!==mover&&!(prev&&'G'.includes(prev.flag||'-')))add(`${S}ไม่มีตาให้เดิน ต้องปล่อยผ่าน!`,1)}
    else if(sp==='p'&&C.typ(m.piece)==='y')add(pick([`บาบาเลี่ยน${S}หยุดคลั่ง พักหายใจ`,`บาบาเลี่ยน${S}ยั้งมือไว้ก่อน`]),1);
    if(G.trap){const X=TH[C.typ(G.trap.piece)]+S;add(G.trap.dead?`${X}โดนกับดักซ้ำสอง! ตายคาที่!`:pick([`แกร๊ก! ${X}ติดกับดักที่ ${SQ(G.trap.sq)}! ขยับไม่ได้ 2 ตา`,`${X}เหยียบกับดักเข้าเต็มๆ!`]),3)}
    for(const e of ev0&&ev0.eq||[]){const X=side(e.c);if(e.woke)add(pick([`EQUINOX AWAKENED! Equinox ${X}ตื่นแล้ว!`,`ครบสามสกิล! Equinox ${X}ตื่นขึ้นมาแล้ว!`]),3);else if(e.rd)add(`Equinox ${X}ผ่านบททดสอบครบแล้ว! The Zero พร้อมยิง!`,3)}
    if(ev0&&ev0.mn&&ev0.mn.woke>=0){const x=TH[C.typ(G.st.board[ev0.mn.woke])];add(pick([`${x}${S}ตื่นแล้ว! ร่าง Awakened ปรากฏตัวที่ ${SQ(ev0.mn.woke)}!`,`พื้นแตกเป็นทาง! ${x}${S}ลุกขึ้นมาในร่าง Awakened!`]),3)}
    if(ev0&&ev0.mn&&ev0.mn.over)add(`Void Army ของ${side(ev0.mn.over)}หมดเวลาแล้ว กองทัพกลับร่างเดิม`,1);
    if(ev0&&ev0.crown)add(pick([`ถึงแถวสุดท้ายแล้ว! หมากฮอส${S}กลายเป็นฮอส!`,`ซ้อนสองชั้น! ฮอสตัวใหม่ของ${S}วิ่งทแยงได้ทั้งกระดานแล้ว!`]),3);
    for(const d of ev0&&ev0.drag||[]){const x=TH[C.typ(d.piece)]+side(d.side);add(d.dead?pick([`โซ่วิญญาณตาย ลาก${x}ลงไปด้วย!`,`ตายคู่! ${x}ถูกโซ่ดึงลงไปต่อหน้าต่อตา!`]):`โซ่วิญญาณตาย แต่${x}รอดมาได้!`,3)}
    if(ev0&&ev0.lure&&!capT)add(pick([`สายล่อฟ้า${S}เรียกฟ้าลงมา! ${TH[C.typ(G.st.board[ev0.lure[0].b])]}${O}กินตัวอื่นไม่ได้แล้ว!`,`${TH[C.typ(G.st.board[ev0.lure[0].b])]}${O}โดนล่อเข้าให้! ละสายตาจากสายล่อฟ้าไม่ได้เลย`]),1);
    if(ev0&&ev0.pinch){const D=ev0.pinch.filter(x=>x.dead),x=TH[C.typ(ev0.pinch[0].piece)];add(D.length>1?pick([`หนีบทีเดียว ${D.length} ตัว! ${pc}ปิดประตูตายหมด!`,`${D.length} ตัวรวด! ${S}ขนาบทุกด้าน!`]):D.length?pick([`หนีบ! ${TH[C.typ(D[0].piece)]}${O}โดนขนาบสองข้าง ตายคาที่ ${SQ(D[0].sq)}!`,`ปิดทั้งสองฝั่ง! ${TH[C.typ(D[0].piece)]}${O}ไม่มีที่ไป!`]):`${x}${O}โดนหนีบ แต่ยังรอด!`,3)}
    if(ev0&&ev0.jail)add(pick([`จับเป็น! ${TH[C.typ(ev0.jail[0].piece)]}${O}เข้าคุกของราชา${S}!`,`กรงปิด! ${TH[C.typ(ev0.jail[0].piece)]}${O}กลายเป็นเชลยแล้ว`]),2);
    if(ev0&&ev0.free&&ev0.free.length)add(`โซ่ขาด! ${TH[C.typ(G.st.board[ev0.free[0].b])]}หลุดออกมาได้แล้ว`,1);
    if(G.land){const D=G.land;add(D.hit?pick([`ตูม! ทั่งฟ้า${S}ตกใส่${TH[C.typ(D.hit)]}${O}ที่ ${SQ(D.to)}!`,`หนีไม่ทัน! ${TH[C.typ(D.hit)]}${O}โดนทั่งฟ้าทับที่ ${SQ(D.to)}!`]):D.back?`ทั่งฟ้า${S}ลงที่ ${SQ(D.to)} ไม่ได้ เด้งกลับไป!`:`ทั่งฟ้า${S}ลงจอดที่ ${SQ(D.to)}`,D.hit?3:1)}
    if(G.boom){const n=G.boom.dead.filter(x=>C.typ(x[1])!=='d').length;add(n?pick([`ตูม! ถังดินปืนระเบิด หมากหายไป ${n} ตัว!`,`ระเบิดกลางกระดาน! กวาดไป ${n} ตัว!`,...(G.boom.eat>=0?[`${pc}เหยียบถังดินปืนเข้าเต็มๆ! หายไป ${n} ตัว!`]:[])]):'ตูม! ระเบิดแต่ไม่โดนใครเลย',n?3:1)}
    if(capT==='m'&&G.st.board.some(p=>p===(mover==='w'?'j':'J')))add(`สไลม์${O}ไม่ตาย! แตกตัวเป็นสไลม์จิ๋ว`,1);
    if(G.bump>=0)add(pick([`${pc}เดินทับแอสซาซิน${O}ที่ซ่อนอยู่! ตายคาที่!`,`โชคช่วย! ${pc}เหยียบเจอแอสซาซิน${O}พอดี`]),3);
    if(isle()&&!G.over){
      const left=tideLeft(),D=G.sunk?G.sunk.list:[],big=D.map(x=>C.typ(x[1])).sort((a,b)=>VAL[b]-VAL[a])[0];
      if(G.sunk)add(D.length?pick([`ซ่า! น้ำขึ้นแล้ว! หมากจมหายไป ${D.length} ตัว${big!=='p'?` มี${TH[big]}ด้วย`:''}!`,`ขอบกระดานจมแล้ว! ${D.length} ตัวหนีไม่ทัน!`]):'น้ำขึ้นแล้ว! แต่ทุกตัวหนีทัน!',D.length>2||big==='q'||big==='r'?3:2);
      else if(left===6)add(isle().n<4?'อีก 6 ครั้งเดินน้ำจะขึ้น! รีบย้ายหมากออกจากช่องร้าว!':'อีก 6 ครั้งเดินจะนับแต้มแล้ว!',1);
    }
    if(siege()&&!G.over){
      const left=siegeLeft();
      if(mover==='w'&&onThrone()>=0)add(pick([`${pc}ขึ้นบัลลังก์แล้ว! ฝ่ายป้องกันมีเวลาตาเดียว!`,`บัลลังก์ถูกยึด! ถ้าไล่${pc}ไม่ได้ในตานี้ ปราสาทแตก!`]),3);
      else if(mover==='b'&&capT&&siege().T.includes(m.to))add(pick([`ไล่ทัน! ${pc}กวาดผู้บุกรุกลงจากบัลลังก์!`,`บัลลังก์ยังปลอดภัย! ${pc}มาทันเวลา!`]),3);
      if(mover==='b'&&(left===10||left===5||left===3||left===1))add(`ปราสาทต้องต้านอีก ${left} ตาเท่านั้น!`,left<=5?2:1);
    }
    if(m.flag==='k'||m.flag==='q')add(pick([`${S}เข้าป้อม เก็บคิงไว้ในที่ปลอดภัย`,`เข้าป้อมเรียบร้อย ${S}พร้อมบุกแล้ว`]),1);
    if(swing>=(trio()?900:250)&&!mateIn){
      const top=L.find(l=>l.p>=1);
      if(top){top.t+=' เกมพลิกแล้ว!';top.p=Math.max(top.p,2)}
      else add(pick([`เกมพลิกแล้ว! บอท${S}เจอช่องโหว่!`,`จังหวะสำคัญ! ตานี้เปลี่ยนเกมเลย!`,`บอท${S}ฉวยโอกาสได้เฉียบขาด!`]),2);
    }
    if(mateIn&&score>0&&G.mateW!==mover){G.mateW=mover;add(siege()||isle()||trio()?`บอท${S}มองเห็นทางชนะแล้ว!`:`บอท${S}มองเห็นทางรุกจนแล้ว! อีก ${mateIn} ตาเท่านั้น!`,2)}
    if(score!=null&&!mateIn){
      const w=G.evalW,lead=side(w>0?'w':'b'),flipSide=Math.sign(prevW)!==Math.sign(w);
      if(trio()){const k=(Math.abs(w)>=1500?2:Math.abs(w)>=500?1:0)*Math.sign(w);if(k&&(Math.sign(k)!==Math.sign(G.lead||0)||Math.abs(k)>Math.abs(G.lead))){G.lead=k;add(Math.abs(k)>1?`${lead}นำห่างแล้ว! ${shareTxt()}`:`${lead}เริ่มได้เปรียบแล้ว`,1)}} /* two moves a turn make the score swing: said once */
      else if(Math.abs(w)>=800&&(Math.abs(prevW)<800||flipSide))add(`${lead}นำห่างแล้ว! อีกฝั่งต้องหาทางสู้ด่วน`,1);
      else if(Math.abs(w)>=300&&(Math.abs(prevW)<300||flipSide))add(`${lead}เริ่มได้เปรียบแล้ว`,1);
    }
    let minors=0;for(const p of G.st.board)if(p&&!/[pPkK{]/.test(p))minors++;
    if(!Caster.flags.eg&&minors<=(G.v.W>8?8:4)){Caster.flags.eg=true;add('เข้าสู่ช่วงท้ายเกมแล้ว หมากเหลือน้อยลงทุกที',1)}
    /* quiet moves: a line now and then, so the commentary breathes */
    const gap=settings.speed==='fast'?7:3;
    if(!L.length&&ply-Caster.lastPly>=gap&&Math.random()<.7){
      if(ply-Caster.lastSum>=14){
        Caster.lastSum=ply;const d=material('w')-material('b');
        add(trio()?shareTxt():siege()?`เหลือเวลาบุกอีก ${siegeLeft()} ตา`:d?`ตอนนี้${side(d>0?'w':'b')}นำแต้มหมากอยู่ ${Math.abs(d)} แต้ม`:'แต้มหมากยังสูสี ไม่มีใครยอมใคร',0);
      }else{
        const W=G.v.W,steps=Math.abs(((m.to/W)|0)-((m.from/W)|0));
        const lines={
          n:[`ม้า${S}กระโดดเข้า ${SQ(m.to)}`,`ม้า${S}ควบเข้าหาแนวรบ`],
          b:[`บิชอป${S}เปิดแนวทแยงยาว`,`บิชอป${S}เล็งเข้าที่ ${SQ(m.to)}`],
          r:[`เรือ${S}เคลื่อนเข้าแนวรบ`,`เรือ${S}เตรียมบุก`],
          q:[`ควีน${S}ออกมาลุยเองแล้ว!`,`ควีน${S}ขยับไป ${SQ(m.to)}`],
          k:Caster.flags.eg?[`คิง${S}ออกมาช่วยรบ`]:[`คิง${S}ขยับหลบภัย`],
          t:[`นักวางกับดัก${S}มองหาทำเลดีๆ`],m:[`สไลม์${S}กระดึ๊บไป ${SQ(m.to)}`],j:[`สไลม์จิ๋ว${S}เด้งดึ๋งไป ${SQ(m.to)}`],
          g:[`แม่เหล็ก${S}ขยับหาแนวดูด`],d:[`ถังดินปืน${S}กลิ้งไป ${SQ(m.to)} ระวังไว้!`],e:[`ตัวเลียนแบบ${S}เดินแบบเดียวกับศัตรูเป๊ะ`],f:[`ทั่งฟ้า${S}กระแทกไปที่ ${SQ(m.to)}`],o:[`ดาวเสาร์${S}โคจรไปที่ ${SQ(m.to)}`],
          æ:[`เครื่องเหวี่ยง${S}เข็นเข้าประจำที่ ${SQ(m.to)}`,`ใครจะเป็นกระสุนคนต่อไป! เครื่องเหวี่ยง${S}ขยับแล้ว`],ï:[`สายล่อฟ้า${S}ปักลงที่ ${SQ(m.to)}`],ü:[`ประตูหมุน${S}เลื่อนไป ${SQ(m.to)}`,`ประตูหมุน${S}หาจุดที่คนเยอะที่สุด`],
          ë:[`Equinox ${S}ลอยไปที่ ${SQ(m.to)}`,`สมดุลขยับ! Equinox ${S}เปลี่ยนตำแหน่ง`],
          ç:[`โซ่วิญญาณ${S}คืบเข้าหาเหยื่อ`,`โซ่${S}ลากไปที่ ${SQ(m.to)}`],ø:[`หมากฮอส${S}ไถลไป ${SQ(m.to)}`],ö:[`ฮอส${S}พุ่งทแยงไป ${SQ(m.to)}`],
          h:[`ปืนใหญ่${S}เข็นหามุมยิง`,`ปืนใหญ่${S}ย้ายไป ${SQ(m.to)} ใครอยู่ในแนวระวังไว้!`],x:[`กงล้อไฟ${S}กลิ้งไป ${SQ(m.to)}`],
          w:[`นักรบ${S}บุกขึ้นหน้า`,`นักรบ${S}ดันแนวรบ`],y:[`บาบาเลี่ยน${S}ย่างสามขุมหาเหยื่อ`],l:[`พาลาดิน${S}ตั้งแนวคุ้มกัน`],i:[`แอสซาซิน${S}กระโดดหาจังหวะ`],
          a:[`นักธนู${S}ขยับขึ้นหาตำแหน่งยิง`],c:[`เนโครแมนเซอร์${S}ย่องเข้าหาเหยื่อ`],z:[`พลหอก${S}ตั้งหอกรอ`],s:[`ซัมมอนเนอร์${S}กระโดดเปลี่ยนตำแหน่ง`],u:[`ทหารคืนชีพ${S}เดินหน้าก่อนจะล้ม`],
          p:m.flag==='b'&&steps===3?[`เบี้ย${S}พุ่งไป 3 ช่องรวด!`]:G.v.W>8?[`กองทัพเบี้ย${S}เดินหน้า!`,`เบี้ย${S}ดันขึ้นไปที่ ${SQ(m.to)}`]:[`เบี้ย${S}ยึดพื้นที่เพิ่ม`,`เบี้ย${S}ดันขึ้นไปที่ ${SQ(m.to)}`],
        };
        add(pick(lines[t]||[`${pc}ขยับไป ${SQ(m.to)}`]),0);
      }
    }
  }
  return{m,mover,san,check,mate,capT,prio:L.reduce((a,l)=>Math.max(a,l.p),-1),lines:L};
}

/* ---------- Voice (the browser's own Thai speech, when the device has one) ---------- */
const Voice={ok:'speechSynthesis' in window,v:null,checked:false,pri:-1,
  init(){
    if(!this.ok){renderVoiceNote();return}
    const pickV=()=>{const vs=speechSynthesis.getVoices();this.v=vs.find(x=>/^th([-_]|$)/i.test(x.lang))||null;this.checked=vs.length>0;renderVoiceNote()};
    pickV();speechSynthesis.addEventListener('voiceschanged',pickV);
  },
  busy(){return this.ok&&settings.voice&&!!this.v&&(speechSynthesis.speaking||speechSynthesis.pending)},
  say(text,p){
    if(!this.ok||!this.v||!settings.voice||G.mode!=='bvb')return;
    text=text.replace(/\[\[[^\]]*\]\]/g,'').replace(/\s+/g,' ').trim();if(!text)return;
    if(speechSynthesis.speaking||speechSynthesis.pending){if(p<2&&p<=this.pri)return;speechSynthesis.cancel()}
    const u=new SpeechSynthesisUtterance(text);u.voice=this.v;u.lang=this.v.lang;
    u.rate=p>=2?1.12:1.04;u.pitch=p>=2?1.15:1;this.pri=p;u.onend=u.onerror=()=>{this.pri=-1};
    speechSynthesis.speak(u);
  },
  stop(){if(this.ok)speechSynthesis.cancel();this.pri=-1},
};
function renderVoiceNote(){
  $('#voiceNote').textContent=!Voice.ok?'เครื่องนี้ไม่รองรับเสียงพูด':Voice.checked&&!Voice.v?'ไม่พบเสียงภาษาไทยในเครื่องนี้':'';
}

/* ---------- Commentator feed ---------- */
const castEl=$('#cast');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmtLine=t=>esc(t).replace(/\[\[([^\]]*)\]\]/g,'<b class="sqn">$1</b>');
const Caster={lastPly:-9,lastSum:0,flags:{},
  reset(){this.lastPly=-9;this.lastSum=0;this.flags={};castEl.innerHTML='';Voice.stop()},
  line(t,p){
    const li=document.createElement('li');li.className='p'+p;
    const n=G.hist.length;
    li.innerHTML=`<span class="ply">${n?trio()?`${G.hist[n-1].fen.split(' ')[5]}${G.hist[n-1].mover==='w'?'.':'...'}`:`${Math.ceil(n/2)}${n%2?'.':'...'}`:''}</span><span class="txt">${fmtLine(t)}</span>`;
    castEl.appendChild(li);while(castEl.children.length>60)castEl.firstChild.remove();
    castEl.scrollTo({top:castEl.scrollHeight,behavior:'smooth'});
    this.lastPly=n;
  },
  say(lines){
    if(!lines.length)return;
    for(const l of lines)this.line(l.t,l.p);
    const top=lines.slice().sort((a,b)=>b.p-a.p),minP=settings.speed==='fast'?2:0;
    const spoken=top.filter(l=>l.p>=minP).slice(0,2);
    if(spoken.length)Voice.say(spoken.map(l=>l.t).join(' '),spoken[0].p);
  },
  intro(){
    const war=G.variant==='war',w=LEVELS[G.levels.w-1].name,b=LEVELS[G.levels.b-1].name;
    let t=war?`ยินดีต้อนรับสู่สนาม Totally War! กระดาน 16 คูณ 16 กองทัพสองเท่า! บอทขาวระดับ${w} ปะทะบอทดำระดับ${b}`
      :`ยินดีต้อนรับสู่ศึกหมากรุก! บอทขาวระดับ${w} ปะทะบอทดำระดับ${b} ใครจะชนะ ไปลุ้นกัน!`;
    if(trio())t=`ศึกสามราชา! บอทขาวระดับ${w}มี ${[...G.kings].map(kingName).join(' ')} เดินได้ตาละ 2 ครั้ง ปะทะกองทัพ 37 ตัวของบอทดำระดับ${b} ราชาฝ่ายไหนหมดก่อนแพ้!`;
    else if(isle())t=`ยินดีต้อนรับสู่เกาะจม! บอทขาวระดับ${w} ปะทะบอทดำระดับ${b} ขอบกระดานจะจมทุก ${C.TIDE} ครั้งเดิน ใครหนีน้ำทันบ้าง ไปดูกัน!`;
    else if(siege())t=`ศึกชิงบัลลังก์เริ่มแล้ว! บอทขาวระดับ${w}ยกทัพใหญ่มาตีปราสาทของบอทดำระดับ${b} ถ้าต้านครบ ${siege().N} ตา ปราสาทรอด!`;
    else if(G.pick)t+=' วันนี้สองบอทแบนและเลือกทัพกันเองแบบ Pick Lock ดูซิว่าใครจัดทัพได้คมกว่า!';
    else if(G.botRand==='fair')t+=' วันนี้ทัพจาก My Kingdom เจอกับทัพสุ่มที่ราคาไม่เกินกัน!';
    else if(G.botRand==='rand')t+=' วันนี้บอททั้งสองสุ่มจัดทัพมาเอง ทหารจ้างเพียบ!';
    else if(G.army&&/[^RNBQKP]/.test(K.army[armyVar(G.variant)]+K.front[armyVar(G.variant)]))t+=' วันนี้ทหารจ้างจาก My Kingdom ลงสนามด้วย!';
    this.say([{t,p:2}]);
  },
  end(){
    const o=G.over;if(!o||o.reason==='mate')return;
    const t=o.reason==='timeout'?(o.winner?`หมดเวลา! บอท${side(o.winner)}ชนะไป!`:'หมดเวลา แต่หมากไม่พอจะรุกจน เกมนี้เสมอ'):
      {kings:`ราชาหมดแล้ว! บอท${o.winner?side(o.winner):''}ชนะไป!`,wiped:`หมดทั้งกระดาน! บอท${o.winner?side(o.winner):''}ชนะไป!`,share:trio()?`จบเกม! ${shareTxt()} ${o.winner?`บอท${side(o.winner)}ชนะไป!`:'เท่ากันพอดี เกมนี้เสมอ!'}`:'',drown:`คิง${o.winner?side(o.winner==='w'?'b':'w'):''}หนีน้ำไม่ทัน! บอท${o.winner?side(o.winner):''}ชนะไป!`,points:o.winner?`ครบเวลา! นับแต้มหมาก บอท${side(o.winner)}ชนะไป!`:'ครบเวลา! แต้มหมากเท่ากันพอดี เกมนี้เสมอ!',throne:'บัลลังก์แตกแล้ว! ฝ่ายบุกยึดปราสาทได้สำเร็จ!',held:'หมดเวลาบุก! ปราสาทยังยืนหยัด ฝ่ายป้องกันชนะ!',nomove:`ไม่มีตาให้เดินแล้ว! บอท${o.winner?side(o.winner):''}ชนะไป!`,perp:`รุกวนครบ 3 ครั้ง ฝ่ายที่รุกแพ้! บอท${o.winner?side(o.winner):''}ชนะ!`,stalemate:'อับ! ไม่มีตาเดินแต่ไม่ได้ถูกรุก เกมนี้เสมอ!',insufficient:'หมากเหลือไม่พอจะรุกจน เสมอกันไป',fifty:'ครบ 50 ตาไม่มีใครกินหรือเดินเบี้ย เสมอ!',repetition:'ตำแหน่งซ้ำ 3 ครั้ง ต่างฝ่ายต่างไม่ยอม เสมอ!'}[o.reason]||'จบเกมแล้ว';
    this.say([{t,p:3}]);
  },
};

/* ---------- Motion: piece flight, capture bursts, camera ---------- */
const camEl=$('#cam'),bannerEl=$('#banner'),wrapEl=$('#boardWrap');
const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const pieceEl=sq=>boardEl.querySelector(`[data-sq="${sq}"] .pc`);
const sqEl=sq=>boardEl.querySelector(`[data-sq="${sq}"]`);
/* a Void Monarch's change of phase, in ms after the piece lands: the chains burst, the colour starts to go, and how long a second one waits */
const PH={burst:550,fade:200,gap:900};
/* Luminosity's skills take their time (ms). Prism's crystals land PZ.step apart, the great one PZ.last after the first, at any speed, as in its sound */
const EQ_SAY={Y:['yang','THE POSITIVE','The Positive, that you\'ve taken'],V:['heng','THE EQUINOX','The Equinox, Everything from everywhere, even from nothing'],O:['yin','THE NEGATIVE','The Negative, that you\'ve granted'],Z:['wu','THE ZERO','And you, now having it all, bring yourself close to The ZERO'],w:['heng','EQUINOX AWAKENED','THE FINAL TRIAL']};
const LURE_MS=560; /* a rod's sparks to those it taunts */
const SKILL_MS={K:2300,l:1150,Q:900,Y:1900,O:1800,V:3500,Z:3500,U:880,C:900,X:980,S:760,E:760,H:680,W:1520,R:1520,N:1440,L:920,P:1040},PZ={step:70,last:740};
const ARISE_MS=1500,SHED_MS=900; /* a piece awakens; it loses its Awakened form */
const WAKE_MS=2600,wakeAt=p=>p.delay+p.dur*1.12; /* Equinox awakening, after the skill that did it */
const skillTail=(f,dur)=>f==='V'||f==='Z'?dur*1.2:f==='Y'||f==='O'?dur*1.3:f==='P'?dur*.4+PZ.last+420:f==='W'?dur*1.6:SKILL_MS[f]?dur*1.3:0;
const SHOT_MS=900,shot=m=>(m.flag==='c'||m.flag==='t')&&C.typ(m.piece)==='h'&&!!m.captured; /* a cannon taking: the ball flies first, then the cannon follows */
const jumpMs=m=>210+270*m.caps.length; /* a draughtsman: one hop after another */
const PIN_AT=90,pinAt=p=>p.delay+p.dur*.86+PIN_AT,JAIL_MS=1000; /* the plates close on a flanked piece; a caged one is carried off to its king */
const DRAG_AT=130,dragAt=p=>p.delay+p.dur*.86+DRAG_AT+(p.pinch?330:0)+(p.boom?BOOM_AT+120:p.land?LAND_AT:0); /* when a dead chain pulls down what it held */
const SINK_AT=120,SINK_MS=1900; /* ms from the piece landing to the first square going under, and until the water is still */
const LAND_AT=170; /* ms from the side's own piece landing to the anvil striking */
const BOOM_AT=180; /* ms from the last piece landing to the blast */
/* a saturn's move (or a mimic's that copies one) over the side of the board: [files, ranks] it runs, as if the board went on; null when it stays on */
function orbit(m){
  const t=C.typ(m.piece);if(m.flag&&C.SPEC[m.flag]||t!=='o'&&!(t==='e'&&G.v.kd&&G.st.mi[C.isW(m.piece)?'w':'b']==='o'))return null;
  const W=G.v.W,ray=G.v.OS[m.from].find(y=>y.includes(m.to));if(!ray)return null;
  const n=ray.indexOf(m.to)+1,d=(ray[0]%W-m.from%W+W)%W,f=(d===0?0:d===1?1:-1)*n,x=m.from%W+f;
  return x>=0&&x<W?null:[f,((m.to/W)|0)-((m.from/W)|0)];
}
const phaseTime=(ph,land)=>ph.length?land+(ph.length>1?PH.gap:0)+(ph.at(-1)[2]===2?PH.burst+850:PH.fade+1500):0;
const Show={timers:[],lastZoom:-99,
  reset(){this.timers.forEach(clearTimeout);this.timers=[];this.endPhase();Zoom.out();camEl.style.transform='';wrapEl.classList.remove('zoomed');bannerEl.classList.remove('show');this.lastZoom=-99},
  later(fn,ms){this.timers.push(setTimeout(fn,ms))},
  plan(m,ev,ph=[],trap=null,sp=[],boom=null){
    if(reducedMotion())return{m,ev,dur:0,delay:0,hold:0,zoom:false,banner:false,total:0};
    const bvb=G.mode==='bvb',f=bvb?({slow:1.5,normal:1.2,fast:.6}[settings.speed]||1.2):1;
    const W=G.v.W,orb=orbit(m),dist=orb?Math.max(Math.abs(orb[0]),Math.abs(orb[1])):Math.max(Math.abs(m.from%W-m.to%W),Math.abs(((m.from/W)|0)-((m.to/W)|0)));
    const big='VZ'.includes(m.flag||'-'),dur=Math.round((shot(m)?SHOT_MS:m.flag==='J'?jumpMs(m):SKILL_MS[m.flag]||240+Math.min(dist,8)*22)*(big?f<1?.7:1:f));
    const zoom=bvb&&!ph.length&&!'YVOZ'.includes(m.flag||'-')&&settings.cam&&settings.speed!=='fast'&&ev.prio>=2&&(ev.prio>=3||G.hist.length-this.lastZoom>=4);
    if(zoom)this.lastZoom=G.hist.length;
    const delay=zoom?560:0,hold=zoom?(settings.speed==='slow'?1900:1400):0;
    const banner=bvb&&ev.prio>=2&&settings.speed!=='fast';
    return{m,ev,dur,delay,hold,zoom,banner,ph,trap,sp,boom,total:Math.max(boom?delay+dur*.86+BOOM_AT+950:0,trap?delay+dur*.86+(trap.dead?900:650):0,sp.length?delay+dur*.86+480:0,delay+dur+hold+(zoom?560:0)+(ev.mate?900:0),phaseTime(ph,delay+dur*.86),delay+skillTail(m.flag,dur))};
  },
  /* the horde's turn: every zombie steps at once, the bitten vanish, then the new ones climb out */
  swarm(p){
    const n=p.hn,d=p.dur,sp=q=>.75+((q*37)%11)/40;
    for(const[a,b]of n.mv)this.slide(a,b,d*sp(b),0,false);
    for(const[a,b]of n.lg)this.lunge(a,b,d,0);
    for(const[q,x]of n.gone){this.vanish(q,x,d*.7,VAL[C.typ(x)]>=3||C.typ(x)==='i');this.ring(q,d*.74,'cap')}
    for(const q of n.inf){this.rise(q,d*1.1);this.ring(q,d*1.1,'grave')}
    n.rise.forEach((q,i)=>{this.climb(q,d*.8+i*40);this.ring(q,d*.8+i*40,'grave')});
    if(n.boom)this.later(()=>this.shake(),d*.8);
    if(n.king>=0){for(const q of n.bite)this.lunge(q,n.king,420,d+260);this.later(()=>this.shake(),d+450);this.ring(n.king,d+450,'cap');this.topple(d+470)}
  },
  climb(q,at){const el=pieceEl(q);if(el)el.animate([{transform:'translateY(70%) rotate(-12deg)',clipPath:'inset(-20% -20% 78% -20%)'},{transform:'translateY(34%) rotate(9deg)',clipPath:'inset(-20% -20% 38% -20%)',offset:.5},{transform:'none',clipPath:'inset(-20% -20% -20% -20%)'}],{duration:480,delay:at,easing:'ease-out',fill:'backwards'})},
  run(p){
    const{m,ev,dur,delay}=p;this.caged=p.jail&&dur?p.jail.map(x=>x.sq):[];if(p.ln0)p.free=unbound(p.ln0);
    if(p.zoom){this.zoomTo(m.from,m.to);this.later(()=>this.zoomOut(),delay+dur+p.hold)}
    if(p.banner&&ev.lines.length){const top=ev.lines.slice().sort((a,b)=>b.p-a.p)[0].t;this.banner(top,delay+dur*.5,dur*.5+p.hold+600)}
    if(!dur)return;
    if(p.sunk)this.sink(p.sunk,delay+dur*.86+SINK_AT);
    if(G.over&&G.over.reason==='drown')this.under(G.st.turn==='w'?G.st.kw:G.st.kb,delay+dur+(p.sunk?1100:300));
    (p.ph||[]).forEach((x,i)=>this.phase(x,delay+dur*.86+(i?PH.gap:0)));
    for(const d of p.dec||[])this.vanish(d[0],d[2][1],delay+dur+150,false);
    if(p.bump>=0&&!(p.land&&p.land.sq===p.bump)){const a=m.piece===m.piece.toUpperCase()?'i':'I';this.vanish(p.bump,a,delay+dur*.85,true);this.ring(p.bump,delay+dur*.86,'cap')}
    const fall=LAND_AT+(p.boom?BOOM_AT+300:0);
    if(p.hn){this.swarm(p);if(p.mn)this.void(p);return}
    if(p.trap)this.snap(p.trap,m,dur,delay+(p.land&&p.trap.sq===p.land.sq?fall+90:0));
    if(p.land)this.fall(p,delay+dur*.86+fall);
    for(let i=0;i<(p.sp||[]).length;i+=2){const q=p.sp[i],pk=p.pinch&&p.pinch.find(x=>C.typ(x.piece)==='m'&&cheb(x.sq,q)<=1);if(pk){this.spawn(pk.sq,q,pinAt(p)+230+i*35);continue}const o=[m.to,m.capSq,m.via].find(x=>x>=0&&cheb(x,q)===1);if(!i&&o>=0)this.ring(o,delay+dur*.84,'slime');this.spawn(o>=0?o:q,q,delay+dur*.86+i*35)}
    const f=m.flag;
    for(const[q,t]of p.morph||[])this.morph(q,t,delay+dur*.86);
    if(p.boom)this.blast(p,delay+dur*.86+BOOM_AT);
    if(p.pinch)this.pinched(p);
    if(p.drag)this.dragged(p);
    for(const x of p.free||[])this.unlink(x,delay+dur*.8);
    for(const e of boardEl.querySelectorAll('.chl'))if(f==='C'?+e.dataset.a===m.from:[+e.dataset.a,+e.dataset.b].includes(m.to)){if(f==='C')this.bindc(e,p);else e.animate([{opacity:0},{opacity:0,offset:.86},{}],{duration:delay+dur})}
    if(p.woke)this.awaken(p.woke.sq,wakeAt(p));
    if(p.mn)this.void(p);
    if(f==='K')return;
    if('YVOZ'.includes(f||'-')){this.eqx(p);if(ev.mate)this.topple(delay+dur+350);return}
    if(p.lure)this.bolts(p.lure,delay+dur*(p.drop?0:.9));
    if(f==='S'){this.rocket(m,dur,delay);return}
    if(f==='l'){this.hurl(p);if(ev.mate)this.topple(delay+dur+350);return}
    if(f==='Q'){this.revolve(m,dur,delay);if(ev.mate)this.topple(delay+dur+350);return}
    if(f==='E'){this.law(m,dur,delay);return}
    if(f==='X'){this.deal(m,dur,delay);return}
    if(f==='U'){this.release(m,dur,delay);return}
    if(f==='C'){this.ring(m.from,delay,'pr');this.pop(m.from,delay);return}
    if(f==='J'){this.hops(p);if(ev.mate)this.topple(delay+dur+350);return}
    if(shot(m)){this.shell(p);return}
    if(f==='p'&&m.from===m.to){this.pop(m.from,delay);return}
    if(f==='F'){this.ring(m.from,delay,'cap');this.pop(m.from,delay);return}
    if(f==='H'){this.pull(m,dur,delay);this.pop(m.from,delay);this.slide(m.via,m.to,dur*.6,delay+dur*.34,false);this.ring(m.to,delay+dur*.9,'land');return}
    if(p.trap&&p.trap.dead&&!m.captured)return;
    if(f==='T'){this.ring(m.from,delay,'pr');if(seeTr(C.isW(m.piece)?'w':'b')){const e=sqEl(m.to)&&sqEl(m.to).querySelector('.trap');if(e)e.animate([{opacity:0,transform:'translateY(-60%) scale(1.5)'},{opacity:1,transform:'none',offset:.6},{opacity:1,transform:'scale(1.15,.8)',offset:.75},{opacity:1,transform:'none'}],{duration:dur*1.2,delay:delay+120,easing:'ease-in',fill:'backwards'})}return}
    if(f==='M'){this.vanish(m.to,m.piece,delay+dur*.7,false);this.slide(m.from,m.to,dur,delay,true);this.pop(m.to,delay+dur);this.ring(m.to,delay+dur*.86,'slime');return}
    if(f==='i'){this.ring(m.from,delay,'warp');this.vanish(m.from,m.piece,delay+80,false);if(m.to!==m.from&&seeHid(C.isW(m.piece)?'w':'b'))this.blink(m.to,delay+dur*.5);return}
    if(f==='v'){if(seeHid(C.isW(m.piece)?'w':'b'))this.slide(m.from,m.to,dur,delay,false);return}
    if(f==='j'){this.lunge(m.from,m.to,dur*.7,delay);this.ring(m.to,delay+dur*.45,'warp');return}
    if(f==='u'){this.ring(m.from,delay,'warp');this.blink(m.to,delay+dur*.4);this.ring(m.to,delay+dur*.4,'warp');return}
    if(f==='d'&&p.sac){this.lunge(m.from,m.to,dur*.7,delay);this.ring(m.to,delay+dur*.45,'warp');this.vanish(p.sac[0],p.sac[1],delay+dur*.5,true);this.ring(p.sac[0],delay+dur*.5,'cap');return}
    if(f==='d'){this.vanish(m.from,m.piece,delay+dur*.35,true);this.ring(m.from,delay+dur*.35,'cap');this.ring(m.to,delay+dur*.5,'warp');return}
    if(f==='z'){this.ring(m.from,delay,'pr');this.ring(m.to,delay+140,'warp');return}
    if(f==='W'){
      const T=[m.to];if(m.capSq>=0)T.unshift(m.capSq);
      this.lum(m,dur,delay);T.forEach((q,i)=>{this.vanish(q,i===T.length-1?m.captured:m.cap1,delay+dur*.75+i*70,true);this.ring(q,delay+dur*.75+i*70,'lum')});this.pop(m.from,delay);this.later(()=>this.shake(),delay+dur*.75);return}
    if(f==='R'){this.lum(m,dur,delay);this.pop(m.from,delay);this.vanish(m.to,m.captured,delay+dur*.8,true);this.ring(m.to,delay+dur*.8,'lum');this.later(()=>this.shake(),delay+dur*.8);return}
    if(f==='N'){this.lum(m,dur,delay);this.pop(m.from,delay);this.later(()=>this.shake(),delay+dur*.55);this.vanish(m.to,m.captured,delay+dur*.55,true);this.ring(m.to,delay+dur*.55,'lum');return}
    if(f==='P'){this.lum(m,dur,delay);this.pop(m.from,delay);return}
    if(f==='L'){this.lum(m,dur,delay);this.ring(m.from,delay,'lum');this.slide(m.from,m.to,dur*.55,delay+dur*.2,false);this.ring(m.to,delay+dur*.7,'lum');return}
    if(f==='G'){this.ring(m.from,delay,'pr');return}
    if(f==='D'||f==='A'){this.ring(m.from,delay,'pr');this.ring(m.to,delay+140,'pr');return}
    if(f==='B'){this.lunge(m.from,m.to,dur*.7,delay);if(m.captured==='{'){this.ring(m.to,delay+dur*.45,'cap');this.dust(m.to,delay+dur*.45);this.crack(m.to,delay+dur*.45)}else this.ring(m.to,delay+dur*.45,'pr');return}
    if(f==='f'){this.ring(m.from,delay,'pr');this.ring(m.to,delay+140,'raise');return}
    if(f==='o'){this.lunge(m.from,m.via,dur*.7,delay);this.vanish(m.to,m.captured,delay+dur*.45,true);this.ring(m.to,delay+dur*.45,'cap');return}
    if(f==='x'){this.blink(m.to,delay+dur*.25);this.vanish(m.to,m.captured,delay+dur*.3,true);this.ring(m.to,delay+dur*.4,'cap');return}
    if(f==='a'){this.ring(m.from,delay,'pr');this.ring(m.to,delay+120,'pr');return}
    if(f==='s'){this.arrow(m.from,m.to,dur*.8,delay);this.vanish(m.to,m.captured,delay+dur*.8,true);this.ring(m.to,delay+dur*.8,'cap');return}
    if(f==='g'){this.ring(m.from,delay,'raise');this.rise(m.to,delay+dur*.4);this.ring(m.to,delay+dur*.4,'raise');return}
    if(f==='r'){this.ring(m.from,delay,'raise');this.vanish(m.to,m.captured,delay+dur*.35,true);this.rise(m.to,delay+dur*.55);this.ring(m.to,delay+dur*.55,'raise');return}
    if(f==='t'){this.lunge(m.from,m.capSq>=0?m.capSq:m.to,dur*.7,delay);if(m.cap1)this.vanish(m.capSq,m.cap1,delay+dur*.35,true);this.vanish(m.to,m.captured,delay+dur*.45,true);this.ring(m.to,delay+dur*.45,'cap');return}
    if(f==='m'){
      this.ring(m.from,delay,'pr');
      const q=[[m.sum[0],m.sum[1]]];if(m.sum[2]>=0)q.push([m.sum[2],m.sum[3]]);
      q.forEach(([a,b],i)=>{const at=delay+i*160;this.ring(a,at,'warp');this.blink(b,at+dur*.45);this.ring(b,at+dur*.45,'warp')});
      return;
    }
    if(f==='h'||f==='w'){this.ring(m.from,delay,'warp');this.blink(m.to,delay+dur*.45);this.ring(m.to,delay+dur*.45,'warp');return}
    const o=orbit(m);
    if(C.typ(m.piece)==='x')this.blaze(p);
    if(!p.drop&&!(p.trap&&p.trap.dead)){if(o)this.round(m,o,dur,delay);else this.slide(m.from,m.to,dur,delay,C.typ(m.piece)==='n')}
    if(m.flag==='k')this.slide(m.to+1,m.to-1,dur,delay,false);
    if(m.flag==='q')this.slide(m.to-2,m.to+1,dur,delay,false);
    if(m.captured)this.vanish(m.flag==='e'?m.capSq:m.to,m.captured,delay+dur*.8,G.mode==='bvb'||VAL[C.typ(m.captured)]>=3);
    this.ring(m.to,delay+dur*.84,m.captured?'cap':m.promo?'pr':'land');
    if(m.captured==='{')this.dust(m.to,delay+dur*.84);
    if(siege()&&C.isW(m.piece)&&siege().T.includes(m.to))this.ring(m.to,delay+dur+120,'pr');
    if(m.promo)this.pop(m.to,delay+dur);
    if(G.mode==='bvb'&&(ev.capT==='q'||ev.mate))this.later(()=>this.shake(),delay+dur*.84);
    if(ev.mate)this.topple(delay+dur+350);
  },
  /* ---- Equinox. Its light is black and white, drawn in square units over the board (el) and under the pieces (low) ---- */
  eqStage(delay,life){
    const W=G.v.W,H=G.v.H,NS='http://www.w3.org/2000/svg',host=boardEl;
    const mk=c=>{const e=document.createElementNS(NS,'svg');e.setAttribute('viewBox',`0 0 ${W} ${H}`);e.setAttribute('class','eqfx '+c);e.setAttribute('aria-hidden','true');host.appendChild(e);return e};
    const low=mk('low'),el=mk('eqt'),tm=setTimeout(()=>{low.remove();el.remove()},delay+life),at=q=>{const d=disp(q);return[d%W+.5,((d/W)|0)+.5]};
    /* a drawing (made round 0 0) put at x y; what comes back is what to move */
    const put=(h,x,y,s,html,cls,rot)=>{const g=document.createElementNS(NS,'g'),i=document.createElementNS(NS,'g');g.setAttribute('transform',`translate(${x} ${y})${rot?` rotate(${rot})`:''} scale(${s})`);if(cls)i.setAttribute('class',cls);i.innerHTML=html;g.appendChild(i);h.appendChild(g);return i};
    const go=(e,k,d,t,ez)=>e.animate(k,{duration:Math.max(60,d),delay:delay+t,easing:ez||'ease-out',fill:'both'});
    /* along a way: fn(0..1) gives [x, y, size, opacity], in square units from 0 0 */
    const run=(e,fn,d,t,n=30)=>go(e,Array.from({length:n+1},(_,i)=>{const[x,y,s=1,o=1,r=0]=fn(i/n);return{transform:`translate(${x.toFixed(3)}px,${y.toFixed(3)}px) rotate(${r.toFixed(1)}deg) scale(${Math.max(.001,s).toFixed(3)})`,opacity:o}}),d,t,'linear');
    const veil=(k,d,t,c='dim')=>go(put(low,0,0,1,`<rect width="${W}" height="${H}"/>`,c),k,d,t);
    /* the colours of the board turn over for an instant */
    const flip=(t,d=130)=>{const f=document.createElement('i');f.className='eqflip';host.appendChild(f);f.animate([{opacity:1},{opacity:1,offset:.7},{opacity:0}],{duration:d,delay:delay+t,easing:'linear'}).onfinish=()=>f.remove()};
    const sign=(k,x,y,s,d,t,big=1.9)=>go(put(el,x,y,s/100,`<path d="${EQG[k]}"/>`,'sign'),[{opacity:0,transform:`scale(${big})`},{opacity:1,transform:'scale(1)',offset:.22},{opacity:1,transform:'scale(1.03)',offset:.7},{opacity:0,transform:'scale(1.16)'}],d,t);
    const wave=(x,y,r,d,t,c='wv')=>go(put(el,x,y,1,`<circle r="${r}"/>`,c),[{opacity:0,transform:'scale(.08)'},{opacity:1,transform:'scale(.3)',offset:.14},{opacity:0,transform:'scale(1)'}],d,t);
    const orb=(dark,h=el,r=.3)=>put(h,0,0,1,`<circle r="${r*1.9}" class="${dark?'gb':'gw'}"/>${eqOrb(r,dark)}<path class="${dark?'sw':'sb'}" d="M0 ${-r*1.5}L${r*.13} ${-r*.13} ${r*1.5} 0 ${r*.13} ${r*.13} 0 ${r*1.5} ${-r*.13} ${r*.13} ${-r*1.5} 0 ${-r*.13} ${-r*.13}z"/>`,'orb');
    const bits=(x,y,n,d,t,far,inn)=>{for(let i=0;i<n;i++){const a=i*137.5*Math.PI/180,q=.35+(i%5)*.13,R=far*(.6+(i%4)*.16),X=Math.cos(a),Y=Math.sin(a),e=put(el,x,y,1,`<path d="M-.16 0L0-.035.2 0 0 .035z"/>`,i%2?'bt':'bt k',0),r=i*137.5,P=(k,s,o)=>({opacity:o,transform:`translate(${(X*k).toFixed(2)}px,${(Y*k).toFixed(2)}px) rotate(${r}deg) scale(${s})`});go(e,inn?[P(R,1,0),{...P(R*.75,1,1),offset:.3},P(q*.2,.2,0)]:[P(q*.4,.4,0),{...P(q,1.2,1),offset:.15},P(R,.4,0)],d*(.8+(i%3)*.15),t+(inn?i*8:0),inn?'ease-in':'cubic-bezier(.1,.7,.4,1)')}};
    return{W,H,el,low,at,put,go,run,veil,flip,sign,wave,orb,bits};
  },
  /* the words of a skill, beside the board's middle on the side away from the piece */
  eqWords(k,sq,at,len){
    if(boardEl.id!=='board')return;const[g,t,s]=EQ_SAY[k],b=document.createElement('div'),up=((disp(sq)/G.v.W)|0)>=G.v.H/2;
    b.className='phfx eqcap'+(up?' up':'');b.setAttribute('aria-hidden','true');b.innerHTML=`<i>${eqSign(g)}</i><p><b>${t}</b><span>${s}</span></p>`;camEl.appendChild(b);
    b.animate([{opacity:0,transform:`translateY(${up?-14:14}px)`},{opacity:1,transform:'none',offset:.1},{opacity:1,transform:'none',offset:.86},{opacity:0,transform:'none'}],{duration:len,delay:at,easing:'ease-out',fill:'both'}).onfinish=()=>b.remove();
  },
  /* a piece carried from another square along fn(0..1) = [x, y, lift] in squares, seen from where it stands now; t0 and t1 when it leaves and lands */
  carry(sq,fn,t0,t1,n=24){
    const e=pieceEl(sq);if(!e)return;e.classList.add('anim');const K=[];
    for(let i=0;i<=n;i++){const[x,y,l=0]=fn(i/n);K.push({transform:`translate(${(x*100).toFixed(1)}%,${((y-l)*100).toFixed(1)}%) scale(${(1+l*.55).toFixed(3)})`,offset:(t0+(t1-t0)*i/n)/t1})}
    e.animate([{...K[0],offset:0},...K],{duration:t1,easing:'linear',fill:'backwards'}).onfinish=()=>e.classList.remove('anim');
  },
  eqx(p){
    const{m,dur:D,delay}=p,f=m.flag,s=this.eqStage(delay,D*1.4),{W,H,low,el,at,put,go,run,veil,flip,sign,wave,orb,bits}=s,[x,y]=at(m.from),T=Math.PI*2,ez=k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2,mix=(a,b,k)=>a+(b-a)*k;
    this.eqWords(f,f==='O'||f==='Y'?m.to:m.from,delay+D*(f==='Z'?.03:.06),f==='Z'?D*.55:Math.max(1900,D*(f==='V'?.8:1.22))); /* the beam is not to be covered */
    const oa=orb(false,f==='Y'?low:el),ob=orb(true,f==='Y'?low:el),spin=(k,r0,r1,n)=>{const a=T*n*k*k,r=mix(r0,r1,k);return[Math.cos(a)*r,Math.sin(a)*r*.62]};
    if(f==='Y'){
      const A=at(m.to),B=at(m.via),dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy),h=Math.min(1.3,.35+L*.2),nx=-dy/L*h,ny=dx/L*h,t0=D*.36,t1=D*.82,cl=(v,m)=>Math.max(.45,Math.min(m-.45,v)); /* two arcs that stay on the board */
      veil([{opacity:0},{opacity:1,offset:.25},{opacity:1,offset:.7},{opacity:0}],D*1.2,0,'dim soft');
      /* out of the orbit to the two pieces, round each, across with them, and home */
      const way=(P,Q,sg)=>k=>{
        if(k<.3){const j=ez(k/.3),c=spin(Math.min(1,k/.18),.55,.8,1.2),w=Math.max(0,1-j*1.6);return[mix(x+c[0]*sg*w,P[0],j),mix(y+c[1]*sg*w,P[1],j),1+.4*j]}
        if(k<.36)return[P[0],P[1],1.4-(k-.3)/.06*.2,1];
        if(k<.82){const j=ez((k-.36)/.46),b=Math.sin(Math.PI*j)*sg;return[cl(mix(P[0],Q[0],j)+nx*b,W),cl(mix(P[1],Q[1],j)+ny*b,H),1.2+.7*Math.sin(Math.PI*j),1]}
        const j=(k-.82)/.18;return[mix(Q[0],x,j),mix(Q[1],y,j),1.2*(1-j)+.3,1-j*j]};
      run(oa,way(A,B,1),D*1.2,0,60);run(ob,way(B,A,-1),D*1.2,0,60);
      this.carry(m.via,k=>{const j=ez(k),b=Math.sin(Math.PI*j);return[cl(A[0]+dx*j+nx*b,W)-B[0],cl(A[1]+dy*j+ny*b,H)-B[1],.16*b]},delay+t0*1.2,delay+t1*1.2);
      this.carry(m.to,k=>{const j=ez(k),b=-Math.sin(Math.PI*j);return[cl(B[0]-dx*j+nx*b,W)-A[0],cl(B[1]-dy*j+ny*b,H)-A[1],-.16*b]},delay+t0*1.2,delay+t1*1.2);
      const cx=(A[0]+B[0])/2,cy=(A[1]+B[1])/2,R=k=>`M${A[0]} ${A[1]}Q${cx+nx*2*k} ${cy+ny*2*k} ${B[0]} ${B[1]}`;
      for(const[k,c]of[[1,'wy'],[-1,'wy k']])go(put(low,0,0,1,`<path pathLength="1" d="${R(k)}"/>`,c),[{strokeDashoffset:1,opacity:0},{strokeDashoffset:1,opacity:1,offset:.28},{strokeDashoffset:0,opacity:1,offset:.6},{strokeDashoffset:0,opacity:0}],D*1.2,0);
      for(const P of[A,B]){wave(P[0],P[1],.95,D*.34,D*.36);wave(P[0],P[1],1.15,D*.4,t1*1.2-20,'wv b');bits(P[0],P[1],8,D*.42,t1*1.2,1)}
      sign('yang',Math.max(1,Math.min(W-1,cx)),Math.max(1,Math.min(H-1,cy)),1.35,D*.62,D*.42);
      this.ring(m.to,delay+t1*1.2,'land');this.ring(m.via,delay+t1*1.2,'land');
    }else if(f==='O'){
      const[a,b]=at(m.to),hit=D*.72;
      veil([{opacity:0},{opacity:1,offset:.25},{opacity:1,offset:.65},{opacity:0}],D*1.2,0,'dim soft');
      const way=sg=>k=>{if(k<.34){const j=ez(k/.34);return[mix(x,a,j)+Math.cos(j*T*.5+(sg>0?0:Math.PI))*mix(.5,.95,j),mix(y,b,j)+Math.sin(j*T*.5+(sg>0?0:Math.PI))*mix(.3,.95,j),1]}
        const j=Math.min(1,(k-.34)/.38),r=.95*(1-j*j),q=T*.5+T*2.2*j*j+(sg>0?0:Math.PI);return[a+Math.cos(q)*r,b+Math.sin(q)*r,1-.45*j,k<.72?1:1-(k-.72)/.08]};
      run(oa,way(1),D,0,70);run(ob,way(-1),D,0,70);
      for(let i=0;i<4;i++)go(put(el,a,b,1,`<circle r="1.25"/>`,i%2?'wv b':'wv'),[{opacity:0,transform:'scale(1.1)'},{opacity:1,transform:'scale(.8)',offset:.35},{opacity:0,transform:'scale(.06)'}],D*.34,D*.3+i*D*.07,'ease-in');
      bits(a,b,16,D*.4,D*.34,1.5,true);
      const e=pieceEl(m.to),mk=sqEl(m.to)&&sqEl(m.to).querySelector('.nulm'),K=(hit+delay)/(delay+D);
      if(e)e.animate([{filter:'none',transform:'none'},{filter:'none',transform:'none',offset:K*.72},{filter:'none',transform:'scale(.93)',offset:K-.01},{filter:'grayscale(1) brightness(2.6)',transform:'scale(1.1)',offset:Math.min(.98,K+.02)},{}],{duration:delay+D});
      if(mk)mk.animate([{opacity:0},{opacity:0,offset:.97},{opacity:1}],{duration:delay+D});
      flip(hit,90);wave(a,b,1.7,D*.42,hit);wave(a,b,1.2,D*.36,hit+70,'wv b');bits(a,b,10,D*.45,hit,1.4);sign('yin',a,b,1.25,D*.52,hit,2.6);
    }else if(f==='V'){
      const X=W/2,Y=H/2,R=Math.min(W,H)*.46,back=D*.4,land=D*.78;
      veil([{opacity:0},{opacity:1,offset:.2},{opacity:1,offset:.68},{opacity:0}],D*1.15,0);
      /* the orbs wind up round Equinox, go out to the ring and drive it round */
      const way=sg=>k=>{const o=sg>0?0:Math.PI;if(k<.2){const c=spin(k/.2,.5,.95,2.5);return[x+c[0]*sg,y+c[1]*sg,1+k]}
        const j=ez(Math.min(1,(k-.2)/.14)),q=T*2.5+o+T*2.6*Math.max(0,k-.2)/.8*(1.3-.3*k),r=mix(.95,R,j),e=k>.76?1-(k-.76)/.12:1,v=k>.76?ez(Math.min(1,(k-.76)/.12)):0;return[mix(mix(x,X,j)+Math.cos(q)*r,x,v),mix(mix(y,Y,j)+Math.sin(q)*r*mix(.62,1,j),y,v),1.2+.8*j*(1-v),Math.max(0,Math.min(1,e*2))]};
      run(oa,way(1),D*1.05,0,96);run(ob,way(-1),D*1.05,0,96);
      const u=k=>(k*R).toFixed(3);let dial=[1,.9,.56,.5].map(k=>`<circle r="${u(k)}"/>`).join('');for(let i=0;i<48;i++)dial+=`<path transform="rotate(${i*7.5})" d="M${u(.9)} 0H${u(i%6?.94:1)}"/>`;for(let i=0;i<8;i++)dial+=`<path class="fl" transform="rotate(${i*45})" d="M${u(.56)} 0L${u(.6)} ${u(-.035)} ${u(i%2?.72:.88)} 0 ${u(.6)} ${u(.035)}z"/>`;
      const sg4=['yang','yin','heng','wu'].map((k,i)=>`<path class="fl" transform="rotate(${i*90+22.5}) translate(0 ${u(-.73)}) scale(${(R*.0026).toFixed(5)})" d="${EQG[k]}"/>`).slice(0,eqSeen()?4:3).join('');
      go(put(low,X,Y,1,dial+sg4,'dial'),[{opacity:0,transform:`translate(${(x-X).toFixed(3)}px,${(y-Y).toFixed(3)}px) scale(.04) rotate(0deg)`},{opacity:1,transform:'translate(0,0) scale(1) rotate(60deg)',offset:.24},{opacity:1,transform:'translate(0,0) scale(1) rotate(420deg)',offset:.72},{opacity:0,transform:'translate(0,0) scale(1.12) rotate(440deg)'}],D*1.1,D*.12,'cubic-bezier(.4,0,.5,1)');
      for(let i=0;i<3;i++)wave(X,Y,R*1.5,D*.3,D*.2+i*D*.05,i%2?'wv b':'wv');
      /* everyone up, a turn round the middle of the board, and down where they now belong */
      const go2=new Map(C.permMap(m.perm).map(([a,b])=>[b,a])),them=C.isW(m.piece)?'b':'w',t0=delay+D*.3,t1=delay+land;
      for(const q of G.st.pl[them]){
        if(G.st.board[q]==='{')continue;const[tx,ty]=at(q),o=at(go2.has(q)?go2.get(q):q),r0=Math.hypot(o[0]-X,o[1]-Y),r1=Math.hypot(tx-X,ty-Y),a0=Math.atan2(o[1]-Y,o[0]-X);let a1=Math.atan2(ty-Y,tx-X);while(a1<a0)a1+=T;a1+=T;
        this.carry(q,k=>{const up=Math.min(1,k/.2),dn=k>.88?1-(k-.88)/.12:1,j=ez(Math.max(0,Math.min(1,(k-.2)/.68))),r=mix(r0,r1,j)*(1-.3*Math.sin(Math.PI*j)),g=mix(a0,a1,j);return[X+Math.cos(g)*r-tx,Y+Math.sin(g)*r-ty,.42*Math.min(ez(up),dn*dn)]},t0,t1,40);
        const e=pieceEl(q);if(e)e.animate([{},{transform:'translate(0,6%) scale(1.14,.82)',offset:.3},{transform:'translate(0,-5%) scale(.96,1.05)',offset:.6},{}],{duration:300,delay:t1});
        this.ring(q,t1,'land');
      }
      /* the space tears: colours turned over, cracks from the middle, splinters */
      flip(back,150);flip(back+D*.09,90);flip(back+D*.2,120);
      let cr='';for(let i=0;i<9;i++){let r=.15,g=i*40+(i%3)*9,d=`M${(Math.cos(g*T/360)*r).toFixed(2)} ${(Math.sin(g*T/360)*r).toFixed(2)}`;while(r<R*1.35){r+=.55+(i*7+r*3)%1*.5;g+=((i*31+Math.round(r*17))%25)-12;d+=`L${(Math.cos(g*T/360)*r).toFixed(2)} ${(Math.sin(g*T/360)*r).toFixed(2)}`}cr+=`<path pathLength="1" d="${d}"/>`}
      go(put(el,X,Y,1,cr,'crk2'),[{strokeDashoffset:1,opacity:1},{strokeDashoffset:0,opacity:1,offset:.25},{strokeDashoffset:0,opacity:1,offset:.7},{strokeDashoffset:0,opacity:0}],D*.42,back);
      this.later(()=>this.shake(),delay+back);this.later(()=>this.shake(),t1);
      flip(land,80);wave(X,Y,R*1.7,D*.3,land);wave(X,Y,R*1.2,D*.26,land+90,'wv b');bits(X,Y,22,D*.3,land,R*1.2);
      sign('heng',X,Y,Math.min(W,H)*.62,D*.42,land-40,1.5);
    }else{
      const N=put(low,0,0,1,'',''),dx=m.to%W-m.from%W,dy=((m.to/W)|0)-((m.from/W)|0),fire=D*.56,[sx,sy]=at(m.to),[vx,vy]=at(m.via),ux=sx-x,uy=sy-y,ox=(vx-sx)/2,oy=(vy-sy)/2,X=x+ux*.5+ox,Y=y+uy*.5+oy,far=C.beam(G.v,m).slice(-2).map(at)[0],len=Math.abs((far[0]-sx)*ux+(far[1]-sy)*uy)+1,ang=Math.atan2(uy,ux)*180/Math.PI;
      veil([{opacity:0},{opacity:.8,offset:.2},{opacity:.8,offset:.38},{opacity:1,offset:.42},{opacity:1,offset:.47},{opacity:.75,offset:.52},{opacity:.7,offset:.74},{opacity:0}],D*1.12,0,'dim zero');
      /* plus and minus fall into one point */
      const way=sg=>k=>{const j=Math.min(1,k/.62),q=T*4.2*j*j+(sg>0?0:Math.PI),r=j<.35?mix(.55,1.25,j/.35):1.25*(1-ez((j-.35)/.65));return[x+Math.cos(q)*r,y+Math.sin(q)*r*mix(.62,1,j),1.1+.5*j,j<1?1:Math.max(0,1-(k-.62)*8)]};
      run(oa,way(1),D*.5,0,80);run(ob,way(-1),D*.5,0,80);
      go(put(el,x,y,1,'<circle r="1.02"/>','core'),[{opacity:0,transform:'scale(1.7)'},{opacity:1,transform:'scale(1)',offset:.3},{opacity:1,transform:'scale(1.06)',offset:.66},{opacity:1,transform:'scale(.12)',offset:.9},{opacity:0,transform:'scale(.02)'}],D*.36,D*.24);
      go(put(el,x,y,.0135,`<path d="${EQG.wu}"/>`,'sign'),[{opacity:0,transform:'scale(1.7)'},{opacity:1,transform:'scale(1)',offset:.3},{opacity:1,transform:'scale(1.04)',offset:.66},{opacity:0,transform:'scale(.1)',offset:.9},{opacity:0,transform:'scale(.1)'}],D*.36,D*.24);
      bits(x,y,26,D*.3,D*.2,2.6,true);flip(D*.5,90);
      /* the beam: two squares wide, white with a black heart */
      const lay=(w,c)=>go(put(el,X,Y,1,`<rect x="0" y="${-w/2}" width="${len.toFixed(2)}" height="${w}" rx="${w*.08}"/>`,'zr '+c,ang),[{opacity:1,transform:'scale(0,.2)'},{opacity:1,transform:'scale(1,.55)',offset:.1},{opacity:1,transform:'scale(1,1.02)',offset:.2},{opacity:1,transform:'scale(1,.94)',offset:.45},{opacity:1,transform:'scale(1,1)',offset:.66},{opacity:1,transform:'scale(1,.1)',offset:.86},{opacity:0,transform:'scale(1,0)'}],D*.44,fire);
      lay(2.5,'g');lay(1.92,'w');
      let ln='';for(let i=0;i<7;i++){const h=(i-3)*.27+(i%2?.05:-.04);ln+=`<path class="${i%3===1?'k':''}" d="M0 ${h}`;for(let q=.5;q<len;q+=.5)ln+=`L${q} ${(h+(((i*13+q*10)%5)-2)*.018).toFixed(3)}`;ln+=`L${len.toFixed(2)} ${h}"/>`}
      go(put(el,X,Y,1,ln,'zl',ang),[{opacity:0,transform:'scale(0,1)'},{opacity:1,transform:'scale(1,1)',offset:.14},{opacity:1,transform:'scale(1,.9)',offset:.6},{opacity:0,transform:'scale(1,.1)',offset:.86},{opacity:0,transform:'scale(1,0)'}],D*.44,fire);
      go(put(el,X,Y,1,'<path d="M0-3.200L.14-.34 2 0 .14.34 0 3.200-.14.34-2 0-.14-.34z"/>','star'),[{opacity:0,transform:'scale(.1)'},{opacity:1,transform:'scale(1.1)',offset:.12},{opacity:1,transform:'scale(.85)',offset:.5},{opacity:0,transform:'scale(.1,1.3)'}],D*.44,fire-30);
      wave(x,y,3.2,D*.26,fire);wave(x,y,2.200,D*.22,fire+80,'wv b');
      for(const[,z]of p.zap||[]){const[a,b]=at(z[0]),k=((a-X)*ux+(b-Y)*uy)/len,t=delay+fire+D*.05*Math.max(0,k)+40,host=sqEl(z[0]),e=document.createElement('div'),o=t+520;if(!host)continue;e.className='capghost';e.innerHTML=pieceSVG(z[1],z[0]);host.appendChild(e);
        e.animate([{opacity:1,filter:'none',transform:'none'},{opacity:1,filter:'none',transform:'none',offset:t/o},{opacity:1,filter:'brightness(4)',transform:'scale(1.06)',offset:(t+120)/o},{opacity:0,filter:'brightness(6)',transform:'scale(.2,1.7)'}],{duration:o,fill:'forwards'}).onfinish=()=>e.remove()}
      const hits=(p.zap||[]).map(z=>at(z[1][0]));for(const[a,b]of hits)bits(a,b,6,D*.3,fire+D*.26,1.1);
      this.later(()=>this.shake(),delay+fire);this.later(()=>this.shake(),delay+fire+240);
      for(let i=0;i<20;i++){const k=(i*.618)%1*len,h=((i*.382)%1-.5)*1.9,c=ang*Math.PI/180;go(put(el,X+Math.cos(c)*k-Math.sin(c)*h,Y+Math.sin(c)*k+Math.cos(c)*h,1,'<path d="M0-.07L.045 0 0 .07-.045 0z"/>',i%2?'bt':'bt k'),[{opacity:0,transform:'none'},{opacity:1,transform:'translate(0,-.1px)',offset:.2},{opacity:0,transform:`translate(0,${-.9-i%4*.25}px) scale(.4)`}],D*.34,fire+D*.34+i*14)}
    }
  },
  /* all three skills used: 陽 陰 衡 gather over the piece and go into it */
  awaken(sq,at){
    const s=this.eqStage(0,at+WAKE_MS*1.1),[x,y]=s.at(sq),D=WAKE_MS,T=Math.PI*2,hit=at+D*.5;this.eqWords('w',sq,at+D*.3,D*.72);
    s.veil([{opacity:0},{opacity:1,offset:.2},{opacity:1,offset:.6},{opacity:0}],D,at);
    ['yang','yin','heng'].forEach((k,i)=>s.run(s.put(s.el,0,0,1,`<g transform="scale(.0105)"><path d="${EQG[k]}"/></g>`,'sign'),j=>{const e=j<.35?j/.35:1,q=i*T/3-T/4+T*.9*j*j,r=j<.5?1.75:1.75*(1-Math.pow((j-.5)/.5,2));return[x+Math.cos(q)*r,y+Math.sin(q)*r,j<.5?.4+.6*e:Math.max(.1,1-Math.pow((j-.5)/.5,2)*.9),e]},D*.5,at,44));
    s.bits(x,y,20,D*.3,at+D*.24,2.4,true);s.flip(hit,120);
    for(const[i,r]of[3.4,2.6,1.7].entries())s.wave(x,y,r,D*.34,hit+i*80,i%2?'wv b':'wv');
    s.go(s.put(s.el,x,y,1,'<path d="M0-2.600L.13-.3 1.700 0 .13.3 0 2.600-.13.3-1.700 0-.13-.3z"/>','star'),[{opacity:0,transform:'scale(.1)'},{opacity:1,transform:'scale(1.1)',offset:.2},{opacity:0,transform:'scale(.2,1.2)'}],D*.36,hit);
    s.bits(x,y,18,D*.34,hit,2.2);this.later(()=>this.shake(),hit);
    const e=pieceEl(sq);if(e)e.animate([{transform:'none',filter:'none'},{transform:'scale(1.5) translateY(-6%)',filter:'brightness(1.9)',offset:.25},{transform:'none',filter:'none'}],{duration:900,delay:hit,easing:'ease-out'});
  },
  /* ---- Mastery of the Void Monarch. fx draws in square units: low lies on the ground under the pieces, top over them ---- */
  void(p){
    const{mn,m,dur,delay}=p,at=delay+dur*.86;
    if(mn.army){this.army(m,mn.army,dur,delay);return}
    if(mn.woke>=0)this.arise(mn.woke,at);
    for(const[q,x]of mn.shed)this.shed(q,x,m.flag==='j'?delay+dur*.4:at);
    for(const q of mn.gone){const h=sqEl(q),e=pieceEl(q);if(!h||!e||mn.shed.some(x=>x[0]===q))continue;const g=document.createElement('div');g.className='capghost awkg';g.innerHTML=awkSVG(G.st.board[q]);h.appendChild(g);
      e.animate([{opacity:0},{opacity:0}],{duration:at+120});g.animate([{opacity:1},{opacity:1,offset:at/(at+520)},{opacity:0}],{duration:at+520,fill:'forwards'}).onfinish=()=>g.remove()}
  },
  voidStage(life){
    const W=G.v.W,H=G.v.H,NS='http://www.w3.org/2000/svg',mk=c=>{const e=document.createElementNS(NS,'svg');e.setAttribute('viewBox',`0 0 ${W} ${H}`);e.setAttribute('class','vfx '+c);e.setAttribute('aria-hidden','true');boardEl.appendChild(e);return e},low=mk('low'),top=mk('top');
    setTimeout(()=>{low.remove();top.remove()},life);
    const add=(h,t,o,cls)=>{const e=document.createElementNS(NS,t);for(const k in o)e.setAttribute(k,o[k]);if(cls)e.setAttribute('class',cls);h.appendChild(e);return e},go=(e,k,d,t,ez)=>e.animate(k,{duration:Math.max(60,d),delay:t,easing:ez||'ease-out',fill:'both'}),at=q=>{const d=disp(q);return[d%W+.5,((d/W)|0)+.5]};
    /* a crack in the board from x y to X Y, dark with a bright core; it opens from its first end and closes again */
    const crack=(x,y,X,Y,d,t,w=1)=>{
      const L=Math.hypot(X-x,Y-y)||1,n=Math.max(3,Math.round(L*4.5)),nx=(y-Y)/L,ny=(X-x)/L;let D=`M${x} ${y}`;for(let i=1;i<=n;i++){const k=i/n,o=i===n?0:(Math.random()-.5)*.26;D+=`L${(x+(X-x)*k+nx*o).toFixed(3)} ${(y+(Y-y)*k+ny*o).toFixed(3)}`}
      for(const[c,z]of[['ck',.13],['cg',.045]])go(add(low,'path',{d:D,pathLength:1,'stroke-width':z*w},c),[{strokeDashoffset:1,opacity:1},{strokeDashoffset:0,opacity:1,offset:.28},{strokeDashoffset:0,opacity:1,offset:.68},{strokeDashoffset:0,opacity:0}],d,t);
    };
    const bits=(x,y,n,d,t)=>{for(let i=0;i<n;i++){const R=Math.random,a=.03+R()*.05,X=x+(R()-.5)*.6,u=.7+R()*.9,s=(R()-.5)*.7;go(add(top,'path',{d:`M${X} ${y-a*1.7}l${a} ${a*1.7}-${a} ${a*1.7}-${a}-${a*1.7}z`},i%3?'vb':'vb l'),[{opacity:0,transform:'none'},{opacity:1,transform:`translate(${s*.3}px,${-u*.3}px)`,offset:.25},{opacity:0,transform:`translate(${s}px,${-u}px) rotate(${s*300}deg) scale(.4)`}],d*(.7+R()*.5),t+i*22)}};
    return{W,H,low,top,add,go,at,crack,bits};
  },
  /* a piece keeps its old look until t, then stands there awakened: it is lifted, whitens out and drops back in the colours of the Void */
  don(q,t,big){
    const h=sqEl(q),e=pieceEl(q),p=G.st.board[q];if(!h||!e||!p)return;const now=e.innerHTML;h.classList.remove('awk');e.innerHTML=rawSVG(p,skinOf(p));
    this.later(()=>{if(!e.isConnected)return;h.classList.add('awk');e.innerHTML=now},t+170);
    const z=big?1.32:1.2;this.later(()=>{if(e.isConnected)e.animate([{transform:'none',filter:'brightness(1)'},{transform:`translateY(-9%) scale(${z*.94})`,filter:'brightness(1.5) saturate(.4)',offset:.24},{transform:`translateY(-16%) scale(${z})`,filter:'brightness(3.4) saturate(.2)',offset:.4},{transform:`translateY(-12%) scale(${z*.97})`,filter:'brightness(1.5)',offset:.62},{transform:'translateY(3%) scale(1.06,.93)',filter:'brightness(1.1)',offset:.86},{transform:'none',filter:'none'}],{duration:big?760:560,easing:'ease-in-out'})},t-60);
  },
  arise(q,at){
    const s=this.voidStage(at+ARISE_MS+100),[x,y]=s.at(q),{W,H,low,top,add,go,crack,bits}=s,b=y+.34;
    go(add(low,'ellipse',{cx:x,cy:b,rx:.62,ry:.24},'vh'),[{opacity:0,transform:'scale(.1)'},{opacity:1,transform:'scale(1)',offset:.3},{opacity:1,transform:'scale(1.05)',offset:.7},{opacity:0,transform:'scale(1.2)'}],ARISE_MS,at-60);
    /* the floor splits: long and short lines by turns, the long ones fork */
    for(let i=0;i<11;i++){const a=(i*32.7+Math.random()*16)*Math.PI/180,r=i%2?.55+Math.random()*.2:.95+Math.random()*.45,X=x+Math.cos(a)*r,Y=b+Math.sin(a)*r*.55,w=i%2?.4:.6;crack(x+Math.cos(a)*.3,b+Math.sin(a)*.1,X,Y,ARISE_MS*.95,at-40+i*9,w);
      if(!(i%2))for(const k of[-.5,.55]){const c=a+k,f=.3+Math.random()*.2,mx=x+(X-x)*.62,my=b+(Y-b)*.62;crack(mx,my,mx+Math.cos(c)*f,my+Math.sin(c)*f*.6,ARISE_MS*.85,at+70+i*9,.34)}}
    go(add(low,'path',{d:`M${x-.3} ${b}L${x-.4} ${b-1.9}H${x+.4}L${x+.3} ${b}z`},'vl'),[{opacity:0,transform:'scale(.2,.05)'},{opacity:0,transform:'scale(.2,.05)',offset:.12},{opacity:1,transform:'scale(1,1)',offset:.36},{opacity:.7,transform:'scale(.8,1.04)',offset:.6},{opacity:0,transform:'scale(.1,1.1)'}],ARISE_MS*.8,at+90);
    for(const[i,r]of[[0,1],[1,1.5]])go(add(top,'ellipse',{cx:x,cy:b,rx:r,ry:r*.42},'vw'),[{opacity:0,transform:'scale(.1)'},{opacity:1,transform:'scale(.4)',offset:.2},{opacity:0,transform:'scale(1)'}],620,at+360+i*110);
    bits(x,b,16,ARISE_MS*.7,at+240);
    this.don(q,at+190,true);
    this.word(q,'Awakened',at+330);
  },
  /* the word by a piece, in the Monarch's own letters */
  word(q,t,at){this.tag(q,t,at);const e=[...boardEl.querySelectorAll('.sqtag')].pop();if(e){e.classList.add('vd');this.fitTag(e,(disp(q)%G.v.W+.5)*100/G.v.W)}},
  /* a first hit: the form breaks off in splinters, the piece is still there */
  shed(q,p,at){
    const h=sqEl(q),e=pieceEl(q);if(!h||!e)return;const g=document.createElement('div'),T=at+SHED_MS*.6,s=this.voidStage(at+SHED_MS+100),[x,y]=s.at(q);g.className='capghost awkg';g.innerHTML=awkSVG(p);h.appendChild(g);
    e.animate([{opacity:0},{opacity:0}],{duration:at+90});
    g.animate([{opacity:1,transform:'none',filter:'none'},{opacity:1,transform:'none',filter:'none',offset:at/T},{opacity:1,transform:'scale(1.12)',filter:'brightness(2.6) saturate(.3)',offset:(at+90)/T},{opacity:0,transform:'scale(1.4)',filter:'brightness(1.4)'}],{duration:T,easing:'linear',fill:'forwards'}).onfinish=()=>g.remove();
    for(let i=0;i<12;i++){const a=(i*30+10)*Math.PI/180,r=.5+(i%3)*.22,c=.09+(i%4)*.025,X=x+Math.cos(a)*.18,Y=y+Math.sin(a)*.2;
      s.go(s.add(s.top,'path',{d:`M${X-c} ${Y}l${c*1.2}-${c*1.5} ${c} ${c*1.9}z`},i%3?'vb':'vb l'),[{opacity:0,transform:'scale(.4)'},{opacity:1,transform:'none',offset:.1},{opacity:1,transform:`translate(${(Math.cos(a)*r).toFixed(2)}px,${(Math.sin(a)*r-.15).toFixed(2)}px) rotate(${i*50}deg)`,offset:.5},{opacity:0,transform:`translate(${(Math.cos(a)*r*1.2).toFixed(2)}px,${(Math.sin(a)*r+.55).toFixed(2)}px) rotate(${i*95}deg) scale(.6)`}],SHED_MS,at+40)}
  },
  /* the Void Army: the board darkens, cracks run from the king to each of its pieces, and each awakens as its crack arrives */
  army(m,c,D,delay){
    const s=this.voidStage(delay+D+700),{W,H,low,top,add,go,crack,bits,at}=s,[x,y]=at(m.from),b=y+.34,st=G.st,Q=st.pl[c].filter(q=>C.awk(st,q)).map(q=>[q,...at(q)]).sort((a,z)=>Math.hypot(a[1]-x,a[2]-y)-Math.hypot(z[1]-x,z[2]-y)),far=Q.length?Math.hypot(Q.at(-1)[1]-x,Q.at(-1)[2]-y):1,t0=delay+D*.16,run=d=>t0+D*.36*d/Math.max(1,far);
    go(add(low,'rect',{x:0,y:0,width:W,height:H},'vd'),[{opacity:0},{opacity:1,offset:.2},{opacity:1,offset:.72},{opacity:0}],D+420,delay);
    go(add(low,'circle',{cx:x,cy:y,r:1.7},'vg'),[{opacity:0,transform:'scale(.1)'},{opacity:1,transform:'scale(.7)',offset:.2},{opacity:.9,transform:'scale(1.1)',offset:.6},{opacity:0,transform:'scale(1.5)'}],D,delay);
    for(let i=0;i<13;i++){const a=(i*27.7+Math.random()*16)*Math.PI/180,r=.9+(i%3)*.55;crack(x+Math.cos(a)*.3,b+Math.sin(a)*.12,x+Math.cos(a)*r,b+Math.sin(a)*r*.7,D*.9,t0-40,i%2?.6:1)}
    for(const[i,r]of[[0,W*.55],[1,W*.8],[2,W*1.05]])go(add(top,'circle',{cx:x,cy:y,r},'vw'),[{opacity:0,transform:'scale(.03)'},{opacity:1,transform:'scale(.2)',offset:.15},{opacity:0,transform:'scale(1)'}],D*.42,t0+i*130);
    const seen=new Set([m.from]);
    for(const[q,X,Y]of Q){
      const d=Math.hypot(X-x,Y-y),t=run(d);
      /* from the nearest piece already reached, so that the cracks branch instead of all leaving the king */
      let P=[x,b],k=Infinity;for(const o of seen){const[ox,oy]=at(o),e=Math.hypot(ox-X,oy-Y)+(o===m.from?.4:0);if(e<k){k=e;P=[ox,oy+.34]}}seen.add(q);
      crack(P[0],P[1],X,Y+.34,D*.78,Math.max(t0,t-150),.8);
      if(st.vd[q]===3){this.pop(q,t);continue}
      go(add(low,'ellipse',{cx:X,cy:Y+.34,rx:.5,ry:.19},'vh'),[{opacity:0,transform:'scale(.1)'},{opacity:1,transform:'scale(1)',offset:.35},{opacity:0,transform:'scale(1.3)'}],700,t);bits(X,Y+.34,4,700,t+120);this.don(q,t+60,false);
    }
    const k=pieceEl(m.from);if(k)k.animate([{transform:'none',filter:'none'},{transform:'translateY(-14%) scale(1.5)',filter:'brightness(1.8) drop-shadow(0 0 6px #8b81d0)',offset:.3},{transform:'translateY(-10%) scale(1.4)',filter:'brightness(1.3) drop-shadow(0 0 6px #664bd2)',offset:.7},{transform:'none',filter:'none'}],{duration:D*.9,delay,easing:'ease-in-out'});
    this.later(()=>this.shake(),t0);
    if(boardEl.id!=='board')return;
    const w=document.createElement('div'),up=((disp(m.from)/W)|0)>=H/2;w.className='phfx vacap'+(up?' up':'');w.setAttribute('aria-hidden','true');w.lang='en';w.innerHTML='<b>Void Army</b><i>All hail</i>';camEl.appendChild(w);
    w.animate([{opacity:0,transform:'scale(1.25)'},{opacity:1,transform:'none',offset:.2},{opacity:1,transform:'scale(.985)',offset:.78},{opacity:0,transform:'scale(.97)'}],{duration:D*.95,delay:delay+D*.2,easing:'ease-out',fill:'both'}).onfinish=()=>w.remove();
  },
  /* Luminosity's light, drawn over the whole board in square units. Every skill opens the seal under the king; W a dimmed board,
     a burst of light and a ring of slashes that spins round the king, R a charged beam, N one sword from the sky, L a streak with after-images, P nine crystals rising one after another */
  lum(m,dur,delay){
    const W=G.v.W,H=G.v.H,c=q=>{const d=disp(q);return[d%W+.5,((d/W)|0)+.5]},[x,y]=c(m.from),[tx,ty]=c(m.to),f=m.flag,NS='http://www.w3.org/2000/svg';
    const el=document.createElementNS(NS,'svg');el.setAttribute('viewBox',`0 0 ${W} ${H}`);el.setAttribute('class','lumfx');el.setAttribute('aria-hidden','true');boardEl.appendChild(el);const low=el.cloneNode();low.classList.add('low');boardEl.appendChild(low);
    const add=(t,at,cls)=>{const e=document.createElementNS(NS,t);for(const k in at)e.setAttribute(k,at[k]);if(cls)e.setAttribute('class',cls);el.appendChild(e);return e};
    const go=(e,k,d,at,ez)=>e.animate(k,{duration:Math.max(60,d),delay:delay+at,easing:ez||'ease-out',fill:'both'});
    const len=Math.hypot(tx-x,ty-y),ux=len?(tx-x)/len:0,uy=len?(ty-y)/len:0,ang=Math.atan2(uy,ux)*180/Math.PI;
    const shard=(sx,sy,a,s)=>{const g=add('g',{transform:`translate(${sx} ${sy}) rotate(${a}) scale(${s})`}),p=document.createElementNS(NS,'path');p.setAttribute('d','M-.5 0L0-.11.62 0 0 .11z');p.setAttribute('class','sh');g.appendChild(p);return p};
    const inner=(g,h)=>{const e=document.createElementNS(NS,'g');e.innerHTML=h;g.appendChild(e);return e};
    /* the seal opens and turns; the sword lands on (sx,sy) at time at */
    const seal=(sx,sy,r,d,at)=>{const g=add('g',{transform:`translate(${sx} ${sy}) scale(${r/98})`},'seal');low.appendChild(g);go(inner(g,LUM_SEAL),[{opacity:0,transform:'rotate(-70deg) scale(.2)'},{opacity:1,transform:'rotate(0deg) scale(1)',offset:.3},{opacity:1,transform:'rotate(24deg) scale(1)',offset:.7},{opacity:0,transform:'rotate(50deg) scale(1.12)'}],d,at||0)};
    const sword=(sx,sy,at)=>{
      const d=dur*1.25,t0=at-d*.3,top=sy<1.6,lean=top?(sy<1?70:42)*(sx<W/2?1:-1):0,l=top?.02:.026,q=lean*Math.PI/180; /* no sky left above the top rows: it comes in slanted */
      go(add('line',{x1:sx+Math.sin(q)*6,y1:sy-Math.cos(q)*6,x2:sx,y2:sy,pathLength:1},'b2'),[{strokeDashoffset:1,opacity:.9},{strokeDashoffset:0,opacity:.9,offset:.5},{strokeDashoffset:0,opacity:0,strokeWidth:0}],d*.6,t0);
      go(inner(add('g',{transform:`translate(${sx} ${sy+.18}) rotate(${lean}) scale(${l})`},'sword'),LUM_SWORD),[{opacity:0,transform:'translate(0,-190px)'},{opacity:1,transform:'translate(0,-160px)',offset:.05,easing:'cubic-bezier(.6,0,1,.7)'},{opacity:1,transform:'translate(0,0)',offset:.3},{opacity:1,transform:'translate(0,0)',offset:.72},{opacity:0,transform:'translate(0,0)'}],d,t0,'linear');
      go(add('ellipse',{cx:sx,cy:sy+.2,rx:.62,ry:.24},'halo'),[{opacity:0,transform:'scale(.2)'},{opacity:1,transform:'scale(1)',offset:.35},{opacity:0,transform:'scale(1.7)'}],dur*.8,at);
      for(let i=0;i<7;i++){const a=200+i*23.3,r=a*Math.PI/180;go(shard(sx+Math.cos(r)*.25,sy+.15+Math.sin(r)*.12,a,.34),[{opacity:0,transform:'scale(.2)'},{opacity:1,transform:'none',offset:.25},{opacity:0,transform:`translate(${1.1+i%3*.3}px,0) scale(.5)`}],dur*.8,at)}
    };
    if(f!=='R')seal(x,y,f==='W'?2.1:1.75,dur*1.7);
    if(f==='W'){
      go(add('rect',{x:0,y:0,width:W,height:H},'dim'),[{opacity:0},{opacity:1,offset:.25},{opacity:1,offset:.6},{opacity:0}],dur*1.7,0);
      inner(el,'<radialGradient id="lufl"><stop offset=".45" stop-color="#fff"/><stop offset=".7" stop-color="#CFE4FF" stop-opacity=".85"/><stop offset="1" stop-color="#5B96FF" stop-opacity="0"/></radialGradient><radialGradient id="ludk"><stop offset=".12" stop-color="#4256E8" stop-opacity="0"/><stop offset=".4" stop-color="#4256E8" stop-opacity=".6"/><stop offset=".86" stop-color="#5C7CFF" stop-opacity=".72"/><stop offset="1" stop-color="#5C8CFF" stop-opacity="0"/></radialGradient>');
      go(add('circle',{cx:x,cy:y,r:2.1},'burst'),[{opacity:0,transform:'scale(.1)'},{opacity:1,transform:'scale(.45)',offset:.4},{opacity:1,transform:'scale(1)',offset:.62},{opacity:0,transform:'scale(1.5,1.1)'}],dur*.62,dur*.3);
      for(let i=0;i<12;i++){const a=i*30+15,r=a*Math.PI/180;go(shard(x+Math.cos(r)*.55,y+Math.sin(r)*.42,a,i%2?1.1:.75),[{opacity:0,transform:'translate(-.6px,0) scale(.2)'},{opacity:1,transform:'none',offset:.55},{opacity:0,transform:'translate(1.3px,0) scale(1.7,.4)'}],dur*.55,dur*.32)}
      /* the slashes lie on the ground in one flattened disc; hit is when they cut */
      const hit=dur*.75,Q=.7,flat=p=>{const g=add('g',{transform:`translate(${x} ${y}) scale(1 ${Q})`},'cuts');p.appendChild(g);return g};
      const cres=(R,w,span)=>{let o='',n='';for(let i=0;i<=30;i++){const k=i/30,a=k*span*Math.PI/180,q=R-w*Math.sin(Math.PI*Math.pow(k,1.7));o+=(i?'L':'M')+(R*Math.cos(a)).toFixed(3)+' '+(R*Math.sin(a)).toFixed(3);n='L'+(q*Math.cos(a)).toFixed(3)+' '+(q*Math.sin(a)).toFixed(3)+n}return o+n+'z'};
      const T=dur*.85,at=hit-dur*.1,D=flat(el),F=flat(el);
      let dial='<circle class="dl" r="1.95"/><circle class="dl" r="2.62" cx=".1" cy=".06"/><circle class="dl" r="2.66" cx="-.08" cy=".1"/>';for(let i=0;i<24;i++)dial+=`<path class="dl" transform="rotate(${i*15})" d="M1.95 0H${i%6?2.05:2.35}"/>`;
      go(inner(D,'<circle class="dk" r="3"/>'),[{opacity:0,transform:'scale(.2)'},{opacity:1,transform:'scale(1)',offset:.16},{opacity:.9,transform:'scale(1)',offset:.55},{opacity:0,transform:'scale(1.06)'}],T,at);
      go(inner(D,dial),[{opacity:0,transform:'rotate(-60deg) scale(.3)'},{opacity:1,transform:'rotate(0deg) scale(1)',offset:.2},{opacity:1,transform:'rotate(18deg) scale(1)',offset:.6},{opacity:0,transform:'rotate(26deg) scale(1.05)'}],T,at);
      /* [radius, width, length in degrees, start, turn] */
      [[2.6,.42,250,-200,430],[2.55,.16,200,20,400],[2.2,.3,215,-60,520],[1.8,.36,230,110,600],[1.42,.26,205,-120,680],[1.05,.22,220,60,760]].forEach(([R,w,span,a0,turn],i)=>{
        const t=at+i*T*.025;go(inner(F,`<path class="cb" d="${cres(R+.05,w+.1,span)}"/><path class="cw" d="${cres(R,w,span)}"/>`),[{opacity:0,transform:`rotate(${a0-turn*.5}deg) scale(.35)`},{opacity:1,transform:`rotate(${a0}deg) scale(1)`,offset:.17},{opacity:1,transform:`rotate(${a0+turn*.32}deg) scale(1)`,offset:.55},{opacity:0,transform:`rotate(${a0+turn*.45}deg) scale(1.05)`}],T,t);
      });
      /* sparks thrown outwards, and one cut across each victim */
      for(let i=0;i<20;i++){const a=i*137.5,r=a*Math.PI/180,k=.9+(i%5)*.3;go(shard(x+Math.cos(r)*k,y+Math.sin(r)*k*Q,Math.atan2(Math.sin(r)*Q,Math.cos(r))*180/Math.PI,.16+i%4*.07),[{opacity:0,transform:'scale(.2)'},{opacity:1,transform:'none',offset:.12},{opacity:.9,transform:`translate(${(1.3+i%3*.4)}px,0)`,offset:.55},{opacity:0,transform:`translate(${1.8+i%3*.6}px,0) scale(.3)`}],T*.9,hit-dur*.05)}
      (m.capSq>=0?[m.capSq,m.to]:[m.to]).forEach((q,i)=>{const[a,b]=c(q),n=Math.atan2(b-y,a-x)+Math.PI/2,k=.8;go(add('line',{x1:a-Math.cos(n)*k,y1:b-Math.sin(n)*k,x2:a+Math.cos(n)*k,y2:b+Math.sin(n)*k,pathLength:1},'slash'),[{strokeDashoffset:1,opacity:1},{strokeDashoffset:0,opacity:1,offset:.3},{strokeDashoffset:0,opacity:0,strokeWidth:0}],dur*.35,hit+i*70)});
    }else if(f==='R'){
      go(add('rect',{x:0,y:0,width:W,height:H},'dim soft'),[{opacity:0},{opacity:1,offset:.3},{opacity:1,offset:.65},{opacity:0}],dur*1.8,0);seal(x,y,1.75,dur*1.7);
      for(let i=0;i<8;i++){const a=i*45,r=a*Math.PI/180;go(shard(x+Math.cos(r)*.2,y+Math.sin(r)*.2,a,.55),[{opacity:0,transform:'translate(1.3px,0)'},{opacity:1,offset:.6},{opacity:0,transform:'none'}],dur*.6,i*12,'ease-in')}
      for(const b of['b1','b2','b3'])go(add('line',{x1:x+ux*.3,y1:y+uy*.3,x2:tx,y2:ty,pathLength:1},b),[{strokeDashoffset:1,opacity:1},{strokeDashoffset:0,opacity:1,offset:.22},{strokeDashoffset:0,opacity:1,offset:.6},{strokeDashoffset:0,opacity:0,strokeWidth:0}],dur*1.2,dur*.55);
      go(add('circle',{cx:tx,cy:ty,r:.75},'flash'),[{opacity:0,transform:'scale(.1)'},{opacity:1,transform:'scale(1)',offset:.3},{opacity:0,transform:'scale(1.3)'}],dur,dur*.78);
      for(let i=1;i<len*3;i++){const k=i/3,s=(i%2?1:-1)*(.16+Math.random()*.2),e=shard(x+ux*k-uy*s,y+uy*k+ux*s,ang+90,.24);go(e,[{opacity:0,transform:'scale(.2)'},{opacity:1,transform:'none',offset:.3},{opacity:0,transform:'translate(.8px,0)'}],dur*1.1,dur*.65+k*30)}
    }else if(f==='N'){
      sword(tx,ty,dur*.55);
    }else if(f==='L'){
      for(const b of['b1','b2'])go(add('line',{x1:x,y1:y,x2:tx,y2:ty,pathLength:1},b),[{strokeDashoffset:1,opacity:.9},{strokeDashoffset:0,opacity:.9,offset:.35},{strokeDashoffset:0,opacity:0,strokeWidth:0}],dur*1.1,dur*.2);
      for(let i=1;i<7;i++){const k=i/7*len,s=(i%2?.22:-.22);go(shard(x+ux*k-uy*s,y+uy*k+ux*s,ang,.45),[{opacity:0,transform:'translate(.4px,0)'},{opacity:1,transform:'none',offset:.3},{opacity:0,transform:'translate(-.7px,0) scale(.4)'}],dur,dur*.2+i*25)}
    }else if(f==='P'){
      const l=add('line',{x1:x,y1:y,x2:tx,y2:ty,pathLength:1},'b3');go(l,[{strokeDashoffset:1,opacity:1},{strokeDashoffset:0,opacity:1,offset:.5},{strokeDashoffset:0,opacity:0}],dur*.8,0);
      const[cx,cy]=c(m.to);go(add('rect',{x:cx-1.5,y:cy-1.5,width:3,height:3,pathLength:1},'edge'),[{strokeDashoffset:1,opacity:1},{strokeDashoffset:0,opacity:1,offset:.5},{strokeDashoffset:0,opacity:0}],dur*1.7,dur*.35);
/* the crystals fall one after another, the great one last on the centre; each square's own appears as its crystal lands */
      const Z=[];for(let q=0;q<G.v.N;q++)if(q!==m.to&&cheb(q,m.to)<=1)Z.push(q);
      const ord=[0,4,2,7,1,6,3,5].filter(n=>n<Z.length);ord.map((n,k)=>[Z[n],dur*.4+k*PZ.step,false]).concat([[m.to,dur*.4+PZ.last,true]]).forEach(([q,land,big])=>{
        const host=sqEl(q),own=host&&host.querySelector('.prism');if(!host)return;
        if(own)own.animate([{opacity:0},{opacity:0}],{duration:delay+land});
        const e=document.createElement('i');e.className='pfall'+(big?' big':'');e.innerHTML=CRYSTAL;host.appendChild(e);const T=260,D=big?760:T+150;
        e.animate(big?[{opacity:0,transform:'translateY(-420%) scale(2.7)',easing:'cubic-bezier(.5,0,.9,.6)'},{opacity:1,offset:.08},{opacity:1,transform:'translateY(18%) scale(2.7)',offset:T/D,easing:'ease-out'},{opacity:1,transform:'translateY(26%) scale(2.95,2.3)',offset:T/D+.08},{opacity:1,transform:'translateY(18%) scale(2.7)',offset:T/D+.22},{opacity:.9,transform:'translateY(18%) scale(2.7)',offset:.8},{opacity:0,transform:'none'}]
          :[{opacity:0,transform:'translateY(-380%) scale(1.15,1.5)',easing:'cubic-bezier(.5,0,.9,.6)'},{opacity:1,offset:.15},{opacity:1,transform:'translateY(0) scale(1)',offset:T/D,easing:'ease-out'},{opacity:1,transform:'translateY(5%) scale(1.15,.82)',offset:T/D+.12},{opacity:0,transform:'none'}],{duration:D,delay:delay+land-T,fill:'both'}).onfinish=()=>e.remove();
        const[a,b]=c(q);go(add('ellipse',{cx:a,cy:b+.3,rx:big?1.3:.5,ry:big?.5:.2},'halo'),[{opacity:0,transform:'scale(.2)'},{opacity:1,transform:'scale(.7)',offset:.25},{opacity:0,transform:'scale(1.5)'}],big?620:340,land);
        for(let i=0;i<(big?10:3);i++){const w=big?i*36:200+i*70,t=w*Math.PI/180;go(shard(a+Math.cos(t)*.2,b+.2+Math.sin(t)*.12,w,big?.4:.22),[{opacity:0,transform:'scale(.3)'},{opacity:1,transform:'none',offset:.2},{opacity:0,transform:`translate(${big?1.7+i%3*.4:.9}px,0) scale(.4)`}],big?560:360,land)}
        if(big)this.later(()=>this.shake(),delay+land);
      })
    }
    setTimeout(()=>{el.remove();low.remove()},delay+dur*2.2+400);
  },
  /* drawn in the camera layer, so a tap that redraws the board does not cut it short; the next move does */
  endPhase(){for(const e of document.querySelectorAll('#cam>.phfx'))e.remove()},
  phase([c,was,l],at){
    const W=G.v.W,H=G.v.H,sq=G.st.trio&&c==='w'?(C.kof(G.st,'w','v')||{q:-1}).q:G.st.board.indexOf(c==='w'?'K':'k');if(sq<0)return;
    const d=disp(sq),x=d%W+.5,y=((d/W)|0)+.5,w=c==='w',NS='http://www.w3.org/2000/svg',end=at+(l===2?PH.burst+1150:PH.fade+2000);
    const box=document.createElement('div');box.className='phfx';box.setAttribute('aria-hidden','true');(boardEl.id==='board'?camEl:boardEl).appendChild(box);
    const layer=()=>{const e=document.createElementNS(NS,'svg');e.setAttribute('viewBox',`0 0 ${W} ${H}`);box.appendChild(e);return e};
    const add=(p,t,o,cls)=>{const e=document.createElementNS(NS,t);for(const k in o)e.setAttribute(k,o[k]);if(cls)e.setAttribute('class',cls);p.appendChild(e);return e};
    const go=(e,k,dur,t,ez)=>e.animate(k,{duration:dur,delay:t,easing:ez||'ease-out',fill:'both'});
    const crown=ph=>{const e=document.createElement('div');e.className='phk';e.style.cssText=`left:${(x-.5)/W*100}%;top:${(y-.5)/H*100}%;width:${100/W}%;height:${100/H}%`;e.innerHTML=(regal()&&(G.skinSides||[]).includes(w?'w':'b')?rulerSVG:crownSVG)(w,ph);box.appendChild(e);return e};
    /* the real king waits underneath, its new crown already on */
    const real=[pieceEl(sq),sqEl(sq)&&sqEl(sq).querySelector('.kt')],hide=t=>{for(const e of real)if(e)e.animate([{opacity:0},{opacity:0}],{duration:t,fill:'none'})};
    if(l===2){
      const t=at+PH.burst,back=layer(),mid=layer();hide(end-60);
      go(add(back,'rect',{x:0,y:0,width:W,height:H},'pdim'),[{opacity:0},{opacity:1,offset:.32},{opacity:1,offset:.5},{opacity:0}],end-at,at);
      go(add(back,'circle',{cx:x,cy:y,r:1.5},'pglow'),[{opacity:0,transform:'scale(.2)'},{opacity:.9,transform:'scale(.75)',offset:.62},{opacity:1,transform:'scale(1.5)',offset:.72},{opacity:0,transform:'scale(1.9)'}],PH.burst+450,at);
      /* four chains pull the king to the board; the ones that would leave it run along the edge */
      const fit=(v,m)=>Math.max(.25,Math.min(m-.25,v));
      for(const[i,[ax,ay]]of[[-2.3,-1.7],[2.3,-1.7],[-2.3,1.7],[2.3,1.7]].entries()){
        const ex=fit(x+ax,W),ey=fit(y+ay,H),dx=ex-x,dy=ey-y,len=Math.hypot(dx,dy);if(len<1.1)continue;
        const ux=dx/len,uy=dy/len,a=Math.atan2(dy,dx)*180/Math.PI,n=Math.floor((len-.3)/.21);
        go(add(mid,'circle',{cx:ex,cy:ey,r:.17},'anchor'),[{opacity:0,transform:'scale(2)'},{opacity:1,transform:'scale(1)',offset:.3},{opacity:1,transform:'scale(1)',offset:.85},{opacity:0,transform:'scale(2.2)'}],PH.burst+120,at-60);
        for(let k=0;k<n;k++){
          const r=.36+k*.21,g=add(mid,'g',{transform:`translate(${x+ux*r} ${y+uy*r}) rotate(${a})`}),e=add(g,'rect',k%2?{x:-.15,y:-.035,width:.3,height:.07,rx:.035}:{x:-.15,y:-.085,width:.3,height:.17,rx:.085},k%2?'lk e':'lk');
          const j=(i+k)%2?.05:-.05,s=Math.random,fx=(ux*(1.1+s()*1.9)+(s()-.5)*1.4),fy=(uy*(1.1+s()*1.9)+(s()-.5)*1.4),q=-a*Math.PI/180,rot=(p,o)=>`translate(${(p*Math.cos(q)-o*Math.sin(q)).toFixed(2)}px,${(p*Math.sin(q)+o*Math.cos(q)).toFixed(2)}px)`,sp=(s()-.5)*900;
          /* shoot in from the anchor, strain, then fly off and fall */
          go(e,[{opacity:0,transform:'translate(.8px,0)'},{opacity:1,transform:'none',offset:.3},{opacity:1,transform:`translate(0,${j*.4}px)`,offset:.5},{opacity:1,transform:`translate(0,${-j*.7}px)`,offset:.65},{opacity:1,transform:`translate(0,${j}px)`,offset:.8},{opacity:1,transform:`translate(0,${-j*1.2}px)`,offset:.9},{opacity:1,transform:'none'}],PH.burst,at,'linear');
          e.animate([{transform:'none',opacity:1},{transform:`${rot(fx,fy)} rotate(${sp*.6}deg)`,opacity:1,offset:.45},{transform:`${rot(fx*1.35,fy*1.2+.9)} rotate(${sp}deg)`,opacity:0}],{duration:760+s()*300,delay:t,easing:'cubic-bezier(.1,.7,.4,1)',fill:'forwards'});
        }
      }
      const old=crown(was),neu=crown(2),top=layer();
      go(old,[0,1,-1,1.6,-1.6,2.4,-2.4,3.4,-3.4,4.6,-4.6,0].map((q,i)=>({transform:`translate(${q}%,0) scale(${1+i*.008})`,filter:`brightness(${1+i*.05})`})),PH.burst,at,'linear');
      old.animate([{opacity:1},{opacity:0}],{duration:50,delay:t,fill:'forwards'});
      go(neu,[{opacity:0,transform:'scale(1.9)',filter:'brightness(3)'},{opacity:1,transform:'scale(1.7)',filter:'brightness(2.2)',offset:.12},{opacity:1,transform:'scale(1.45) translateY(-8%)',filter:'brightness(1.3)',offset:.5},{opacity:1,transform:'none',filter:'brightness(1)'}],1000,t);
      for(let i=0;i<5;i++){const a=(i*72-90)*Math.PI/180;go(add(top,'line',{x1:x,y1:y,x2:x+Math.cos(a)*.75,y2:y+Math.sin(a)*.75,pathLength:1},'leak'),[{strokeDashoffset:1,opacity:0},{strokeDashoffset:.3,opacity:1,offset:.7},{strokeDashoffset:0,opacity:1,offset:.9},{strokeDashoffset:0,opacity:0}],260,t-200+i*12)}
      go(add(top,'circle',{cx:x,cy:y,r:1.15},'pflash'),[{opacity:0,transform:'scale(.1)'},{opacity:1,transform:'scale(.9)',offset:.2},{opacity:0,transform:'scale(1.5)'}],420,t-20);
      for(const[i,r]of[[0,2.4],[1,3.4]])go(add(top,'circle',{cx:x,cy:y,r},'wave'),[{opacity:0,transform:'scale(.08)'},{opacity:1,transform:'scale(.3)',offset:.15},{opacity:0,transform:'scale(1)'}],720,t+i*110);
      for(let i=0;i<12;i++){const a=i*30+8,g=add(top,'g',{transform:`translate(${x} ${y}) rotate(${a})`});go(add(g,'path',{d:'M.2 0L.42-.09 1.05 0 .42.09z'},'vsh'),[{opacity:0,transform:'translate(0,0) scale(.3)'},{opacity:1,transform:'translate(.35px,0) scale(1)',offset:.25},{opacity:0,transform:`translate(${1.4+i%3*.5}px,0) scale(.6)`}],700,t)}
      this.later(()=>this.shake(),t);
    }else{
      const t=at+PH.fade,back=layer(),old=crown(was),top=layer(),D=1500;
      /* the colour leaves the board for a moment, and the crown for good */
      if(boardEl.id==='board')boardEl.animate([{filter:'saturate(1)'},{filter:'saturate(.12) brightness(.86)',offset:.4},{filter:'saturate(.12) brightness(.86)',offset:.6},{filter:'saturate(1)'}],{duration:1900,delay:t-100,easing:'ease-in-out'});
      real.forEach(e=>e&&e.animate([{opacity:0},{opacity:0,offset:(t+150)/(t+D)},{opacity:1}],{duration:t+D}));
      go(old,[{opacity:1,filter:'saturate(1) brightness(1.25)'},{opacity:1,filter:'saturate(1) brightness(1)',offset:.12},{opacity:.95,filter:'saturate(.25) brightness(.95)',offset:.6},{opacity:0,filter:'saturate(0) brightness(.9)'}],D,t,'linear');
      for(const[i,g]of[.95,.7,.45,.25].entries())go(add(back,'circle',{cx:x,cy:y,r:.95},'pglow'),[{opacity:0,transform:'scale(.5)'},{opacity:g,transform:`scale(${1.15-i*.12})`,offset:.25},{opacity:0,transform:'scale(.45)'}],460,t+i*460); /* the last heartbeats, on the sound's beats */
      go(add(top,'ellipse',{cx:x,cy:y-.35,rx:.3,ry:.07},'wring'),[{opacity:0,transform:'none'},{opacity:1,transform:'none',offset:.1},{opacity:.8,transform:'translate(0,.35px) scale(1.3)',offset:.6},{opacity:0,transform:'translate(0,.78px) scale(2)'}],1150,t);
      for(let i=0;i<22;i++){const s=Math.random,px=x+(s()-.5)*.62,py=y+.3-s()*.6,m=.035+s()*.045,dx=(s()-.5)*1.1,up=1.1+s()*1.3;
        go(add(top,'path',{d:`M${px} ${py-m*1.6}l${m} ${m*1.6}-${m} ${m*1.6}-${m}-${m*1.6}z`},'mote'),[{opacity:0,transform:'none',fill:'#A46BFF'},{opacity:1,transform:`translate(${dx*.2}px,${-up*.2}px)`,fill:'#A46BFF',offset:.2},{opacity:.9,transform:`translate(${dx*.7}px,${-up*.7}px)`,fill:'#8E86A0',offset:.65},{opacity:0,transform:`translate(${dx}px,${-up}px) scale(.4)`,fill:'#77727F'}],900+s()*500,t+i*45)}
    }
    setTimeout(()=>box.remove(),end);
  },
  slide(from,to,dur,delay,hop){
    const el=pieceEl(to);if(!el)return;
    const W=G.v.W,a=disp(from),b=disp(to),dx=(a%W-b%W)*100,dy=(((a/W)|0)-((b/W)|0))*100;
    const lift=G.v.W>8?1.28:1.16,arc=hop?-38:-8;
    el.classList.add('anim');
    el.animate([
      {transform:`translate(${dx}%,${dy}%) scale(1)`},
      {transform:`translate(${dx*.5}%,${dy*.5+arc}%) scale(${lift})`,offset:.5},
      {transform:'translate(0,0) scale(1.06)',offset:.86},
      {transform:'translate(0,0) scale(1)'},
    ],{duration:dur,delay,easing:'cubic-bezier(.45,.05,.3,1)',fill:'backwards'}).onfinish=()=>el.classList.remove('anim');
  },
  vanish(sq,p,at,sparks){
    const host=sqEl(sq);if(!host)return;const ci=(this.caged||[]).indexOf(sq);if(ci>=0){this.caged.splice(ci,1);this.jail(sq,p,at);return}
    const g=document.createElement('div');g.className='capghost';g.innerHTML=pieceSVG(p);host.appendChild(g);
    const total=at+440;
    g.animate([{opacity:1,transform:'none'},{opacity:1,transform:'none',offset:at/total},{opacity:0,transform:'translateY(-22%) scale(1.4) rotate(16deg)'}],{duration:total,easing:'ease-out',fill:'forwards'}).onfinish=()=>g.remove();
    if(!sparks)return;
    for(let i=0;i<8;i++){
      const s=document.createElement('i');s.className='spark';host.appendChild(s);
      const ang=i/8*Math.PI*2+Math.random()*.4,r=120+Math.random()*80;
      s.animate([{opacity:0,transform:'translate(-50%,-50%) scale(1)'},{opacity:1,transform:'translate(-50%,-50%) scale(1)',offset:.08},{opacity:0,transform:`translate(calc(-50% + ${Math.cos(ang)*r}%),calc(-50% + ${Math.sin(ang)*r}%)) scale(.4)`}],{duration:520,delay:at,easing:'cubic-bezier(.2,.7,.3,1)',fill:'backwards'}).onfinish=()=>s.remove();
    }
  },
  /* a word over a piece, for a power that works without a move of its own */
  /* its middle no nearer to the board's edge than half its own width */
  fitTag(e,x){const h=Math.min(50,e.offsetWidth*50/(boardEl.clientWidth||1)+1);e.style.left=Math.max(h,Math.min(100-h,x))+'%'},
  tag(sq,t,at){
    if(sq<0||!boardEl)return;const W=G.v.W,H=G.v.H,d=disp(sq),e=document.createElement('b');e.className='sqtag';e.textContent=t;
    e.style.left=Math.max(9,Math.min(91,(d%W+.5)*100/W))+'%';e.style.top=((d/W)|0)*100/H+'%';boardEl.appendChild(e);this.fitTag(e,(d%W+.5)*100/W);
    e.animate([{opacity:0,transform:'translate(-50%,-10%) scale(.7)'},{opacity:1,transform:'translate(-50%,-60%) scale(1)',offset:.12},{opacity:1,transform:'translate(-50%,-60%)',offset:.8},{opacity:0,transform:'translate(-50%,-90%)'}],{duration:1900,delay:at,fill:'both'});
    setTimeout(()=>e.remove(),at+1950);
  },
  ring(sq,at,kind){
    const host=sqEl(sq);if(!host)return;
    const r=document.createElement('i');r.className='ring '+kind;host.appendChild(r);
    r.animate([{opacity:0,transform:'scale(.3)'},{opacity:.95,transform:'scale(.45)',offset:.12},{opacity:0,transform:'scale(1.45)'}],{duration:kind==='land'?380:520,delay:at,easing:'ease-out',fill:'backwards'}).onfinish=()=>r.remove();
  },
  /* an arrow from the archer's square to the target, in square-sized steps */
  arrow(from,to,dur,delay){
    const host=sqEl(from);if(!host)return;
    const W=G.v.W,a=disp(from),b=disp(to),dx=(b%W-a%W),dy=(((b/W)|0)-((a/W)|0)),ang=Math.atan2(dy,dx)*180/Math.PI;
    const el=document.createElement('i');el.className='arrow';el.innerHTML='<svg viewBox="0 0 40 10"><path d="M2 5h30"/><path d="M27 1.5 36 5l-9 3.5z" class="hd"/><path d="M2 5 6 1.5M2 5l4 3.5M6 5 10 1.5M6 5l4 3.5"/></svg>';
    host.appendChild(el);
    el.animate([{opacity:0,transform:`translate(0,0) rotate(${ang}deg)`},{opacity:1,transform:`translate(${dx*10}%,${dy*10}%) rotate(${ang}deg)`,offset:.1},{opacity:1,transform:`translate(${dx*100}%,${dy*100}%) rotate(${ang}deg)`}],{duration:dur,delay,easing:'cubic-bezier(.4,.1,.7,1)',fill:'backwards'}).onfinish=()=>el.remove();
  },
  /* a trap goes off: the jaws spring up round the piece; a piece caught twice walks in as a ghost (it has left the board) and falls */
  snap(T,m,dur,delay){
    const host=sqEl(T.sq);if(!host)return;const at=delay+dur*.86,e=document.createElement('i');e.className='snap';e.innerHTML=TRAP;host.appendChild(e);
    const end=T.dead?820:620,o=(t,k)=>({duration:end,delay:at-60,easing:t||'ease-out',fill:'both'});
    e.animate([{opacity:0,transform:'scale(.7)'},{opacity:1,transform:'scale(1.12)',offset:.1},{opacity:1,transform:'scale(1)',offset:.2},{opacity:1,transform:'scale(1)',offset:.75},{opacity:0,transform:'scale(.9)'}],o()).onfinish=()=>e.remove();
    for(const[g,y]of[['.ja',7],['.jb',-7]])e.querySelector(g).animate([{transform:`translateY(${-y}px)`},{transform:`translateY(${-y}px)`,offset:.1},{transform:`translateY(${y}px)`,offset:.2},{transform:`translateY(${y*.7}px)`,offset:.28},{transform:`translateY(${y}px)`,offset:.36},{transform:`translateY(${y}px)`}],o('linear'));
    this.ring(T.sq,at,'cap');
    if(!T.dead){const el=pieceEl(T.sq);if(el)this.later(()=>el.isConnected&&el.animate([0,-7,6,-5,4,-2,0].map(x=>({transform:`translateX(${x}%)`})),{duration:360}),at+20);return}
    const W=G.v.W,a=disp(m.flag==='H'||m.flag==='l'?m.via:m.from),b=disp(T.sq),x=(a%W-b%W)*100,y=(((a/W)|0)-((b/W)|0))*100,g=document.createElement('div'),t=at+420;g.className='capghost';g.innerHTML=pieceSVG(T.piece);host.appendChild(g);
    g.animate([{transform:`translate(${x}%,${y}%)`,opacity:1},{transform:`translate(${x}%,${y}%)`,opacity:1,offset:delay/t,easing:'cubic-bezier(.45,.05,.3,1)'},{transform:'none',opacity:1,offset:at/t},{transform:'none',opacity:1,filter:'none',offset:(at+180)/t},{transform:'translateY(18%) scale(1.1,.55)',opacity:0,filter:'saturate(0) brightness(.7)'}],{duration:t,fill:'forwards'}).onfinish=()=>g.remove();
  },
  /* a mimic keeps its old look until the enemy's piece has landed, then turns */
  morph(sq,t,at){
    const host=sqEl(sq),el=pieceEl(sq);if(!host||!el)return;const w=G.st.board[sq]==='E',g=document.createElement('div'),end=at+260;
    g.className='capghost';g.innerHTML=mimicSVG(w,t,skinOf(w?'E':'e'));host.appendChild(g);
    g.animate([{opacity:1,transform:'none'},{opacity:1,transform:'none',offset:at/end},{opacity:0,transform:'scale(.1,1.08)'}],{duration:end,fill:'forwards'}).onfinish=()=>g.remove();
    el.animate([{opacity:0,transform:'scale(.1,1.08)'},{opacity:1,transform:'scale(1.12,1)',offset:.6},{opacity:1,transform:'none'}],{duration:320,delay:end-40,easing:'ease-out',fill:'backwards'});
    this.ring(sq,end-60,'warp');
  },
  /* the trebuchet: the shot hops into the cup, the arm whips over, it flies on over the machine's head and comes down */
  hurl(p){
    const{m,dur,delay}=p,W=G.v.W,xy=q=>{const d=disp(q);return[d%W,(d/W)|0]},[ax,ay]=xy(m.via),[sx,sy]=xy(m.from),[tx,ty]=xy(m.to),far=cheb(m.from,m.to),hit=delay+dur*.86,host=sqEl(m.to),me=pieceEl(m.from),way=Math.sign(tx-sx)||1;
    if(me){me.classList.add('anim');me.animate([{transform:'none'},{transform:`rotate(${-7*way}deg)`,offset:.16},{transform:`rotate(${-13*way}deg) scale(1.03,.95)`,offset:.34,easing:'cubic-bezier(.5,0,.9,.4)'},{transform:`rotate(${17*way}deg) scale(.98,1.05)`,offset:.44},{transform:`rotate(${-5*way}deg)`,offset:.6},{transform:`rotate(${2*way}deg)`,offset:.76},{transform:'none'}],{duration:dur,delay,easing:'ease-in-out',fill:'backwards'}).onfinish=()=>me.classList.remove('anim')}
    const P=(x,y,l,z,r)=>`translate(${((x-tx)*100).toFixed(1)}%,${((y-ty)*100-l).toFixed(1)}%) rotate(${r.toFixed(0)}deg) scale(${z.toFixed(2)})`,K=[];
    for(let i=0;i<=5;i++){const k=i/5;K.push({transform:P(ax+(sx-ax)*k*.8,ay+(sy-ay)*k*.8,Math.sin(Math.PI*k)*42+k*34,1-k*.22,0),offset:.04+k*.2})}
    K.push({transform:P(sx-(sx-ax)*.3,sy-(sy-ay)*.3,30,.76,-10*way),offset:.36});
    for(let i=1;i<=14;i++){const k=i/14,x0=sx-(sx-ax)*.3,y0=sy-(sy-ay)*.3;K.push({transform:P(x0+(tx-x0)*k,y0+(ty-y0)*k,30*(1-k)+Math.sin(Math.PI*k)*(95+far*30),.78+.22*k+Math.sin(Math.PI*k)*.5,360*way*k),offset:.38+k*.48})}
    const fly=(e,end)=>e.animate([{...K[0],offset:0},...K,...end],{duration:dur,delay,easing:'linear',fill:'both'});
    if(m.captured&&!p.flew){
      if(p.alive&&pieceEl(m.via)){const e=pieceEl(m.via);e.animate([{opacity:0},{opacity:0}],{duration:hit+140});this.blink(m.via,hit+140)}
      if(host){const g=document.createElement('div');g.className='capghost';g.style.zIndex=9;g.innerHTML=pieceSVG(p.ammo);host.appendChild(g);fly(g,[{transform:'scale(1.25,.5)',opacity:1,offset:.9},{transform:'scale(1.5,.2)',opacity:0,offset:1}]).onfinish=()=>g.remove()}
      if(pieceEl(m.to)&&C.isW(G.st.board[m.to])===C.isW(m.captured)&&!(p.sp||[]).includes(m.to)){const e=pieceEl(m.to);this.later(()=>e.isConnected&&e.animate([0,-9,8,-6,4,0].map(x=>({transform:`translateX(${x}%)`})),{duration:380}),hit)}
      else this.vanish(m.to,m.captured,hit,true);
      this.ring(m.to,hit,'cap');this.dust(m.to,hit);this.later(()=>this.shake(),hit);
    }else{
      const e=pieceEl(m.to);if(e&&!(p.trap&&p.trap.dead)){e.classList.add('anim');fly(e,[{transform:'scale(1.16,.8)',offset:.9},{transform:'none',offset:1}]).onfinish=x=>{x.target&&x.target.cancel();e.classList.remove('anim')}}
      if(m.captured){this.vanish(m.to,m.captured,hit,true);this.later(()=>this.shake(),hit)}
      this.ring(m.to,hit,m.captured?'cap':'land');this.dust(m.to,hit);
    }
  },
  /* the turnstile: it spins on its foot and all round it go along the ring, one notch at a time */
  revolve(m,dur,delay){
    const W=G.v.W,H=G.v.H,R=C.ringOf(G.v,m.from),d=m.turn,n=Math.abs(d),me=pieceEl(m.from),xy=q=>{const x=disp(q);return[x%W,(x/W)|0]},T=dur*.86;
    const go=k=>{const x=k*n,i=Math.min(n-1,Math.floor(x)),f=x-i;return i+(f<.5?4*f*f*f:1-Math.pow(-2*f+2,3)/2)}; /* notch by notch */
    if(me){me.classList.add('anim');const K=[];for(let i=0;i<=16;i++){const a=go(i/16)*Math.PI;K.push({transform:`scale(${Math.cos(a).toFixed(3)},${(1+Math.abs(Math.sin(a))*.06).toFixed(3)})`})}me.animate(K,{duration:T,delay,easing:'linear',fill:'backwards'}).onfinish=()=>me.classList.remove('anim')}
    R.forEach((q,j)=>{if(!pieceEl(q))return;const[x,y]=xy(q);this.carry(q,k=>{const t=go(k),i=Math.min(n-1,Math.floor(t)),f=t-i,A=xy(R[(j-d+Math.sign(d)*i+16)%8]),B=xy(R[(j-d+Math.sign(d)*(i+1)+16)%8]);return[A[0]+(B[0]-A[0])*f-x,A[1]+(B[1]-A[1])*f-y,Math.sin(Math.PI*f)*.1]},delay,delay+T,28);this.ring(q,delay+T,'land')});
    const[cx,cy]=xy(m.from),e=document.createElementNS('http://www.w3.org/2000/svg','svg'),s=Math.sign(d);e.setAttribute('viewBox',`0 0 ${W} ${H}`);e.setAttribute('class','trnfx');e.setAttribute('aria-hidden','true');
    const arc=a=>`<g transform="rotate(${a}) scale(${s} 1)"><path class="ln" d="M-1.18-.68A1.36 1.36 0 0 1 .68-1.18"/><path class="hd" d="M1.02-.96L.45-1.36L.52-.86z"/></g>`;
    e.innerHTML=`<g transform="translate(${cx+.5} ${cy+.5})"><g class="w">${arc(0)}${arc(180)}</g></g>`;boardEl.appendChild(e);
    const K=[];for(let i=0;i<=16;i++){const k=i/16;K.push({transform:`rotate(${(go(k)*45*s).toFixed(1)}deg)`,opacity:k<.12?k/.12:k>.8?(1-k)/.2:1})}e.querySelector('.w').animate(K,{duration:dur,delay,easing:'linear',fill:'both'});
    setTimeout(()=>e.remove(),delay+dur+60);
  },
  /* sparks from a lightning rod to each piece it has just taunted */
  bolts(L,at){
    const W=G.v.W,H=G.v.H,xy=q=>{const d=disp(q);return[d%W+.5,((d/W)|0)+.5]},e=document.createElementNS('http://www.w3.org/2000/svg','svg');e.setAttribute('viewBox',`0 0 ${W} ${H}`);e.setAttribute('class','boltfx');e.setAttribute('aria-hidden','true');
    let h='';for(const{a,b}of L){const[x,y]=xy(a),[X,Y]=xy(b),Y0=y-.34,n=Math.max(3,Math.round(Math.hypot(X-x,Y-Y0)*2.5)),nx=-(Y-Y0),ny=X-x,l=Math.hypot(nx,ny)||1;let d=`M${x} ${Y0}`;for(let i=1;i<n;i++){const o=(i%2?1:-1)*(.1+.07*((i*7)%3));d+=`L${(x+(X-x)*i/n+nx/l*o).toFixed(2)} ${(Y0+(Y-Y0)*i/n+ny/l*o).toFixed(2)}`}d+=`L${X} ${Y}`;h+=`<path class="o" d="${d}"/><path class="i" d="${d}"/>`;this.ring(b,at+120,'zap')}
    e.innerHTML=h;boardEl.appendChild(e);e.animate([{opacity:0},{opacity:1,offset:.1},{opacity:.25,offset:.28},{opacity:1,offset:.38},{opacity:.4,offset:.6},{opacity:.9,offset:.68},{opacity:0}],{duration:LURE_MS,delay:at,fill:'both'});setTimeout(()=>e.remove(),at+LURE_MS+60);
  },
  /* the magnet's field: ripples running from it to the piece when it pushes, back when it pulls */
  pull(m,dur,delay){
    const W=G.v.W,H=G.v.H,c=q=>{const d=disp(q);return[d%W+.5,((d/W)|0)+.5]},[x,y]=c(m.from),[a,b]=c(m.via),n=Math.hypot(a-x,b-y),ang=Math.atan2(b-y,a-x)*180/Math.PI,inw=cheb(m.from,m.to)<cheb(m.from,m.via);
    const el=document.createElementNS('http://www.w3.org/2000/svg','svg');el.setAttribute('viewBox',`0 0 ${W} ${H}`);el.setAttribute('class','magfx '+(inw?'in':'out'));el.setAttribute('aria-hidden','true');
    const k=Math.max(3,Math.round(n*3));let h='';for(let i=0;i<k;i++)h+=`<path d="M0-.26Q.17 0 0 .26" transform="translate(${(.42+(n-.6)*i/(k-1)).toFixed(2)} 0)"/>`;
    el.innerHTML=`<g transform="translate(${x} ${y}) rotate(${ang})">${h}</g>`;boardEl.appendChild(el);
    el.querySelectorAll('path').forEach((e,i)=>e.animate([{opacity:0},{opacity:1,offset:.3},{opacity:0}],{duration:dur*.42,delay:delay+(inw?k-1-i:i)/k*dur*.36,iterations:2,fill:'both'}));
    setTimeout(()=>el.remove(),delay+dur*1.4);
  },
  /* a burst of fire over sq, size in squares */
  fire(sq,at,size){
    const host=sqEl(sq);if(!host)return;const e=document.createElement('i');e.className='boomfx';e.style.inset=`${(1-size)*50}%`;
    const ray=(n,r,w,o)=>Array.from({length:n},(_,i)=>`<path d="M${-w} 0L0 ${-r*(i%2?1:.72)}L${w} 0z" transform="rotate(${i*360/n+o})"/>`).join('');
    e.innerHTML=`<svg viewBox="-50 -50 100 100"><g class="b1">${ray(14,50,9,0)}<circle r="24"/></g><g class="b2">${ray(12,38,8,11)}<circle r="19"/></g><g class="b3">${ray(10,24,6,5)}<circle r="13"/></g></svg>`;host.appendChild(e);
    const go=(c,k,d,l)=>e.querySelector(c).animate(k,{duration:d,delay:at+l,easing:'cubic-bezier(.1,.8,.3,1)',fill:'both'});
    go('.b1',[{opacity:0,transform:'scale(.1)'},{opacity:1,transform:'scale(.9)',offset:.3},{opacity:0,transform:'scale(1.12) rotate(14deg)'}],720,0);
    go('.b2',[{opacity:0,transform:'scale(.1)'},{opacity:1,transform:'scale(.95)',offset:.35},{opacity:0,transform:'scale(1.05) rotate(-10deg)'}],600,30);
    go('.b3',[{opacity:0,transform:'scale(.1)'},{opacity:1,transform:'scale(1)',offset:.3},{opacity:0,transform:'scale(.7)'}],460,50);
    setTimeout(()=>e.remove(),at+900);
  },
  /* a piece the fire took: it stands (or walks in from `from`) until the blast, then is thrown away from o */
  blown(sq,pc,from,dur,delay,at,o){
    const host=sqEl(sq);if(!host)return;const W=G.v.W,d=disp(sq),a=disp(from),c=disp(o),x=(a%W-d%W)*100,y=(((a/W)|0)-((d/W)|0))*100,dx=(d%W-c%W)*85,dy=(((d/W)|0)-((c/W)|0))*85,g=document.createElement('div'),t=at+520;
    g.className='capghost';g.innerHTML=pieceSVG(pc);host.appendChild(g);const S=`translate(${x}%,${y}%)`,land=Math.max(delay+1,delay+dur*.86);
    g.animate([{transform:S,opacity:1},{transform:S,opacity:1,offset:delay/t,easing:'cubic-bezier(.45,.05,.3,1)'},{transform:'none',opacity:1,offset:land/t},{transform:'none',opacity:1,filter:'none',offset:Math.max(land,at)/t},{transform:`translate(${dx*.6}%,${dy*.6-40}%) scale(1.15) rotate(${dx<0?-60:60}deg)`,opacity:1,filter:'brightness(.45)',offset:(at+230)/t},{transform:`translate(${dx}%,${dy+10}%) scale(.5) rotate(${dx<0?-150:150}deg)`,opacity:0,filter:'brightness(.2)'}],{duration:t,fill:'forwards'}).onfinish=()=>g.remove();
  },
  /* powder barrels go off: one burst over each 3x3, the pieces thrown outwards, small slimes from a big one that was hit */
  blast(p,at){
    const{m,boom:B,dur,delay}=p,went='ncbekqhwxMLvJ'.includes(m.flag);
    for(const q of B.at)this.fire(q,at,3.1);
    for(const[q,pc]of B.dead){
      const R=m.flag==='Q'&&C.ringOf(G.v,m.from),ri=R?R.indexOf(q):-1,from=p.drop?q:ri>=0?R[(ri-m.turn+8)%8]:(m.flag==='H'||m.flag==='l'&&!m.captured)&&q===m.to?m.via:went&&q===m.to&&C.isW(pc)===C.isW(m.piece)?m.from:q;
      this.blown(q,pc,from,dur,delay,at+20,B.at.slice().sort((a,b)=>cheb(a,q)-cheb(b,q))[0]);
    }
    const S=B.dead.filter(x=>C.typ(x[1])==='m').map(x=>x[0]);
    (p.spb||[]).forEach((q,i)=>{if(i%2)return;const o=S.find(x=>cheb(x,q)<=1);if(o==null&&p.land)return;this.spawn(o>=0?o:q,q,at+260+i*35)});
    this.later(()=>this.shake(),at);
  },
  /* a saturn leaves by one side of the board and comes in at the other */
  round(m,o,dur,delay){
    const el=pieceEl(m.to),host=sqEl(m.from);if(!el||!host)return;const s=G.flipped?-1:1,x=o[0]*100*s,y=o[1]*100*s,t=dur*1.25,E='cubic-bezier(.4,.05,.45,1)',g=document.createElement('div');
    g.className='capghost';g.innerHTML=pieceSVG(m.piece);host.appendChild(g);
    g.animate([{transform:'none'},{transform:'none',offset:delay/(delay+t),easing:E},{transform:`translate(${x}%,${y}%)`}],{duration:delay+t,fill:'forwards'}).onfinish=()=>g.remove();
    el.classList.add('anim');
    el.animate([{transform:`translate(${-x}%,${-y}%)`},{transform:'none'}],{duration:t,delay,easing:E,fill:'backwards'}).onfinish=()=>el.classList.remove('anim');
    const W=G.v.W,c=m.from%W,n=o[0]>0?W-c:c+1,k=n/Math.abs(o[0]),r=m.from+(o[1]/Math.abs(o[0]))*(n-1)*W+(o[0]>0?n-1:1-n),q=Math.round(r+(o[1]/Math.abs(o[0]))*W+(o[0]>0?1-W:W-1));
    this.ring(Math.round(r),delay+t*k*.72,'warp');if(q>=0&&q<G.v.N)this.ring(q,delay+t*k*.72+60,'warp');
  },
  /* an anvil goes up, and its mark closes in on the square it will strike */
  rocket(m,dur,delay){
    const host=sqEl(m.from),mk=sqEl(m.to)&&sqEl(m.to).querySelector('.skyt');this.ring(m.from,delay+dur*.2,'land');
    if(host){const g=document.createElement('div'),T=delay+dur;g.className='capghost';g.innerHTML=pieceSVG(m.piece);host.appendChild(g);
      g.animate([{transform:'none'},{transform:'none',offset:delay/T},{transform:'translateY(6%) scale(1.14,.8)',offset:(delay+dur*.24)/T,easing:'cubic-bezier(.5,0,.9,.5)'},{transform:'translateY(-240%) scale(1.9)',opacity:1,offset:(delay+dur*.8)/T},{transform:'translateY(-420%) scale(2.4)',opacity:0}],{duration:T,fill:'forwards'}).onfinish=()=>g.remove()}
    if(mk)mk.animate([{opacity:0,transform:'scale(2.6) rotate(-90deg)'},{opacity:1,transform:'scale(.86) rotate(6deg)',offset:.75},{opacity:1,transform:'none'}],{duration:dur*.7,delay:delay+dur*.55,easing:'ease-out',fill:'backwards'});
  },
  /* it comes down: on what stands there, on an empty square, or (when it may not stay) back to where it goes */
  fall(p,at){
    const L=p.land,el=L.sq>=0&&pieceEl(L.sq),W=G.v.W;if(L.hit)this.vanish(L.to,L.hit,at,true);
    const a=disp(L.to),b=L.sq>=0?disp(L.sq):a,x=(a%W-b%W)*100,y=(((a/W)|0)-((b/W)|0))*100,o=(X,Y,s)=>`translate(${X}%,${Y}%) scale(${s})`;
    if(el){
      const t0=at-300,D=L.back?760:560,hit=300/D;el.classList.add('anim');
      el.animate([{opacity:0,transform:o(x,y-460,'2.3'),easing:'cubic-bezier(.7,0,1,.7)'},{opacity:1,transform:o(x,y-300,'1.9'),offset:hit*.35,easing:'cubic-bezier(.7,0,1,.7)'},{opacity:1,transform:o(x,y+8,'1.2,.78'),offset:hit},...(L.back?[{opacity:1,transform:o(x*.5,y*.5-70,'1.15'),offset:.7}]:[{opacity:1,transform:o(0,-5,'.96,1.06'),offset:.72}]),{opacity:1,transform:'none'}],{duration:D,delay:t0,fill:'backwards'}).onfinish=()=>el.classList.remove('anim');
    }
    this.ring(L.to,at,L.hit?'cap':'land');this.dust(L.to,at);this.later(()=>this.shake(),at);
    if(L.hit&&C.typ(L.hit)==='m')(p.spb||[]).forEach((q,i)=>{if(i%2===0&&cheb(q,L.to)<=1)this.spawn(L.to,q,at+80+i*35)});
  },
  /* the water rises: the cracked squares tip and go under one after another round the board, and the pieces on them sink */
  sink(S,at){
    const W=G.v.W,k=G.mode==='bvb'&&settings.speed==='fast'?.6:1,when=q=>{const d=disp(q);return at+(d%W+((d/W)|0))*24*k};
    for(const e of boardEl.querySelectorAll('.shore,.rimc'))e.animate([{opacity:0},{opacity:0,offset:.85},{}],{duration:at+1300*k}); /* the new shore and the next cracks wait for the water */
    for(const q of S.ring){const host=sqEl(q);if(!host)continue;
      const e=document.createElement('i'),d=when(q),a=q%2?3:-3;e.className='dryc'+(((q%W)+((q/W)|0))&1?' d':'');e.innerHTML=RIM_SVG;host.appendChild(e);
      e.animate([{opacity:1,transform:'none'},{opacity:1,transform:`rotate(${a}deg) scale(.97)`,offset:.35},{opacity:0,transform:`translateY(12%) rotate(${-a*2}deg) scale(.82)`}],{duration:700*k,delay:d,easing:'ease-in',fill:'forwards'}).onfinish=()=>e.remove();
      this.ring(q,d+430*k,'foam')}
    for(const[q,p]of S.list){const host=sqEl(q);if(!host)continue;
      const g=document.createElement('div');g.className='pc gsunk';g.innerHTML=pieceSVG(p);host.appendChild(g);
      this.under(q,when(q)+260*k,g,k)}
  },
  /* one piece going down: it tilts and slides under a waterline that stays where it is, and leaves bubbles */
  under(q,at,g,k=1){
    const host=sqEl(q),el=g||pieceEl(q);if(!host||!el)return;
    if(!g){const f=document.createElement('i');f.className='flood';host.insertBefore(f,host.firstChild);f.animate([{opacity:0},{opacity:1}],{duration:420,delay:at-120,fill:'both'});this.ring(q,at+80,'foam')}
    const y=(t,cut,rot,o)=>({transform:`translateY(${t}%) rotate(${rot}deg)`,clipPath:`inset(-20% -20% ${cut}% -20%)`,opacity:o});
    const A=el.animate([y(0,0,0,1),y(-3,0,5,1),y(16,26,-7,1),y(40,52,6,1),y(74,88,-4,.9)].map((f,i)=>({...f,offset:[0,.15,.45,.72,1][i]})),{duration:1000*k,delay:at,easing:'ease-in',fill:'forwards'});
    if(g)A.onfinish=()=>g.remove();
    for(let i=0;i<4;i++){const b=document.createElement('i');b.className='bub';b.style.left=28+i*14+'%';host.appendChild(b);
      b.animate([{opacity:0,transform:'translateY(40%) scale(.4)'},{opacity:.95,transform:'translateY(-60%) scale(1)',offset:.35},{opacity:0,transform:`translateY(${-190-i%2*90}%) scale(1.25)`}],{duration:620*k,delay:at+(560+i*110)*k,easing:'ease-out',fill:'backwards'}).onfinish=()=>b.remove()}
  },
  /* a castle wall takes its first hit: it shakes, and only then shows its crack */
  crack(sq,at){
    const el=pieceEl(sq),k=el&&el.querySelector('.ck');if(!el)return;
    el.animate([{transform:'none'},{transform:'translate(5%,2%)'},{transform:'translate(-5%,0)'},{transform:'translate(3%,1%)'},{transform:'none'}],{duration:260,delay:at});
    if(k)k.animate([{opacity:0},{opacity:1}],{duration:90,delay:at,fill:'backwards'});
  },
  /* chips of the board thrown out sideways */
  dust(sq,at){
    const host=sqEl(sq);if(!host)return;
    for(let i=0;i<10;i++){const e=document.createElement('i');e.className='skchip';host.appendChild(e);const s=i%2?1:-1,x=(60+Math.random()*110)*s,y=-(10+Math.random()*70);
      e.animate([{opacity:0,transform:'translate(-50%,-50%)'},{opacity:1,transform:'translate(-50%,-50%)',offset:.02},{opacity:1,transform:`translate(${x*.7}%,${y}%) rotate(${s*120}deg)`,offset:.5},{opacity:0,transform:`translate(${x}%,30%) rotate(${s*260}deg) scale(.5)`}].map(k=>({...k,transform:k.transform.replace(/translate\(([-\d.]+)%,([-\d.]+)%\)/,(_,X,Y)=>`translate(calc(var(--bs)/var(--w)*${(X/100).toFixed(2)}),calc(var(--bs)/var(--w)*${(Y/100).toFixed(2)}))`)})),{duration:560,delay:at,easing:'ease-out',fill:'backwards'}).onfinish=()=>e.remove()}
  },
  /* the decree: the king strikes once, and a seal drops on every piece of that type, the near ones first */
  law(m,dur,delay){
    const t=C.typ(G.st.board[m.to]),at=delay+dur*.42;this.ring(m.from,at,'pr');
    const el=pieceEl(m.from);if(el)el.animate([{transform:'none'},{transform:'translateY(-22%) scale(1.12)',offset:.38,easing:'ease-in'},{transform:'translateY(4%) scale(1.08,.9)',offset:.55},{transform:'none'}],{duration:dur*.8,delay,easing:'ease-out'});
    G.st.board.forEach((p,q)=>{if(!p||C.typ(p)!==t||!G.st.fz[q])return;const e=sqEl(q),b=e&&e.querySelector('.frz'),d=at+80+cheb(q,m.from)*45;
      this.ring(q,d+150,'pr');if(b)b.animate([{opacity:0,transform:'scale(3.2) rotate(-24deg)'},{opacity:1,transform:'scale(.86)',offset:.6},{opacity:1,transform:'none'}],{duration:320,delay:d,easing:'ease-in',fill:'backwards'});
      const x=e&&e.querySelector('.pc');if(x)x.animate([{filter:'none',transform:'none'},{filter:'none',transform:'none',offset:.6},{transform:'scale(1.06,.93)',offset:.75},{transform:'none'}],{duration:330,delay:d,fill:'backwards'})});
  },
  /* the Card King's trick: he and the piece each turn into the back of a card, the cards cross, and they turn over in each other's place */
  deal(m,dur,delay){
    const W=G.v.W,a=disp(m.from),b=disp(m.to),X=(b%W-a%W)*100,Y=(((b/W)|0)-((a/W)|0))*100,n=Math.hypot(X,Y)||1,E='cubic-bezier(.45,0,.4,1)';
    this.ring(m.from,delay,'pr');this.ring(m.to,delay,'pr');
    for(const[q,x,y,k]of[[m.to,-X,-Y,1],[m.from,X,Y,-1]]){ /* each comes from the other's square, bowing out to its own side */
      const el=pieceEl(q),host=sqEl(q);if(!el||!host)continue;
      const bow=Math.min(70,n*.28)*k,mx=x*.5+Y/n*bow,my=y*.5-X/n*bow,T=(u,v,s,z=1)=>`translate(${u}%,${v}%) scale(${s*z},${z})`;
      el.classList.add('anim');
      el.animate([{transform:T(x,y,1),opacity:1},{transform:T(x,y,.02,1.08),opacity:1,offset:.17},{transform:T(x,y,.02,1.08),opacity:0,offset:.175},{transform:T(0,0,.02,1.08),opacity:0,offset:.79},{transform:T(0,0,.02,1.08),opacity:1,offset:.795},{transform:T(0,0,1,1.08),opacity:1,offset:.93},{transform:'none',opacity:1}],{duration:dur,delay,fill:'backwards'}).onfinish=()=>el.classList.remove('anim');
      const c=document.createElement('i');c.className='kcard';host.appendChild(c);
      c.animate([{transform:T(x,y,.02),opacity:0},{transform:T(x,y,.02),opacity:0,offset:.17},{transform:T(x,y,.02),opacity:1,offset:.175},{transform:T(x,y,1,1.1),opacity:1,offset:.3,easing:E},{transform:T(mx,my,1,1.28),opacity:1,offset:.48,easing:E},{transform:T(0,0,1,1.1),opacity:1,offset:.67},{transform:T(0,0,.02),opacity:1,offset:.79},{transform:T(0,0,.02),opacity:0,offset:.795},{transform:T(0,0,.02),opacity:0}],{duration:dur,delay,fill:'both'}).onfinish=()=>c.remove();
      this.ring(q,delay+dur*.8,'pr');
    }
  },
  /* a draughtsman hops from landing to landing, each piece it passes over going down under it; on the last rank a second disc drops on it */
  hops(p){
    const{m,dur,delay}=p,W=G.v.W,el=p.trap&&p.trap.dead?null:pieceEl(m.to),n=m.path.length,end=disp(m.to),off=q=>{const d=disp(q);return[(d%W-end%W)*100,(((d/W)|0)-((end/W)|0))*100]},got=[m.captured,m.cap1,m.cap2],K=[];
    let a=off(m.from);const T=(x,y,k)=>`translate(${x}%,${y}%) scale(${k})`;
    m.path.forEach((q,i)=>{const b=off(q),t0=.86*i/n,t1=.86*(i+1)/n,D=t1-t0,far=Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]))/100;
      K.push({transform:T(a[0],a[1],i?'1.1,.86':'1'),offset:t0,easing:'cubic-bezier(.3,.1,.6,1)'},{transform:T((a[0]+b[0])/2,(a[1]+b[1])/2-46-far*10,'1.16'),offset:t0+D*.52,easing:'cubic-bezier(.5,0,.8,.6)'},{transform:T(b[0],b[1],'1.12,.84'),offset:t0+D*.9});
      const at=delay+dur*(t0+D*.62);this.vanish(m.caps[i],got[i],at,G.mode==='bvb'||VAL[C.typ(got[i])]>=3);this.ring(m.caps[i],at,'cap');this.ring(q,delay+dur*t1,'land');a=b});
    if(!el)return;
    K.push({transform:'scale(1.05,.95)',offset:.92},{transform:'none',offset:1});
    if(p.crown){const X=el.innerHTML;el.innerHTML=pieceSVG(C.isW(m.piece)?'Ø':'ø');this.later(()=>{if(el.isConnected)el.innerHTML=X},delay+dur*.86+90);this.crowned(m.to,delay+dur*.86)}
    el.classList.add('anim');el.animate(K,{duration:dur,delay,fill:'backwards'}).onfinish=()=>el.classList.remove('anim');
  },
  /* the second disc comes down on a draughtsman that reached the last rank */
  crowned(q,at){
    const host=sqEl(q),el=pieceEl(q);if(!host)return;const g=document.createElement('i');g.className='disc2';host.appendChild(g);
    g.animate([{opacity:0,transform:'translateY(-190%) scale(1.25)'},{opacity:1,transform:'translateY(-150%) scale(1.2)',offset:.2,easing:'cubic-bezier(.6,0,1,.7)'},{opacity:1,transform:'none'}],{duration:260,delay:at-170,fill:'both'}).onfinish=()=>g.remove();
    this.ring(q,at+90,'pr');this.ring(q,at+190,'pr');if(el)el.animate([{transform:'none'},{transform:'scale(1.14,.8)',offset:.25},{transform:'scale(.95,1.1)',offset:.6},{transform:'none'}],{duration:380,delay:at+90});
  },
  /* the chain is thrown: its links run out to the enemy one after another, bite, and pull tight */
  bindc(e,p){
    const{m,dur,delay}=p,L=[...e.querySelectorAll('.l')],n=L.length,el=pieceEl(m.to);
    L.forEach((g,i)=>g.animate([{opacity:0,transform:`translate(-.5px,${i%2?.16:-.16}px) scale(.4)`},{opacity:1,transform:`translate(0,${i%2?.12:-.12}px)`,offset:.35},{opacity:1,transform:`translate(0,${i%2?-.07:.07}px)`,offset:.65},{opacity:1,transform:'none'}],{duration:dur*.55,delay:delay+dur*(.06+.4*i/n),fill:'backwards',easing:'ease-out'}));
    this.ring(m.to,delay+dur*.55,'cap');const b=sqEl(m.to)&&sqEl(m.to).querySelector('.bnd');if(b)b.animate([{opacity:0,transform:'scale(2.4)'},{opacity:1,transform:'none'}],{duration:220,delay:delay+dur*.55,fill:'backwards'});
    if(el)el.animate([0,-8,7,-5,4,-2,0].map(x=>({transform:`translateX(${x}%)`})),{duration:380,delay:delay+dur*.56});
  },
  /* a loose copy of a chain over the board, for its last moment */
  loose(a,b,w,cls){const t=document.createElement('div');t.innerHTML=chainSVG(a,b,w,'fly '+(cls||''));const e=t.firstChild;boardEl.appendChild(e);return e},
  /* two gold plates close on every piece caught between two of the Pincer King's */
  pinched(p){
    const{m}=p,W=G.v.W,at=pinAt(p);
    p.pinch.forEach((x,i)=>{
      const host=sqEl(x.sq);if(!host)return;const a=disp(x.sq),b=disp(m.to),flat=((a/W)|0)===((b/W)|0),t=at+i*70,T=t+440,ax=v=>flat?`translateX(${v}%)`:`translateY(${v}%)`;
      if(x.dead){const g=document.createElement('div');g.className='capghost';g.innerHTML=pieceSVG(x.piece);host.appendChild(g);
        g.animate([{opacity:1,transform:'none'},{opacity:1,transform:'none',offset:(t+110)/T,easing:'cubic-bezier(.5,0,.9,.6)'},{opacity:1,transform:flat?'scale(.34,1.16)':'scale(1.16,.34)',offset:(t+190)/T},{opacity:1,transform:flat?'scale(.24,1.1)':'scale(1.1,.24)',offset:(t+300)/T},{opacity:0,transform:flat?'scale(.02,1.2)':'scale(1.2,.02)'}],{duration:T,fill:'forwards'}).onfinish=()=>g.remove()}
      else{const el=pieceEl(x.sq);if(el)el.animate([{transform:'none'},{transform:flat?'scale(.72,1.1)':'scale(1.1,.72)',offset:.35},{transform:flat?'scale(1.1,.95)':'scale(.95,1.1)',offset:.65},{transform:'none'}],{duration:420,delay:t+110})}
      for(const s of[-1,1]){const c=document.createElement('i');c.className='clamp'+(flat?'':' v')+(s>0?' r':'');host.appendChild(c);const far=s*260,near=x.dead?s*-105:s*-20;
        c.animate([{opacity:0,transform:ax(far)},{opacity:1,transform:ax(far*.7),offset:.18,easing:'cubic-bezier(.7,0,.9,.5)'},{opacity:1,transform:ax(near),offset:.4},{opacity:1,transform:ax(near*.9),offset:.62},{opacity:0,transform:ax(far*.6)}],{duration:560,delay:t-30,fill:'both'}).onfinish=()=>c.remove()}
      this.ring(x.sq,t+190,x.dead?'cap':'pr');
    });
    if(G.mode==='bvb'||p.pinch.some(x=>x.dead&&VAL[C.typ(x.piece)]>=3))this.later(()=>this.shake(),at+190);
  },
  /* a cage drops on the taken piece and is carried off to the Jailer */
  jail(sq,p,at){
    const host=sqEl(sq);if(!host)return;const W=G.v.W,k=C.isW(p)?G.st.kb:G.st.trio?C.kof(G.st,'w','j').q:G.st.kw,a=disp(sq),b=disp(k),x=(b%W-a%W)*100,y=(((b/W)|0)-((a/W)|0))*100,g=document.createElement('div'),n=100/Math.max(100,Math.hypot(x,y)),t=Math.max(1,at-60),T=t+920;
    g.className='capghost jailed';g.innerHTML=pieceSVG(p)+`<i class="cage">${CAGE}</i>`;host.appendChild(g);
    g.animate([{transform:'none',opacity:1},{transform:'none',opacity:1,offset:t/T},{transform:'translateY(-46%) scale(1.04)',opacity:1,offset:(t+210)/T},{transform:'translateY(-50%) scale(1.04)',opacity:1,offset:(t+400)/T,easing:'cubic-bezier(.5,0,.6,1)'},{transform:`translate(${x*(1-.12*n)}%,${y*(1-.12*n)-18}%) scale(.55)`,opacity:1,offset:(t+800)/T},{transform:`translate(${x}%,${y}%) scale(.2)`,opacity:0}],{duration:T,fill:'forwards'}).onfinish=()=>g.remove();
    const c=g.lastChild;c.animate([{opacity:0,transform:'translateY(-110%)'},{opacity:1,transform:'translateY(-70%)',offset:.3,easing:'cubic-bezier(.6,0,1,.6)'},{opacity:1,transform:'translateY(4%)',offset:.8},{opacity:1,transform:'none'}],{duration:260,delay:t,fill:'both'});
    this.ring(k,t+830,'pr');
  },
  /* the cage opens over the king and the prisoner hops out, turned */
  release(m,dur,delay){
    const W=G.v.W,a=disp(m.from),b=disp(m.to),x=(a%W-b%W)*100,y=(((a/W)|0)-((b/W)|0))*100,el=pieceEl(m.to),host=sqEl(m.from),w=C.isW(m.put),was=pieceSVG(w?m.put.toLowerCase():m.put.toUpperCase());this.ring(m.from,delay,'pr');
    if(host){const c=document.createElement('i');c.className='cage up';c.innerHTML=CAGE;host.appendChild(c);
      c.animate([{opacity:0,transform:'scale(.5)'},{opacity:1,transform:'translateY(-14%) scale(.9)',offset:.22},{opacity:1,transform:'translateY(-14%) scale(.9)',offset:.36},{opacity:1,transform:'translateY(-70%) scale(.92)',offset:.55},{opacity:0,transform:'translateY(-110%) scale(.9)'}],{duration:dur,delay,fill:'both'}).onfinish=()=>c.remove()}
    if(!el)return;const own=el.innerHTML;el.innerHTML=was;this.later(()=>{if(el.isConnected)el.innerHTML=own},delay+dur*.66);
    el.classList.add('anim');el.animate([{opacity:0,transform:`translate(${x}%,${y}%) scale(.3)`},{opacity:0,transform:`translate(${x}%,${y-14}%) scale(.42)`,offset:.2},{opacity:1,transform:`translate(${x}%,${y-14}%) scale(.5)`,offset:.3},{opacity:1,transform:`translate(${x}%,${y-14}%) scale(.5)`,offset:.4,easing:'cubic-bezier(.3,.1,.6,1)'},{transform:`translate(${x*.5}%,${y*.5-60}%) scale(.95,1)`,offset:.56,easing:'cubic-bezier(.5,0,.8,.6)'},{transform:'scale(.06,1.08)',offset:.66},{transform:'scale(1.1,.9)',offset:.8},{opacity:1,transform:'none'}],{duration:dur,delay,fill:'backwards'}).onfinish=()=>el.classList.remove('anim');
    this.ring(m.to,delay+dur*.7,'raise');
  },
  /* a chain stretched too far: it glows, snaps in the middle and its links fall */
  unlink(x,at){
    const e=this.loose(x.a,x.b,x.w,'taut'),L=[...e.querySelectorAll('.l')],n=L.length,T=at+620;
    L.forEach((g,i)=>{const s=i<n/2?-1:1,r=Math.random;g.animate([{opacity:0,transform:'none'},{opacity:1,transform:'none',offset:Math.max(.01,(at-160)/T)},{opacity:1,transform:'scale(1.12)',offset:at/T,easing:'cubic-bezier(.1,.7,.5,1)'},{opacity:0,transform:`translate(${(s*(.2+r()*.5)).toFixed(2)}px,${((r()-.5)*1.1).toFixed(2)}px) rotate(${Math.round((r()-.5)*400)}deg)`}],{duration:T,fill:'both'})});
    setTimeout(()=>e.remove(),T+40);
  },
  /* the chain is dead: what it held shudders and is pulled under, the chain running out after it */
  dragged(p){
    const{m,dur,delay}=p,at=dragAt(p),mine=C.isW(m.piece)?'w':'b';
    for(const d of p.drag){
      const host=sqEl(d.sq),self=d.side===mine&&d.sq===m.to&&m.flag!=='C',e=this.loose(d.at,d.sq,d.side==='b','soul');
      e.animate([{opacity:0},{opacity:0,offset:.4},{opacity:1,offset:.5},{opacity:1,offset:.8},{opacity:0}],{duration:at+420,fill:'both'}).onfinish=()=>e.remove();
      if(!host)continue;
      if(!d.dead){const el=pieceEl(d.sq);if(el)this.later(()=>el.isConnected&&el.animate([0,-9,8,-6,5,-2,0].map(x=>({transform:`translateX(${x}%)`})),{duration:420}),at);this.ring(d.sq,at+120,'pr');continue}
      const W=G.v.W,b=disp(d.sq),f=self&&!p.drop?disp(m.from):b,x=(f%W-b%W)*100,y=(((f/W)|0)-((b/W)|0))*100,g=document.createElement('div'),T=at+620,mv=Math.max(delay+1,delay+dur*.86);
      g.className='capghost';g.innerHTML=pieceSVG(d.piece);host.appendChild(g);
      g.animate([{transform:`translate(${x}%,${y}%)`,offset:0},{transform:`translate(${x}%,${y}%)`,offset:delay/T,easing:'cubic-bezier(.45,.05,.3,1)'},{transform:'none',offset:mv/T},{transform:'none',filter:'none',opacity:1,offset:at/T},{transform:'translateX(-7%)',offset:(at+60)/T},{transform:'translateX(7%)',offset:(at+130)/T},{transform:'translateY(-6%) scale(.96,1.08)',filter:'brightness(.8)',opacity:1,offset:(at+230)/T,easing:'cubic-bezier(.6,0,.9,.5)'},{transform:'translateY(46%) scale(.35,.2)',filter:'brightness(.2)',opacity:0}],{duration:T,fill:'forwards'}).onfinish=()=>g.remove();
      const h=document.createElement('i');h.className='pit';host.appendChild(h);h.animate([{opacity:0,transform:'scale(.2)'},{opacity:1,transform:'scale(1)',offset:.35},{opacity:1,transform:'scale(1)',offset:.7},{opacity:0,transform:'scale(.6)'}],{duration:760,delay:at+20,fill:'both',easing:'ease-out'}).onfinish=()=>h.remove();
      this.ring(d.sq,at+430,'cap');
      if(C.typ(d.piece)==='m'&&!p.boom)(p.spb||[]).forEach((q,i)=>{if(i%2===0&&cheb(q,d.sq)<=1)this.spawn(d.sq,q,at+420+i*35)});
    }
  },
  /* the cannon fires over the piece between: a kick, a ball that rises and falls, a burst, and the cannon rolls up to the empty square */
  shell(p){
    const{m,dur,delay}=p,W=G.v.W,a=disp(m.from),b=disp(m.to),x=(b%W-a%W)*100,y=(((b/W)|0)-((a/W)|0))*100,d=cheb(m.from,m.to),hit=delay+dur*.5,out=p.trap&&p.trap.dead,host=sqEl(m.from),stay=m.flag==='t',el=out?null:pieceEl(stay?m.from:m.to),ux=Math.sign(x),uy=Math.sign(y);
    if(host){
      for(const[c,r]of[['cshade',0],['cball',1]]){const e=document.createElement('i');e.className=c;host.appendChild(e);const K=[];for(let i=0;i<=8;i++){const t=i/8;K.push({transform:`translate(${x*t/.3}%,${y*t/.3-(r?Math.sin(Math.PI*t)*(150+d*42):0)}%) scale(${r?1+Math.sin(Math.PI*t)*.55:1-Math.sin(Math.PI*t)*.4})`,opacity:r?1:.45})}
        e.animate(K,{duration:dur*.38,delay:delay+dur*.12,easing:'linear',fill:'none'}).onfinish=()=>e.remove()}
      for(let i=0;i<5;i++){const e=document.createElement('i');e.className='cpuff';host.appendChild(e);const s=(i-2)*22;
        e.animate([{opacity:0,transform:'translate(-50%,-50%) scale(.3)'},{opacity:.85,transform:`translate(calc(-50% + ${ux*130+(uy?s:0)}%),calc(-50% + ${uy*130+(ux?s:0)}%)) scale(1)`,offset:.3},{opacity:0,transform:`translate(calc(-50% + ${ux*190+(uy?s*2.6:0)}%),calc(-50% + ${uy*190+(ux?s*2.6:0)-40}%)) scale(1.7)`}],{duration:520,delay:delay+dur*.11+i*14,easing:'ease-out',fill:'backwards'}).onfinish=()=>e.remove()}
    }
    this.fire(m.to,hit,1.25);this.vanish(m.to,m.captured,hit,false);this.ring(m.to,hit,'cap');this.later(()=>this.shake(),hit);
    if(!el)return;
    if(stay){el.animate([{transform:'none'},{transform:`translate(${ux*5}%,${uy*5}%) scale(1.06,.94)`,offset:.09},{transform:`translate(${-ux*20}%,${-uy*20}%) scale(1.12,.9)`,offset:.16},{transform:'none',offset:.34},{transform:'none'}],{duration:dur*.96,delay,easing:'ease-out',fill:'backwards'});return}
    const k=dur*.96,S=(u,v,z)=>`translate(${-x+u}%,${-y+v}%) scale(${z})`;el.classList.add('anim');
    el.animate([{transform:S(0,0,'1')},{transform:S(ux*5,uy*5,'1.06,.94'),offset:.09},{transform:S(-ux*20,-uy*20+(ux?-4:0),'1.12,.9'),offset:.16,easing:'ease-out'},{transform:S(0,0,'1'),offset:.34},{transform:S(0,0,'1'),offset:.58,easing:'cubic-bezier(.45,.05,.3,1)'},{transform:'scale(1.06)',offset:.92},{transform:'none'}],{duration:k,delay,fill:'backwards'}).onfinish=()=>el.classList.remove('anim');
    this.ring(m.to,delay+dur*.86,'land');
  },
  /* the wheel turns as it rolls, and the squares behind it catch fire one after another */
  blaze(p){
    const{m,dur,delay}=p,el=pieceEl(m.to),W=G.v.W,a=disp(m.from),b=disp(m.to),n=cheb(m.from,m.to),way=(b%W-a%W)||(((b/W)|0)-((a/W)|0));
    if(el&&!p.drop)for(const w of el.querySelectorAll('.whl'))w.animate([{transform:`rotate(${-Math.sign(way)*200*n}deg)`},{transform:'none'}],{duration:dur*1.15,delay,easing:'cubic-bezier(.45,.05,.3,1)',fill:'backwards'});
    [m.from,...between(m.from,m.to)].forEach((q,i)=>{const e=sqEl(q),f=e&&e.querySelector('.flm');if(!f)return;const at=delay+(p.drop?i*60:dur*(.22+.5*i/n));
      f.animate([{opacity:0,transform:'translateY(30%) scale(.5,.1)'},{opacity:1,transform:'translateY(-6%) scale(1.1,1.3)',offset:.45},{opacity:1,transform:'none'}],{duration:380,delay:at,easing:'ease-out',fill:'backwards'})});
  },
  /* a small slime jumps out of the square o where the big one was taken */
  spawn(o,q,at){
    const el=pieceEl(q);if(!el)return;const W=G.v.W,a=disp(o),b=disp(q),x=(a%W-b%W)*100,y=(((a/W)|0)-((b/W)|0))*100;
    el.animate([{opacity:0,transform:`translate(${x}%,${y}%) scale(.5)`},{opacity:1,transform:`translate(${x*.5}%,${y*.5-45}%) scale(.95,1.15)`,offset:.45},{opacity:1,transform:'translate(0,8%) scale(1.25,.72)',offset:.75},{opacity:1,transform:'none'}],{duration:430,delay:at,easing:'ease-out',fill:'backwards'});
  },
  lunge(from,toward,dur,delay){
    const el=pieceEl(from);if(!el)return;
    const W=G.v.W,a=disp(from),b=disp(toward),dx=(b%W-a%W)*45,dy=(((b/W)|0)-((a/W)|0))*45;
    el.animate([{transform:'none'},{transform:`translate(${dx}%,${dy}%) scale(1.12)`,offset:.45},{transform:'none'}],{duration:dur,delay,easing:'cubic-bezier(.3,0,.3,1)'});
  },
  blink(sq,at){const el=pieceEl(sq);if(el)el.animate([{opacity:0,transform:'scale(.3)'},{opacity:1,transform:'scale(1.18)',offset:.65},{opacity:1,transform:'scale(1)'}],{duration:460,delay:at,easing:'ease-out',fill:'backwards'})},
  rise(sq,at){const el=pieceEl(sq);if(el)el.animate([{opacity:0,transform:'translateY(35%) scale(.7)'},{opacity:1,transform:'translateY(-6%) scale(1.08)',offset:.7},{opacity:1,transform:'none'}],{duration:620,delay:at,easing:'ease-out',fill:'backwards'})},
  pop(sq,at){const el=pieceEl(sq);if(el)el.animate([{transform:'scale(1)',filter:'brightness(1)'},{transform:'scale(1.35)',filter:'brightness(1.5)'},{transform:'scale(1)',filter:'brightness(1)'}],{duration:520,delay:at,easing:'ease-out'})},
  shake(){wrapEl.animate([{transform:'none'},{transform:'translate(-5px,2px)'},{transform:'translate(5px,-3px)'},{transform:'translate(-3px,-2px)'},{transform:'translate(2px,2px)'},{transform:'none'}],{duration:380,easing:'ease-out'})},
  topple(at){
    const k=G.st.turn==='w'?G.st.kw:G.st.kb,el=pieceEl(k);if(!el)return;
    el.animate([{transform:'none'},{transform:'translate(14%,10%) rotate(78deg) scale(.95)'}],{duration:700,delay:at,easing:'cubic-bezier(.5,0,.75,0)',fill:'forwards'});
  },
  zoomTo(from,to){
    const v=G.v,W=v.W,H=v.H,a=disp(from),b=disp(to),ax=a%W,ay=(a/W)|0,bx=b%W,by=(b/W)|0;
    const span=Math.max(Math.abs(ax-bx),Math.abs(ay-by))+1,maxS=W>8?3.2:2;
    const s=Math.max(1.35,Math.min(maxS,W/(span+2.5)));
    const cx=((ax+bx)/2+.5)/W,cy=((ay+by)/2+.5)/H;
    const tx=Math.min(0,Math.max(1-s,.5-s*cx)),ty=Math.min(0,Math.max(1-s,.5-s*cy));
    camEl.style.transform=`translate(${(tx*100).toFixed(2)}%,${(ty*100).toFixed(2)}%) scale(${s.toFixed(3)})`;
    wrapEl.classList.add('zoomed');
  },
  zoomOut(){camEl.style.transform='';wrapEl.classList.remove('zoomed')},
  banner(t,at,len){
    this.later(()=>{bannerEl.innerHTML=fmtLine(t);bannerEl.classList.add('show')},at);
    this.later(()=>bannerEl.classList.remove('show'),at+len);
  },
};

/* ---------- Eval bar (watch mode) ---------- */
function renderEval(){
  const on=G.mode==='bvb';$('#evalbar').hidden=!on;$('#castCard').hidden=!on;
  if(!on)return;
  const w=G.evalW,mate=Math.abs(w)>MATE_SCORE-2000;
  const pct=mate?(w>0?97:3):50+46*Math.tanh(w/700);
  $('#evFill').style.width=pct.toFixed(1)+'%';
  $('#evText').textContent=G.over&&G.over.reason==='mate'?'รุกจน':(siege()||isle()||trio())&&mate?(G.over?`${side(w>0?'w':'b')}ชนะ`:`${side(w>0?'w':'b')}ใกล้ชนะ`):mate?`${side(w>0?'w':'b')}รุกจนใน ${Math.ceil((MATE_SCORE-Math.abs(w))/2)}`:Math.abs(w)<20?'สูสี':`${side(w>0?'w':'b')} +${(Math.abs(w)/100).toFixed(1)}`;
}

/* ---------- Sound effects: synthesised with Web Audio, no audio files ---------- */
/* recorded files for Luminosity (l) and Void Monarch (v), made by sfx/make: [second of the hit, length, volume]. Any that has not loaded falls back to the synthesised sound */
const SMP={e:{eqpos:[.41,2.4,.4],eqneg:[2.73,4.7,.5],eqnull:[1.3,2.9,.44],eqzero:[1.96,4.7,.52],eqwake:[1.3,3.3,.44]},l:{witness:[1.12,2.9,.38],brilliance:[1.2,3.3,.5],annihilate:[.78,2.1,.38],lightspeed:[.6,1.2,.26],prism:[.42,2.9,.4]},
  v:{bind:[.14,1.7,.3],forge:[.26,1.8,.34],shell:[.14,1,.36],call:[.14,.95,.26],pin:[.14,2,.42],unseal:[.55,3,.52],spent:[.05,2.3,.36]}};
const Sfx={ctx:null,out:null,noise:null,buf:{},
  ensure(){
    if(!settings.sfx)return null;
    if(!this.ctx){
      const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
      const c=this.ctx=new AC();
      /* a gentle compressor keeps stacked hits from clipping */
      const comp=c.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;comp.connect(c.destination);
      this.out=c.createGain();this.out.gain.value=.6;this.out.connect(comp);
      const n=Math.floor(c.sampleRate*.6),b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);
      for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
      this.noise=b;
    }
    if(this.ctx.state==='suspended')this.ctx.resume();
    if(G.st&&G.v.kd&&(G.st.qx.w||G.st.qx.b))this.load('e');
    if(G.st&&G.v.kd)for(const t of G.st.trio?G.kings:[G.st.kx.w.t,G.st.kx.b.t]){if(t==='l')this.load('l');else if(t==='v'||t==='f')this.load('v')}
    return this.ctx;
  },
  /* fetched once, only when a king that needs them is on the board */
  load(set){
    for(const n in SMP[set]){
      if(n in this.buf)continue;this.buf[n]=null;
      fetch(`sfx/${n}.mp3?v=20261225a`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(a=>this.ctx.decodeAudioData(a)).then(b=>{this.buf[n]=b}).catch(()=>{});
    }
  },
  /* plays a file so that its hit lands at ms; a lead-in that no longer fits is skipped. False if there is no file to play */
  file(n,ms){
    if(!this.ensure())return true;const b=this.buf[n];if(!b)return false;
    const c=this.ctx,[hit,len,gain]=SMP.l[n]||SMP.v[n]||SMP.e[n],now=c.currentTime+.01,t=now+ms/1000-hit,skip=Math.max(0,now-t),at=Math.max(now,t);
    const pad=b.duration-len>.02?1105/44100:0; /* some browsers leave the MP3 encoder's delay in */
    const s=c.createBufferSource(),g=c.createGain();s.buffer=b;g.gain.setValueAtTime(skip?.0001:gain,at);if(skip)g.gain.linearRampToValueAtTime(gain,at+.008);
    s.connect(g);g.connect(this.out);s.start(at,skip+pad);return true;
  },
  at(ms){return this.ctx.currentTime+.01+Math.max(0,ms)/1000},
  env(t,g,peak,dur,attack=.002){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+dur)},
  /* a knock: filtered noise for the click, a falling sine for the body of the wood */
  knock(t,{freq=1500,q=1.6,dur=.045,gain=.8,type='bandpass',body=190,bodyGain=.5,bodyDur=.08}={}){
    const c=this.ctx,src=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
    src.buffer=this.noise;f.type=type;f.frequency.value=freq;f.Q.value=q;this.env(t,g,gain,dur);
    src.connect(f);f.connect(g);g.connect(this.out);src.start(t,Math.random()*.4);src.stop(t+dur+.03);
    if(body){
      const o=c.createOscillator(),og=c.createGain();o.type='sine';
      o.frequency.setValueAtTime(body,t);o.frequency.exponentialRampToValueAtTime(body*.55,t+bodyDur);
      this.env(t,og,bodyGain,bodyDur);o.connect(og);og.connect(this.out);o.start(t);o.stop(t+bodyDur+.03);
    }
  },
  tone(t,freq,dur,{type='sine',gain=.25,attack=.006}={}){
    const c=this.ctx,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=freq;
    this.env(t,g,gain,dur,attack);o.connect(g);g.connect(this.out);o.start(t);o.stop(t+dur+.03);
  },
  move(ms){if(!this.ensure())return;const v=.9+Math.random()*.2;this.knock(this.at(ms),{freq:1500*v,body:190*v})},
  /* the horde: a few dull steps out of time with each other, bites, and the ground opening */
  shamble(n,d){
    if(!this.ensure())return;
    for(let i=0;i<Math.min(5,n.mv.length);i++)this.knock(this.at(d*(.25+i*.13)),{freq:420+(i*83)%170,q:1.1,dur:.05,gain:.3,body:92+(i*17)%30,bodyGain:.4,bodyDur:.1});
    n.ate.slice(0,3).forEach((t,i)=>this.capture(d*.72+i*90,VAL[t]));
    if(n.boom)this.boom(d*.8);
    if(n.rise.length||n.inf.length){const t=this.at(d*.85+60);for(let i=0;i<3;i++)this.knock(t+i*.07,{freq:300-i*50,q:.8,dur:.09,gain:.34,body:70,bodyGain:.4,bodyDur:.14})}
    if(n.rise.length>2||n.inf.length)this.eerie(d*.85+80);
    if(n.king>=0)this.capture(d+450,9);
  },
  capture(ms,val){
    if(!this.ensure())return;const t=this.at(ms);
    this.knock(t,{freq:2400,q:.9,dur:.07,gain:1,body:150,bodyGain:.75,bodyDur:.11});
    this.knock(t+.04,{freq:1100,q:1.3,dur:.06,gain:.45,body:0});
    if(val>=5){ /* rook or queen: a low boom and a scatter of high noise */
      this.tone(t,72,.42,{gain:.55,attack:.004});
      this.knock(t+.02,{freq:5200,q:.5,dur:.28,gain:.22,type:'highpass',body:0});
    }
  },
  castle(ms){this.move(ms);this.move(ms+115)},
  promote(ms){if(!this.ensure())return;const t=this.at(ms);[523.3,659.3,784,1046.5].forEach((f,i)=>this.tone(t+i*.075,f,.38,{type:'triangle',gain:.16}))},
  check(ms){if(!this.ensure())return;const t=this.at(ms);this.tone(t,880,.15,{type:'triangle',gain:.2});this.tone(t+.12,1174.7,.24,{type:'triangle',gain:.2})},
  end(kind){
    if(!this.ensure())return;const t=this.at(0);
    const seq=kind==='win'?[[523.3,0],[659.3,.12],[784,.24],[1046.5,.36]]:kind==='lose'?[[440,0],[370,.16],[311.1,.32],[261.6,.5]]:[[523.3,0],[659.3,.2]];
    for(const[f,d]of seq)this.tone(t+d,f,kind==='lose'?.5:.45,{type:'triangle',gain:.2});
    if(kind==='win')for(const f of[523.3,659.3,784])this.tone(t+.5,f,1.1,{type:'sine',gain:.1,attack:.02});
  },
  tick(urgent){if(!this.ensure())return;this.knock(this.at(0),{freq:urgent?4200:3200,q:5,dur:.025,gain:urgent?.7:.45,body:0})},
  whoosh(ms){
    if(!this.ensure())return;const c=this.ctx,t=this.at(ms),src=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
    src.buffer=this.noise;f.type='bandpass';f.Q.value=2.5;f.frequency.setValueAtTime(700,t);f.frequency.exponentialRampToValueAtTime(3600,t+.22);
    this.env(t,g,.5,.26,.02);src.connect(f);f.connect(g);g.connect(this.out);src.start(t,Math.random()*.3);src.stop(t+.3);
  },
  eerie(ms){if(!this.ensure())return;const t=this.at(ms);this.tone(t,196,.9,{type:'sine',gain:.18,attack:.05});this.tone(t,207.7,.9,{type:'sine',gain:.14,attack:.05});this.tone(t+.12,98,.8,{type:'triangle',gain:.16,attack:.04})},
  warp(ms){
    if(!this.ensure())return;const c=this.ctx,t=this.at(ms),o=c.createOscillator(),g=c.createGain();
    o.type='sine';o.frequency.setValueAtTime(320,t);o.frequency.exponentialRampToValueAtTime(1500,t+.28);this.env(t,g,.18,.34,.01);o.connect(g);g.connect(this.out);o.start(t);o.stop(t+.38);
    this.tone(t+.26,1975.5,.22,{type:'triangle',gain:.08});
  },
  chime(ms){if(!this.ensure())return;const t=this.at(ms);this.tone(t,659.3,.3,{type:'triangle',gain:.13});this.tone(t+.09,987.8,.4,{type:'triangle',gain:.12})},
  /* Luminosity: a rising charge, then a bright falling beam */
  beam(ms){
    if(!this.ensure())return;const c=this.ctx,t=this.at(ms);
    this.tone(t-.0,523.3,.3,{type:'sine',gain:.07,attack:.12});this.tone(t+.08,784,.3,{type:'sine',gain:.07,attack:.12});
    const o=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter();o.type='sawtooth';o.frequency.setValueAtTime(1760,t+.26);o.frequency.exponentialRampToValueAtTime(220,t+.75);f.type='lowpass';f.frequency.value=3200;
    this.env(t+.26,g,.13,.5,.01);o.connect(f);f.connect(g);g.connect(this.out);o.start(t+.26);o.stop(t+.8);
  },
  /* the trap's jaws: a spring's twang, then iron on iron */
  jaws(ms){if(!this.ensure())return;const t=this.at(ms);this.tone(t-.0,1480,.05,{type:'square',gain:.05,attack:.001});this.knock(t+.03,{freq:3400,q:3,dur:.06,gain:1,body:240,bodyGain:.6,bodyDur:.09});this.tone(t+.03,2217,.3,{type:'triangle',gain:.09,attack:.001});this.tone(t+.03,3136,.2,{type:'triangle',gain:.06,attack:.001});this.knock(t+.1,{freq:2600,q:4,dur:.04,gain:.45,body:0})},
  /* setting one: two soft clicks and a scrape of earth */
  lay(ms){if(!this.ensure())return;const t=this.at(ms);this.knock(t,{freq:900,q:.7,dur:.16,gain:.4,body:0});this.knock(t+.13,{freq:2700,q:5,dur:.03,gain:.6,body:0});this.knock(t+.22,{freq:2100,q:5,dur:.03,gain:.7,body:160,bodyGain:.25})},
  /* the magnet: a hum that climbs when it pulls and falls when it pushes, then a clack */
  magnet(ms,pull){
    if(!this.ensure())return;const c=this.ctx,t=this.at(ms);
    for(const k of[1,1.503]){const o=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter();o.type='sawtooth';o.frequency.setValueAtTime((pull?92:210)*k,t);o.frequency.exponentialRampToValueAtTime((pull?210:92)*k,t+.42);f.type='lowpass';f.frequency.value=900;this.env(t,g,.13,.46,.06);o.connect(f);f.connect(g);g.connect(this.out);o.start(t);o.stop(t+.5)}
    this.knock(t+.44,{freq:3000,q:3,dur:.05,gain:.8,body:260,bodyGain:.5});this.tone(t+.44,1760,.22,{type:'triangle',gain:.07,attack:.001});
  },
  /* a fuse catching: a scratch, then a crackling hiss */
  fuse(ms){if(!this.ensure())return;const t=this.at(ms);this.knock(t,{freq:2600,q:.8,dur:.09,gain:.6,body:0});this.knock(t+.08,{freq:6200,q:.6,dur:.75,gain:.3,type:'highpass',body:0});for(let i=0;i<9;i++)this.knock(t+.14+i*.065+Math.random()*.03,{freq:3600+Math.random()*2600,q:4,dur:.02,gain:.35,body:0})},
  /* the powder goes up: a sharp crack, a deep falling boom, then rubble */
  boom(ms){
    if(!this.ensure())return;const c=this.ctx,t=this.at(ms),o=c.createOscillator(),g=c.createGain();
    o.type='sine';o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(34,t+.55);this.env(t,g,.85,.75,.004);o.connect(g);g.connect(this.out);o.start(t);o.stop(t+.8);
    this.knock(t,{freq:1800,q:.4,dur:.12,gain:1,body:0});this.knock(t+.01,{freq:520,q:.5,dur:.6,gain:.95,type:'lowpass',body:0});
    for(let i=0;i<6;i++)this.knock(t+.3+i*.07+Math.random()*.04,{freq:900+Math.random()*900,q:2,dur:.04,gain:.3-i*.035,body:0});
  },
  /* an anvil goes up: a rush of air that climbs, and a high ring */
  soar(ms){
    if(!this.ensure())return;const c=this.ctx,t=this.at(ms),src=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
    src.buffer=this.noise;src.loop=true;f.type='bandpass';f.Q.value=1.4;f.frequency.setValueAtTime(260,t);f.frequency.exponentialRampToValueAtTime(4200,t+.55);this.env(t,g,.55,.62,.12);src.connect(f);f.connect(g);g.connect(this.out);src.start(t);src.stop(t+.7);
    this.tone(t+.5,2637,.5,{type:'sine',gain:.05,attack:.08});
  },
  /* and strikes: iron on iron with its uneven overtones, over a deep thud */
  clang(ms,hit){
    if(!this.ensure())return;const t=this.at(ms);
    this.knock(t,{freq:260,q:.6,dur:.22,gain:1,type:'lowpass',body:70,bodyGain:.9,bodyDur:.24});this.knock(t,{freq:4200,q:2,dur:.04,gain:.9,body:0});
    [[587,.13,1.1],[1213,.1,.9],[1874,.075,.7],[2763,.05,.5],[3921,.03,.3]].forEach(([f,g,d])=>this.tone(t+.004,f,d,{type:'triangle',gain:g*(hit?1.1:.75),attack:.001}));
  },
  /* the water rises: stone cracking, a long swell of low noise, and a bubble or two for each piece that goes down */
  tide(ms,n){
    if(!this.ensure())return;const c=this.ctx,t=this.at(ms),src=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
    for(let i=0;i<4;i++)this.knock(t+i*.09,{freq:500+Math.random()*500,q:.9,dur:.07,gain:.4,body:i?0:85,bodyGain:.6,bodyDur:.2});
    src.buffer=this.noise;src.loop=true;f.type='lowpass';f.Q.value=.6;f.frequency.setValueAtTime(220,t);f.frequency.exponentialRampToValueAtTime(1500,t+.75);f.frequency.exponentialRampToValueAtTime(240,t+1.9);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.55,t+.6);g.gain.exponentialRampToValueAtTime(.0001,t+1.95);src.connect(f);f.connect(g);g.connect(this.out);src.start(t);src.stop(t+2);
    for(let i=0;i<Math.min(10,2+n);i++){const o=c.createOscillator(),e=c.createGain(),a=t+.75+i*.1+Math.random()*.06,h=260+Math.random()*320;o.frequency.setValueAtTime(h,a);o.frequency.exponentialRampToValueAtTime(h*2.1,a+.09);this.env(a,e,.16,.1,.01);o.connect(e);e.connect(this.out);o.start(a);o.stop(a+.13)}
  },
  /* stone struck: a dull hit and a few falling bits; when the wall comes down, a long low rumble too */
  crumble(ms,down){
    if(!this.ensure())return;const t=this.at(ms);
    this.knock(t,{freq:700,q:.7,dur:.1,gain:1,body:95,bodyGain:.8,bodyDur:.14});
    if(down){this.knock(t+.03,{freq:300,q:.5,dur:.7,gain:.9,type:'lowpass',body:0});this.tone(t,58,.5,{gain:.4,attack:.004})}
    for(let i=0;i<(down?9:4);i++)this.knock(t+.09+i*.055+Math.random()*.04,{freq:1200+Math.random()*1600,q:2.5,dur:.03,gain:.34-i*.03,body:0});
  },
  /* a chain: links running out (n of them), and with low=true the heavy pull that drags a piece under */
  links(ms,len,n,low){
    if(!this.ensure())return;const t=this.at(ms),L=len/1000;
    for(let i=0;i<n;i++)this.knock(t+L*i/n+Math.random()*.012,{freq:(low?1500:2600)+(i%2?700:0)+Math.random()*500,q:7,dur:.03,gain:.34+.12*(i%3),body:low?120:0,bodyGain:.16});
    if(low){const c=this.ctx,o=c.createOscillator(),g=c.createGain(),k=t+L;o.type='triangle';o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(38,k+.25);this.env(t,g,.5,L+.4,.05);o.connect(g);g.connect(this.out);o.start(t);o.stop(k+.5);this.knock(k+.08,{freq:420,q:.6,dur:.16,gain:.9,body:62,bodyGain:1,bodyDur:.28})}
    else this.knock(t+L+.02,{freq:1700,q:3,dur:.07,gain:.8,body:210,bodyGain:.5});
  },
  /* the Pincer King's plates: two pieces of metal meet, and a dull crunch */
  clampS(ms,n=1){if(!this.ensure())return;for(let i=0;i<n;i++){const t=this.at(ms+i*70);this.knock(t,{freq:1650,q:7,dur:.09,gain:1,body:150,bodyGain:.8,bodyDur:.14});this.knock(t+.012,{freq:2900,q:9,dur:.12,gain:.5,body:0});this.knock(t+.09,{freq:520,q:.8,dur:.12,gain:.7,body:78,bodyGain:.6})}},
  /* the Jailer's cage: it falls shut, or (open) a key turns and the door swings */
  cage(ms,open){
    if(!this.ensure())return;const t=this.at(ms);
    if(open){for(const[d,f]of[[0,3300],[.06,3900],[.13,3500]])this.knock(t+d,{freq:f,q:8,dur:.03,gain:.4,body:0});this.knock(t+.24,{freq:1200,q:5,dur:.07,gain:.8,body:230,bodyGain:.4});this.tone(t+.34,523.3,.35,{type:'triangle',gain:.09});this.tone(t+.44,784,.45,{type:'triangle',gain:.09});return}
    for(let i=0;i<4;i++)this.knock(t+i*.016,{freq:1500+i*520,q:11,dur:.16-.02*i,gain:.6,body:i?0:125,bodyGain:.8,bodyDur:.2});this.knock(t+.2,{freq:3100,q:8,dur:.03,gain:.35,body:0});this.knock(t+.27,{freq:2300,q:7,dur:.04,gain:.35,body:0});
  },
  /* the trebuchet: wood creaks as the arm is drawn, it slams over, the shot whistles off */
  hurlS(ms,go,hit,val){
    if(!this.ensure())return;const c=this.ctx,t=this.at(ms);for(let i=0;i<5;i++)this.knock(t+i*.045,{freq:520+i*70,q:9,dur:.05,gain:.5,body:0});
    const g=this.at(go);this.knock(g,{freq:700,q:1.2,dur:.09,gain:1,body:105,bodyGain:.9,bodyDur:.16});
    const o=c.createOscillator(),e=c.createGain(),T=Math.max(.15,(hit-go)/1000);o.type='sine';o.frequency.setValueAtTime(620,g);o.frequency.exponentialRampToValueAtTime(1350,g+T*.45);o.frequency.exponentialRampToValueAtTime(430,g+T);this.env(g,e,.07,T,.05);o.connect(e);e.connect(this.out);o.start(g);o.stop(g+T+.03);
    if(val){this.capture(hit,Math.max(5,val))}else{this.move(hit);this.knock(this.at(hit),{freq:300,q:.7,dur:.14,gain:.7,type:'lowpass',body:85,bodyGain:.7,bodyDur:.16})}
  },
  /* the turnstile: a ratchet for each notch, then the bolt drops */
  ratchet(ms,dur,n){
    if(!this.ensure())return;for(let i=0;i<n*4;i++)this.knock(this.at(ms+dur*(i+.4)/(n*4)),{freq:2500+(i%4)*160,q:7,dur:.028,gain:.55,body:i%4?0:210,bodyGain:.3});
    const t=this.at(ms+dur);this.knock(t,{freq:1100,q:3,dur:.07,gain:.9,body:130,bodyGain:.7,bodyDur:.12});this.tone(t,494,.22,{type:'triangle',gain:.06,attack:.002});
  },
  /* sparks off a lightning rod */
  zap(ms){if(!this.ensure())return;const t=this.at(ms);for(const[d,f,g]of[[0,5200,.5],[.035,3600,.35],[.09,6100,.42],[.13,4300,.25],[.2,5600,.2]])this.knock(t+d,{freq:f,q:.8,dur:.045,gain:g,type:'highpass',body:0});this.tone(t,118,.24,{type:'sawtooth',gain:.05,attack:.004})},
  /* one disc set down on another */
  stack(ms){if(!this.ensure())return;const t=this.at(ms);this.knock(t,{freq:1500,q:1.6,dur:.05,gain:1,body:260,bodyGain:.7});this.tone(t+.03,784,.35,{type:'triangle',gain:.11});this.tone(t+.12,1174.7,.45,{type:'triangle',gain:.11});this.tone(t+.21,1568,.5,{type:'triangle',gain:.09})},
  /* the cannon: a heavy report, the ball's falling whistle, and the hit at `to` */
  cannon(ms,to){
    if(!this.ensure())return;const c=this.ctx,t=this.at(ms),h=this.at(to),o=c.createOscillator(),g=c.createGain(),w=c.createOscillator(),k=c.createGain();
    o.type='sine';o.frequency.setValueAtTime(165,t);o.frequency.exponentialRampToValueAtTime(42,t+.22);this.env(t,g,.8,.3,.003);o.connect(g);g.connect(this.out);o.start(t);o.stop(t+.34);this.knock(t,{freq:1300,q:.4,dur:.14,gain:1,body:0});
    if(h>t+.12){w.type='sine';w.frequency.setValueAtTime(1500,t+.06);w.frequency.exponentialRampToValueAtTime(620,h);k.gain.setValueAtTime(.0001,t+.06);k.gain.exponentialRampToValueAtTime(.05,h-.03);k.gain.exponentialRampToValueAtTime(.0001,h+.02);w.connect(k);k.connect(this.out);w.start(t+.06);w.stop(h+.04)}
    this.knock(h,{freq:900,q:.45,dur:.2,gain:1,body:88,bodyGain:.9,bodyDur:.22});for(let i=0;i<5;i++)this.knock(h+.1+i*.06+Math.random()*.03,{freq:1000+Math.random()*1200,q:2.2,dur:.035,gain:.3-i*.04,body:0});
  },
  /* the fire wheel: a rush of flame while it rolls, then crackles */
  flame(ms,len,n){
    if(!this.ensure())return;const c=this.ctx,t=this.at(ms),d=len/1000+.3,src=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
    src.buffer=this.noise;src.loop=true;f.type='bandpass';f.Q.value=.7;f.frequency.setValueAtTime(380,t);f.frequency.exponentialRampToValueAtTime(1500,t+d*.5);f.frequency.exponentialRampToValueAtTime(420,t+d);this.env(t,g,.5,d,.09);src.connect(f);f.connect(g);g.connect(this.out);src.start(t);src.stop(t+d+.1);
    for(let i=0;i<4+n*3;i++)this.knock(t+.12+Math.random()*(d+.25),{freq:2400+Math.random()*3200,q:4,dur:.018,gain:.32,body:0});
  },
  /* the Card King: cards riffled, two swished across, and both laid down */
  cards(ms,len){
    if(!this.ensure())return;const t=this.at(ms),L=len/1000;
    for(let i=0;i<9;i++)this.knock(t+i*L*.026,{freq:2500+i*190,q:3,dur:.018,gain:.42,body:0});
    this.whoosh(ms+len*.3);this.whoosh(ms+len*.42);
    for(const[d,g]of[[.79,.9],[.84,.7]])this.knock(t+L*d,{freq:1900,q:1.3,dur:.05,gain:g,body:230,bodyGain:.4});this.tone(t+L*.84,784,.4,{type:'triangle',gain:.09});this.tone(t+L*.84+.07,1174.7,.5,{type:'triangle',gain:.08});
  },
  /* the decree: a gavel, twice, then a low bell */
  gavel(ms){if(!this.ensure())return;const t=this.at(ms);for(const[d,g]of[[0,1],[.17,.7]])this.knock(t+d,{freq:1100,q:1.6,dur:.05,gain:g,body:190,bodyGain:.8*g,bodyDur:.1});this.tone(t+.2,196,1.1,{type:'triangle',gain:.14,attack:.004});this.tone(t+.2,392.9,.8,{type:'sine',gain:.07,attack:.004})},
  /* a mimic turning: two glassy notes, one the other's mirror */
  mirror(ms){if(!this.ensure())return;const t=this.at(ms);this.tone(t,1318.5,.16,{type:'sine',gain:.05});this.tone(t+.07,1760,.22,{type:'sine',gain:.045})},
  /* a slime: a wet blob, its pitch falling when it splits (down) and rising when two merge */
  blob(ms,down,n=2){
    if(!this.ensure())return;const c=this.ctx;
    for(let i=0;i<n;i++){const t=this.at(ms+i*95),o=c.createOscillator(),g=c.createGain(),a=(down?560:240)*(1+i*.18),b=down?a*.36:a*2.3;o.type='sine';o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+.13);this.env(t,g,.32,.17,.008);o.connect(g);g.connect(this.out);o.start(t);o.stop(t+.2);this.knock(t,{freq:700,q:1.2,dur:.07,gain:.28,type:'lowpass',body:0})}
  },
  glass(ms,n=3){if(!this.ensure())return;const t=this.at(ms);for(let i=0;i<n;i++)this.tone(t+i*.055,1318.5*Math.pow(1.122,i*2),.35,{type:'triangle',gain:.07})},
  /* fx: what the move did to a Void Monarch's side (bind, forge, unseal, spent) */
  /* Equinox without its files: a bell with a beating undertone, and glass if something breaks */
  eqBell(ms,fs,crack){if(!this.ensure())return;const t=this.at(ms);for(const f of fs){this.tone(t,f,1.3,{gain:.13});this.tone(t,f*1.007,1.3,{gain:.09});this.tone(t,f*2.76,.5,{gain:.04})}this.tone(t,48,.9,{gain:.3,attack:.02});if(crack)this.glass(ms+40,4)},
  /* Mastery, all made here. swell: a held note through a filter that opens (or closes) */
  swell(t,f,len,peak,rise,c0,c1,type='sawtooth'){
    const c=this.ctx,o=c.createOscillator(),q=c.createBiquadFilter(),g=c.createGain();o.type=type;o.frequency.value=f;q.type='lowpass';q.Q.value=.8;q.frequency.setValueAtTime(c0,t);q.frequency.exponentialRampToValueAtTime(c1,t+len*.7);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+rise);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(q);q.connect(g);g.connect(this.out);o.start(t);o.stop(t+len+.05);
  },
  /* stone tearing: a low rush of noise with splinters on it */
  tear(t,len,peak){
    const c=this.ctx,n=c.createBufferSource(),q=c.createBiquadFilter(),g=c.createGain();n.buffer=this.noise;n.loop=true;q.type='lowpass';q.frequency.setValueAtTime(130,t);q.frequency.exponentialRampToValueAtTime(900,t+len*.6);q.frequency.exponentialRampToValueAtTime(140,t+len);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+len*.25);g.gain.exponentialRampToValueAtTime(.0001,t+len);n.connect(q);q.connect(g);g.connect(this.out);n.start(t);n.stop(t+len+.05);
    for(let i=0;i<7;i++)this.knock(t+len*(i+Math.random())/8,{freq:900+Math.random()*2200,q:3,dur:.03,gain:.4,body:0});
  },
  /* a piece awakens: the board cracks, a dark chord opens and a bell sets it */
  ariseS(ms){if(!this.ensure())return;const t=this.at(ms);this.tear(t,.5,.5);for(const[f,p]of[[73.4,.2],[73.9,.18],[110,.12],[174.6,.08],[220,.06]])this.swell(t+.12,f,1.35,p,.26,160,1500);const h=t+.36;this.knock(h,{freq:320,q:.6,dur:.2,gain:.9,type:'lowpass',body:62,bodyGain:.8,bodyDur:.26});for(const[f,p]of[[587.3,.1],[880,.06],[1318.5,.035]])this.tone(h+.02,f,1,{gain:p,attack:.004})},
  /* it loses that form: glass goes down the scale over a dull blow */
  shedS(ms){if(!this.ensure())return;const t=this.at(ms);this.knock(t,{freq:420,q:.7,dur:.12,gain:.8,type:'lowpass',body:95,bodyGain:.7,bodyDur:.16});[1244.5,932.3,740,554.4].forEach((f,i)=>this.tone(t+.03+i*.06,f,.3,{type:'triangle',gain:.07}));for(let i=0;i<6;i++)this.knock(t+.05+i*.05,{freq:3000+Math.random()*3000,q:5,dur:.02,gain:.25,body:0})},
  /* the Void Army: one blow, the tearing runs out over the board, a choir of saws climbs with the pieces that rise */
  armyS(ms,len){
    if(!this.ensure())return;const t=this.at(ms),L=len/1000,h=t+L*.16;for(const f of[36.7,55,55.4])this.swell(t,f,L*1.15,.24,L*.2,120,420);
    this.knock(h,{freq:240,q:.5,dur:.4,gain:1,type:'lowpass',body:52,bodyGain:1,bodyDur:.5});this.tear(h,L*.6,.7);
    [146.8,174.6,220,293.7,349.2,440].forEach((f,i)=>{const a=h+L*.07*i;this.swell(a,f,L*.95-L*.05*i,.075,.16,300,2200);this.tone(a,f*2,.5,{type:'triangle',gain:.05})});this.tone(h+L*.5,587.3,1.4,{type:'triangle',gain:.12,attack:.02});
  },
  onMove(m,ev,plan,fx={}){
    if(!settings.sfx)return;
    const when=k=>plan&&plan.dur?plan.delay+plan.dur*k:0,land=when(.86); /* sound lands with the piece */
    const f=m.flag,val=(m.captured?VAL[C.typ(m.captured)]:0)+(m.cap1?VAL[C.typ(m.cap1)]:0);
    if(fx.hn){this.shamble(fx.hn,plan&&plan.dur?plan.dur:0);if(ev.check&&!G.over)this.check(land+160);return}
    if(f==='a')this.chime(land);
    else if(f==='K')this.armyS(plan&&plan.dur?plan.delay:0,plan&&plan.dur||1400);
    else if(f==='T')this.lay(land-160);
    else if(f==='M')this.blob(land-60,false);
    else if(f==='H')this.magnet(when(.1),cheb(m.from,m.to)<cheb(m.from,m.via));
    else if(f==='F')this.fuse(when(.1));
    else if(f==='l')this.hurlS(when(.06),when(.4),when(.86),m.captured?val:0);
    else if(f==='Q')this.ratchet(when(0),plan&&plan.dur?plan.dur*.86:200,Math.abs(m.turn));
    else if(f==='S')this.soar(when(.2));
    else if(f==='E')this.gavel(when(.42));
    else if(f==='C')this.links(when(.06),plan&&plan.dur?plan.dur*.45:260,12);
    else if(f==='J')m.caps.forEach((q,i)=>{const n=m.caps.length,k=.86*(i+.72)/n;this.capture(when(k),VAL[C.typ([m.captured,m.cap1,m.cap2][i])]);if(i<n-1)this.move(when(.86*(i+1)/n))});
    else if(f==='U'){this.cage(when(.12),true);this.move(when(.8))}
    else if(f==='Y'){if(!this.file('eqpos',when(.43)))this.eqBell(when(.43),[572,858],false);this.move(when(.98));this.move(when(.98)+45)}
    else if(f==='V'){if(!this.file('eqneg',when(.78))){this.eqBell(when(.2),[286,429,572],false);this.eqBell(when(.78),[143,286,572],true)}}
    else if(f==='O'){if(!this.file('eqnull',when(.72)))this.eqBell(when(.72),[572,1144],true)}
    else if(f==='Z'){if(!this.file('eqzero',when(.56))){this.eqBell(when(.2),[143,214],false);this.beam(when(.56));if(fx.zap&&fx.zap.length)this.capture(when(.6),5)}}
    else if(f==='X')this.cards(when(.05),plan&&plan.dur||300);
    else if(shot(m))this.cannon(when(.1),when(.5));
    else if(f==='p'&&m.from===m.to){}
    else if(f==='W'){if(!this.file('witness',when(.75))){this.beam(land-420);this.capture(land,val);if(m.cap1)this.capture(land+80,VAL[C.typ(m.cap1)])}}
    else if(f==='R'){if(!this.file('brilliance',when(.8))){this.beam(land-420);this.capture(land,val)}}
    else if(f==='N'){if(!this.file('annihilate',when(.55))){this.whoosh(land-560);this.capture(land-320,val);this.glass(land-300)}}
    else if(f==='L'){if(!this.file('lightspeed',when(.7)))this.warp(land-260);this.move(land)}
    else if(f==='P'){if(!this.file('prism',when(.4)))this.glass(land-160,5)}
    else if(f==='i')this.whoosh(land-200);
    else if(f==='v'){if(seeHid(C.isW(m.piece)?'w':'b'))this.move(land)}
    else if(f==='x'){this.whoosh(land-200);this.capture(land,val)}
    else if(f==='o')this.capture(land,val);
    else if(f==='j'){this.capture(land-60,3);if(!this.file('shell',when(.45)))this.eerie(land+40)}
    else if(f==='u'){if(!this.file('call',when(.4))){this.whoosh(land-200);this.eerie(land)}}
    else if(f==='z'){if(!this.file('bind',plan&&plan.dur?plan.delay+140:0))this.eerie(land-60)}
    else if(f==='f')this.move(land);
    else if(f==='D'||f==='A'||f==='G')this.chime(land);
    else if(m.captured==='{')this.crumble(f==='B'?land-60:land,f!=='B');
    else if(f==='B')this.capture(land-60,1);
    else if(f==='d'){if(!this.file('pin',when(.45))){this.capture(land-80,5);this.eerie(land+40)}}
    else if(f==='s'){this.whoosh(land-260);this.capture(land,val)}
    else if(f==='r'){this.capture(land-120,val);this.eerie(land+60)}
    else if(f==='g')this.eerie(land-60);
    else if(f==='t'){if(m.cap1)this.capture(land-90,VAL[C.typ(m.cap1)]);this.capture(land+20,VAL[C.typ(m.captured)])}
    else if(f==='m'||f==='h'||f==='w'){this.warp(land-140);if(f==='m'&&m.sum[2]>=0)this.warp(land+20)}
    else if(m.flag==='k'||m.flag==='q')this.castle(land);
    else if(m.captured)this.capture(land,VAL[C.typ(m.captured)]);
    else this.move(land);
    if(!C.SPEC[f]&&C.typ(m.piece)==='x')this.flame(when(.1),plan&&plan.dur||250,cheb(m.from,m.to));
    if(fx.trap){this.jaws(land);if(fx.trap.dead)this.capture(land+230,VAL[C.typ(fx.trap.piece)])}
    if(!C.SPEC[f]&&plan&&plan.dur&&orbit(m))this.warp(land-260);
    if(fx.sunk)this.tide(plan&&plan.dur?land+SINK_AT:0,fx.sunk.list.length);
    if(fx.land)this.clang(plan&&plan.dur?land+LAND_AT+(fx.boom?BOOM_AT+300:0):0,!!fx.land.hit);
    if(fx.boom)this.boom(plan&&plan.dur?land+BOOM_AT:0);
    if(plan&&plan.morph&&plan.morph.length&&!fx.boom)this.mirror(land+180);
    if(fx.sp)this.blob(land+40,true);
    if(fx.lure)this.zap(plan&&plan.dur?when(plan.drop?0:.9):0);
    if(fx.woke&&plan&&plan.dur&&!this.file('eqwake',wakeAt(plan)+WAKE_MS*.5))this.eqBell(wakeAt(plan)+WAKE_MS*.5,[286,572,858],true);
    if(fx.mn&&fx.mn.woke>=0)this.ariseS(land);
    if(fx.mn&&fx.mn.shed.length)this.shedS(f==='j'?when(.4):land);
    if(fx.bind)this.file('bind',land+260);
    if(fx.pinch)this.clampS(plan&&plan.dur?pinAt(plan)+190:0,fx.pinch.length);
    if(fx.jail)this.cage(plan&&plan.dur?land+110:60);
    if(fx.drag)this.links(plan&&plan.dur?dragAt(plan):0,380,9,true);
    if(fx.free&&!fx.drag){this.knock(this.ensure()?this.at(land):0,{freq:2100,q:2,dur:.09,gain:1,body:300,bodyGain:.5});this.links(land+40,220,5)}
    if(fx.crown)this.stack(land+80);
    if(fx.forge)this.file('forge',land+60);
    if(fx.unseal)this.file('unseal',land+PH.burst);
    if(fx.spent)this.file('spent',land+PH.fade+(fx.unseal?PH.gap:0));
    if(m.promo)this.promote(land+90);
    if(G.bump>=0)this.capture(land+60,VAL.i);
    if(ev.check&&!ev.mate)this.check((f==='V'||f==='Z'?when(1.05):land)+130);
  },
};
/* browsers only start audio after the person touches the page */
const unlockAudio=()=>{if(settings.sfx)Sfx.ensure()};
addEventListener('pointerdown',unlockAudio,{passive:true});addEventListener('keydown',unlockAudio);
const SFX_ON='<svg viewBox="0 0 24 24"><path d="M5 9.5h3l4-3.5v12l-4-3.5H5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>';
const SFX_OFF='<svg viewBox="0 0 24 24"><path d="M5 9.5h3l4-3.5v12l-4-3.5H5z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/></svg>';
function renderSfx(){const b=$('#btnSfx');b.innerHTML=settings.sfx?SFX_ON:SFX_OFF;const l=settings.sfx?'ปิดเสียงเอฟเฟกต์':'เปิดเสียงเอฟเฟกต์';b.title=l;b.setAttribute('aria-label',l);b.setAttribute('aria-pressed',String(!settings.sfx))}
function toggleSfx(){settings.sfx=!settings.sfx;saveSettings();renderSfx();if(settings.sfx){Sfx.ensure();Sfx.move(0)}}

/* ---------- Input: tap to select then tap a target, or drag ---------- */
let drag=null;
/* Totally War on a small screen: tapping a piece shows its half of the board at twice the size. Drag an empty square to look around;
   a move, a skill button, the button on the board or letting the piece go shows the whole board again */
const Zoom={on:false,x:0,y:0,S:2,pan:null,
  fits(){return G.v.W>8&&G.mode!=='bvb'&&wrapEl.clientWidth/G.v.W<34},
  set(x,y){const lo=1-this.S;this.x=Math.min(0,Math.max(lo,x));this.y=Math.min(0,Math.max(lo,y));camEl.style.transform=`translate(${(this.x*100).toFixed(2)}%,${(this.y*100).toFixed(2)}%) scale(${this.S})`},
  at(sq){const v=G.v,d=disp(sq);this.on=true;wrapEl.classList.add('zoomed','near');$('#zoomOut').hidden=false;$('#zoomOut').classList.toggle('up',d>=v.N/2); /* on the side away from the piece */
    this.set(.5-this.S*(d%v.W+.5)/v.W,.5-this.S*(((d/v.W)|0)+.5)/v.H)},
  out(){if(!this.on)return;this.on=false;this.pan=null;camEl.style.transition='';wrapEl.classList.remove('zoomed','near');$('#zoomOut').hidden=true;camEl.style.transform=''},
};
for(const e of['click','pointerup'])$('#zoomOut').addEventListener(e,()=>Zoom.out()); /* a tap right after a quick drag may bring no click */
function sqFromPoint(x,y){
  const r=boardEl.getBoundingClientRect(),v=G.v;
  const c=Math.floor((x-r.left)/r.width*v.W),w=Math.floor((y-r.top)/r.height*v.H);
  if(c<0||c>=v.W||w<0||w>=v.H)return-1;
  const i=w*v.W+c;return G.flipped?v.N-1-i:i;
}
const ownPiece=sq=>{const p=pcAt(sq);return p&&p!=='{'&&C.isW(p)===(G.st.turn==='w')&&teamMine(sq)};
const jumpVal=m=>m.flag==='J'?m.caps.length*100+VAL[C.typ(m.captured)]+(m.cap1?VAL[C.typ(m.cap1)]:0)+(m.cap2?VAL[C.typ(m.cap2)]:0):0,bestJump=ms=>ms.reduce((a,m)=>jumpVal(m)>jumpVal(a)?m:a);
function tryMove(from,to,dragged){
  let ms=G.legal.filter(m=>m.from===from&&tgtOf(m)===to&&m.flag!=='a'&&m.flag!=='m'&&m.flag!=='i'&&m.flag!=='z'&&m.flag!=='u'&&m.flag!=='f'&&m.flag!=='D'&&m.flag!=='A'&&!'WPLRNTHFSEXCYVOZlQK'.includes(m.flag));
  const near=!dragged||!ms.length?G.legal.find(m=>m.from===from&&m.flag==='t'&&m.capSq===to):null;if(near){play(near,true);return true} /* two in line: the nearer one is as good a place to tap */
  if(!ms.length)return false;
  /* a zapata next to a target can stab it (tap) or step onto it (drag) */
  for(const sp of['t','g'])if(ms.some(m=>m.flag===sp)&&ms.some(m=>m.flag!==sp))ms=ms.filter(m=>dragged?m.flag!==sp:m.flag===sp);
  if(ms.some(m=>m.flag==='J'))ms=[bestJump(ms)]; /* several ways to the same square: the one that takes most */
  if(ms.length>1&&ms[0].promo){askPromotion(ms);return true}
  play(ms[0],!dragged||(!!C.SPEC[ms[0].flag]&&ms[0].flag!=='v')||ms[0].flag==='h'||ms[0].flag==='w'||shot(ms[0])||ms[0].flag==='J');
  return true;
}
boardEl.addEventListener('pointerdown',e=>{
  if(e.button>0||!canAct())return;
  if(G.ghost){toast('กำลังดูกระดานจำลอง: กด "ลองใหม่" หรือ "เดินท่านี้จริง"');return}
  const sq=sqFromPoint(e.clientX,e.clientY);if(sq<0)return;
  if(G.mode2){skillTap(sq);e.preventDefault();return}
  if(G.sel>=0&&sq!==G.sel&&!(Zoom.on&&!ownPiece(sq))&&(!ownPiece(sq)||G.legal.some(m=>m.from===G.sel&&m.to===sq&&m.flag==='M'))){
    if(!tryMove(G.sel,sq,false))setPeek(sq)
    return;
  }
  if(!ownPiece(sq)){
    if(Zoom.on){Zoom.pan={id:e.pointerId,X:e.clientX,Y:e.clientY,x:Zoom.x,y:Zoom.y,moved:false};boardEl.setPointerCapture(e.pointerId);e.preventDefault();return}
    if(G.sel>=0||G.peek>=0||peekable(sq))setPeek(sq);return}
  const wasSel=G.sel===sq;
  if(!wasSel){setSel(sq);render()}
  drag={sq,wasSel,x:e.clientX,y:e.clientY,moved:false,ghost:null,hover:-1,id:e.pointerId};
  boardEl.setPointerCapture(e.pointerId);
  e.preventDefault();
});
boardEl.addEventListener('pointermove',e=>{
  const P=Zoom.pan;
  if(P&&e.pointerId===P.id){
    if(!P.moved&&Math.hypot(e.clientX-P.X,e.clientY-P.Y)<5)return;
    P.moved=true;camEl.style.transition='none';Zoom.set(P.x+(e.clientX-P.X)/wrapEl.clientWidth,P.y+(e.clientY-P.Y)/wrapEl.clientHeight);return;
  }
  if(!drag||e.pointerId!==drag.id)return;
  if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;
  if(!drag.moved){
    drag.moved=true;
    const size=Math.max(36,boardEl.getBoundingClientRect().width/G.v.W);
    const g=document.createElement('div');g.className='ghost';g.style.width=g.style.height=size+'px';
    g.innerHTML=pieceSVG(pcAt(drag.sq),drag.sq);document.body.appendChild(g);drag.ghost=g;
    const pc=boardEl.querySelector(`[data-sq="${drag.sq}"] .pc`);if(pc)pc.classList.add('lift');
  }
  drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';
  const sq=sqFromPoint(e.clientX,e.clientY);
  if(sq!==drag.hover){
    const old=boardEl.querySelector('.sq.hover');if(old)old.classList.remove('hover');
    drag.hover=sq;
    if(sq>=0&&sq!==drag.sq){const el=boardEl.querySelector(`[data-sq="${sq}"]`);if(el&&el.classList.contains('tgt'))el.classList.add('hover')}
  }
});
function endDrag(e,cancel){
  const P=Zoom.pan;
  if(P&&e&&e.pointerId===P.id){Zoom.pan=null;camEl.style.transition='';if(!P.moved&&!cancel){const sq=sqFromPoint(e.clientX,e.clientY);if(G.sel>=0&&sq>=0&&tryMove(G.sel,sq,false))return;Zoom.out();if(G.sel>=0||peekable(sq))setPeek(sq)}return}
  if(!drag||(e&&e.pointerId!==drag.id))return;
  const d=drag;drag=null;
  if(d.ghost)d.ghost.remove();
  if(cancel){render();return}
  const sq=sqFromPoint(e.clientX,e.clientY);
  if(d.moved){
    if(sq>=0&&sq!==d.sq&&tryMove(d.sq,sq,true))return;
    render();return;
  }
  if(d.wasSel&&sq===d.sq){Zoom.out();setSel(-1);render()}
  else if(sq===d.sq&&!Zoom.on&&Zoom.fits())Zoom.at(sq);
}
boardEl.addEventListener('pointerup',e=>endDrag(e,false));
boardEl.addEventListener('pointercancel',e=>endDrag(e,true));

/* ---------- The board by keyboard: arrows move a frame over the squares, Enter or space does what a tap does, Esc lets go ---------- */
let kbSq=-1;
const kbName=q=>{const p=pcAt(q),e=boardEl.querySelector(`.sq[data-sq="${q}"]`),t=p&&C.typ(p);return`${C.sqName(G.v,q)} ${!p?'ว่าง':p==='{'?'กำแพง':(offThai((t==='k'?kingName((monOf(p,q)||{t:'k'}).t):TYPE_NAME[t]).trim())+side(C.isW(p)?'w':'b')).trim()}${G.sel===q?' เลือกอยู่':e&&e.classList.contains('tgt')?p?' กินได้':' เดินได้':''}`};
function kbMark(){for(const e of boardEl.querySelectorAll('.sq.kbd'))e.classList.remove('kbd');if(kbSq<0||boardEl.id!=='board')return;const e=boardEl.querySelector(`.sq[data-sq="${kbSq}"]`);if(e)e.classList.add('kbd')}
function pressSq(sq){
  if(!canAct())return;
  if(G.ghost){toast('กำลังดูกระดานจำลอง: กด "ลองใหม่" หรือ "เดินท่านี้จริง"');return}
  if(G.mode2){skillTap(sq);return}
  if(G.sel>=0&&sq!==G.sel&&(!ownPiece(sq)||G.legal.some(m=>m.from===G.sel&&m.to===sq&&m.flag==='M'))){if(!tryMove(G.sel,sq,false))setPeek(sq);return}
  if(!ownPiece(sq)){if(G.sel>=0||G.peek>=0||peekable(sq))setPeek(sq);return}
  setSel(G.sel===sq?-1:sq);render();
}
boardEl.addEventListener('keydown',e=>{
  const D={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key],v=G.v;if(!v||!G.st||e.ctrlKey||e.metaKey||e.altKey)return;
  if(D){e.preventDefault();
    if(kbSq<0||kbSq>=v.N)kbSq=G.sel>=0?G.sel:G.st[(G.flipped?'b':'w')==='w'?'kw':'kb'];
    else{const d=disp(kbSq),x=d%v.W+D[0],y=((d/v.W)|0)+D[1];if(x>=0&&x<v.W&&y>=0&&y<v.H)kbSq=disp(y*v.W+x)}
    if(kbSq<0)kbSq=disp(v.N-1)}
  else if((e.key==='Enter'||e.key===' ')&&kbSq>=0){e.preventDefault();pressSq(kbSq)}
  else if(e.key==='Escape'&&(G.sel>=0||G.peek>=0)){e.preventDefault();setSel(-1);render()}
  else return;
  kbMark();if(kbSq>=0&&!G.ghost)$('#kbSay').textContent=kbName(kbSq);
});
boardEl.addEventListener('blur',()=>{kbSq=-1;kbMark()});

/* ---------- Promotion ---------- */
let promoArmed=false; /* a new press has begun since the choice opened: the tap that opened it also ends in a click, on whatever lies there by then */
function askPromotion(ms){
  G.promoPending=ms;promoArmed=false;Zoom.out();
  const v=G.v,to=ms[0].to,w=C.isW(ms[0].piece),d=disp(to),col=d%v.W,row=(d/v.W)|0,fromTop=row<v.H/2;
  const order=['q','n','r','b'].filter(t=>ms.some(m=>C.typ(m.promo)===t)); /* a Void Monarch's side has no queen */
  const box=$('#promo');
  box.innerHTML=`<div class="col" style="left:${col*100/v.W}%;width:${100/v.W}%;min-width:44px;${fromTop?`top:${row*100/v.H}%`:`bottom:${(v.H-1-row)*100/v.H}%`}">${(fromTop?order:order.slice().reverse()).map(t=>`<button data-t="${t}" aria-label="เลื่อนเป็น ${{q:'ควีน',r:'เรือ',b:'บิชอป',n:'อัศวิน'}[t]}">${pieceSVG(w?t.toUpperCase():t)}</button>`).join('')}</div>`;
  const col_=box.firstChild;if(col*100/v.W>85)col_.style.left='auto',col_.style.right='0';
  box.hidden=false;renderButtons();
}
$('#promo').addEventListener('pointerdown',()=>{promoArmed=true});
$('#promo').addEventListener('click',e=>{
  if(!promoArmed&&e.detail)return; /* detail 0: the keyboard */
  const b=e.target.closest('button[data-t]'),ms=G.promoPending;
  G.promoPending=null;$('#promo').hidden=true;
  if(b&&ms){const m=ms.find(x=>C.typ(x.promo)===b.dataset.t);if(m){play(m,false);return}}
  setSel(-1);render();
});

/* ---------- Dialogs ---------- */
function closeDialog(s){const d=$(s);if(d.open)d.close()}
function ask(title,text,yes,no='ยกเลิก'){
  return new Promise(res=>{
    const d=$('#dlgAsk');$('#askTitle').textContent=title;$('#askText').textContent=text;$('#askYes').textContent=yes;$('#dlgAsk button[value="no"]').textContent=no;
    d.returnValue='';d.showModal();d.addEventListener('close',()=>res(d.returnValue==='yes'),{once:true});
  });
}
/* what to save up for: the dearest piece not hired yet that the gold already pays for, else the cheapest one */
function nextBuy(){
  const L=Object.entries(UNITS).filter(([t])=>!K.units[t]).map(([t,u])=>({name:u.name,price:u.price})).sort((a,b)=>a.price-b.price);if(!L.length)return null;
  const x=L.filter(u=>u.price<=K.gold).pop()||L[0];return{name:x.name,left:Math.max(0,x.price-K.gold)};
}
function showEnd(){
  if(!G.over)return;
  if(document.body.dataset.view!=='game'){G.endPending=true;return}
  const o=G.over,d=$('#dlgEnd');
  $('#endTitle').textContent=resultTitle();$('#endReason').textContent=resultReason();
  {const k=o.winner==='b'?'k':'K';$('#endIcon').innerHTML=horde()&&o.winner==='b'?rawSVG('þ'):trio()?rawSVG(k,skinOf(k)):pieceSVG(k)}
  if(!o.sfx){o.sfx=true;Sfx.end(!o.winner?'draw':G.mode==='bot'&&o.winner!==G.human?'lose':'win')}
  $('#dlgEnd button[value="again"]').hidden=G.mode==='team'&&!Net.host;
  const{g,note,fst=[]}=award(),LV=horde()?HLV:LEVELS,lv=G.mode==='bot'?G.levels[G.human]:0,won=lv&&o.winner===G.human,to=!lv||!o.winner?0:won?lv<LV.length?lv+1:0:lv>1?lv-1:0,goal=G.mode==='bvb'||G.mode==='team'?null:nextBuy();
  $('#endGold').hidden=!g;if(g)$('#endGold').innerHTML=`${COIN}ได้ <b>+${g}</b> เหรียญทอง`;
  $('#endFirst').hidden=!fst.length;if(fst.length)$('#endFirst').innerHTML=`${COIN}โบนัสชนะครั้งแรก <b>+${fst.length*FIRST}</b> ${fst.map(id=>(id[0]==='K'?KINGS:UNITS)[id[1]].name).join(', ')}`;
  $('#endNote').hidden=!note;$('#endNote').textContent=note;
  $('#endLevel').hidden=!to;if(to){$('#endLevel').value='level'+to;$('#endLevel').textContent=horde()?`ลองระดับ${HLV[to-1].name}`:`ลองบอทระดับ ${to} ${LEVELS[to-1].name}`}
  $('#endShop').hidden=!goal;$('#endGoal').hidden=!goal;
  if(goal)$('#endGoal').innerHTML=`${COIN}มี ${K.gold.toLocaleString('th-TH')} ${goal.left?`อีก ${goal.left.toLocaleString('th-TH')} จะจ้าง${offThai(goal.name)}ได้`:`จ้าง${offThai(goal.name)}ได้แล้ว`}`;
  d.returnValue='';if(!d.open)d.showModal();
  Mastery.told(d);
}
$('#dlgEnd').addEventListener('close',()=>{const r=$('#dlgEnd').returnValue;if(r==='shop'){ktab='hire';showView('kingdom');return}if(r==='home'){showView('lobby');return}if(r==='modes'){openNew();return}if(/^level\d$/.test(r)){settings[horde()?'hordeLv':'level']=+r[5];saveSettings()}else if(r!=='again')return;if(G.mode==='team')Net.start();else newGame()});
/* gold for a finished game with a person in it: more for beating stronger bots, a bit more on the big board. {g, note}: note says why it is less or none.
   Quick wins and games of two on one device pay a few times a day, giving up early pays nothing, and each move taken back lowers the prize */
const DAY_MAX={quick:3,two:3},QUICK=10,GIVE_UP=40;
const dayLog=()=>{const d=store.get('chess.daily',{}),k=new Date().toDateString();return d&&d.day===k?d:{day:k}};
const dayTake=k=>{const d=dayLog(),n=d[k]|0;if(n>=DAY_MAX[k])return false;d[k]=n+1;store.set('chess.daily',d);return true};
const bigPay=v=>v==='war'||v==='trio'?1.5:1,WIN=[45,65,85,130,200],winGold=(lv,v)=>Math.round(WIN[lv-1]*bigPay(v)),FIRST=50;
/* the first win with each character of our own army pays FIRST once: a hired piece must have moved (or used its power) in that game, a king only has to lead it.
   FATE SEALER comes from a code and does not count */
function firstWins(){
  if(!G.army||!['classic','war','siege','isle'].includes(G.variant))return[];
  const c=G.human,kt=G.st.kx&&G.st.kx[c]?G.st.kx[c].t:'k',S=new Set(),A=G.start.split(' ')[0];
  if(KINGS[kt]&&!KINGS[kt].code)S.add('K'+kt);
  for(const h of G.hist)if(h.mover===c&&C.isW(h.move.piece)===(c==='w')){const t=C.typ(h.move.piece),u=t==='ö'?'ø':t==='j'?'m':t;if(UNITS[u]&&A.includes(c==='w'?u.toUpperCase():u))S.add('U'+u)}
  return[...S].filter(id=>!K.won.includes(id));
}
function award(){
  const o=G.over;if(!o||G.mode==='bvb'||G.mode==='tut')return{g:0,note:'',fst:[]};
  if(o.earn)return o.earn;
  const n=G.hist.length,bot=G.mode==='bot',won=bot&&o.winner===G.human,quit=o.reason==='resign'||o.reason==='agreed'||o.reason==='left',lv=G.levels[G.human];
  if(bot)store.set('chess.played',true);
  let g=0,note='';
  if(!won&&n<QUICK)note=quit?'ยังไม่ได้เหรียญ: ต้องเล่นจนจบเกม':`จบเร็วเกินไป ยังไม่ได้เหรียญ (ต้องเดินรวมกันอย่างน้อย ${QUICK} ครั้ง)`;
  else if(G.mode==='2p'&&quit)note='โหมด 2 คนได้เหรียญเมื่อเล่นจนรู้ผล ไม่นับยอมแพ้หรือตกลงเสมอ';
  else if(!won&&quit&&n<GIVE_UP)note=`ยอมแพ้ก่อนเดินครบ ${GIVE_UP/2} ตา ไม่ได้เหรียญ`;
  else if(G.mode==='2p'&&!dayTake('two'))note=`วันนี้ได้เหรียญจากโหมด 2 คนครบ ${DAY_MAX.two} เกมแล้ว`;
  else if(won&&n<QUICK&&!dayTake('quick'))note=`วันนี้ได้เหรียญจากการชนะเร็วครบ ${DAY_MAX.quick} เกมแล้ว ลองระดับที่ยากขึ้นดู`;
  else{
    const z=horde()&&G.st.hz;
    g=z?won?hordePay(z.lv,z.n):Math.round(hordePay(z.lv,z.n)*.4*Math.min(1,(G.st.full-1)/z.n)):won?winGold(lv,G.variant):Math.round((bot?o.winner?8:10+lv*5:15)*bigPay(G.variant));
    if(bot&&G.undos&&(won||!o.winner)){const full=g;g=Math.min(full,Math.max(10,full-G.undos*5));note=`เต็ม ${full} ย้อนตา ${G.undos} ครั้ง ลดไป ${full-g}`}
    if(G.paid){g=Math.max(0,g-G.paid);note=g?`หักส่วนที่รับไปแล้ว ${G.paid}`:'เกมนี้รับเหรียญไปแล้ว'}
    if(g){G.paid=(G.paid|0)+g;K.gold+=g;saveK()}
  }
  const fst=won?firstWins():[];if(fst.length){K.won.push(...fst);K.gold+=fst.length*FIRST;saveK()}
  return o.earn={g,note,fst};
}

/* New game form: segmented controls bound to a draft of the settings */
let draft={};
const levelButtons=LEVELS.map((l,i)=>`<button type="button" data-v="${i+1}"><b>${i+1}</b>${l.name}</button>`).join('');
for(const seg of $$('.seg.levels'))seg.innerHTML=levelButtons;
{const I={classic:rawSVG('N','classic'),war:rawSVG('Q','classic'),siege:THRONE_SVG,isle:WAVE_SVG,trio:kingSVG('c',true,1,''),horde:rawSVG('þ')};for(const b of $$('.modes button'))b.firstChild.innerHTML=I[b.dataset.v]}
$('#newMore').open=store.get('chess.newMore',false);
$('#newMore').addEventListener('toggle',e=>store.set('chess.newMore',e.target.open));
/* what the folded settings are now, in one line */
function moreNow(){
  const L=[],pick=k=>{const b=$(`#formNew [data-name="${k}"] .on`);return b?b.textContent.trim():''};
  if(!$('#fieldSide').hidden&&$('#fieldSide').parentElement.id==='sideIn')L.push(draft.side==='r'?'สุ่มฝ่าย':'เล่น'+pick('side'));
  if(!$('#fieldBotArmy').hidden)L.push('บอท '+pick('botArmy'));
  L.push(draft.tc==='0'?'ไม่จำกัดเวลา':'เวลา '+draft.tc);
  $('#moreNow').textContent=L.join(' | ');
}
function syncForm(){
  for(const seg of $$('#formNew .seg')){const k=seg.dataset.name;for(const b of seg.children){const on=String(draft[k])===b.dataset.v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)}}
  for(const el of $$('#formNew [data-show]'))el.hidden=!el.dataset.show.split(' ').includes(draft.mode);
  const hz=draft.variant==='horde',aV=armyVar(draft.variant),sg=draft.variant==='siege',tr=draft.variant==='trio';
  $('#fieldHorde').hidden=!hz;$('#fieldMode').hidden=hz;if(hz){for(const el of $$('#formNew [data-show]'))el.hidden=true;const l=HLV[draft.hordeLv-1];$('#hordeHint').textContent=`${l.hint} | รอดได้ ${hordePay(draft.hordeLv,draft.hordeN)} เหรียญ`}
  $('#fieldTrio').hidden=!tr;$('#newStart').disabled=tr&&draft.trioPick==='pick'&&!trioOK(draft.trioK);if(tr)syncTrio();
  if(draft.army==='pick')$('#fieldBotArmy').hidden=true;
  {const e=$('#fieldSide'),to=$(sg||tr?'#sideOut':'#sideIn');if(e.parentElement!==to)to.append(e)} /* the sides differ here: a choice for everyone, not a detail */
  for(const el of $$('#formNew [data-role]'))el.textContent=sg?{w:'บุก',b:'ป้องกัน'}[el.dataset.role]:tr?{w:'ขาว 3 ราชา',b:'ดำ กองทัพ'}[el.dataset.role]:{w:'ขาว',b:'ดำ'}[el.dataset.role];
  const fairAt=draft.army==='k'?armyCost({back:K.army[aV],front:K.front[aV],king:tr?'k':K.king[aV]||'k'}):0,vs=draft.mode==='bvb';
  $('#botArmyHint').textContent=draft.botArmy==='same'?vs?'บอททั้งสองใช้ทัพที่เลือกไว้ข้างบน':'บอทใช้ทัพเดียวกับคุณ'
    :draft.botArmy==='std'?vs?'บอทขาวใช้ทัพที่เลือกไว้ข้างบน บอทดำใช้หมากชุดปกติ':'บอทใช้หมากชุดปกติ ไม่มีทหารจ้าง ไม่ว่าคุณจัดทัพแบบไหน'
    :draft.botArmy==='fair'?!fairAt?'ทัพมาตรฐานเจอทัพมาตรฐาน':`${vs?'บอทขาวใช้ทัพของคุณ บอทดำ':'บอท'}สุ่มทัพที่ราคาไม่เกินทัพของคุณ (${fairAt.toLocaleString('th-TH')} เหรียญ) และเริ่มเกมสูสีกัน`:vs?'บอทแต่ละฝ่ายสุ่มจัดทัพของตัวเองจากทหารทุกแบบ':'บอทสุ่มจัดทัพเองจากทหารทุกแบบ ไม่ซ้ำกับทัพของคุณ';
  $('#levelHint').textContent=`${LEVELS[draft.level-1][draft.variant==='war'?'warHint':'hint']} | ชนะได้ ${winGold(draft.level,draft.variant)} เหรียญ`;
  $('#variantHint').textContent=VARIANTS[draft.variant].hint;
  $('#optAutoFlip').checked=!!draft.autoFlip;
  const myK=draft.army==='k'&&!tr?K.king[aV]||'k':'k',asB=draft.mode==='2p'||draft.mode==='bot'&&draft.side!=='w';
  const back=draft.army==='pick'?'R__QK__R':draft.army==='k'?tr?(/[^P]/.test(K.front[aV])?K.front[aV]:'')+K.army[aV]:lineup(aV):STD_BACK[aV];
  $('#armyPreview').innerHTML=[...back].map(ch=>ch==='_'?'<i class="free"></i>':`<i${UNITS[ch.toLowerCase()]||ch==='K'&&myK!=='k'?' class="hired"':''}>${ch==='K'?kingIcon(myK):rawSVG(ch,K.skin[ch.toLowerCase()])}</i>`).join('');
  $('#armyPreview').style.setProperty('--n',STD_BACK[aV].length);$('#armyPreview').hidden=$('#armyHint').hidden=draft.army==='std';
  const hired=[...back].filter(ch=>UNITS[ch.toLowerCase()]);
  $('#armyHint').textContent=draft.army==='pick'?'กระดาน 8 x 8 คิง ควีน เรือล็อกไว้ ดำแบนก่อน ฝ่ายละ 2 แบบ แล้วผลัดกันเลือกฝ่ายละ 6 ตัว: แถวหลัง 4 ช่อง และแทนเบี้ยแถวหน้าตรงไหนก็ได้ 2 ตัว แบบที่ฝ่ายหนึ่งเลือกแล้วอีกฝ่ายเลือกไม่ได้ ใช้ทหารจ้างได้ทุกแบบ ไม่ต้องจ้างก่อน'
    :draft.army!=='k'?'หมากชุดมาตรฐาน':hired.length||myK!=='k'?`ทัพของคุณ${myK!=='k'?` นำโดย ${kingName(myK)}`:''}${hired.length?` มีทหารจ้าง ${hired.length} ตัว`:''}`:'ยังไม่ได้วางทหารจ้างในทัพนี้ จ้างและจัดทัพได้ที่ My Kingdom';
  if(draft.army==='k'&&tr)$('#armyHint').textContent+=' | คิงของทัพไม่ได้ลง'+(asB?' | ฝ่ายดำได้แต่ละตัว 2 ตัว (แบบที่จ้างได้ตัวเดียว ตัวที่สองเป็นหมากปกติ)':'');
  if(draft.army==='k'&&sg&&asB)$('#armyHint').textContent+=' | ฝ่ายป้องกันมีที่น้อย ลงได้เฉพาะแถวหลังช่อง a b c e g h และแถวหน้าช่อง d e';
  moreNow();
}
/* three kings: pick them one by one, or leave it to chance */
function syncTrio(){
  const own=draft.trioPick==='pick',S=draft.trioK,el=$('#trioKings');el.hidden=!own;
  if(own)el.innerHTML=[...TRIO_POOL].map(t=>{const i=S.indexOf(t);return`<button type="button" data-k="${t}" aria-pressed="${i>=0}"${i<0&&S.length>2?' class="full"':''}><i>${kingSVG(t,true,1,'')}</i><span>${kingName(t)}</span>${i>=0?`<b>${i+1}</b>`:''}</button>`}).join('');
  const l=draft.trioLast;
  $('#trioHint').innerHTML=!own?'สุ่มราชา 3 ตัวไม่ซ้ำกันทุกครั้งที่เริ่มเกม':`เลือกแล้ว ${S.length} จาก 3${l?`<br><b>${kingName(l)}</b>: ${trioSay(KINGS[l].skill)}`:' ใช้ได้ทุกตัวแม้ยังไม่ได้ซื้อ แตะเพื่ออ่านสกิล'}`;
}
$('#formNew').addEventListener('click',e=>{
  const kb=e.target.closest('#trioKings [data-k]');
  if(kb){const t=kb.dataset.k;draft.trioLast=t;
    if(draft.trioK.includes(t))draft.trioK=draft.trioK.replace(t,'');else if(draft.trioK.length<3)draft.trioK+=t;else toast('เลือกครบ 3 ตัวแล้ว แตะตัวที่เลือกเพื่อเอาออกก่อน');
    syncForm();const f=$(`#trioKings [data-k="${t}"]`);if(f)f.focus({preventScroll:true});return}
  const b=e.target.closest('.seg button');if(!b)return;
  const k=b.parentElement.dataset.name;draft[k]=/^(level|horde)/.test(k)?+b.dataset.v:b.dataset.v;
  if(k==='army'&&draft.army==='pick')draft.variant='classic'; /* Pick Lock is played on the normal board */
  if(k==='variant'&&draft.variant!=='classic'&&draft.army==='pick')draft.army='std';
  syncForm();
});
$('#optAutoFlip').addEventListener('change',e=>{draft.autoFlip=e.target.checked});
function openNew(){draft={...settings,trioLast:''};syncForm();$('#newWarn').hidden=!liveGame();const d=$('#dlgNew');d.returnValue='';d.showModal()}
$('#btnNew').addEventListener('click',openNew);
$('#dlgNew').addEventListener('close',()=>{
  if($('#dlgNew').returnValue!=='start')return;
  settings={...draft};delete settings.trioLast;if(!trioOK(settings.trioK)&&settings.trioPick==='pick')settings.trioPick='rand';saveSettings();
  if(settings.army==='pick'){openPick(settings);return}
  showView('game');newGame();
});

/* ---------- Pick Lock: each side bans two kinds (black first), then the sides take turns filling four free back-rank squares
   and swapping two front-rank pawns of their choice ---------- */
const PK_POOL=['n','b','a','z','c','s','y','l','i','t','m','d','g','e','f','o','h','x','ç','æ','ü','w','ø','ï','ë'],PK_BACK=[1,2,5,6],PK_CAP={n:2,b:2},PK_FRONT=2;
const PK_META={i:40}; /* from bot matches: the assassin wins more than its engine value says */
const PK_STEPS=['ban b','ban w','ban b','ban w',...Array.from({length:12},(_,i)=>'pick '+(i%2?'b':'w'))];
const PK={o:null,step:0,ban:[],sq:null,fr:null,bot:{},sel:'',log:[],timer:0,last:''};
/* a side's squares: 0 to 7 its back rank (files a to h), 8 to 15 its front rank */
const pkName=c=>c==='w'?'ขาว':'ดำ',pkOpp=c=>c==='w'?'b':'w',pk1=x=>(x/100).toFixed(1);
const pkSq=(c,i)=>'abcdefgh'[i%8]+(i<8?(c==='w'?1:8):(c==='w'?2:7));
const pkCur=()=>{const s=PK_STEPS[PK.step];return s?{act:s.slice(0,-2),c:s.slice(-1)}:null};
const pkDelay=()=>({slow:1800,normal:1100,fast:350})[settings.speed]||1100;
/* a kind the other side has picked is locked */
const pkTaken=(c,t)=>PK.sq[pkOpp(c)].includes(t);
/* how many more of a kind a side may take: bots any kind, people only the units they have hired */
function pkLeft(c,t){
  if(PK.ban.includes(t)||pkTaken(c,t))return 0;
  const cap=PK_CAP[t]||UNITS[t].cap,used=PK.sq[c].filter(x=>x===t).length; /* every soldier is on offer here, hired or not */
  return Math.max(0,cap-used);
}
/* where a kind may go: a free back-rank square (not warriors, draughtsmen and lightning rods: they stand in the front rank), or a front-rank pawn while
   the side has swapped fewer than two */
function pkCells(c,t){
  const out=UNITS[t]&&UNITS[t].front?[]:PK_BACK.filter(i=>!PK.sq[c][i]);
  if(PK.fr[c].length<PK_FRONT)for(let i=8;i<16;i++)if(!PK.fr[c].includes(i))out.push(i);
  return out;
}
const pkCan=(c,t)=>pkLeft(c,t)>0&&pkCells(c,t).length>0;
const pkFree=c=>PK_BACK.filter(i=>!PK.sq[c][i]).length+PK_FRONT-PK.fr[c].length;
const pkWorth=t=>C.PV[t]+(PK_META[t]||0);
/* what a side's free picks are worth if it takes the best it may still take (a pawn when nothing is left) */
function pkProject(c,without){
  const vals=[];
  for(const t of PK_POOL)if(t!==without)for(let k=pkLeft(c,t);k>0;k--)vals.push(pkWorth(t));
  vals.sort((a,b)=>b-a);let s=0;for(let i=0,n=pkFree(c);i<n;i++)s+=i<vals.length?vals[i]:C.PV.p;return s;
}
/* ban: the kind whose loss hurts the other side most and this side least (it looks at what each side may still take) */
function pkThinkBan(c){
  const o=pkOpp(c),po=pkProject(o),pm=pkProject(c);let best=null;
  for(const t of PK_POOL){
    if(PK.ban.includes(t))continue;
    const gain=po-pkProject(o,t),loss=pm-pkProject(c,t),sc=gain-loss;
    if(!best||sc>best.sc||sc===best.sc&&(gain>best.gain||gain===best.gain&&pkWorth(t)>pkWorth(best.t)))best={t,sc,gain,loss};
  }
  return best;
}
function pkFEN(c,t,i){
  const rank=(side,from,up)=>{let out='',e=0;for(let k=from;k<from+8;k++){let x=PK.sq[side][k];if(side===c&&k===i)x=t;if(!x){e++;continue}if(e){out+=e;e=0}out+=up?x.toUpperCase():x}return out+(e||'')};
  return`${rank('b',0,false)}/${rank('b',8,false)}/8/8/8/8/${rank('w',8,true)}/${rank('w',0,true)} w - - 0 1`;
}
const pkColour=(c,i)=>(i%8+(i<8?(c==='w'?0:7):(c==='w'?1:6)))%2;
/* pick: every kind on every square it may take, scored by the engine's own evaluation of the position it makes,
   plus what taking the kind denies the other side (it is locked for them once taken) */
function pkThinkPick(c){
  const out=[],o=pkOpp(c),po=pkProject(o);
  for(const t of PK_POOL){
    if(!pkLeft(c,t))continue;
    const deny=po-pkProject(o,t);
    for(const i of pkCells(c,t)){
      let sc=C.evaluate(C.fromFEN(pkFEN(c,t,i),C.VARIANTS.kclassic))*(c==='w'?1:-1)+(PK_META[t]||0);
      if(t==='b'){const j=PK.sq[c].findIndex((x,k)=>x==='b'&&k!==i);if(j>=0&&pkColour(c,j)===pkColour(c,i))sc-=40} /* both bishops on one colour */
      out.push({t,i,sc:sc+deny,own:sc,deny});
    }
  }
  return out.sort((a,b)=>b.sc-a.sc);
}
function openPick(o){
  clearTimeout(PK.timer);cancelBot(); /* the game behind waits while the draft runs */
  const human=o.mode==='bot'?(o.side==='r'?(Math.random()<.5?'w':'b'):o.side):'w';
  const side=()=>['r','','','q','k','','','r',...'pppppppp'];
  Object.assign(PK,{o:{...o,variant:'classic',side:human},step:0,ban:[],sel:'',info:'',log:[],last:'',sq:{w:side(),b:side()},fr:{w:[],b:[]},
    bot:o.mode==='bvb'?{w:true,b:true}:o.mode==='bot'?{[pkOpp(human)]:true}:{}});
  const d=$('#dlgPick');d.returnValue='';if(!d.open)d.showModal();
  pkNext();
}
function pkNext(){
  renderPick();
  const cur=pkCur();clearTimeout(PK.timer);
  if(!cur){PK.timer=setTimeout(pkDone,Math.max(600,pkDelay()));return}
  if(cur.act==='pick'&&!PK_POOL.some(t=>pkCan(cur.c,t))){ /* nothing left to take: a pawn stays (or fills the square) */
    const c=cur.c,i=PK_BACK.find(k=>!PK.sq[c][k])??pkCells(c,'p')[0];
    PK.timer=setTimeout(()=>pkPut(c,'p',i,`${pkName(c)}ไม่มีหมากให้เลือกแล้ว ${i<8?'ใส่':'คง'}เบี้ยไว้ที่ ${pkSq(c,i)}`),500);return;
  }
  if(PK.bot[cur.c])PK.timer=setTimeout(pkBot,pkDelay());
}
function pkBot(){
  const cur=pkCur();if(!cur||!$('#dlgPick').open)return;const c=cur.c,o=pkOpp(c);
  if(cur.act==='ban'){
    const b=pkThinkBan(c);
    pkBan(c,b.t,b.gain||b.loss?`บอท${pkName(c)}แบน<b>${TYPE_NAME[b.t]}</b>: ฝ่าย${pkName(o)}จะเสียกำลัง ${pk1(b.gain)} แต้ม ฝั่งตัวเองเสีย ${pk1(b.loss)}`
      :`บอท${pkName(c)}แบน<b>${TYPE_NAME[b.t]}</b>: ไม่กระทบใครแล้ว ตัดตัวที่แรงที่สุดที่เหลือ`);
    return;
  }
  const all=pkThinkPick(c),b=all[0],alt=all.find(x=>x.t!==b.t),base=C.evaluate(C.fromFEN(pkFEN(),C.VARIANTS.kclassic))*(c==='w'?1:-1);
  pkPut(c,b.t,b.i,`บอท${pkName(c)}เลือก<b>${TYPE_NAME[b.t]}</b> ลง ${pkSq(c,b.i)}${b.i<8?'':' แทนเบี้ย'}: ทัพแข็งขึ้น +${pk1(b.own-base)}`
    +(b.deny>0?` และล็อกไม่ให้ฝ่าย${pkName(o)}ได้ (ตัดกำลัง ${pk1(b.deny)})`:'')+(alt?` ดีกว่าเลือก${TYPE_NAME[alt.t]} ${pk1(b.sc-alt.sc)} แต้ม`:''));
}
function pkBan(c,t,why){PK.ban.push(t);PK.log.unshift({c,t:why});PK.step++;PK.sel=PK.info='';Sfx.move(0);pkNext()}
function pkPut(c,t,i,why){PK.sq[c][i]=t;if(i>=8)PK.fr[c].push(i);PK.last=c+i;PK.log.unshift({c,t:why});PK.step++;PK.sel='';Sfx.move(0);pkNext()}
function pkDone(){
  if(!$('#dlgPick').open)return;
  const up=(c,a)=>PK.sq[c].slice(a,a+8).join('').toUpperCase();
  const o={...PK.o,start:C.startFrom(C.VARIANTS.kclassic,up('w',0),up('w',8),up('b',0),up('b',8))};
  $('#dlgPick').close('done');showView('game');newGame(o);
}
/* the bar under the pieces: what the one tapped does, and for a ban (or when only one square is left) the button that confirms it */
const PK_PLAIN={n:'เดินเป็นตัว L กระโดดข้ามหมากได้',b:'เดินทแยงไกลเท่าไหร่ก็ได้'};
function pkInfo(cur,hum,open){
  const el=$('#pkInfo'),t=PK.sel||PK.info;
  if(!t){el.innerHTML=`<p>${hum?'แตะหมากเพื่ออ่านสกิลก่อนตัดสินใจ':'แตะหมากเพื่ออ่านสกิลระหว่างรอได้'}</p>`;return}
  const h=HEROES['U'+t],own=PK.sel===t;
  const btn=!own?'':cur.act==='ban'?`<button type="button" class="btn primary" data-pk="ban">แบน${offThai(TYPE_NAME[t].trim())}</button>`:open.length===1?`<button type="button" class="btn primary" data-pk="put">วางที่ ${pkSq(cur.c,open[0])}</button>`:'';
  el.innerHTML=`<p><b>${TYPE_NAME[t]}</b> <small>${C.PTS[t]} แต้ม</small> ${h?h.tag:PK_PLAIN[t]}<span>${h?`เดิน: ${h.sym}`:''}</span></p>${btn}`;
}
function renderPick(){
  const cur=pkCur(),hum=!!cur&&!PK.bot[cur.c],n=PK.step-3;
  const open=hum&&cur.act==='pick'&&PK.sel?pkCells(cur.c,PK.sel):[];
  $('#pkStatus').textContent=!cur?'จัดทัพครบแล้ว เริ่มเกม!'
    :cur.act==='ban'?`ฝ่าย${pkName(cur.c)}แบน (ครั้งที่ ${PK.step+1} จาก 4)`+(hum?PK.sel?': กดปุ่มแบนข้างล่างเพื่อยืนยัน':': แตะหมากที่จะแบน ทั้งสองฝ่ายจะใช้ไม่ได้':': บอทกำลังวิเคราะห์...')
    :`ฝ่าย${pkName(cur.c)}เลือกหมาก (${n} จาก 12)`+(hum?(PK.sel?`: แตะช่องที่ไฮไลต์เพื่อวาง${TYPE_NAME[PK.sel]}`:': แตะหมาก แล้วแตะช่องว่างแถวหลัง หรือเบี้ยแถวหน้าที่จะแทน'):': บอทกำลังวิเคราะห์...');
  const row=(c,from)=>(from?`<span class="who sub">แทนเบี้ย ${PK.fr[c].length}/${PK_FRONT}</span>`:`<span class="who"><i class="dot ${c}"></i>${pkName(c)}${PK.bot[c]?' (บอท)':''}</span>`)
    +PK.sq[c].slice(from,from+8).map((x,k)=>{
      const i=from+k,lock=i<8?!PK_BACK.includes(i):false,isOpen=cur&&cur.c===c&&open.includes(i),ch=x?(c==='w'?x.toUpperCase():x):'';
      const cls=`pk-cell${i>=8?' front':''}${lock?' lock':''}${PK.fr[c].includes(i)?' swap':''}${isOpen?' open':''}${PK.last===c+i?' new':''}`;
      return`<button type="button" class="${cls}" data-c="${c}" data-i="${i}"${isOpen?'':' tabindex="-1"'}>${ch?rawSVG(ch,PK.bot[c]?undefined:K.skin[x]):''}<em>${pkSq(c,i)}</em></button>`;
    }).join('');
  $('#pkRowB').innerHTML=row('b',0);$('#pkRowB2').innerHTML=row('b',8);$('#pkRowW2').innerHTML=row('w',8);$('#pkRowW').innerHTML=row('w',0);
  $('#pkPool').innerHTML=PK_POOL.map(t=>{
    const banned=PK.ban.includes(t),left=cur?pkLeft(cur.c,t):0,can=hum&&(cur.act==='ban'?!banned:pkCan(cur.c,t));
    const lock=!banned&&(pkTaken('w',t)||pkTaken('b',t)),owner=pkTaken('w',t)?'b':'w';
    const note=banned?'แบนแล้ว':!cur?'':cur.act==='ban'?`${C.PTS[t]} แต้ม`:lock&&owner!==cur.c?`${pkName(owner)}ล็อกแล้ว`:`เหลือ ${left}`;
    return`<button type="button" class="pk-t${banned?' ban':''}${lock?' lock '+owner:''}${PK.sel===t?' on':PK.info===t?' look':''}" data-t="${t}"${can?'':' aria-disabled="true"'}>${rawSVG(t.toUpperCase(),K.skin[t])}<span>${TYPE_NAME[t]}</span><small>${note}</small></button>`;
  }).join('');
  pkInfo(cur,hum,open);
  $('#pkLog').innerHTML=PK.log.length?PK.log.slice(0,8).map(l=>`<li><i class="dot ${l.c}"></i><span>${l.t}</span></li>`).join('')
    :'<li><span>ดำแบนก่อน แล้วสลับกันจนครบฝ่ายละ 2 แบบ จากนั้นผลัดกันเลือกทีละตัว ขาวเริ่มก่อน ฝ่ายละ 6 ตัว: แถวหลัง 4 ช่อง และแทนเบี้ยแถวหน้า 2 ตัว หมากแบบไหนที่ฝ่ายหนึ่งเลือกแล้ว อีกฝ่ายเลือกแบบนั้นไม่ได้</span></li>';
}
$('#dlgPick').addEventListener('click',e=>{
  const cur=pkCur(),tb=e.target.closest('.pk-t'),hum=cur&&!PK.bot[cur.c];
  if(tb&&(!hum||tb.getAttribute('aria-disabled'))){PK.info=PK.info===tb.dataset.t?'':tb.dataset.t;PK.sel='';renderPick();return} /* only to read about it */
  if(!hum)return;
  if(tb){const t=tb.dataset.t;PK.sel=PK.sel===t?'':t;PK.info='';renderPick();return}
  const go=e.target.closest('[data-pk]');
  if(go&&PK.sel){
    const t=PK.sel,i=go.dataset.pk==='put'?pkCells(cur.c,t)[0]:-1;
    if(go.dataset.pk==='ban')pkBan(cur.c,t,`${pkName(cur.c)}แบน<b>${TYPE_NAME[t]}</b>`);
    else if(i>=0)pkPut(cur.c,t,i,`${pkName(cur.c)}เลือก<b>${TYPE_NAME[t]}</b> ลง ${pkSq(cur.c,i)}`);
    return;
  }
  const cell=e.target.closest('.pk-cell.open');
  if(cell&&cell.dataset.c===cur.c&&PK.sel){const i=+cell.dataset.i;pkPut(cur.c,PK.sel,i,`${pkName(cur.c)}เลือก<b>${TYPE_NAME[PK.sel]}</b> ลง ${pkSq(cur.c,i)}${i<8?'':' แทนเบี้ย'}`)}
});
$('#dlgPick').addEventListener('close',()=>{clearTimeout(PK.timer);if($('#dlgPick').returnValue!=='done'&&G.st&&!G.over)maybeBot()});

/* ---------- Actions ---------- */
$('#btnUndo').addEventListener('click',undo);
$('#btnFlip').addEventListener('click',()=>{Show.endPhase();G.flipped=!G.flipped;render()});
$('#btnPause').addEventListener('click',togglePause);
$('#btnCam').addEventListener('click',()=>{settings.cam=!settings.cam;saveSettings();if(!settings.cam)Show.zoomOut();renderButtons()});
$('#btnVoice').addEventListener('click',()=>{settings.voice=!settings.voice;saveSettings();if(!settings.voice)Voice.stop();renderButtons()});
$('#btnSpeed').addEventListener('click',()=>{
  const i=SPEEDS.findIndex(s=>s.id===settings.speed);
  settings.speed=SPEEDS[(i+1)%SPEEDS.length].id;saveSettings();renderButtons();
});
$('#btnResign').addEventListener('click',async()=>{
  if(G.over||G.mode==='bvb')return;
  if(G.mode==='team'){
    const ok=await ask(T.me==='S'?'ยอมแพ้เกมนี้?':'ยอมแพ้ทั้งทีม?','เกมจะจบทันที และนับเป็นแพ้','ยอมแพ้');
    if(!ok||G.over)return;
    Net.resign();return;
  }
  const loser=G.mode==='bot'?G.human:G.st.turn;
  const ok=await ask(G.mode==='bot'?'ยอมแพ้เกมนี้?':`${colorName(loser)}ยอมแพ้?`,'เกมจะจบทันที และนับเป็นแพ้','ยอมแพ้');
  if(!ok||G.over)return;
  finish(loser==='w'?'b':'w','resign');render();showEnd();
});
$('#btnDraw').addEventListener('click',async()=>{
  if(G.over)return;
  const ok=await ask('ตกลงเสมอ?','ทั้งสองฝ่ายตกลงจบเกมนี้ด้วยผลเสมอ','เสมอ');
  if(!ok||G.over)return;
  finish(null,'agreed');render();showEnd();
});
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||document.body.dataset.view!=='game'||!G.st)return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo()}
  else if(e.key==='f'&&!e.ctrlKey&&!e.metaKey){Show.endPhase();G.flipped=!G.flipped;render()}
  else if(e.key==='m'&&!e.ctrlKey&&!e.metaKey)toggleSfx();
  else if(e.key===' '&&G.mode==='bvb'){e.preventDefault();togglePause()}
  else if(e.key==='Escape'&&G.mode2){clearSkill();render()}
  else if(e.key==='Escape'&&G.sel>=0){setSel(-1);render()}
});
addEventListener('resize',()=>{if(G.st)renderButtons()});

/* ---------- Online 2v1: two players share one army (queen side a to d, king side e to h) against one player ----------
   The host's browser is the referee: guests send moves, the host checks and passes them on in order. */
const SEATS=['L','R','S'],SIDE_N={L:1,R:2};
const SEAT_INFO={L:{name:'ทีม ฝั่งควีน',sub:'คุมหมากคอลัมน์ a ถึง d',back:'RNBQ'},R:{name:'ทีม ฝั่งคิง',sub:'คุมหมากคอลัมน์ e ถึง h',back:'KBNR'},S:{name:'เดี่ยว',sub:'คุมทัพเต็มคนเดียว',back:'RNBQKBNR'}};
const T={team:'w',me:null,names:{L:'',R:'',S:''},bots:{},own:null,next:'L'};
const otherSide=s=>s==='L'?'R':'L';
const myColor=()=>T.me==='S'?(T.team==='w'?'b':'w'):T.team;
/* who owns each team piece: 1 queen side, 2 king side, 0 not a team piece */
function teamOwners(st){
  const o=new Int8Array(G.v.N);
  for(let s=0;s<G.v.N;s++){const p=st.board[s];if(p&&C.isW(p)===(T.team==='w'))o[s]=(s%G.v.W)<4?1:2}
  return o;
}
/* before a move is made: the next team turn goes to the other half, and owners travel with their pieces */
function teamPre(m){
  const o=T.own;
  if(C.isW(m.piece)===(T.team==='w'))T.next=otherSide(o[m.from]===1?'L':'R');
  if(m.flag==='e'&&m.capSq>=0)o[m.capSq]=0;
  o[m.to]=o[m.from];o[m.from]=0;
  if(m.flag==='k'){o[m.from+1]=o[m.from+3];o[m.from+3]=0}
  if(m.flag==='q'){o[m.from-1]=o[m.from-4];o[m.from-4]=0}
}
/* whose turn it is: the solo player, or the team half due to move (if that half has no move, the other half plays) */
function teamCtrl(){
  if(!G.st||G.st.turn!==T.team)return'S';
  const want=T.next,has=x=>G.legal.some(m=>T.own[m.from]===SIDE_N[x]);
  return has(want)||!has(otherSide(want))?want:otherSide(want);
}
const teamMine=sq=>G.mode!=='team'||T.me==='S'||T.own[sq]===SIDE_N[T.me];
/* replay a move without animation or sound (used when catching up) */
function applyQuiet(m){
  const san=C.san(G.st,m,G.legal);teamPre(m);
  G.hist.push({fen:C.toFEN(G.st),move:m,san,mover:G.st.turn,clocks:{...G.clocks}});
  C.make(G.st,m);G.keys.push(C.key(G.st));G.legal=C.legalMoves(G.st);checkEnd();
}
const byUid=u=>G.legal.find(m=>C.uid(m)===u);

const CODE_CH='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode=()=>Array.from({length:5},()=>CODE_CH[Math.floor(Math.random()*CODE_CH.length)]).join('');
const roomId=c=>'senritha-chess-'+c.toLowerCase();
/* optional own PeerJS server: localStorage chess.peer = {"host":"...","port":443,"path":"/","secure":true} */
const peerOpts=()=>Object.assign({debug:0},store.get('chess.peer',{}));
function loadPeer(){
  if(window.Peer)return Promise.resolve();
  return new Promise((res,rej)=>{const sc=document.createElement('script');sc.src='peerjs.min.js?v=1.5.5';sc.onload=res;sc.onerror=()=>rej(new Error('load'));document.head.appendChild(sc)});
}

const Net={
  peer:null,host:false,code:'',me:null,name:'',started:false,applying:false,level:3,
  seats:{L:null,R:null,S:null}, /* host: {name, conn (null for the host itself), on} */
  view:{L:null,R:null,S:null},  /* what everybody sees: {name,on} */
  conn:null,                    /* guest: link to the host */
  hb:0,seen:0,
  beat(){
    clearInterval(this.hb);this.seen=Date.now();
    this.hb=setInterval(()=>{
      const now=Date.now();
      if(this.host){
        for(const s of SEATS){const x=this.seats[s];if(!x||!x.conn||!x.on)continue;
          if(now-(x.seen||now)>12000){const c=x.conn;this.drop(c);try{c.close()}catch(e){}continue}
          try{x.conn.send({t:'ping'})}catch(e){}}
      }else if(this.conn){
        if(now-this.seen>15000){const c=this.conn;this.conn=null;try{c.close()}catch(e){}this.lost();return}
        try{this.conn.send({t:'pong'})}catch(e){}
      }
    },3000);
  },
  reset(){
    clearInterval(this.hb);this.hb=0;
    try{if(this.peer)this.peer.destroy()}catch(e){}
    Object.assign(this,{peer:null,host:false,code:'',me:null,started:false,conn:null,seats:{L:null,R:null,S:null},view:{L:null,R:null,S:null}});
  },
  /* ---- host ---- */
  async create(name){
    this.reset();this.name=name;roomMsg('กำลังสร้างห้อง...');
    try{await loadPeer()}catch(e){roomMsg('โหลดระบบออนไลน์ไม่ได้ ลองเช็กอินเทอร์เน็ต','bad');return}
    const tryOpen=(n)=>{
      const code=newCode(),peer=new Peer(roomId(code),peerOpts());this.peer=peer;
      peer.on('open',()=>{this.host=true;this.code=code;this.me='L';this.seats.L={name,conn:null,on:true};this.share();roomMsg('');this.beat()});
      peer.on('connection',c=>this.accept(c));
      let tries=0;peer.on('disconnected',()=>{if(this.peer===peer&&!peer.destroyed&&tries++<3)setTimeout(()=>{if(!peer.destroyed)peer.reconnect()},1500*tries)});
      peer.on('error',e=>{
        if(this.peer!==peer)return;
        if(e.type==='unavailable-id'&&n<4){peer.destroy();tryOpen(n+1);return}
        if(e.type==='peer-unavailable')return;
        roomMsg(netError(e),'bad');
      });
    };
    tryOpen(0);
  },
  accept(c){
    c.on('data',d=>this.hostData(c,d));
    c.on('close',()=>this.drop(c));
    c.on('error',()=>this.drop(c));
  },
  seatOf(c){return SEATS.find(s=>this.seats[s]&&this.seats[s].conn===c)||null},
  hostData(c,d){
    if(!d||typeof d!=='object')return;
    {const x=SEATS.map(s=>this.seats[s]).find(x=>x&&x.conn===c);if(x)x.seen=Date.now()}
    if(d.t==='pong')return;
    const name=String(d.name||'').trim().slice(0,16)||'ผู้เล่น';
    if(d.t==='hi'){
      /* a returning player takes back the seat that has their name and is offline */
      let s=SEATS.find(x=>this.seats[x]&&!this.seats[x].bot&&!this.seats[x].on&&this.seats[x].name===name);
      if(!s&&this.started)s=SEATS.find(x=>this.seats[x]&&this.seats[x].bot&&this.seats[x].was===name);
      if(!s&&!this.started)s=SEATS.find(x=>!this.seats[x]);
      if(!s){c.send({t:'full'});setTimeout(()=>c.close(),300);return}
      const wasBot=this.seats[s]&&this.seats[s].bot;
      this.seats[s]={name,conn:c,on:true,seen:Date.now()};
      if(this.started&&wasBot){if(G.thinking)cancelBot();T.bots=this.bots();T.names=this.names();this.broadcast({t:'bots',bots:T.bots,names:T.names});render();maybeBot()}
      this.share();
      if(this.started)c.send(this.syncMsg());
      return;
    }
    const me=this.seatOf(c);if(!me)return;
    if(d.t==='seat'&&!this.started&&SEATS.includes(d.s)&&!this.seats[d.s]){this.seats[d.s]=this.seats[me];this.seats[me]=null;this.share();return}
    if(d.t==='mv'){
      const ok=this.started&&G.mode==='team'&&!G.over&&d.n===G.hist.length&&teamCtrl()===me;
      const m=ok&&byUid(d.u);
      if(!m||(me!=='S'&&T.own[m.from]!==SIDE_N[me])){c.send(this.syncMsg());return}
      this.applying=true;play(m,true);this.applying=false;
      this.broadcast({t:'mv',u:d.u,n:d.n});
      return;
    }
    if(d.t==='resign'&&this.started&&G.mode==='team'&&!G.over){this.endResign(me);return}
    if(d.t==='flow'&&this.started){G.flowSeen[d.c]=d.on;this.broadcast(d);render();return}
    if(d.t==='sync')c.send(this.syncMsg());
  },
  drop(c){
    const s=this.seatOf(c);if(!s)return;
    if(this.started){this.seats[s].on=false;this.seats[s].conn=null;toast(`${this.seats[s].name} หลุดจากห้อง เข้าห้องใหม่ด้วยชื่อเดิม หรือให้บอทเล่นแทนได้ที่ห้อง`)}
    else this.seats[s]=null;
    this.share();
  },
  broadcast(msg){for(const s of SEATS){const x=this.seats[s];if(x&&x.conn&&x.on)try{x.conn.send(msg)}catch(e){}}},
  /* tell everyone who sits where */
  share(){
    for(const s of SEATS){const x=this.seats[s];this.view[s]=x?{name:x.name,on:x.on,bot:!!x.bot}:null}
    for(const s of SEATS){const x=this.seats[s];if(x&&x.conn&&x.on)try{x.conn.send({t:'room',code:this.code,seats:this.view,team:T.team,level:this.level,started:this.started,you:s})}catch(e){}}
    renderRoom();
  },
  names(){const n={};for(const s of SEATS){const x=this.seats[s];n[s]=!x?'':x.bot?botName(this.level):x.name}return n},
  bots(){const b={};for(const s of SEATS)if(this.seats[s]&&this.seats[s].bot)b[s]=1;return b},
  /* host: put a bot in an empty seat, take it out, or let a bot play for someone who dropped */
  setBot(s,on){
    if(!this.host||!SEATS.includes(s))return;
    const x=this.seats[s];
    if(on){if(x&&x.on)return;this.seats[s]={bot:true,name:'บอท',conn:null,on:true,was:x?x.name:''}}
    else{if(!x||!x.bot||this.started)return;this.seats[s]=null}
    if(this.started){T.bots=this.bots();T.names=this.names();this.broadcast({t:'bots',bots:T.bots,names:T.names});render();maybeBot()}
    this.share();
  },
  setLevel(l){if(!this.host||this.started)return;this.level=Math.max(1,Math.min(5,l|0));this.share()},
  syncMsg(){return{t:'sync',team:T.team,names:this.names(),bots:this.bots(),level:this.level,moves:G.hist.map(h=>C.uid(h.move)),over:G.over}},
  setTeam(c){if(!this.host||this.started)return;T.team=c;this.share()},
  start(){
    if(!this.host)return;
    if(!SEATS.every(s=>this.seats[s]&&this.seats[s].on)){roomMsg('ที่นั่งยังไม่ครบ ชวนเพื่อนหรือใส่บอทให้ครบ 3 ที่','bad');return}
    this.started=true;T.names=this.names();T.bots=this.bots();TEAM_CFG.level=this.level;
    this.broadcast({t:'start',team:T.team,names:T.names,bots:T.bots,level:this.level});this.share();
    beginTeam(this.me);
  },
  endResign(seat){
    const c=seat==='S'?(T.team==='w'?'b':'w'):T.team,by=this.seats[seat]?this.seats[seat].name:'';
    this.broadcast({t:'resign',c,by});localResign(c,by);
  },
  /* ---- guest ---- */
  async join(code,name){
    code=String(code||'').trim().toUpperCase();
    if(code.length!==5){roomMsg('รหัสห้องมี 5 ตัว','bad');return}
    this.reset();this.name=name;roomMsg('กำลังเข้าห้อง...');
    try{await loadPeer()}catch(e){roomMsg('โหลดระบบออนไลน์ไม่ได้ ลองเช็กอินเทอร์เน็ต','bad');return}
    const peer=new Peer(undefined,peerOpts());this.peer=peer;
    peer.on('open',()=>{
      const c=peer.connect(roomId(code),{reliable:true});this.conn=c;
      const wait=setTimeout(()=>{if(this.conn===c&&!c.open){roomMsg('ไม่พบห้องนี้ เช็กรหัสอีกครั้ง','bad');this.reset()}},9000);
      c.on('open',()=>{clearTimeout(wait);this.code=code;c.send({t:'hi',name});roomMsg('');this.beat()});
      c.on('data',d=>this.guestData(d));
      c.on('close',()=>{if(this.conn!==c)return;this.conn=null;this.lost()});
    });
    peer.on('error',e=>{if(this.peer!==peer)return;roomMsg(e.type==='peer-unavailable'?'ไม่พบห้องนี้ เช็กรหัสอีกครั้ง':netError(e),'bad')});
  },
  lost(){
    const wasIn=this.code;this.reset();renderRoom();
    if(!wasIn)return;
    toast('หลุดจากห้อง');
    if(G.mode==='team'&&!G.over){G.over={winner:null,reason:'left'};render()}
  },
  guestData(d){
    if(!d||typeof d!=='object')return;
    this.seen=Date.now();
    if(d.t==='ping')return;
    if(d.t==='full'){roomMsg('ห้องเต็มแล้ว','bad');this.reset();renderRoom();return}
    if(d.t==='room'){this.code=d.code;this.view=d.seats;this.me=d.you;this.started=d.started;T.team=d.team;this.level=d.level||3;renderRoom();return}
    if(d.t==='start'){T.team=d.team;T.names=d.names;T.bots=d.bots||{};TEAM_CFG.level=this.level=d.level||3;this.started=true;beginTeam(this.me);return}
    if(d.t==='bots'){T.bots=d.bots||{};T.names=d.names;if(G.mode==='team')render();return}
    if(d.t==='sync'){this.catchUp(d);return}
    if(d.t==='mv'){
      if(G.mode!=='team')return;
      if(d.n<G.hist.length){if(C.uid(G.hist[d.n].move)!==d.u)this.ask();return}
      if(d.n>G.hist.length){this.ask();return}
      const m=byUid(d.u);if(!m){this.ask();return}
      this.applying=true;play(m,true);this.applying=false;return;
    }
    if(d.t==='resign'){localResign(d.c,d.by);return}
    if(d.t==='flow'){if(!flowOn(d.c))G.flowSeen[d.c]=d.on;render();return}
    if(d.t==='bye'){this.lost();return}
  },
  ask(){if(this.conn)this.conn.send({t:'sync'})},
  catchUp(d){
    T.team=d.team;T.names=d.names;T.bots=d.bots||{};TEAM_CFG.level=this.level=d.level||3;this.started=true;
    beginTeam(this.me,true);
    this.applying=true;
    for(const u of d.moves){const m=byUid(u);if(!m)break;applyQuiet(m)}
    this.applying=false;
    if(d.over&&!G.over)G.over=d.over;
    G.sel=-1;render();
    if(G.over)setTimeout(showEnd,250);
  },
  /* ---- both ---- */
  flow(c,on){const msg={t:'flow',c,on};if(this.host)this.broadcast(msg);else if(this.conn)this.conn.send(msg)},
  sendMove(m,n){
    const msg={t:'mv',u:C.uid(m),n};
    if(this.host)this.broadcast(msg);else if(this.conn)this.conn.send(msg);
  },
  resign(){
    if(this.host)this.endResign(this.me);
    else if(this.conn)this.conn.send({t:'resign'});
  },
  seat(s){
    if(this.started||this.view[s])return;
    if(this.host){if(this.seats[s])return;this.seats[s]=this.seats[this.me];this.seats[this.me]=null;this.me=s;this.share()}
    else if(this.conn)this.conn.send({t:'seat',s});
  },
  leave(){
    if(this.host&&this.started)this.broadcast({t:'bye'});
    this.reset();renderRoom();
    if(G.mode==='team'&&!G.over){G.over={winner:null,reason:'left'};render()}
  },
};
const TEAM_CFG={variant:'classic',army:'std',mode:'team',tc:'0',side:'w',level:3,levelW:3,levelB:3};
const botName=l=>`บอท ${LEVELS[l-1].name}`;
function netError(e){
  const t=e&&e.type;
  if(t==='network'||t==='server-error'||t==='socket-error'||t==='socket-closed')return'เชื่อมต่อเซิร์ฟเวอร์จับคู่ไม่ได้ ลองใหม่อีกครั้ง';
  if(t==='browser-incompatible')return'เบราว์เซอร์นี้เล่นออนไลน์ไม่ได้';
  return'เชื่อมต่อไม่สำเร็จ ลองใหม่อีกครั้ง';
}
function localResign(c,by){
  if(G.mode!=='team'||G.over)return;
  finish(c==='w'?'b':'w','resign');G.over.by=by;render();showEnd();
}
function beginTeam(seat,quiet){
  T.me=seat;closeDialog('#dlgRoom');closeDialog('#dlgEnd');
  showView('game');newGame(TEAM_CFG);
  if(!quiet)toast(seat==='S'?`คุณเล่นเดี่ยว ฝ่าย${myColor()==='w'?'ขาว':'ดำ'}`:`คุณคุม${SEAT_INFO[seat].name} ฝ่าย${myColor()==='w'?'ขาว':'ดำ'}`);
}

/* ---- room dialog ---- */
function roomMsg(t,kind){const el=$('#roomMsg');el.textContent=t||'';el.className='code-msg'+(kind?' '+kind:'')}
function openRoom(){
  const d=$('#dlgRoom');
  if(!$('#roomName').value)$('#roomName').value=myName==='คุณ'?'':myName;
  renderRoom();if(!d.open)d.showModal();
}
const roomName=()=>($('#roomName').value.trim()||(myName==='คุณ'?'ผู้เล่น':myName)).slice(0,16);
function renderRoom(){
  const inRoom=!!Net.code;
  $('#roomStart').hidden=inRoom;$('#roomIn').hidden=!inRoom;
  $('#roomLeave').hidden=!inRoom;$('#roomGo').hidden=!(inRoom&&Net.host);
  if(!inRoom)return;
  $('#roomCodeShow').textContent=Net.code;
  const teamC=T.team,soloC=teamC==='w'?'b':'w';
  $('#seats').innerHTML=SEATS.map(s=>{
    const x=Net.view[s],info=SEAT_INFO[s],c=s==='S'?soloC:teamC;
    const pcs=[...info.back].map(ch=>rawSVG(c==='w'?ch:ch.toLowerCase(),'classic')).join('');
    const who=!x?'<span class="empty">ว่าง</span>':x.bot?`<b>${botName(Net.level)}</b>${x.was?` <small class="cover">แทน ${esc(x.was)}</small>`:''}`:`<b>${esc(x.name)}</b>${Net.me===s?' <em>คุณ</em>':''}${x.on?'':' <small>หลุด</small>'}`;
    let btn='';
    if(!x&&!Net.started)btn=`<button class="btn sm" data-seat="${s}">นั่งที่นี่</button>`+(Net.host?`<button class="btn sm" data-bot="${s}">ใส่บอท</button>`:'');
    else if(x&&x.bot&&Net.host&&!Net.started)btn=`<button class="btn sm" data-unbot="${s}">เอาบอทออก</button>`;
    else if(x&&!x.on&&Net.host&&Net.started)btn=`<button class="btn sm" data-bot="${s}">ให้บอทเล่นแทน</button>`;
    if(btn)btn=`<span class="seat-btns">${btn}</span>`;
    return`<div class="seat${Net.me===s?' me':''}${s==='S'?' solo':''}"><div class="seat-hd"><span>${info.name} <small>${c==='w'?'ขาว':'ดำ'}</small></span>${btn}</div><div class="seat-pcs">${pcs}</div><div class="seat-who">${who}</div><small class="seat-sub">${info.sub}</small></div>`;
  }).join('');
  for(const b of $$('#roomTeam button'))b.classList.toggle('on',b.dataset.v===T.team),b.disabled=!Net.host||Net.started;
  const anyBot=SEATS.some(s=>Net.view[s]&&Net.view[s].bot);
  $('#roomLevelRow').hidden=!anyBot;
  for(const b of $$('#roomLevel button'))b.classList.toggle('on',+b.dataset.v===Net.level),b.disabled=!Net.host||Net.started;
  const full=SEATS.every(s=>Net.view[s]&&Net.view[s].on);
  $('#roomGo').disabled=!full;
  $('#roomGo').textContent=Net.started?'เริ่มเกมใหม่':'เริ่มเกม';
  $('#roomWait').textContent=Net.started?'เกมกำลังเล่นอยู่':full?(Net.host?'ครบ 3 ที่แล้ว กดเริ่มเกมได้เลย':'ครบแล้ว รอเจ้าของห้องเริ่มเกม'):`ว่างอีก ${SEATS.filter(s=>!Net.view[s]).length} ที่: ส่งรหัสห้องให้เพื่อน${Net.host?' หรือกดใส่บอท':''}`;
}
$('#roomCreate').addEventListener('click',()=>Net.create(roomName()));
$('#roomJoin').addEventListener('click',()=>Net.join($('#roomCode').value,roomName()));
$('#roomCode').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('#roomJoin').click()}});
$('#roomCode').addEventListener('input',e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'')});
$('#seats').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.seat)Net.seat(b.dataset.seat);
  else if(b.dataset.bot)Net.setBot(b.dataset.bot,true);
  else if(b.dataset.unbot)Net.setBot(b.dataset.unbot,false);
});
$('#roomLevel').innerHTML=LEVELS.map((l,i)=>`<button type="button" data-v="${i+1}">${l.name}</button>`).join('');
$('#roomLevel').addEventListener('click',e=>{const b=e.target.closest('button[data-v]');if(b)Net.setLevel(+b.dataset.v)});
$('#roomTeam').addEventListener('click',e=>{const b=e.target.closest('button[data-v]');if(b)Net.setTeam(b.dataset.v)});
$('#roomGo').addEventListener('click',()=>Net.start());
$('#roomLeave').addEventListener('click',async()=>{
  const ok=!Net.started||await ask('ออกจากห้อง?',Net.host?'เกมของทุกคนในห้องจะจบ':'ออกแล้วกลับมาได้ด้วยรหัสและชื่อเดิม','ออกจากห้อง');
  if(ok)Net.leave();
});
$('#roomClose').addEventListener('click',()=>closeDialog('#dlgRoom'));
$('#roomCopy').addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText(Net.code);toast('คัดลอกรหัสห้องแล้ว')}catch(e){toast('รหัสห้อง '+Net.code)}
});

/* ---------- Views: lobby, My Kingdom, game ---------- */
const COIN='<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.2"/></svg>';
function showView(v){
  if(Tut.on&&v!=='game')Tut.drop(true);
  const prev=document.body.dataset.view;
  if(v!=='game')document.documentElement.classList.remove('flowdark');
  if(prev==='game'&&v!=='game'&&G.st)leaveGame();
  document.body.dataset.view=v;
  $('#vLobby').hidden=v!=='lobby';$('#vKingdom').hidden=v!=='kingdom';$('#vGame').hidden=v!=='game';$('#vTut').hidden=v!=='tut';
  if(v==='lobby')renderLobby();
  if(v==='kingdom')renderKingdom();
  if(v==='tut')renderTut();
  if(v==='game'&&prev!=='game'&&G.st)enterGame();
  toPage(v);
  window.scrollTo(0,0);
}
/* the browser's back button: the lobby is the first page, any other view is one page after it, so back leads to the lobby instead of out of the site.
   leaving is on while our own step back to the lobby is under way */
let leaving=false;
const viewURL=v=>v==='lobby'?location.pathname+location.search:'#'+(v!=='game'?v:Tut.on?'tut':'play'),deep=()=>!!(history.state&&history.state.deep);
function toPage(v){
  if(leaving)return;
  if(v!=='lobby')history[deep()?'replaceState':'pushState']({deep:1},'',viewURL(v));
  else if(deep()){leaving=true;history.back()}
  else history.replaceState(null,'',viewURL(v));
}
/* a window open on the lobby is a page of its own too, so back closes it; closed by its own button, the page is taken back */
const topDialog=()=>[...$$('dialog[open]')].pop();
function dialogPage(){
  if(leaving||document.body.dataset.view!=='lobby')return;
  const on=!!(history.state&&history.state.dlg),d=topDialog();
  if(d&&!deep())history.pushState({deep:1,dlg:1},'',viewURL('lobby'));
  else if(!d&&on){leaving=true;history.back()}
}
new MutationObserver(()=>{if(topDialog())dialogPage();else setTimeout(dialogPage,40)}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']}); /* a moment later: closing may lead to a new view or window */
addEventListener('popstate',()=>{
  const v=document.body.dataset.view;
  if(leaving){leaving=false;if(!deep())toPage(v);dialogPage();return} /* v is a new view if the person was quick */
  if(deep()){const h=location.hash.slice(1),to={play:'game',kingdom:'kingdom',tut:'tut'}[h];if(to&&(to!=='game'||G.st))showView(to);else dialogPage();return} /* the forward button */
  const d=topDialog();
  if(v==='lobby'){if(d){d.close();dialogPage()}return}
  if(d){d.close();toPage(v);return} /* back closes an open window first */
  if(Tut.on)Tut.exit();else showView('lobby');
});
/* leaving a game parks it: the clock stops and the bot waits */
function leaveGame(){tickClock();saveGame();G.away=true;if(G.thinking)cancelBot();Voice.stop();Show.reset();setSel(-1)}
function enterGame(){
  G.away=false;G.lastTick=performance.now();render();maybeBot();
  if(G.endPending){G.endPending=false;setTimeout(showEnd,200)}
}
/* ---------- Redeem codes: each works once on a device, but one with reuse any number of times. A name that starts with # is a code's hash:
   a code for testing, not written out here because this file can be read by anyone ---------- */
function codeHash(t){
  let a=0xDEADBEEF,b=0x41C6CE57;for(const ch of t){const c=ch.codePointAt(0);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}
  a=Math.imul(a^a>>>16,2246822507);a^=Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507);b^=Math.imul(a^a>>>13,3266489909);
  return'#'+(4294967296*(2097151&b)+(a>>>0)).toString(16);
}
const CODES={XD:{gold:100},'#165cf4e4df1115':{gold:1000,reuse:true},'RULER OF THE VOID KINGDOM':{king:'f'}};
function redeem(raw){
  const c=String(raw||'').trim().replace(/\s+/g,' ').toUpperCase(),r=c[0]==='#'?null:CODES[c]||CODES[codeHash(c)];
  if(!c)return{ok:false,msg:'กรอกโค้ดก่อน'};
  if(!r)return{ok:false,msg:'ไม่พบโค้ดนี้'};
  K.used=K.used||[];
  if(!r.reuse&&K.used.includes(c))return{ok:false,msg:'ใช้โค้ดนี้ไปแล้ว'};
  if(r.king){
    if(K.kings.includes(r.king))return{ok:false,msg:`มี ${KINGS[r.king].name} แล้ว`};
    K.used.push(c);
    K.kings.push(r.king);saveK();Sfx.promote(0);
    return{ok:true,msg:`ปลดล็อค ${KINGS[r.king].name} แล้ว! เลือกได้ในแท็บกองทัพ`};
  }
  if(!r.reuse)K.used.push(c);
  K.gold+=r.gold;saveK();renderGold();Sfx.promote(0);
  return{ok:true,msg:`ได้ +${r.gold.toLocaleString('th-TH')} เหรียญทอง`};
}
function openCode(){const d=$('#dlgCode'),m=$('#codeMsg');$('#codeIn').value='';m.textContent='';m.className='code-msg';d.returnValue='';d.showModal();$('#codeIn').focus()}
for(const b of $$('[data-redeem]'))b.addEventListener('click',openCode);
$('#codeIn').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('#codeGo').click()}});
$('#codeForm').addEventListener('submit',e=>{
  if(e.submitter&&e.submitter.value==='cancel')return;
  e.preventDefault();const r=redeem($('#codeIn').value),m=$('#codeMsg');
  m.textContent=r.msg;m.className='code-msg '+(r.ok?'ok':'bad');
  if(r.ok){$('#codeIn').value='';if(document.body.dataset.view==='kingdom')renderKingdom()}
  $('#codeIn').focus();
});
function renderGold(){for(const el of $$('[data-gold]')){el.innerHTML=`${COIN}<b>${K.gold.toLocaleString('th-TH')}</b>`;el.title='เหรียญทอง';el.setAttribute('aria-label',`เหรียญทอง ${K.gold}`)}}

/* ---------- Lobby ---------- */
/* patch notes, newest first; v is the update number counted from the first release */
const PATCHES=[
  {v:47,date:'25 ธ.ค. 2026',title:'หน้าจอใหม่ เล่นแนวนอนได้',notes:[
    'ถือมือถือแนวนอนเล่นได้แล้ว: กระดานเต็มความสูงจอ ปุ่ม สกิล และเวลาอยู่ด้านขวา',
    'หน้าเกมใหม่สั้นลง: โหมดเป็นการ์ดมีรูป ส่วนฝ่าย ทัพบอท และเวลาย้ายไปอยู่ใน "ตั้งค่าเพิ่ม"',
    'ร้านจ้างทหารเป็นรายการแถวเดียว แยกทหาร ราชา และที่ซื้อได้ตอนนี้ แท็บกองทัพโชว์เฉพาะตัวที่มี',
    'หน้ากติกาบอก 3 ข้อสำคัญก่อน ที่เหลือกดอ่านต่อได้ บนมือถือมีตัวนับเป้าหมายของโหมดในแถบบอกตา',
    'จุดบอกช่องเดิน ตัวหนังสือ และหมากดำในธีมมืดเห็นชัดขึ้น ปุ่มใหญ่ขึ้น กดง่ายขึ้น',
    'เล่นด้วยคีย์บอร์ดได้: ลูกศรเลื่อนช่อง Enter เลือกหรือเดิน Esc ยกเลิก',
    'จบเกมแล้วเลือกโหมดอื่นหรือกลับหน้าแรกได้เลย และเปลี่ยนชื่อทัพบอท "สุ่มแฟร์" เป็น "สุ่มสูสี" "สุ่มปกติ" เป็น "สุ่มอิสระ"']},
  {v:46,date:'24 ธ.ค. 2026',title:'โหมดใหม่: ซอมบี้',go:'horde',notes:[
    'ซอมบี้: พาทัพของคุณเอาคิงให้รอด 15, 25 หรือ 40 ตา ซอมบี้โผล่จากทุกทิศและเดินพร้อมกันทั้งฝูง ทุก 6 ตามีคลื่นใหญ่ มี 3 ระดับ ระดับยาก หมากที่โดนกินติดเชื้อลุกมาเป็นซอมบี้',
    'ชิงบัลลังก์ เกาะจม และสามราชา ใช้ทัพของฉันได้แล้ว',
    'ทัพบอทมีตัวเลือกใหม่ ชุดปกติ: บอทใช้หมากมาตรฐาน ส่วนเราใช้ทัพที่จัดเอง',
    'Awakening ของ Void Monarch: เควสเฟส I สั้นลง (เลือก Void 6 ครั้ง) มีฉากสั้นตอนจบเฟส I และ II ดูซ้ำได้ และจบเฟส III ได้มงกุฎใหม่กับฉายาของราชา']},
  {v:45,date:'24 ธ.ค. 2026',title:'คำเตือน Void แม่นขึ้น',notes:[
    'แก้คลื่นม่วงขึ้นเตือนทุกช่องตอนเจอ Equinox: เดิมนับการถูกสลับที่เป็นการถูกกิน ตอนนี้เตือนเฉพาะช่องที่ตายหรือเสียร่าง Void จริง (Flow Mode ด้วย)']},
  {v:44,date:'24 ธ.ค. 2026',title:'Awakening แรงขึ้น',notes:[
    'เรียก Void Army ไม่เสียตาแล้ว: เรียกแล้วเดินต่อได้ทันที กองทัพยังอยู่ครบ 3 ตาเดินของเรา (กินคิงในตาที่เรียกไม่ได้ ถือเป็นการรุก)',
    'หมากที่เพิ่งตื่นเป็น Awakened กินไม่ได้ 1 ตา (มีโล่สีม่วงบอก) แต่ยังโดนระเบิด The Zero และสกิลที่ไม่ใช่การกินได้เหมือนเดิม']},
  {v:43,date:'24 ธ.ค. 2026',title:'Awakening บอกชัดขึ้น',notes:[
    'จบเกมแล้วบอกความคืบหน้าเควส Awakening ทุกครั้ง เช่น เลือกหมากเป็น Void 7/10 (+2)',
    'ป้ายข้าง Void Monarch บอกว่าศัตรูต้องตายอีกกี่ตัวจึงเรียก Void Army ได้ พอพร้อมจะมีข้อความบอกและป้ายเปลี่ยนเป็นคำว่า พร้อม',
    'แก้ปุ่มในการ์ดหมากล้นออกนอกกรอบบนคอม ป้าย Awakened ที่ขอบกระดานถูกตัด และข้อความบนมือถือทับปุ่มเกมใหม่']},
  {v:42,date:'24 ธ.ค. 2026',title:'Awakening: Void Monarch',notes:[
    'ระบบใหม่ Awakening (Mastery) เริ่มที่ Void Monarch: เปิดหน้าราชาใน My Kingdom แล้วกดการ์ด Awakening ดูเควสได้ มี 3 เฟส ทำได้ตอนใช้ Void Monarch เจอบอทระดับ 2 ขึ้นไป',
    'เฟส I The Forgotten: หมาก Void ที่เป็นเบี้ย ม้า บิชอป และเรือ ถึงแถว 6 แล้วตื่นเป็น Awakened ในร่างของตัวเองแทน Void Knight ท่าเดินเดิมอยู่ครบ ได้พลังเพิ่ม และตายครั้งแรกกลับเป็นร่างเดิม',
    'เฟส II Sharpened Hatred: ทหารจ้าง 19 แบบตื่นได้ด้วย แต่ละตัวได้พลังไม่เหมือนกัน และมี Void พร้อมกันได้ 3 ตัว',
    'เฟส III Kneel: ปลดล็อก Void Army หมากเราตื่นทุกตัว 3 ตา ใช้ได้เกมละครั้ง ตอนราชาอยู่เฟส 2 และศัตรูตายครบเป้า (6 จาก 16 ตัว) ป้ายข้างราชาบอกว่าขาดอีกกี่ตัว',
    'ปิด Mastery ได้ที่หน้าเควส เกมออนไลน์ใช้ทัพมาตรฐาน จึงยังไม่มี Mastery และยังไม่นับเควส']},
  {v:41,date:'24 ธ.ค. 2026',title:'Void Monarch ได้โอกาสที่สอง',notes:[
    'Void Monarch: Void ตายหมดในเฟส 1 ครั้งแรก ยังไม่หมดพลัง เลือก Void ใหม่ได้ 1 ตัวภายใน 3 ตา (เกมละครั้ง)',
    'ถ้าไม่เลือกใน 3 ตา ได้ตัวที่ใกล้ราชาที่สุด ถ้าตายหมดอีกครั้ง หมดพลังเหมือนเดิม']},
  {v:40,date:'24 ธ.ค. 2026',title:'Equinox ล้างพลังกันเองไม่ได้',notes:[
    'Null Equilibrium ใช้กับ Equinox ของอีกฝั่งไม่ได้แล้ว ใช้กับหมากตัวอื่นได้เหมือนเดิม']},
  {v:39,date:'24 ธ.ค. 2026',title:'ปรับหมาก 7 ตัว เงินรางวัลใหม่ และแตะดูสกิลศัตรูได้',notes:[
    'แตะหมากพิเศษหรือราชาของศัตรูเพื่ออ่านว่ามันทำอะไรได้',
    'พาลาดิน: คุ้มกันหมากที่ติดซ้ายและขวาด้วย ไม่ใช่แค่ข้างหลัง',
    'ถังดินปืน: จุดแล้ว ศัตรูที่ติดถังหนีได้แค่ 1 ช่อง',
    'หมากฮอส: กระโดดข้ามพวกเดียวกันได้ (ไม่กิน)',
    'Void Monarch: เพิ่งปลดผนึก พลังไม่หายจนกว่าเราจะได้เดินอีก 1 ตา',
    'ซัมมอนเนอร์: วางหมากลงแล้วรุกคิงทันทีไม่ได้ แต่ตอนโดนรุกเรียก 2 ตัวมาช่วยได้แล้ว',
    'จอมทัพธงศึก: ธงรุกปักบนควีนไม่ได้',
    'ราคาใหม่: นักธนู 200',
    'ทัพสุ่มแฟร์: เริ่มเกมสูสีกันจริง ไม่มีฝ่ายไหนได้เปรียบตั้งแต่ตาแรก',
    'เงินรางวัล: ชนะบอทระดับ 4 ได้ 130 ระดับ 5 ได้ 200 และชนะครั้งแรกด้วยตัวใหม่ได้เพิ่มตัวละ 50',
    'จอมบัญชา: ถ้าไม่มีหมากให้สั่งต่อ เกมจบคำสั่งให้เอง ไม่ค้างแล้ว',
    'ญาณทัศน์: ปุ่ม "เปิด Flow Mode" อยู่บนการ์ดราชา กดได้บนมือถือ',
    'ร้านถามยืนยันก่อนซื้อ โล่กับธงบนหมากใหญ่ขึ้น และอ่านการ์ดสกิลยาวๆ ได้ครบ']},
  {v:38,date:'23 ธ.ค. 2026',title:'ทัพบอทแบบแฟร์ ถังดินปืนใหม่ และเล่นบนมือถือง่ายขึ้น',notes:[
    'ทัพบอทเลือกได้ 3 แบบ: เหมือนเรา สุ่มแฟร์ (ราคาไม่เกินทัพเรา) และสุ่มปกติ',
    'ถังดินปืน: ใครเดินมากินก็ระเบิดทันทีไม่ต้องจุดก่อน ไม่โดนพวกเดียวกัน ราคาลดเหลือ 100',
    'สามราชา: ฝ่ายที่คิงตายหมดแพ้ทันที และบอทระวังคิงมากขึ้น',
    'ราคาใหม่: ราชาผู้วางกำแพง 250 จอมทัพธงศึก 400',
    'กองทัพ: ปุ่ม "เล่นด้วยทัพนี้" เริ่มเกมด้วยทัพที่จัดได้เลย',
    'Pick Lock: แตะหมากอ่านสกิลก่อน แล้วค่อยกดยืนยันแบน กระดานติดอยู่ด้านบนตอนเลื่อน',
    'Totally War บนมือถือ: แตะหมากแล้วกระดานขยายให้เล็งง่ายขึ้น',
    'ปุ่มย้อนกลับของมือถือปิดหน้าต่างก่อน และเลือกหมากตอนเลื่อนขั้นด้วยการแตะได้แล้ว',
    'จบเกมแล้วไปร้านหรือลองระดับถัดไปได้ทันที และบอกว่าอีกกี่เหรียญจะจ้างตัวต่อไปได้',
    'พลหอก: แตะศัตรูตัวใกล้ก็แทงทั้งสองตัว ธีมมืดเห็นหมากดำชัดขึ้น']},
  {v:37,date:'23 ธ.ค. 2026',title:'เล่นง่ายขึ้น เกมไม่หาย',notes:[
    'รีเฟรชหน้าแล้วเกมที่เล่นค้างไว้ยังอยู่ และปุ่มย้อนกลับพากลับล็อบบี้ ไม่ออกจากเว็บ',
    'มือถือ: ปุ่มสกิลติดขอบล่างจอ กดได้ทุกตัวไม่ต้องเลื่อน',
    'Pick Lock: เลือกทหารจ้างได้ทุกแบบ ไม่ต้องจ้างก่อน',
    'มือใหม่: มีด่านพื้นฐานหมากรุก และการ์ด "เริ่มที่นี่" ในล็อบบี้ แพ้แล้วกดลองระดับที่ง่ายลงได้',
    'ชนะเร็วก็ได้เหรียญแล้ว (วันละ 3 เกม) และบอกเหตุผลทุกครั้งที่ไม่ได้',
    'ย้อนตาแล้วบอทตอบท่าเดิม ลดเหรียญครั้งละ 5 ส่วนโค้ด XD ใช้ได้ครั้งเดียว',
    'แก้ข้อความอ่านไม่ออกในธีมมืด และจอไม่กะพริบมืดตอนบอทใช้ Flow']},
  {v:36,date:'23 ธ.ค. 2026',title:'ทหารใหม่ 3 ตัว: เครื่องเหวี่ยง สายล่อฟ้า ประตูหมุน',go:'kingdom:hire',notes:[
    'เครื่องเหวี่ยง (230): เหวี่ยงพวกเราที่ติดกันข้ามหัวไปลงไกล 2 ถึง 4 ช่อง ตกใส่ศัตรูตายทั้งคู่',
    'สายล่อฟ้า (150 ยืนแทนเบี้ย): ศัตรูที่กินมันได้ จะกินตัวอื่นไม่ได้',
    'ประตูหมุน (200): หมุนทุกตัวรอบประตู 1 หรือ 2 ช่อง ทั้งสองฝ่าย มีลูกศรให้ดูก่อนกดหมุน',
    'ทั้งสามตัวมีด่านสอน คลิปสกิล เสียง และใช้ในทัพบอทสุ่มกับ Pick Lock ได้',
    'Equinox: สลับสัญลักษณ์และตำแหน่งปุ่มของ Null Equilibrium กับ Great Reversal']},
  {v:35,date:'23 ธ.ค. 2026',title:'ทหารใหม่: Equinox',go:'kingdom:hire',notes:[
    'Equinox (500 มีได้ 1 ตัว): เดินและกินได้ 2 ช่องทั้ง 8 ทิศ คุมกระดานด้วยพลังสองขั้ว',
    '陽 Polarity Exchange สลับที่หมากฝ่ายเดียวกัน 2 ตัว ใช้ได้ 2 ครั้ง',
    '陰 Null Equilibrium ปิดสกิลศัตรู 1 ตัวตลอดเกม ใช้ได้ 2 ครั้ง',
    '衡 Great Reversal สลับตำแหน่งศัตรูทั้งกระดาน ใช้ได้ครั้งเดียว',
    '無 : ??? ใช้ครบ 3 สกิลแล้วจะรู้เอง']},
  {v:34,date:'22 ธ.ค. 2026',title:'โหมดใหม่: สามราชา',go:'trio',notes:[
    'กระดาน 10x14 ขาว 18 ตัว มีราชาพิเศษ 3 ตัว สุ่มหรือเลือกเองก่อนเริ่ม ใช้ได้ทุกตัวแม้ยังไม่ได้ซื้อ',
    'ดำ 37 ตัว ทัพสองเท่า: ควีน 2 เรือ 4 ม้า 4 บิชอป 4 คิง 2 เบี้ย 21',
    'ขาวเดินตาละ 2 ครั้งด้วยหมากคนละตัว ดำเดินตาละ 1 ครั้ง ไม่มีรุก คิงโดนกินได้',
    'ใครหมากหมดกระดานก่อนแพ้ ครบ '+C.VARIANTS.trio.trio.N+' ตาจะถามว่าจะจบแล้วนับ % ทัพที่เหลือไหม']},
  {v:33,date:'22 ธ.ค. 2026',title:'ราชาหมากหนีบ และราชาผู้คุมเชลย',go:'kingdom:hire',notes:[
    'ราชาหมากหนีบ (500): เดินไปขนาบศัตรูกับพวกเราอีกตัวในแนวตรง ตัวที่อยู่ตรงกลางตายทันที ยกเว้นคิงกับควีน',
    'ราชาผู้คุมเชลย (500): ศัตรูแต้มไม่เกิน 3 ที่เรากินจะเข้าคุก ปล่อยออกมาเป็นหมากของเราได้ 3 ครั้งต่อเกม',
    'ทั้งสองตัวมีด่านสอน คลิปสกิล เสียง และใช้ในทัพของฉันกับทัพบอทสุ่มได้']},
  {v:32,date:'22 ธ.ค. 2026',title:'โซ่วิญญาณ หมากฮอส และปืนใหญ่ยิงไกลขึ้น',go:'kingdom:hire',notes:[
    'โซ่วิญญาณ (170): ผูกศัตรูไว้ 1 ตัว ถ้าโซ่ตาย ตัวที่ผูกไว้ตายตาม เดินหนีห่างเกิน 4 ช่องโซ่ขาด',
    'หมากฮอส (140): ทหารแถวหน้า เดินทแยง กระโดดกินต่อกันได้ 3 ตัวในตาเดียว ถึงแถวสุดท้ายกลายเป็นฮอส',
    'ปืนใหญ่ยิงได้ไกล 7 ช่อง (เดิม 5)',
    'ทั้งสองตัวมีด่านสอน คลิปสกิล เสียง และใช้ใน Pick Lock กับทัพบอทสุ่มได้']},
  {v:31,date:'22 ธ.ค. 2026',title:'ปืนใหญ่ กงล้อไฟ และราชาไพ่สลับ',go:'kingdom:hire',notes:[
    'ปืนใหญ่ (200): ยิงข้ามหัวหมากเรา 1 ตัว กินศัตรูในแนวตรงที่ห่างไม่เกิน 5 ช่อง แล้วไปยืนช่องนั้น',
    'กงล้อไฟ (220): กลิ้งตรง 1 ถึง 3 ช่อง ทิ้งทางไฟไว้ 1 ตา หมากศัตรูเข้าหรือวิ่งผ่านไม่ได้',
    'ราชาไพ่สลับ (400): สลับที่กับหมากของเราตัวไหนก็ได้ 2 ครั้งต่อเกม ใช้หนีการรุกได้',
    'ทั้งสามตัวมีด่านสอน คลิปสกิล เสียง และใช้ใน Pick Lock กับทัพบอทสุ่มได้ (ราชาใช้ในทัพของฉันและทัพบอทสุ่ม)']},
  {v:30,date:'22 ธ.ค. 2026',title:'โหมดใหม่: เกาะจม',go:'isle',notes:[
    'กระดาน 8x8 หมากมาตรฐาน น้ำขึ้นทุก '+C.TIDE+' ครั้งเดิน ขอบกระดานจมทีละชั้นจนเหลือ 4x4',
    'ช่องที่จะจมรอบหน้ามีรอยร้าวให้เห็น หมากที่หนีไม่ทันจมหายไป',
    'คิงที่หนีน้ำไม่ทันแพ้ทันที ครบ '+C.TIDE_END+' ครั้งเดิน นับแต้มหมากที่เหลือ',
    'เล่นได้กับบอท 2 คนเครื่องเดียว และบอท vs บอท']},
  {v:29,date:'22 ธ.ค. 2026',title:'โหมดใหม่: ศึกชิงบัลลังก์',go:'siege',notes:[
    'กระดาน 8x10 ฝ่ายบุก (ขาว) ยกทัพใหญ่ตีปราสาท ฝ่ายป้องกัน (ดำ) มีทัพเล็กกับกำแพง 8 ก้อน',
    'ฝ่ายบุกชนะเมื่อหมากขึ้นบัลลังก์แล้วรอดการตอบโต้ 1 ตา หรือรุกจน ฝ่ายป้องกันชนะเมื่อต้านครบ '+C.VARIANTS.siege.siege.N+' ตา',
    'กำแพงต้องตี 2 ครั้ง ครั้งแรกร้าว ครั้งที่สองพัง ม้ากระโดดข้ามได้',
    'เล่นได้กับบอท 2 คนเครื่องเดียว และบอท vs บอท ได้เหรียญเท่าโหมดปกติ เลือกได้ในหน้าเกมใหม่']},
  {v:28,date:'22 ธ.ค. 2026',title:'ทั่งฟ้า ดาวเสาร์ และราชาผู้ตรากฎ',go:'kingdom:hire',notes:[
    'ทั่งฟ้า (210): ลอยขึ้นฟ้าแล้วตกลงมาทับช่องที่เล็งไว้ ศัตรูมีเวลาหนี 1 ตา ใครยืนอยู่ตรงนั้นตาย',
    'ดาวเสาร์ (190): เดินออกขอบซ้ายแล้วโผล่ขอบขวาได้ กินและรุกคิงข้ามขอบได้',
    'ราชาผู้ตรากฎ (400): ห้ามหมาก 1 ชนิดเดินทั้งสองฝ่าย ฝ่ายละ 2 ตา (ควีน 1 ตา) แล้วรอ 5 ตา ใช้แก้การรุกได้',
    'ทั้งสามตัวมีด่านสอน คลิปสกิล เสียง และใช้ใน Pick Lock กับทัพบอทสุ่มได้ (ราชาใช้ในทัพของฉันและทัพบอทสุ่ม)',
    'แก้บั๊ก: บอทคิดผิดได้เมื่อหมากคืนชีพกิน Void Monarch เฟส 2 ในตาสุดท้ายก่อนล้ม']},
  {v:27,date:'22 ธ.ค. 2026',title:'ทหารใหม่: ถังดินปืน แม่เหล็ก ตัวเลียนแบบ',go:'kingdom:hire',notes:[
    'ถังดินปืน (180): จุดชนวนแล้วระเบิด 3x3 หลังศัตรูเดิน 1 ตา โดนทั้งสองฝ่ายยกเว้นคิง ใครกินถังที่จุดแล้วตายไปด้วย',
    'แม่เหล็ก (200): ดูดหรือผลักหมากในแนวเดียวกันได้ 1 ถึง 2 ช่อง ทั้งศัตรูและพวกเรา',
    'ตัวเลียนแบบ (240): เดินและกินแบบหมากที่ศัตรูเพิ่งใช้ รูปร่างเปลี่ยนตาม แต่ตัววิ่งไกลไปได้แค่ 30% ของกระดาน',
    'ทั้งสามตัวมีด่านสอน คลิปสกิล เสียง และใช้ใน Pick Lock กับทัพบอทสุ่มได้',
    'แก้บั๊ก: คิงเดินไปช่องที่เจ้าชายคุมอยู่ได้ เมื่อมีกำแพงหรือหมากที่ถูกตรึงอยู่แถวหน้า']},
  {v:26,date:'22 ธ.ค. 2026',title:'ทหารใหม่: นักวางกับดัก และสไลม์',go:'kingdom:hire',notes:[
    'นักวางกับดัก (160): วางกับดักที่ศัตรูมองไม่เห็น รู้แค่ว่าวางแล้วกี่อัน เหยียบหรือวิ่งผ่านแล้วติด 2 ตา ตัวที่เคยติดแล้วโดนซ้ำตายทันที',
    'สไลม์ (140): ถูกกินแล้วแตกเป็นสไลม์จิ๋ว 2 ตัว เดินมาทับกันเพื่อรวมร่างเป็นตัวใหญ่ได้',
    'ทั้งสองตัวมีด่านสอน คลิปสกิล เสียง และใช้ใน Pick Lock กับทัพบอทสุ่มได้',
    'โมเดลใหม่: ทหารจ้างทุกแบบ จอมบัญชา และจอมทัพธงศึก เปลี่ยนเป็นหมากกลึงเข้าชุดกับหมากปกติ',
    'สกิน OG แจกฟรี: โมเดลรุ่นแรกทั้งหมดยังเลือกใช้ได้ในแท็บสกิน']},
  {v:25,date:'22 ธ.ค. 2026',title:'Luminosity: Prism ขังศัตรูได้',go:'kingdom:hire',notes:[
    'Prism: ศัตรูที่อยู่ในคริสตัลถูกขัง 1 ตา ขยับ กิน ใช้สกิล และรุกคิงไม่ได้ (คิงไม่โดนขัง) ศัตรูข้างนอกเข้าหรือผ่านไม่ได้เหมือนเดิม',
    'Prism: เสียงและอนิเมชันใหม่ ผลึกยักษ์พุ่งลงมาปักทีละก้อน',
    'Blinding Witness: เปลี่ยนจากดาบตกจากฟ้าเป็นระเบิดแสงแล้วฟันหมุนรอบตัว พร้อมเสียงใหม่',
    'หมาก Luminosity: ผลึกลอยขึ้นลงและขยับปีกตลอดเวลา',
    'สกิลทั้ง 5 ของ Luminosity เล่นช้าลง 2 เท่า เห็นวงเวท ดาบ และลำแสงชัดขึ้น']},
  {v:24,date:'22 ธ.ค. 2026',title:'เสียงใหม่และอนิเมชันเปลี่ยนเฟส',notes:[
    'Luminosity: เสียงใหม่ครบ 5 สกิล ตรงจังหวะกับแสงและดาบ',
    'Void Monarch: เสียงใหม่ตอนเสก Void ตอนเรียก Void Knight ตอน Void Knight เสียเกราะ และตอนตัวที่กินราชาถูกตรึง',
    'Void Monarch ปลดผนึกเข้าเฟส 2: โซ่ที่ตรึงราชาตึงแล้วระเบิดขาด พร้อมเสียง',
    'Void Monarch หมดพลังเข้าเฟส 3: สีของราชาค่อยๆ จางหาย พร้อมเสียง',
    'กำเนิด Void Knight มีเสียงของตัวเองแล้ว']},
  {v:23,date:'22 ธ.ค. 2026',title:'เอาคัตซีนออก',notes:[
    'เอาคัตซีนของ Void Monarch และ Luminosity ออก เกมเล่นต่อเนื่องเหมือนเดิม']},
  {v:22,date:'22 ธ.ค. 2026',title:'นาฬิกาแม่นขึ้น',notes:[
    'แก้: นาฬิกาไม่หักเวลาช่วงที่หมากกำลังขยับแล้ว']},
  {v:21,date:'22 ธ.ค. 2026',title:'Luminosity โฉมใหม่',go:'kingdom:hire',notes:[
    'โมเดลใหม่: ปีกผลึกเรืองแสง 6 ใบ ยอดแหลม แกนแสง และวงแสงที่พื้น ลอยอยู่โดยไม่มีตัวและไม่มีอาวุธ',
    'ทุกสกิลเปิดวงเวทตราของ Luminosity ใต้ราชา และตราอยู่ในหน้าตัวละครด้วย',
    'Blinding Witness และ Annihilate: ดาบแสงแทงลงมาจากฟ้าใส่เป้าหมาย',
    'กติกาและความแรงเหมือนเดิม']},
  {v:20,date:'22 ธ.ค. 2026',title:'ราชาใหม่: Luminosity ราชันแห่งแสง',go:'kingdom:hire',notes:[
    'Luminosity (600 เหรียญ): คิงสายบุก มี 5 สกิล ใช้ได้ตาละ 1 สกิลแทนการเดิน เข้าป้อมไม่ได้ สกิลกำจัดคิงไม่ได้',
    'ข้อเสีย: ไม่มีเรือฝั่งซ้าย (เป็นเบี้ย หรือวางทหารจ้างแทน) เพราะ Brilliance แรงมาก',
    'Blinding Witness (1 ครั้งต่อเกม): กำจัดศัตรูรอบตัวได้ 2 ตัวพร้อมกัน',
    'Brilliance (1 ครั้งต่อเกม): ลำแสงตรงหรือทแยงไกล 4 ช่อง กำจัดตัวแรกที่ขวาง ตราบใดที่ยังไม่ใช้ แนวลำแสงรุกคิงได้',
    'Annihilate (รอ 2 ตา): กำจัดศัตรูที่ติดกันโดยไม่ขยับ Lightspeed (รอ 3 ตา): พุ่ง 2 ช่องไปช่องว่างที่ไม่โดนเล็ง',
    'Prism (รอ 4 ตา): คริสตัล 3x3 ในระยะ 3 ช่อง ศัตรูเข้าหรือผ่านไม่ได้ 1 ตา ม้ากระโดดข้ามได้ ตัวที่อยู่ข้างในเดินออกได้',
    'มีหน้าตัวละคร คลิปสกิล และด่านฝึกสอนของตัวเอง',
    'แก้: เกมค้างเมื่อบาบาเลี่ยนคืนชีพกินหมากในตาสุดท้ายก่อนล้ม']},
  {v:19,date:'22 ธ.ค. 2026',title:'ฝึกสอน: ด่านละ 1 ตัวละคร',go:'tut',notes:[
    'ปุ่ม "ฝึกสอน" ในหน้าแรก: ทหารจ้างและคิงทุกตัวมีด่านของตัวเอง ลองสกิลจริงบนกระดานตามช่องที่กะพริบ แล้วปิดท้ายด้วยโจทย์ 1 ข้อ',
    'เล่นได้แม้ยังไม่ได้ซื้อตัวนั้น เข้าจากปุ่ม "ลองเล่น" ในหน้าตัวละครก็ได้',
    'ผ่านด่านครั้งแรกได้ด่านละ 50 เหรียญทอง เกมที่ค้างไว้ไม่หาย']},
  {v:18,date:'22 ธ.ค. 2026',title:'หน้าตัวละครใหม่พร้อมคลิปสกิล และแก้พลหอก',go:'kingdom:hire',notes:[
    'หน้าตัวละครใหม่: กด "ดูสกิล" ในแท็บจ้างทหาร ดูค่า ท่าเดิน ข้อดี ข้อเสีย และคลิปตัวอย่างของทุกสกิล (แตะคลิปเพื่อหยุด)',
    'แก้: คิงศัตรูที่ยืนติดพลหอกถือว่าถูกรุกทั้ง 8 ทิศ เดินมาชิดพลหอกไม่ได้แล้ว (เดิมยืนทแยงข้างหน้าหรือข้างหลังตรงได้โดยไม่ถูกรุก)',
    'แก้: Void Monarch เรียก Void Knight ได้เฉพาะเฟส 2 (เดิมบอทเรียกได้ตั้งแต่เฟส 1 และเกมไม่จบเมื่อควรรุกฆาต)',
    'เจ้าชายมีโมเดลใหม่: ทรงหมากเรียว สวมมงกุฎทองยอดสูง ใช้บนกระดานด้วยแล้ว (แทนคิงติดป้าย P)']},
  {v:17,date:'20 ธ.ค. 2026',title:'ราชาใหม่ 4 แบบ: ผู้วางกำแพง จอมทัพธงศึก จอมบัญชา ญาณทัศน์',go:'kingdom:hire',notes:[
    'ราชาผู้วางกำแพง (350 เหรียญ): ใช้ 1 ตาวางกำแพงบนช่องว่างในระยะ 3 ช่อง ไม่มีใครยืนหรือผ่านได้ บังการรุกได้ อยู่ 3 ตาของเจ้าของแล้วพัง มีได้พร้อมกัน 2 อัน',
    'ข้อเสีย: เดินได้แค่แบบ + ทีละช่อง (กินได้ทั้ง 8 ช่องรอบตัว) เข้าป้อมได้',
    'ม้า ซัมมอนเนอร์ และการกระโดดของแอสซาซินข้ามกำแพงได้ แอสซาซินที่ล่องหนอยู่ใต้กำแพงที่ถูกวางทับจะตาย',
    'โมเดลใหม่: ราชามงกุฎป้อมปราการหิน',
    'จอมทัพธงศึก (300 เหรียญ): ปักธงรับหรือธงรุกบนหมากฝั่งเรา ธงรับกันการถูกกินครั้งแรก ตัวที่กินเด้งกลับ ธงรุกกินแล้วเดินต่อได้อีก 1 ครั้ง ปักได้ทุก 4 ตา',
    'ข้อเสีย: ไม่มีเรือฝั่งซ้าย (เป็นเบี้ย หรือวางทหารจ้างแทน) และเข้าป้อมไม่ได้',
    'โมเดลใหม่: ราชาหมวกขนนกถือเสาธงแดงและน้ำเงิน',
    'จอมบัญชา (350 เหรียญ): ใช้ตานั้นสั่งหมาก 2 ตัวเดิน ตัวแรกกินได้ ตัวที่สองห้ามกินและห้ามรุก สั่งได้ทุก 3 ตา',
    'ข้อเสีย: ราชากินหมากไม่ได้เลย ศัตรูเดินมายืนติดได้',
    'โมเดลใหม่: ราชาสวมผ้าคลุมยาวถือคทาบัญชาการ',
    'แก้: เบี้ยฝ่ายเดียวกันกินแบบ en passant ไม่ได้ในตาที่เดินหลายครั้ง',
    'ญาณทัศน์ (450 เหรียญ): Flow Mode เวลารวม 1:30 ต่อเกม ครั้งละไม่เกิน 30 วินาที ลองเดินบนกระดานจำลองและดูท่าตอบที่ดีที่สุดของอีกฝ่าย ไฮไลต์ช่องอันตรายสีแดงและช่องโอกาสสีทอง นาฬิกาหลักเดินช้าลงครึ่งหนึ่ง',
    'ข้อเสีย: เข้าป้อมไม่ได้ หยุดแล้วต้องรอ 1 ตา หักขั้นต่ำ 3 วินาทีต่อครั้ง หมดเวลา Flow แล้วไม่มีสกิลเหลือ',
    'บอทที่ได้ญาณทัศน์มีเวลา Flow 1:30 เหมือนกัน เปิดแล้วเก่งขึ้น 1 ระดับนาน 30 วินาทีของเวลาคิดของมัน แล้วรอ 1 ตา (ระดับเซียนไม่มีผล)',
    'โมเดลใหม่: คิงเรขาคณิตเหลี่ยมคมในกรอบโปร่งแสง มีวงแหวนเวลาลอยเหนือหัว หมุนและเรืองแสงตอนเปิด Flow']},
  {v:16,date:'19 ธ.ค. 2026',title:'Void Monarch 3 เฟส และ Void Knight',go:'kingdom:hire',notes:[
    'Void Monarch แบ่งเป็น 3 เฟส: ถูกผนึก พลังกลับมา และหมดพลัง มงกุฎเปลี่ยนตามเฟส',
    'เลือกลูกน้องเป็น Void ได้สูงสุด 2 ตัว หมาก Void เห็นช่องที่ไปแล้วจะถูกกินเป็นคลื่นสีม่วง',
    'หมาก Void เข้า 3 แถวหลังของศัตรูกลายเป็น Void Knight มี 2 ชีวิต ฆ่าได้ 2 ตัวโมนาร์คจะปลดผนึก',
    'เฟส 2 โมนาร์คเดินแบบควีนไกล 5 ช่อง ใครกินมันถูกตรึง 2 ตา และเรียก Void Knight มาข้างตัวได้ (คูลดาวน์ 3 ตา)',
    'ราชาลับซ่อนจากช่องเลือกราชาจนกว่าจะปลดล็อค ไอคอนราชาแต่ละแบบไม่ซ้ำกัน',
    'หมาก Void ที่ถูกขู่ (อาจถูกกิน) มีขอบสีม่วงกะพริบ',
    'Void Monarch เฟส 1 และ 3 เดินแบบ + หรือ x สลับท่าได้ฟรีตอนเดิน แต่ห้ามสลับสองตาติดกัน',
    'ฝั่ง Void Monarch ไม่มีควีน: ช่องควีนเป็นเบี้ย หรือวางทหารจ้างแทนได้ในทัพของฉัน และเลื่อนขั้นเป็นควีนไม่ได้',
    'หมากที่เลื่อนขั้นฝั่ง Void Monarch ติด Void เอง (สูงสุด 2 ตัว) แต่เป็น Void Knight ไม่ได้',
    'เจ้าชายกระโดดแบบม้าได้เฉพาะตอนที่ยังมีหมากฝั่งเราอยู่แถวหน้า ไม่มีทัพคุ้มกันข้างหน้าก็เดินได้แค่แบบคิง',
    'บอทโหมดทัพสุ่มสุ่มราชาด้วย',
    'บอทใช้ Void Monarch เฟส 2 แบบควีน และระวังไม่เสีย Void Knight ตัวสุดท้ายถ้าไม่คุ้ม',
    'ธีมมืด: กดปุ่มพระจันทร์มุมบนของล็อบบี้ ค่าเริ่มต้นตามเครื่อง',
    'แก้: บาบาเลี่ยนที่กลายเป็น Void Knight ระหว่างคลั่งจะหยุดคลั่งทันที',
    'Patch Notes มาแทนประกาศแบบเดิม']},
  {v:15,date:'19 ธ.ค. 2026',title:'อัปเกรดคิง: เจ้าชาย และ Void Monarch',go:'kingdom:hire',notes:[
    'ซื้อคิงแบบใหม่ใน My Kingdom แล้วเลือกในจัดทัพ',
    'เจ้าชายกระโดดแบบม้าได้ แต่ต้องอยู่หลังแนวหน้า',
    'Void Monarch มี 2 ชีวิต และมีราชาลับที่ปลดล็อคได้ด้วยโค้ด']},
  {v:14,date:'19 ธ.ค. 2026',title:'บาบาเลี่ยนคลั่งเลือด',go:'kingdom:hire',notes:[
    'เดินและกินแบบคิงได้แล้ว',
    'กินตัวที่ไม่มีพวกคุ้มกันได้เดินต่อ และพุ่งไกลขึ้นทุกครั้ง',
    'จบคอมโบแล้วหมดแรง 1 ตา']},
  {v:13,date:'19 ธ.ค. 2026',title:'บอทระวังแอสซาซิน',notes:[
    'บอทระวังตัวมากขึ้นเมื่อแอสซาซินของเราล่องหนอยู่']},
  {v:12,date:'19 ธ.ค. 2026',title:'ปรับ Pick Lock',go:'pick',notes:[
    'ฝ่ายดำแบนก่อน',
    'คิง ควีน และเรือล็อกไว้',
    'เลือกหมากแทนเบี้ยแถวหน้าได้ 2 ตัว']},
  {v:11,date:'19 ธ.ค. 2026',title:'โหมด Pick Lock และทัพบอทสุ่ม',go:'pick',notes:[
    'แบนฝ่ายละ 2 แบบ แล้วผลัดกันเลือกหมากลงแถวหลัง แบบที่ฝ่ายหนึ่งเลือกแล้วอีกฝ่ายเลือกไม่ได้',
    'ดูบอทสองตัวดราฟต์กันเองได้',
    'ให้บอทสุ่มทัพที่ต่างจากเราได้']},
  {v:10,date:'19 ธ.ค. 2026',title:'บาบาเลี่ยนถอยได้',go:'kingdom:hire',notes:[
    'กินได้แล้วถอยกลับได้']},
  {v:9,date:'18 ธ.ค. 2026',title:'ทหารใหม่ 4 แบบ',go:'kingdom:hire',notes:[
    'นักรบยืนแทนเบี้ยในแถวหน้า',
    'บาบาเลี่ยนกระโดดข้ามหมากเพื่อกิน',
    'พาลาดินคุ้มกันพวกที่ยืนข้างหลัง',
    'แอสซาซินล่องหนได้']},
  {v:8,date:'18 ธ.ค. 2026',title:'บอทง่ายลง และปรับสมดุลทหาร',go:'kingdom:hire',notes:[
    'บอทระดับ 1 ถึง 4 อ่อนลง (เซียนเท่าเดิม)',
    'ซาปาต้าเปลี่ยนชื่อเป็นพลหอก เดินซ้ายขวาได้ และแทงทะลุรุกคิงได้',
    'เนโครแมนเซอร์ปลุกหมากที่กินได้ถาวร และปลุกศพรอบตัวได้']},
  {v:7,date:'18 ธ.ค. 2026',title:'ออนไลน์ 2v1',go:'online',notes:[
    'สองคนแบ่งทัพเดียวกันคนละครึ่ง สู้กับอีกหนึ่งคน คนละเครื่อง',
    'สร้างห้องแล้วส่งรหัสให้เพื่อน ที่นั่งไหนว่างใส่บอทได้']},
  {v:6,date:'18 ธ.ค. 2026',title:'ปุ่มใส่โค้ด และโหลดไฟล์ใหม่',notes:[
    'ปุ่มใส่โค้ดมีชื่อบอกชัดเจน',
    'อัปเดตใหม่โหลดไฟล์ล่าสุดเสมอ ไม่ติดของเก่า']},
  {v:5,date:'18 ธ.ค. 2026',title:'แลกโค้ด',notes:[
    'ใส่โค้ดแลกเหรียญทองได้']},
  {v:4,date:'18 ธ.ค. 2026',title:'ล็อบบี้ และ My Kingdom',go:'kingdom',notes:[
    'หน้าล็อบบี้ใหม่ มีปุ่ม Play และ My Kingdom',
    'จ้างทหาร 4 แบบ: นักธนู พลหอก เนโครแมนเซอร์ ซัมมอนเนอร์ แล้วจัดทัพเองก่อนลงสนาม',
    'ซื้อสกินด้วยเหรียญทอง แต่งหมากแต่ละแบบให้ไม่ซ้ำกัน',
    'จบเกมได้ทองทุกครั้ง ชนะบอทระดับสูงได้มากขึ้น สนาม Totally War ได้เพิ่มอีกครึ่งหนึ่ง']},
  {v:3,date:'18 ธ.ค. 2026',title:'เสียงประกอบ',notes:[
    'เพิ่มเสียงประกอบในเกม']},
  {v:2,date:'18 ธ.ค. 2026',title:'แอนิเมชัน ผู้บรรยาย และกล้อง',notes:[
    'หมากเลื่อนแบบมีแอนิเมชัน',
    'ผู้บรรยายเล่าเกมระหว่างเล่น',
    'มุมกล้องใหม่']},
  {v:1,date:'18 ธ.ค. 2026',title:'เปิดตัว Senritha\'s Chess',notes:[
    'หมากรุกสากลแบบ Classic',
    'Totally War 16x16: กองทัพสองเท่า เบี้ยเดินแรกได้ถึง 3 ช่อง',
    'ดูบอทสู้กันเองได้']},
];
const MODE_NAME={bot:'คน vs บอท','2p':'2 คน',bvb:'บอท vs บอท',team:'ออนไลน์ 2v1'};
const liveGame=()=>!!G.st&&!G.over&&G.hist.length>0;
/* four first steps for a new player; the card stays until they are done or it is put away. Someone who has been here before never sees it */
if(store.get('chess.guide',null)===null)store.set('chess.guide',store.get('chess.kingdom',null)||store.get('chess.settings',null)?'off':'on');
function renderGuide(left){
  const el=$('#guide');if(store.get('chess.guide','off')!=='on'){el.hidden=true;return}
  const S=[['tut','เรียนเดินหมาก',`5 บทสั้นๆ กับ 1 โจทย์ ได้ ${TUT_GOLD} เหรียญ`,tutDone(BASIC)],
    ['play','เกมแรกกับบอทมือใหม่',`ชนะได้ ${winGold(1,'classic')} เหรียญ เดินพลาดกดย้อนตาได้`,!!store.get('chess.played',false)],
    ['hire','จ้างทหารตัวแรก',`มี ${K.gold.toLocaleString('th-TH')} เหรียญแล้ว${Object.values(UNITS).some(u=>u.price<=K.gold)?' จ้างได้เลย':''}`,Object.values(K.units).some(n=>n>0)||K.kings.length>0],
    ['field','เล่นด้วยทัพของฉัน','วางทหารในแท็บกองทัพ แล้วกด "เล่นด้วยทัพนี้"',!!store.get('chess.fielded',false)]];
  const now=S.findIndex(x=>!x[3]);if(now<0){store.set('chess.guide','off');el.hidden=true;return}
  el.hidden=false;
  el.innerHTML=`<div class="g-head"><h2>เริ่มที่นี่</h2><button type="button" data-g="hide">ซ่อน</button></div><ol>${S.map(([k,t,sub,ok],i)=>`<li><button type="button" class="${ok?'done':i===now?'now':''}" data-g="${k}"><i>${ok?'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>':i+1}</i><span><b>${t}</b><small>${ok?'ทำแล้ว':sub}</small></span></button></li>`).join('')}</ol>${left>TUT_GOLD?`<p>ด่านฝึกสอนทุกตัวแจกรวมอีก ${left.toLocaleString('th-TH')} เหรียญ</p>`:''}`;
}
$('#guide').addEventListener('click',e=>{
  const b=e.target.closest('[data-g]');if(!b)return;const k=b.dataset.g;
  if(k==='hide'){store.set('chess.guide','off');renderLobby()}
  else if(k==='tut')Tut.start(BASIC,'lobby');
  else if(k==='hire'||k==='field'){ktab=k==='hire'?'hire':'army';kslot=-1;showView('kingdom')}
  else firstGame();
});
function firstGame(){Object.assign(settings,{variant:'classic',army:'std',botArmy:'fair',mode:'bot',side:'w',level:1,tc:'0'});saveSettings();showView('game');newGame()}
let newsAll=false;
$('#newsAll').addEventListener('click',()=>{newsAll=true;renderLobby();const s=$$('#news summary')[3];if(s)s.focus({preventScroll:true})});
function renderLobby(){
  renderGold();
  if(!$('#heroArt').innerHTML){
    const row=['r','c','k','s','a'].map((t,i)=>`<i style="--i:${i}">${rawSVG(i%2?t:t.toUpperCase(),'classic')}</i>`).join('');
    $('#heroArt').innerHTML=`<div class="tiles"></div><div class="row">${row}</div>`;
  }
  $('#newsAll').hidden=newsAll;$('#newsAll').textContent=`ดูทั้งหมด ${PATCHES.length} อัปเดต`;
  $('#news').innerHTML=PATCHES.slice(0,newsAll?PATCHES.length:3).map((p,i)=>`<li><details class="pn"${i?'':' open'}><summary><span class="ntag" title="อัปเดต ${p.v}">${p.v}</span><b>${p.title}</b><time>${p.date}</time></summary><ul>${p.notes.map(x=>`<li>${x}</li>`).join('')}</ul>${p.go?`<button class="pn-go" data-n="${i}">ไปดู<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>`:''}</details></li>`).join('');
  if(!liveGame()&&!G.endPending&&G.mode!=='tut')loadGame(); /* a game from an earlier visit, or the one set aside for an online game */
  const live=liveGame(),left=tutIds().filter(id=>!tutDone(id)).length*TUT_GOLD;
  $('#tutLeft').hidden=!left;$('#tutLeft').innerHTML=`${COIN}${left.toLocaleString('th-TH')}`;$('#tutLeft').title='เหรียญที่เหลือให้เก็บในด่านฝึกสอน';
  renderGuide(left);
  $('#btnResume').hidden=!live;
  if(live)$('#resumeText').textContent=`${armyTag()} | ${horde()?HLV[G.st.hz.lv-1].name:MODE_NAME[G.mode]} | ตาที่ ${trio()||horde()?G.st.full:Math.ceil(G.hist.length/2)}`;
}
$('#news').addEventListener('click',e=>{
  const b=e.target.closest('[data-n]');if(!b)return;
  const go=PATCHES[+b.dataset.n].go;if(!go)return;
  if(go==='online'){openRoom();return}
  if(go==='siege'||go==='isle'||go==='trio'||go==='horde'){openNew();draft.variant=go;if(draft.army==='pick')draft.army='std';syncForm();return}
  if(go==='pick'){openNew();draft.army='pick';draft.variant='classic';syncForm();return}
  const[v,tab]=go.split(':');if(tab)ktab=tab;showView(v);
});
$('#btnPlay').addEventListener('click',openNew);
$('#btnKingdom').addEventListener('click',()=>showView('kingdom'));
$('#btnOnline').addEventListener('click',openRoom);
$('#btnResume').addEventListener('click',()=>{if(liveGame())showView('game')});
$('#btnHome').addEventListener('click',()=>{if(Tut.on)Tut.exit();else showView('lobby')});
$('#btnTut').addEventListener('click',()=>showView('tut'));
$('#tBack').addEventListener('click',()=>showView('lobby'));
$('#kBack').addEventListener('click',()=>showView('lobby'));

/* ---------- My Kingdom ---------- */
let ktab='army',kvar=settings.variant==='war'?'war':'classic',kslot=-1;
function sceneSVG(){
  const house=(x,w,h,wall,roof,win)=>{
    const y=318-h,peak=y-w*.42;
    let s=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${wall}"/><path d="M${x-6} ${y+2}L${x+w/2} ${peak}L${x+w+6} ${y+2}z" fill="${roof}"/>`;
    for(let i=0;i<win;i++)s+=`<rect x="${x+10+i*((w-20)/win)}" y="${y+h*.28}" width="${Math.min(12,(w-20)/win-6)}" height="15" rx="6" fill="#6B5240" opacity=".75"/>`;
    return s+`<rect x="${x+w/2-7}" y="${318-22}" width="14" height="22" rx="7" fill="#7A5A44"/>`;
  };
  const tower=(x,y,w,h,roofH)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#stone)"/><path d="M${x-6} ${y+1}L${x+w/2} ${y-roofH}L${x+w+6} ${y+1}z" fill="#7C4A38"/><rect x="${x+w/2-5}" y="${y+24}" width="10" height="18" rx="5" fill="#4E3B2E"/>`;
  const flag=(x,y)=>`<path d="M${x} ${y}v-26" stroke="#4E3B2E" stroke-width="2"/><path d="M${x} ${y-26}l24 6-24 7z" fill="#3F7A5E" class="flag"/>`;
  const crenel=(x,y,w,n)=>{let s='';const step=w/n;for(let i=0;i<n;i+=2)s+=`<rect x="${x+i*step}" y="${y-9}" width="${step}" height="9" fill="url(#stone)"/>`;return s};
  const tree=(x,s)=>`<rect x="${x-2}" y="${318-14*s}" width="4" height="${14*s}" fill="#6B5240"/><circle cx="${x}" cy="${318-20*s}" r="${11*s}" fill="#7E9461"/><circle cx="${x+7*s}" cy="${318-14*s}" r="${8*s}" fill="#6F8655"/>`;
  return `<svg viewBox="0 -70 1600 430" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EBC38F"/><stop offset=".55" stop-color="#F4DDB8"/><stop offset="1" stop-color="#F7ECD9"/></linearGradient>
<linearGradient id="stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B8987A"/><stop offset="1" stop-color="#9C7E62"/></linearGradient></defs>
<rect y="-70" width="1600" height="430" fill="url(#sky)"/>
<g transform="translate(200 0)">
<circle cx="905" cy="112" r="54" fill="#FBEFD2" opacity=".9"/>
<path d="M-200 226L-90 190L0 238L110 196L215 226L340 168L470 222L600 184L730 228L860 170L990 214L1110 186L1220 226L1310 196L1400 220V360H-200z" fill="#DCC6A2"/>
<g>${tower(470,108,56,170,46)}${tower(674,108,56,170,46)}
<rect x="520" y="128" width="160" height="150" fill="url(#stone)"/>${crenel(520,128,160,13)}
${tower(572,58,56,120,54)}${flag(600,4)}${flag(498,62)}${flag(702,62)}
<path d="M580 278v-46a20 20 0 0 1 40 0v46z" fill="#4E3B2E"/>
<rect x="540" y="160" width="12" height="20" rx="6" fill="#4E3B2E"/><rect x="648" y="160" width="12" height="20" rx="6" fill="#4E3B2E"/>
<rect x="380" y="236" width="440" height="56" fill="url(#stone)"/>${crenel(380,236,440,29)}
<rect x="372" y="214" width="30" height="78" fill="#A78A6D"/>${crenel(372,214,30,3)}<rect x="798" y="214" width="30" height="78" fill="#A78A6D"/>${crenel(798,214,30,3)}</g>
<path d="M-200 298C0 284 200 280 400 292S800 282 1000 286 1300 284 1400 296V360H-200z" fill="#CDB792"/>
<g>${house(28,92,70,'#EFE2C8','#B5523B',2)}${house(140,70,92,'#E7D3B1','#8C5A3C',1)}${house(226,104,62,'#F2E7D1','#4F6E5A',3)}${tree(350,1.2)}${tree(395,.9)}
${house(848,88,74,'#EFE2C8','#4F6E5A',2)}${house(952,74,96,'#E7D3B1','#B5523B',1)}${house(1042,110,66,'#F2E7D1','#8C5A3C',3)}${tree(812,1)}${tree(1170,1.3)}
${house(-160,84,80,'#E7D3B1','#4F6E5A',2)}${house(-62,72,58,'#F2E7D1','#A8743F',1)}${tree(-178,1.1)}${house(1206,80,86,'#F2E7D1','#A8743F',2)}${house(1300,92,64,'#EFE2C8','#B5523B',2)}</g>
<rect x="-200" y="318" width="1600" height="42" fill="#E3D3B2"/><path d="M-200 318H1400" stroke="#CBB892" stroke-width="2"/></g>
</svg>`;
}
function renderKingdom(){
  renderGold();
  const sc=$('#scene');
  if(!sc.dataset.built){sc.innerHTML=sceneSVG()+'<div class="parade" id="parade"></div>';sc.dataset.built='1'}
  const a=fielded(kvar);
  $('#parade').style.setProperty('--n',a.length);
  $('#parade').innerHTML=[...a].map((ch,i)=>`<i class="${UNITS[ch.toLowerCase()]?'hired':''}" style="--i:${i}">${ch==='K'?kingIcon(K.king[kvar]||'k'):rawSVG(ch,K.skin[ch.toLowerCase()])}</i>`).join('');
  for(const b of $('#ktabs').children){const on=b.dataset.t===ktab;b.classList.toggle('on',on);b.setAttribute('aria-selected',String(on))}
  $('#kpanel').innerHTML=ktab==='army'?armyHTML():ktab==='hire'?hireHTML():skinHTML();
}
const sk=ch=>rawSVG(ch,K.skin[ch.toLowerCase()]);
/* slots 0..W-1 are the back rank, FRONT+i the front rank */
const FRONT=100;
/* a hired piece or king now stands in the army: the next game brings it, unless a draft is the choice */
function fieldArmy(){if(settings.army!=='std')return;settings.army='k';saveSettings();toast('เกมหน้าจะใช้ "ทัพของฉัน"')}
function armyHTML(){
  const v=kvar,base=STD_BACK[v],a=K.army[v],fr=K.front[v];
  const slot=(ch,i,j,b0,lbl)=>`<button class="slot${j===kslot?' on':''}${ch!==b0?' hired':''}" data-slot="${j}" aria-label="ช่อง ${lbl}: ${TYPE_NAME[ch.toLowerCase()]}"${ch==='K'?' disabled':''}>${ch==='K'?kingIcon(K.king[v]||'k'):ch==='Q'&&K.king[v]==='v'?`<span class="noq" title="Void Monarch ไม่มีควีน ช่องนี้เป็นเบี้ย วางทหารจ้างแทนได้">${sk('P')}</span>`:j===C.lostAt(C.VARIANTS[v==='war'?'kwar':'kclassic'],K.king[v])&&ch===base[j]?`<span class="noq" title="${KINGS[K.king[v]].name}เสียหมากตัวนี้ ช่องนี้เป็นเบี้ย วางทหารจ้างแทนได้">${sk('P')}</span>`:sk(ch)}<small>${lbl}</small></button>`;
  const slots=[...fr].map((ch,i)=>slot(ch,i,FRONT+i,'P',C.FILES[i]+'2')).join('')+[...a].map((ch,i)=>slot(ch,i,i,base[i],C.FILES[i]+'1')).join('');
  let pick='';
  if(kslot>=0){
    const front=kslot>=FRONT,i=front?kslot-FRONT:kslot,cur=front?fr[i]:a[i];
    const opts=front?['P',...FRONT_U.map(t=>t.toUpperCase())]:[base[i],...Object.keys(UNITS).filter(t=>!UNITS[t].front).map(t=>t.toUpperCase())];
    if(!front)opts.sort((x,y)=>(x===base[i]?0:K.units[x.toLowerCase()]?1:2)-(y===base[i]?0:K.units[y.toLowerCase()]?1:2));
    const some=opts.filter(ch=>!UNITS[ch.toLowerCase()]||K.units[ch.toLowerCase()]>0||ch===cur);
    pick=`<div class="picker"><div class="pk-head">ช่อง ${C.FILES[i]+(front?'2':'1')}: เลือกหมากที่จะยืนตรงนี้</div><div class="pk-list">${some.map(ch=>{
      const t=ch.toLowerCase(),hired=!!UNITS[t],free=hired?K.units[t]-placed(v,t):1,dis=hired&&cur!==ch&&free<=0;
      const note=!hired?'หมากเดิม':!K.units[t]?'ยังไม่ได้จ้าง':`ว่าง ${Math.max(0,free)}`;
      return`<button class="pk${cur===ch?' on':''}" data-pick="${ch}"${dis?' disabled':''}>${sk(ch)}<span>${TYPE_NAME[t]}</span><small>${note}</small></button>`;
    }).join('')}<button class="pk add" data-go="u">${PLUS}<span>จ้างทหาร</span><small>ในร้าน</small></button></div></div>`;
  }
  const have=Object.keys(UNITS).filter(t=>K.units[t]>0),stock=have.map(t=>`<span>${sk(t.toUpperCase())}${UNITS[t].name}<b>${placed(v,t)}/${K.units[t]}</b></span>`).join('');
  const own=['k',...Object.keys(KINGS).filter(t=>K.kings.includes(t))],kn=own.map(t=>`<button class="pk${(K.king[v]||'k')===t?' on':''}" data-king="${t}">${kingIcon(t)}<span>${t==='k'?'คิง':KINGS[t].name}</span><small>${(K.king[v]||'k')===t?'ใช้อยู่':'เลือก'}</small></button>`).join('');
  return`<div class="kp-head"><div><h3>จัดทัพ</h3><p class="hint">แตะช่องเพื่อเปลี่ยนหมาก แถวหน้าวางได้เฉพาะนักรบ หมากฮอส และสายล่อฟ้า</p></div>
    <div class="seg" data-kvar><button type="button" data-v="classic" class="${v==='classic'?'on':''}">คลาสสิก</button><button type="button" data-v="war" class="${v==='war'?'on':''}">Totally War</button></div></div>
    <div class="slots" style="--n:${a.length}">${slots}</div>${pick}
    <div class="ksec"><h4>ราชา</h4><div class="kingsel">${kn}${Object.entries(KINGS).some(([t,u])=>!u.code&&!K.kings.includes(t))?`<button class="pk add" data-go="k">${PLUS}<span>ดูราชาอื่น</span><small>ในร้าน</small></button>`:''}</div>${Mastery.card('K'+(K.king[v]||'k'))}</div>
    <div class="fieldgo"><span>ทัพนี้ราคา ${COIN}<b>${armyCost({back:K.army[v],front:K.front[v],king:K.king[v]||'k'}).toLocaleString('th-TH')}</b></span><button class="btn primary" data-act="field">เล่นด้วยทัพนี้</button></div>
    <div class="ksec"><h4>ทหารในมือ</h4>${stock?`<p class="hint">วางแล้ว / ที่มี</p><div class="stock">${stock}</div>`:'<p class="hint">ยังไม่ได้จ้างทหาร จ้างแล้วจะมาอยู่ตรงนี้ พร้อมวางในช่องด้านบน</p>'}<button class="btn" data-go="u">${stock?'จ้างเพิ่ม':'ไปจ้างทหาร'}</button></div>
    <div class="kp-foot"><small class="hint">ทัพนี้ลงสนามเมื่อเลือก "ทัพของฉัน" ตอนเริ่มเกม</small><button class="btn" data-act="reset">คืนค่ามาตรฐาน</button></div>`;
}
const PLUS='<svg class="plus" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
/* shop rows stay short: the row opens the character page (openHero), the price is a button of its own. brief: the price alone */
function buyBtn(id,brief){
  const t=id[1],P=(p,word)=>`${COIN}${brief?'':word+' '}${p}</button>`;
  if(id[0]==='U'){const u=UNITS[t],full=K.units[t]>=u.cap;return`<button class="btn${full||brief?'':' primary'}" data-hire="${t}"${brief?` aria-label="จ้าง${offThai(u.name)} ${u.price} เหรียญ"`:''}${full||K.gold<u.price?' disabled':''}>${full?`${brief?'ครบแล้ว':'ครบจำนวนแล้ว'}</button>`:P(u.price,'จ้าง')}`}
  const u=KINGS[t],own=K.kings.includes(t);
  return u.code?`<button class="btn" disabled>${own?'มีแล้ว':'ใส่โค้ดเพื่อปลดล็อค'}</button>`:`<button class="btn${own||brief?'':' primary'}" data-kbuy="${t}"${brief?` aria-label="ซื้อ${offThai(u.name)} ${u.price} เหรียญ"`:''}${own||K.gold<u.price?' disabled':''}>${own?'มีแล้ว</button>':P(u.price,'ซื้อ')}`;
}
function heroCard(id){
  const king=id[0]==='K',t=id[1],u=king?KINGS[t]:UNITS[t],n=king?'':`<em>${K.units[t]}/${u.cap}</em>`;
  return`<article class="unit${u.code?' secret':''}"><button class="u-open" data-hero="${id}" aria-label="ดูสกิล ${u.name}"><span class="u-ic">${king?kingIcon(t):sk(t.toUpperCase())}</span><span class="u-tx"><b>${u.name}${n}</b><small>${HEROES[id].tag}</small>${Mastery.card(id)?'<small class="u-aw">มี Awakening ให้ปลดล็อก</small>':''}</span></button>${buyBtn(id,true)}</article>`;
}
let kfil='u';
const canBuy=id=>{const u=(id[0]==='K'?KINGS:UNITS)[id[1]];return!u.code&&K.gold>=u.price&&(id[0]==='K'?!K.kings.includes(id[1]):K.units[id[1]]<u.cap)};
function hireHTML(){
  const U=Object.keys(UNITS).map(t=>'U'+t),Q=Object.entries(KINGS).filter(([t,u])=>!u.code||K.kings.includes(t)).map(([t])=>'K'+t),B=[...U,...Q].filter(canBuy),L={u:U,k:Q,b:B}[kfil];
  const say={u:'วางในกองทัพแทนหมากเดิม จ้างแต่ละแบบได้จำนวนจำกัด',k:'ซื้อครั้งเดียว แล้วเลือกใช้ในแท็บกองทัพ',b:B.length?`มี ${K.gold.toLocaleString('th-TH')} เหรียญ ซื้อได้ ${B.length} อย่าง`:'เหรียญยังไม่พอซื้ออะไร เล่นจบเกมหรือผ่านด่านฝึกสอนเพื่อเก็บเหรียญ'}[kfil];
  return`<div class="kp-head"><div><h3>จ้างทหาร</h3><p class="hint">${say} แตะแถวเพื่อดูวิธีเดินและสกิล</p></div>
    <div class="seg" data-kfil>${[['u',`ทหาร ${U.length}`],['k',`ราชา ${Q.length}`],['b',`ซื้อได้ ${B.length}`]].map(([k,n])=>`<button type="button" data-fil="${k}" class="${kfil===k?'on':''}" aria-pressed="${kfil===k}">${n}</button>`).join('')}</div></div>
  <div class="units">${L.map(heroCard).join('')}</div>`;
}

/* ---------- Character page: value, moves, strengths, and skill clips played on a small board by the real engine ---------- */
const{HEROES,LESSONS,PUZZLES,goalMiss,sceneFEN,sceneMove,passTurn}=window.Heroes;
const KV=C.VARIANTS.kclassic;
let heroId='',clips=[],clipEye=null;
/* draw with the game's own board code: G and the board element stand in for the clip's, only while fn runs */
function onStage(c,fn){
  const keep={...G},be=boardEl;
  Object.assign(G,{st:c.st,v:KV,mode:'bot',human:'w',hist:c.last?[{move:c.last}]:[],legal:c.legal,sel:c.sel,mode2:c.mode2,sum:c.sum,sumPick:-1,peek:-1,callK:c.callK,
    flipped:false,over:null,thinking:0,ghost:null,flow:c.s.flow?{w:{on:true},b:{}}:null,flowSeen:{},promoPending:null,skinSides:['w']});
  boardEl=c.board;
  try{fn()}finally{for(const k of Object.keys(G))if(!(k in keep))delete G[k];Object.assign(G,keep);boardEl=be}
}
const kq=n=>C.sqIndex(KV,n);
function clipDraw(c,plan){
  onStage(c,()=>renderBoard0(plan));
  c.board.classList.remove('can');
  c.board.classList.toggle('flowing',!!c.s.flow);
  for(const[q,cls]of c.marks){const e=c.board.querySelector(`[data-sq="${q}"]`);if(e)e.classList.add(cls)}
}
function clipAim(c,sel,x){
  c.legal=C.legalMoves(c.st);c.sel=sel?kq(sel):-1;c.mode2=x&&x.mode||null;c.sum=x&&x.sum?x.sum.map(([a,b])=>[kq(a),kq(b)]):x&&(x.f==='W'||x.f==='P')?[kq(x.mv.slice(2,4)),...(x.and?[kq(x.and)]:[])]:x&&x.f==='Z'?[kq(x.mv.slice(2,4)),kq(x.via)]:[];c.callK=x&&x.mode==='eqP'?kq(x.mv.slice(2,4)):x&&x.mode==='call'?kq(x.mv.slice(0,2)):x&&(x.mode==='mag'||x.mode==='thr')&&x.via?kq(x.via):x&&x.mode==='trn'&&x.slot!=null?x.slot:x&&x.mode==='free'?x.slot||0:-1;
}
function clipReset(c){c.st=C.fromFEN(sceneFEN(c.s),KV);c.last=null;c.marks=[];clipAim(c)}
async function clipRun(c){
  const id=++c.run,live=()=>c.run===id&&c.box.isConnected;
  const wait=ms=>new Promise(r=>{let left=ms,t=performance.now();const tick=()=>{if(!live())return;const n=performance.now();if(!c.paused&&!document.hidden)left-=n-t;t=n;left<=0?r():setTimeout(tick,Math.min(120,Math.max(20,left)))};tick()});
  const say=t=>{if(t!=null)c.cap.textContent=t};
  for(;;){
    clipReset(c);clipDraw(c);say(c.s.steps[0].t);await wait(700);
    for(let i=0;i<c.s.steps.length;i++){
      const x=c.s.steps[i];
      if(x.reset){clipReset(c)}
      if(x.pass){c.st=passTurn(C,c.st);c.last=null}
      say(x.t);
      const mine=c.st.turn==='w',act=x.mv||x.sum,sel=x.sel||(act&&mine?(x.by||x.mv.slice(0,2)):'');
      clipAim(c,sel,x);clipDraw(c);
      await wait(x.hold||(!act?1500:x.sel||mine?1250:650));
      if(!act)continue;
      let m=sceneMove(C,c.st,x);if(!m)break;m=C.sprung(c.st,m)||m;
      if(x.mark)c.marks=[[m.from,x.mark],[m.to,x.mark]];
      const ammo=m.flag==='l'?c.st.board[m.via]:'',aw0=!!c.st.qx.w&&C.awake(c.st.qx.w),k0={w:{...c.st.kx.w},b:{...c.st.kx.b}},mi0={...c.st.mi},ln0=c.st.cn?C.chainsOf(c.st):null,u=C.make(c.st,m),ph=phaseChanges(k0,c.st.kx),rq=rodOf(c.st,c.st.turn==='w'?'b':'w'),lr=rq==null?[]:C.taunted(c.st).map(b=>({a:rq,b}));c.last=m;clipAim(c);
      const ms=reducedMotion()?0:shot(m)?SHOT_MS:m.flag==='J'?jumpMs(m)*1.25:SKILL_MS[m.flag]||520;
      clipDraw(c,{m,ev:{},dur:ms,delay:0,hold:0,zoom:false,banner:false,ph,trap:u&&u.trap,sp:u&&u.sp||[],boom:u&&u.boom,land:u&&u.land,spb:u&&u.spb||[],morph:morphs(mi0,c.st),dec:u&&u.dec?u.dec.filter(d=>d[2]):[],bump:-1,sac:u&&u.sac?[u.sac[0],u.sac[1]]:null,drag:u&&u.drag,crown:u&&u.crown,pinch:u&&u.pinch,jail:u&&u.jail,ln0,ammo,lure:lr.length?lr:null,zap:u&&u.zap,woke:!aw0&&c.st.qx.w&&C.awake(c.st.qx.w)?{sq:C.eqAt(c.st,'w')}:null});
      if(!aw0&&c.st.qx.w&&C.awake(c.st.qx.w)&&ms)await wait(WAKE_MS*.6);
      await wait(ph.length&&ms?2300:Math.max(u&&(u.jail||u.pinch)&&ms?1700:0,u&&u.drag&&ms?1900:u&&u.boom&&ms?1900:u&&u.land&&ms?1500:1150,skillTail(m.flag,ms)+350));
    }
    await wait(900);
  }
}
function stopClips(){if(clipEye)clipEye.disconnect();clipEye=null;for(const c of clips)c.run++;clips=[]}
const GRID_CLS={x:'gx',m:'gm',c:'gc',s:'gs',k:'gk'},GRID_KEY={x:'เดินและกิน',m:'เดินอย่างเดียว',c:'กินอย่างเดียว',s:'ช่องหลังสลับท่า',k:'ช่องที่เล็งได้'};
/* a page's skills: one still secret is only hinted at, and is not taught */
const heroSkills=id=>HEROES[id].skills.filter(k=>!k.secret||eqSeen());
function heroHTML(id){
  const h={...HEROES[id],skills:heroSkills(id)},hush=HEROES[id].skills.length>h.skills.length,king=id[0]==='K',t=id[1],u=king?KINGS[t]:UNITS[t],all=h.grid.join('');
  const li=a=>a.map(x=>`<li>${x}</li>`).join('');
  return`<header class="h-head"><h2 id="heroTitle">${u.name}</h2><p>${h.tag}</p><button class="h-x" data-close aria-label="ปิด"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>
  <div class="h-scroll">
  <section class="h-top">
    <div class="h-l"><p class="h-val">ค่า <b>${king?'∞':VAL[t]}</b><small>${king?'เสียแล้วแพ้':'แต้ม'}</small></p>
      <h3>การเดิน</h3><div class="mg" role="img" aria-label="ท่าเดิน: ${h.sym}">${[...all].map((c,i)=>`<i class="${(i%2?'d ':'')+(GRID_CLS[c]||'')}">${c==='@'?(king?kingIcon(t):sk(t.toUpperCase())):''}</i>`).join('')}</div>
      <p class="h-sym">${h.sym}</p><ul class="h-key">${Object.keys(GRID_KEY).filter(c=>all.includes(c)).map(c=>`<li><i class="${GRID_CLS[c]}"></i>${GRID_KEY[c]}</li>`).join('')}</ul></div>
    <div class="h-m${id==='Kl'?' lum':id==='Uë'?' eqx':''}">${id==='Kl'?`<svg class="h-seal" viewBox="-104 -104 208 208" aria-hidden="true"><g>${LUM_SEAL}</g></svg>`:''}<div class="h-pc">${king?kingIcon(t):sk(t.toUpperCase())}</div><i class="h-base"></i>${h.note?`<p>${h.note}</p>`:''}</div>
    <div class="h-r"><h3 class="ok">ข้อดี</h3><ul>${li(h.pros)}</ul><h3 class="no">ข้อเสีย</h3><ul>${li(h.cons)}</ul></div>
  </section>${Mastery.card(id)}
  <h3 class="h-sk">คำอธิบายสกิล</h3>
  ${h.skills.map((k,i)=>`<section class="h-row"><div class="clip" data-clip="${i}" style="--n:${k.s.view[1]};--fx:${k.s.view[0].charCodeAt(0)-97};--fy:${8-+k.s.view[0][1]}">
      <div class="cv" role="button" tabindex="0" aria-label="คลิปสกิล ${k.n} แตะเพื่อหยุดหรือเล่นต่อ"><div class="board" aria-hidden="true"></div><span class="cp" aria-hidden="true"></span></div><p class="clip-t"></p></div>
    <div class="h-txt"><h4>${k.g?eqSign(k.g):''}${k.n}</h4>${k.q?`<q>${k.q}</q>`:''}<p>${k.d}</p></div></section>`).join('')}
  ${hush?`<section class="h-row"><div class="h-hush">${eqSign('wu')}</div><div class="h-txt"><h4>無 : ???</h4><p>สกิลลับ จะเผยเมื่อ Equinox ตื่นครั้งแรกในเกม</p></div></section>`:''}
  ${u.lore?`<blockquote class="lore">${u.lore}</blockquote>`:''}${u.hist?`<p class="hist">${u.hist}</p>`:''}
  </div><footer class="h-foot">${heroFoot(id)}</footer>`;
}
/* got: what was just hired or bought, said right here because the page covers the kingdom behind it */
function heroFoot(id,got){
  const t=id[1],u=(id[0]==='K'?KINGS:UNITS)[t];
  if(!got)return`<button class="btn" data-try="${id}">ลองเล่น${tutDone(id)?'':` ${COIN}+${TUT_GOLD}`}</button><span class="h-buy">${buyBtn(id)}</span>`;
  const more=id[0]==='U'&&K.units[t]<u.cap;
  return`<p class="h-msg" role="status">${id[0]==='K'?`ได้ ${u.name} แล้ว`:`จ้าง${offThai(u.name)}แล้ว มี ${K.units[t]} จาก ${u.cap} ตัว`} เหลือ ${COIN}${K.gold.toLocaleString('th-TH')}</p>${more?`<button class="btn" data-hire="${t}"${K.gold<u.price?' disabled':''}>จ้างอีก ${COIN}${u.price}</button>`:`<button class="btn" data-try="${id}">ลองเล่น${tutDone(id)?'':` ${COIN}+${TUT_GOLD}`}</button>`}<button class="btn primary" data-place="1">${id[0]==='K'?'ใช้ราชานี้เลย':'ไปวางในทัพ'}</button>`;
}
function openHero(id){
  if(!HEROES[id])return;
  stopClips();heroId=id;
  const d=$('#dlgHero');d.innerHTML=heroHTML(id);if(!d.open)d.showModal();
  clips=[...d.querySelectorAll('.clip')].map(box=>({box,s:heroSkills(id)[+box.dataset.clip].s,board:box.querySelector('.board'),cap:box.querySelector('.clip-t'),run:0,on:false,paused:false,marks:[],sel:-1}));
  for(const c of clips){clipReset(c);clipDraw(c);c.cap.textContent=c.s.steps[0].t}
  clipEye=new IntersectionObserver(es=>{for(const e of es){const c=clips.find(x=>x.box===e.target);if(!c||c.on===e.isIntersecting)continue;c.on=e.isIntersecting;if(c.on)clipRun(c);else c.run++}},{root:d.querySelector('.h-scroll'),threshold:.35});
  for(const c of clips)clipEye.observe(c.box);
  d.querySelector('.h-scroll').scrollTop=0;
}
function clipToggle(el){const c=clips.find(x=>x.box.contains(el));if(c){c.paused=!c.paused;c.box.classList.toggle('paused',c.paused)}}
$('#dlgHero').addEventListener('click',e=>{
  if(e.target===e.currentTarget||e.target.closest('[data-close]')){e.currentTarget.close();return}
  const cv=e.target.closest('.cv');if(cv){clipToggle(cv);return}
  const b=e.target.closest('.h-foot button');if(!b||b.disabled)return;
  if(b.dataset.try){const id=b.dataset.try;e.currentTarget.close();Tut.start(id,'kingdom');return}
  if(performance.now()-boughtAt<600)return; /* the second half of a double tap */
  if(b.dataset.place){const t=heroId[1];e.currentTarget.close();ktab='army';kslot=-1;if(heroId[0]==='K'&&K.kings.includes(t)){K.king[kvar]=t;saveK();fieldArmy()}renderKingdom();$('#ktabs').scrollIntoView({block:'start'});return}
  buyAsk(b.dataset,()=>{boughtAt=performance.now();renderKingdom();$('#dlgHero .h-foot').innerHTML=heroFoot(heroId,true)});
});
$('#dlgHero').addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&e.target.classList.contains('cv')){e.preventDefault();clipToggle(e.target)}});
$('#dlgHero').addEventListener('close',stopClips);
let boughtAt=-1e9;
/* the gold goes only after a yes */
async function buyAsk(d,then){
  const k=!!d.kbuy,u=k?KINGS[d.kbuy]:UNITS[d.hire];if(!u||K.gold<u.price)return;const n=x=>x.toLocaleString('th-TH');
  if(await ask(`${k?'ซื้อ':'จ้าง'}${offThai(u.name)}ไหม`,`ราคา ${n(u.price)} เหรียญ มีอยู่ ${n(K.gold)} จะเหลือ ${n(K.gold-u.price)}`,k?'ซื้อเลย':'จ้างเลย')&&buyItem(d))then();
}
/* hire a piece or buy a king; true when it went through */
function buyItem(d){
  const here=$('#dlgHero').open; /* its own foot tells it */
  if(d.kbuy){
    const t=d.kbuy,u=KINGS[t];if(!u||u.code||K.kings.includes(t)||K.gold<u.price)return false;
    K.gold-=u.price;K.kings.push(t);saveK();Sfx.promote(0);if(!here)toast(`ได้ ${u.name} แล้ว ไปเลือกในแท็บกองทัพได้เลย`);return true;
  }
  const t=d.hire,u=UNITS[t];if(!u||K.units[t]>=u.cap||K.gold<u.price)return false;
  K.gold-=u.price;K.units[t]++;saveK();Sfx.promote(0);if(!here)toast(`จ้าง${offThai(u.name)}แล้ว ไปวางในแท็บกองทัพได้เลย`);return true;
}
/* ---------- Training: one level per character, played on the real board with the real skill buttons ----------
   A level is the character's skill scenes (the person makes white's moves, guided square by square) and then a puzzle.
   The game in progress is set aside in keep and put back on the way out. */
const TUT_GOLD=50,BASIC='B0',tutDone=id=>K.tut.includes(id),tutIds=()=>[BASIC,...Object.keys(HEROES).filter(id=>id!=='Kf'||K.kings.includes('f'))]; /* BASIC: how the ordinary pieces move */
const TUT_EASY=[BASIC,'Uw','Uz','Um','Ut','Ul','Uy','Uø','Ud','Kp']; /* the levels to offer first */
const heroName=id=>id===BASIC?'พื้นฐานหมากรุก':(id[0]==='K'?KINGS:UNITS)[id[1]].name,heroIcon=id=>id===BASIC?sk('P'):id[0]==='K'?kingIcon(id[1]):sk(id[1].toUpperCase());
const SK_BTN={l:'thr',Q:'trn',Y:'eqP',V:'eqV',O:'eqN',Z:'eqZ',U:'free',C:'chain',X:'swap',S:'sky',E:'law',H:'mag',F:'fuse',T:'trap',a:'bind',z:'void',f:'wall',D:'flagD',A:'flagA',u:'call',i:'hide',m:'summon',G:'order',p:'rest',W:'lW',P:'lP',L:'lL',R:'lR',N:'lN'};
const Tut={
  on:false,id:'',from:'lobby',keep:null,run:0,part:0,step:0,parts:[],wait:'',m:null,st0:'',msg:'',bad:false,help:0,gold:0,
  start(id,from){
    if(G.mode==='team'&&!G.over&&G.st){toast('จบเกมออนไลน์ก่อน แล้วค่อยเข้าฝึกสอน');return}
    if(!this.on){this.from=from||document.body.dataset.view;const s=boardEl.style;
      this.keep={G:{...G},w:s.getPropertyValue('--w'),h:s.getPropertyValue('--h'),variant:document.body.dataset.variant,mode:document.body.dataset.mode,tag:$('#modeTag').textContent}}
    cancelBot();this.on=true;this.id=id;this.gold=0;
    this.parts=[...(LESSONS[id]||heroSkills(id)),{n:'โจทย์ท้ายด่าน',d:PUZZLES[id].q,s:PUZZLES[id],puz:true}];
    Object.assign(G,{mode:'tut',human:'w',v:KV,variant:'classic',army:false,pick:false,botRand:false,tc:null,clocks:{w:0,b:0},levels:{w:3,b:3},over:null,flipped:false,paused:false,away:false,
      skinSides:['w'],promoPending:null,thinking:0,endPending:false});
    boardEl.style.setProperty('--w',8);boardEl.style.setProperty('--h',8);
    document.body.dataset.variant='classic';document.body.dataset.mode='tut';$('#modeTag').textContent=`ฝึกสอน: ${heroName(id)}`;$('#promo').hidden=true;
    Show.reset();Caster.reset();this.load(0);
    if(document.body.dataset.view!=='game')showView('game');window.scrollTo(0,0);
  },
  /* leave the level; back puts the set-aside game back (not when a new game is taking over) */
  drop(back){
    if(!this.on)return;
    this.on=false;this.run++;this.wait='';Show.reset();$('#tutCard').hidden=true;
    const k=this.keep;this.keep=null;
    if(back){
      for(const x of Object.keys(G))if(!(x in k.G))delete G[x];
      Object.assign(G,k.G);if(!G.st&&G.mode==='tut')G.mode='bot';
      boardEl.style.setProperty('--w',k.w||8);boardEl.style.setProperty('--h',k.h||8);
      if(k.variant)document.body.dataset.variant=k.variant;else delete document.body.dataset.variant;
      if(k.mode)document.body.dataset.mode=k.mode;else delete document.body.dataset.mode;
      $('#modeTag').textContent=k.tag;
    }
  },
  exit(){const to=this.from,id=this.id;showView(to);if(to==='kingdom'&&HEROES[id])openHero(id)},
  later(fn,ms){const r=++this.run;setTimeout(()=>{if(this.on&&r===this.run)fn()},ms)},
  setPos(st){Show.reset();G.st=st;G.hist=[];G.keys=[C.key(st)];G.ghost=null;G.bump=-1;G.sel=-1;clearSkill();G.legal=C.legalMoves(st);G.busyUntil=0},
  load(i){
    this.run++;this.part=i;this.step=0;this.msg='';this.bad=false;this.help=0;
    G.flow=null;G.flowSeen={};this.setPos(C.fromFEN(sceneFEN(this.parts[i].s),KV));
    if(this.parts[i].puz){this.st0=C.toFEN(G.st);this.wait='puz';render()}else this.enter();
  },
  cur(){return this.parts[this.part].s.steps[this.step]},
  enter(){
    const P=this.parts[this.part];this.m=null;
    if(this.step>=P.s.steps.length){this.wait='done';render();return}
    const x=this.cur();
    if(x.pass)this.setPos(passTurn(C,G.st));
    const act=x.mv||x.sum||x.fl||x.try;
    if(!act){G.sel=x.sel?kq(x.sel):-1;clearSkill();this.wait='info';render();return}
    const auto=G.st.turn!=='w';
    if(x.mv||x.sum||x.try)this.m=sceneMove(C,G.st,x.try?{mv:x.try}:x);
    if(!auto&&G.st.chain<0&&!(G.st.ext>=0))G.sel=-1;
    clearSkill();this.wait=auto?'auto':'act';render();
    if(auto)this.later(()=>play(this.m),1100);
  },
  same(m){const a=this.m;if(!a)return false;
    if(m.flag==='m'&&a.flag==='m'){const f=x=>{const s=x.sum,o=[];for(let i=0;i<s.length;i+=2)if(s[i]!=null)o.push(s[i]+'-'+s[i+1]);return o.sort().join()};return m.from===a.from&&f(m)===f(a)}
    return C.uid(m)===C.uid(a)},
  gate(m){
    if(this.wait==='auto'||(this.wait==='puz'&&G.st.turn==='w'))return true;
    const x=this.wait==='act'&&this.cur();
    if(x&&(x.fl==='commit'||!x.fl)&&(!x.fl||G.flowCommit)&&this.same(m)){if(!x.try)this.wait='show';return true}
    this.nudge();return false;
  },
  flowGate(k){
    if(this.wait==='puz')return true;
    const x=this.wait==='act'&&this.cur();if(x&&x.fl===k)return true;
    this.nudge();return false;
  },
  nudge(){toast(this.wait==='act'?'ทำตามช่องหรือปุ่มที่กะพริบก่อน':'กด "ต่อไป" ก่อน');G.sel=-1;clearSkill();render()},
  /* a Flow button or a trial move went through */
  did(k){
    if(this.wait!=='act')return;const x=this.cur();
    if((k==='try'&&x.try)||(x.fl===k&&k!=='commit')){this.step++;this.enter()}
  },
  after(m,total){
    if(this.wait==='puz'){
      if(G.st.turn==='w'){if(this.help>1)this.help=1;return}
      const st0=C.fromFEN(this.st0,KV),r=goalMiss(C,st0,G.st,m,PUZZLES[this.id].goal);this.wait='judge';this.paint();
      this.later(()=>r?this.miss(r):this.win(),total+350);return;
    }
    this.wait='show';this.paint();this.later(()=>{this.step++;this.enter()},total+450);
  },
  miss(r){
    this.bad=true;
    if(r.by!=null){const p=G.st.board[r.by],q=G.st.board[r.q];this.msg=`ยังไม่ใช่: ${this.nm(q)} ที่ช่อง ${C.sqName(KV,r.q)} จะโดน${this.nm(p)}กิน`;this.wait='missed';render();for(const x of[r.by,r.q])this.mark(x,'tbad')}
    else{this.msg='ยังไม่ใช่: '+r;this.wait='missed';render()}
    Sfx.end('draw');
  },
  retry(){const h=Math.min(this.help,1);this.load(this.part);this.help=h;render()},
  win(){
    this.wait='win';this.gold=0;
    if(!tutDone(this.id)){K.tut.push(this.id);K.gold+=TUT_GOLD;this.gold=TUT_GOLD;saveK();renderGold()}
    Sfx.end('win');render();
  },
  next(){const a=tutIds().filter(x=>!TUT_EASY.includes(x)),e=TUT_EASY.filter(x=>x!==this.id&&!tutDone(x)),i=a.indexOf(this.id);return e[0]||[...a.slice(i+1),...a.slice(0,Math.max(0,i))].find(x=>!tutDone(x))||''},
  nm(p){const t=C.typ(p);if(t==='k'){const x=G.st.kx[C.isW(p)?'w':'b'];return x&&KINGS[x.t]?KINGS[x.t].name.replace(/^(?=[A-Z])/,' '):'คิง'}return TYPE_NAME[t]},
  mark(q,c){const e=boardEl.querySelector(`.sq[data-sq="${q}"]`);if(e)e.classList.add(c)},
  /* what to touch next for move m: marks it and says it */
  guide(m){
    const at=q=>C.sqName(KV,q),f=m.flag,k=SK_BTN[f];
    const from=f==='u'?G.st.board.indexOf('K'):m.from;
    const tap=(q,t)=>{this.mark(q,'tgo');return t};
    const press=e=>{e.classList.add('tgo-b');return`กดปุ่ม "${((e.querySelector('span')||e.firstChild||e).textContent||'').replace(/\(.*\)/,'').trim()}"`};
    if(G.sel!==from)return tap(from,`แตะ${this.nm(pcAt(from))} ที่ช่อง ${at(from)}`);
    if(f==='U'&&!(G.mode2==='free'&&G.callK===m.slot)){const b=$(`#skillCard [data-sk="${G.mode2?'cancel':'free'+m.slot}"]`);if(b)return press(b)}
    if(k&&(f==='G'||f==='p'||f==='F'||G.mode2!==k)){
      const b=$(`#skillCard [data-sk="${G.mode2?'cancel':k}"]`);if(b)return press(b);
    }
    if(!k&&G.mode2){const b=$('#skillCard [data-sk="cancel"]');if(b)return press(b)}
    if(f==='u'&&G.callK!==m.from)return tap(m.from,`แตะ Void Knight ที่ช่อง ${at(m.from)}`);
    if(f==='l')return G.callK===m.via?tap(m.to,`แตะจุดตกที่ช่อง ${at(m.to)}`):tap(m.via,`แตะ${this.nm(G.st.board[m.via])} ที่ช่อง ${at(m.via)}`);
    if(f==='Q')return press($(`#skillCard [data-sk="trn${G.callK===m.slot?'go':m.slot}"]`));
    if(f==='H')return G.callK===m.via?tap(m.to,`${cheb(m.from,m.to)<cheb(m.from,m.via)?'ดูดมา':'ผลักไป'}ที่ช่อง ${at(m.to)}`):tap(m.via,`แตะ${this.nm(G.st.board[m.via])} ที่ช่อง ${at(m.via)}`);
    if(f==='W'){
      const T=m.capSq>=0?[m.capSq,m.to]:[m.to];if(G.sum.some(q=>!T.includes(q)))return press($('#skillCard [data-sk="cancel"]'));
      const q=T.find(q=>!G.sum.includes(q));if(q!=null)return tap(q,`แตะ${this.nm(G.st.board[q])} ที่ช่อง ${at(q)}`);return press($('#skillCard [data-sk="lgo"]'));
    }
    if(f==='Y'){const q=G.callK<0?m.to:G.callK===m.to?m.via:G.callK===m.via?m.to:G.callK;return tap(q,q===G.callK?`แตะที่ช่อง ${at(q)} อีกครั้งเพื่อยกเลิก`:`แตะ${this.nm(G.st.board[q])} ที่ช่อง ${at(q)}`)}
    if(f==='V')return press($('#skillCard [data-sk="vgo"]'));
    if(f==='Z'){const z=eqAim();if(z&&z.to===m.to&&z.via===m.via)return press($('#skillCard [data-sk="zgo"]'));const q=C.beam(KV,m).slice(-1)[0];return tap(q,`แตะช่อง ${at(q)} เพื่อเลือกแนวยิง`)}
    if(f==='P'&&G.sum[0]===m.to)return press($('#skillCard [data-sk="lgo"]'));
    if(f==='m'){
      const s=m.sum;for(let i=0;i<s.length;i+=2){if(s[i]==null||s[i]<0||G.sum.some(x=>x[0]===s[i]))continue;
        return G.sumPick===s[i]?tap(s[i+1],`วางลงที่ช่อง ${at(s[i+1])}`):tap(s[i],`แตะ${this.nm(G.st.board[s[i]])} ที่ช่อง ${at(s[i])}`)}
      const b=$('#skillCard [data-sk="go"]');return b?press(b):'';
    }
    const to=tgtOf(m);return tap(to,`แตะช่อง ${at(to)}`);
  },
  solNow(){ /* the known answer's move from here, if the person is still on its path */
    const st=C.fromFEN(this.st0,KV),key=C.toFEN(G.st);
    for(const x of PUZZLES[this.id].sol){const m=sceneMove(C,st,x);if(!m)return null;if(C.toFEN(st)===key)return m;C.make(st,m)}
    return null;
  },
  paint(){
    const el=$('#tutCard');if(!this.on){el.hidden=true;return}
    el.hidden=false;
    for(const e of document.querySelectorAll('.tgo'))e.classList.remove('tgo');for(const e of document.querySelectorAll('.tgo-b'))e.classList.remove('tgo-b');
    const P=this.parts[this.part],n=this.parts.length,x=!P.puz&&this.cur(),w=this.wait;
    let say='',todo='',btns='',cls='';
    if(P.puz){
      say=PUZZLES[this.id].q;
      if(w==='win'){cls='win';say='ผ่านด่านแล้ว!';todo=this.gold?`${COIN}ได้ +${this.gold} เหรียญทอง`:'เคยรับเหรียญของด่านนี้แล้ว';
        const nx=this.next(),first=this.id===BASIC&&!store.get('chess.played',false);btns=(first?'<button class="btn primary" data-tu="play1">เล่นเกมแรก</button>':'')+(nx?`<button class="btn${first?'':' primary'}" data-tu="nextlv">ด่านถัดไป: ${heroName(nx)}</button>`:'')+`<button class="btn" data-tu="exit">กลับ</button>`}
      else if(w==='missed'){cls='bad';todo=this.msg;btns='<button class="btn primary" data-tu="retry">ลองใหม่</button>'}
      else if(w==='puz'){
        if(this.help===1)todo='คำใบ้: '+PUZZLES[this.id].h;
        if(this.help===2){const m=this.solNow();todo=m?'เฉลย: '+(G.ghost?'กดปุ่ม "เดินท่านี้จริง"':this.guide(m)):'เดินมาคนละทางแล้ว กด "เริ่มใหม่" เพื่อดูเฉลย'}
        btns=(this.help<2?`<button class="btn" data-tu="help">${this.help?'เฉลย':'คำใบ้'}</button>`:'')+'<button class="btn" data-tu="retry">เริ่มใหม่</button>';
      }
    }else{
      const i=Math.min(this.step,P.s.steps.length-1);say=x?x.t:P.s.steps[i].t;
      if(w==='act'){if(x.fl){const b=$(`#flowBar [data-fl="${x.fl}"]`);if(b){b.classList.add('tgo-b');todo=`กดปุ่ม "${b.textContent}"`}}else if(this.m)todo=this.guide(this.m)}
      else if(w==='auto')todo='ตาของอีกฝ่าย';
      else if(w==='info'||w==='done'){const last=w==='done'||this.step===P.s.steps.length-1;
        btns=`<button class="btn primary" data-tu="${last?'part':'step'}">${!last?'ต่อไป':this.parts[this.part+1].puz?'ไปทำโจทย์':this.id===BASIC?'บทถัดไป':'สกิลถัดไป'}</button>`}
    }
    el.className='tut-card '+cls;
    el.innerHTML=`<div class="tu-dots" aria-hidden="true">${this.parts.map((q,i)=>`<i class="${i<this.part||w==='win'?'ok':i===this.part?'now':''}"></i>`).join('')}</div>
      <p class="tu-n">ขั้นที่ ${this.part+1} จาก ${n}: ${P.n}</p><p class="tu-say">${say}</p><p class="tu-do">${todo}</p>${btns?`<div class="tu-btns">${btns}</div>`:''}`;
  },
};
$('#tutCard').addEventListener('click',e=>{
  const b=e.target.closest('[data-tu]');if(!b)return;const k=b.dataset.tu;
  if(k==='step'){Tut.step++;Tut.enter()}
  else if(k==='part')Tut.load(Tut.part+1);
  else if(k==='retry')Tut.retry();
  else if(k==='help'){Tut.help++;render()}
  else if(k==='nextlv')Tut.start(Tut.next());
  else if(k==='exit')Tut.exit();
  else if(k==='play1')firstGame();
});
function renderTut(){
  renderGold();
  const ids=tutIds(),n=ids.filter(tutDone).length;
  const row=(t,p)=>`<h2>${t}</h2><div class="tl">${ids.filter(id=>id[0]===p).map(id=>`<button class="tl-i${tutDone(id)?' done':''}" data-lv="${id}"><span class="u-ic">${heroIcon(id)}</span><span class="tl-t"><b>${heroName(id)}</b><small>${id===BASIC?'หมากธรรมดาเดินยังไง และชนะยังไง':HEROES[id].tag}</small></span><span class="tl-r">${tutDone(id)?'ผ่านแล้ว':`${COIN}${TUT_GOLD}`}</span></button>`).join('')}</div>`;
  $('#tutList').innerHTML=`<p class="tl-sum">ผ่านแล้ว <b>${n}</b> จาก ${ids.length} ด่าน${n<ids.length?` เก็บได้อีก ${(ids.length-n)*TUT_GOLD} เหรียญ`:''}</p>${row('เพิ่งเคยเล่น','B')}${row('ทหารจ้าง','U')}${row('ราชา','K')}`;
}
$('#tutList').addEventListener('click',e=>{const b=e.target.closest('[data-lv]');if(b)Tut.start(b.dataset.lv,'tut')});

function skinHTML(){
  const shop=Object.entries(SKINS).map(([id,s])=>{
    const own=K.skins.includes(id);
    return`<div class="skin"><div class="sw">${rawSVG(id==='og'?'A':'N',id)}${rawSVG(id==='og'?'w':'n',id)}</div><b>${s.name}</b>${s.free?'<small>แจกฟรี</small>':own?'<small>มีแล้ว</small>':`<button class="btn primary sm" data-buy="${id}"${K.gold<s.price?' disabled':''}>${COIN}${s.price}</button>`}</div>`;
  }).join('');
  const chip=(t,n,id,cur)=>`<button class="chip${id==='og'?' og':''}${id===cur?' on':''}" data-skin="${t}:${id}" style="--f:${SKINS[id].w.fill};--l:${SKINS[id].b.fill}" aria-label="${n} สกิน${SKINS[id].name}" title="${SKINS[id].name}">${id==='og'?'OG':''}</button>`;
  const row=(t,n,a,b,ids)=>`<div class="srow"><div class="s-ic">${a}${b}</div><span>${n}</span><div class="chips">${ids.map(id=>chip(t,n,id,K.skin[t]||'classic')).join('')}</div></div>`;
  const rows=['k','q','r','b','n','p','a','z','c','s','w','y','l','i','t','m','d','g','e','f','o','h','x','ç','ø','æ','ï','ü','ë'].map(t=>row(t,TYPE_NAME[t],rawSVG(t.toUpperCase(),K.skin[t]),rawSVG(t,K.skin[t]),K.skins.filter(id=>id!=='og'||OG[t]))).join('')
    +Object.keys(KING_OG).filter(t=>!KINGS[t].code||K.kings.includes(t)).map(t=>row('K'+t,KINGS[t].name,kingSVG(t,true,1,K.skin['K'+t]),kingSVG(t,false,1,K.skin['K'+t]),['classic','og'])).join('');
  return`<div class="kp-head"><div><h3>สกิน</h3><p class="hint">ซื้อครั้งเดียว ใช้กับหมากแบบไหนก็ได้ ในเกมสกินจะแสดงกับหมากฝั่งของคุณ สกิน OG คือโมเดลรุ่นแรก มีเฉพาะทหารจ้างและราชาบางตัว</p></div></div>
    <div class="skins">${shop}</div><h4 class="sub-h">แต่งหมากแต่ละแบบ</h4><div class="srows">${rows}</div>`;
}
$('#ktabs').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;ktab=b.dataset.t;kslot=-1;renderKingdom()});
$('#kpanel').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  const d=b.dataset;
  if(d.mastery)return; /* mastery.js opens it */
  if(b.parentElement.hasAttribute('data-kvar')){kvar=d.v;kslot=-1}
  else if(d.fil)kfil=d.fil;
  else if(d.go){ktab='hire';kfil=d.go;kslot=-1;renderKingdom();$('#ktabs').scrollIntoView({block:'start'});return}
  else if(d.slot!=null){kslot=kslot===+d.slot?-1:+d.slot}
  else if(d.pick){
    if(kslot>=FRONT){const f=[...K.front[kvar]];f[kslot-FRONT]=d.pick;const next=f.join('');if(frontOK(kvar,next,K.units)){K.front[kvar]=next;saveK();Sfx.move(0);if(UNITS[d.pick.toLowerCase()])fieldArmy()}}
    else{const a=[...K.army[kvar]];a[kslot]=d.pick;const next=a.join('');if(armyOK(kvar,next,K.units)){K.army[kvar]=next;saveK();Sfx.move(0);if(UNITS[d.pick.toLowerCase()])fieldArmy()}}
    kslot=-1;
  }
  else if(d.act==='field'){settings.army='k';settings.variant=kvar;saveSettings();openNew();return}
  else if(d.act==='reset'){K.army[kvar]=STD_BACK[kvar];K.front[kvar]=STD_FRONT[kvar];saveK();kslot=-1}
  else if(d.king){if(d.king==='k'||K.kings.includes(d.king)){K.king[kvar]=d.king;saveK();Sfx.move(0);if(d.king!=='k')fieldArmy()}}
  else if(d.hero){openHero(d.hero);return}
  else if(d.kbuy||d.hire){buyAsk(d,()=>renderKingdom());return}
  else if(d.buy){
    const s=SKINS[d.buy];if(!s||K.skins.includes(d.buy)||K.gold<s.price)return;
    K.gold-=s.price;K.skins.push(d.buy);saveK();Sfx.promote(0);toast(`ได้สกิน${s.name}แล้ว`);
  }
  else if(d.skin){const[t,id]=d.skin.split(':');if(id==='classic')delete K.skin[t];else K.skin[t]=id;saveK();Sfx.move(0)}
  else return;
  renderKingdom();
});


Voice.init();
$('#btnSfx').addEventListener('click',toggleSfx);renderSfx();
/* light or dark theme: follows the device until the player picks one */
const THEME_SVG={dark:'<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',light:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'};
function curTheme(){return settings.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}
function applyTheme(){const t=curTheme();document.documentElement.dataset.theme=t;const m=document.querySelector('meta[name="theme-color"]');if(m)m.content=t==='dark'?'#16130F':'#F3EFE7';
  const b=$('#btnTheme');if(b){const nx=t==='dark'?'light':'dark',l=t==='dark'?'เปลี่ยนเป็นธีมสว่าง':'เปลี่ยนเป็นธีมมืด';b.innerHTML=THEME_SVG[nx];b.title=l;b.setAttribute('aria-label',l)}}
$('#btnTheme').addEventListener('click',()=>{settings.theme=curTheme()==='dark'?'light':'dark';saveSettings();applyTheme()});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(!settings.theme)applyTheme()});
applyTheme();
/* Mastery (mastery.js): the game, our side, the bot against us (0: a person), the sounds unless they are off, and pictures of the pieces */
Mastery.init({G,toast,me:()=>G.mode==='team'?myColor():G.human,foe:()=>G.mode!=='team'?G.levels[G.human]:(T.me==='S'?['L','R']:['S']).every(s=>T.bots[s])?TEAM_CFG.level:0,
  sfx:()=>Sfx.ensure()&&Sfx,look:()=>{render();if(document.body.dataset.view==='kingdom')renderKingdom()},pc:(t,l,r)=>t==='king'?kingSVG('v',true,l||2,r&&regal()?'rul':''):l?awkSVG(t.toUpperCase()):rawSVG(t.toUpperCase(),'classic')});
Mastery.forms=[...'pnbr',...C.AWH].filter(t=>t!=='ö').map(t=>({t,name:`Awakened Void ${AWAKE[t][0]}`,text:AWAKE[t][1]}));
loadGame();showView({'#kingdom':'kingdom','#tut':'tut','#play':liveGame()?'game':'lobby'}[location.hash]||'lobby'); /* a refresh stays on its page */
})();
