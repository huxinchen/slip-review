const paths={
  shield:'M12 2 3.8 5v6c0 5 3.4 8.6 8.2 11 4.8-2.4 8.2-6 8.2-11V5z M8 11.8l2.6 2.6 5.6-5.7',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9 9a3 3 0 1 1 4.5 2.6C12 12.5 12 13 12 14 M12 17v.1',
  alert:'M10.3 4a2 2 0 0 1 3.4 0l8.1 14a2 2 0 0 1-1.7 3H3.9a2 2 0 0 1-1.7-3zM12 9v4m0 4v.1',
  close:'M6 6l12 12M6 18 18 6',
  upload:'M12 16V3m-5 5 5-5 5 5M3 14v5a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5',
  download:'M12 3v13m-5-5 5 5 5-5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4',
  table:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM3 9h18M3 15h18M10 9v12',
  photo:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM3 17l5-5 3 3 5-6 5 6 M9.7 8a1.3 1.3 0 1 1-2.6 0 1.3 1.3 0 0 1 2.6 0',
  pdf:'M5 10V4a2 2 0 0 1 2-2h8l5 5v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-1M14 2v6h6 M2 17v-5h1.3c2.6 0 2.6 3 0 3H2 M8 12h1c3 0 3 5 0 5H8z M14 17v-5h3m-3 2.5h2',
  arrow:'M4 12h16m-6-6 6 6-6 6',
  left:'m15 6-6 6 6 6',right:'m9 6 6 6-6 6',
  trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  plus:'M12 5v14M5 12h14',minus:'M5 12h14',
  scan:'M3 9V5q0-2 2-2h4m6 0h4q2 0 2 2v4M3 15v4q0 2 2 2h4m6 0h4q2 0 2-2v-4M3 12h18',
  edit:'M13 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-8M18.5 2.5a2 2 0 0 1 3 3L12 15l-4 1 1-4z',
  lines:'M4 5h16M4 10h12M4 15h16M4 20h9',
  rotate:'M21 10a9 9 0 1 0-.5 6.5M21 4v6h-6',
  expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
  check:'m4 12 5 5L20 6'
};
export function icon(name) {
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('class','ico '+name);
  const path=document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',paths[name]);
  svg.append(path);
  return svg;
}
export function initIcons(){
  document.querySelectorAll('i[data-icon]').forEach(node=>node.replaceWith(icon(node.dataset.icon)));
}
