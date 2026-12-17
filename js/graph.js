/* A toy knowledge graph. Every fact here is invented. */
(() => {
  const NODES = { // name, then x, y in % of the box on wide and narrow screens
    pump:  ['Infusion pump', [46, 50], [36, 44]],
    room:  ['Operating room 2', [14, 22], [8, 8]],
    visit: ['Maintenance visit', [68, 18], [54, 20]],
    tech:  ['Technician', [83, 50], [68, 66]],
    guide: ['User manual', [67, 82], [52, 90]],
    maker: ['Supplier', [10, 78], [4, 66]],
    part:  ['Spare part', [35, 95], [18, 94]]
  };
  const FACTS = [
    ['pump', 'room', 'The infusion pump is used in operating room 2.'],
    ['pump', 'maker', 'The supplier makes the infusion pump.'],
    ['visit', 'pump', 'The maintenance visit checks the infusion pump.'],
    ['guide', 'pump', 'The user manual describes the infusion pump.'],
    ['part', 'pump', 'The spare part fits the infusion pump.'],
    ['tech', 'visit', 'The technician carries out the maintenance visit.'],
    ['tech', 'guide', 'The technician reads the user manual.'],
    ['maker', 'part', 'The supplier sells the spare part.']
  ];
  const box = document.getElementById('graph'), reading = document.getElementById('reading');
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none');
  box.append(svg);
  const lines = FACTS.map(() => svg.appendChild(document.createElementNS(NS, 'line')));
  const buttons = {};
  for (const [id, [name]] of Object.entries(NODES)) {
    const b = buttons[id] = document.createElement('button');
    b.type = 'button'; b.innerHTML = `<i></i><span>${name}</span>`;
    b.addEventListener('click', () => pick(id));
    box.append(b);
  }
  const narrow = matchMedia('(max-width: 760px)');
  function place() {
    const at = id => NODES[id][narrow.matches ? 2 : 1];
    FACTS.forEach(([a, b], i) => {
      const [x1, y1] = at(a), [x2, y2] = at(b), l = lines[i];
      l.setAttribute('x1', x1); l.setAttribute('y1', y1); l.setAttribute('x2', x2); l.setAttribute('y2', y2);
    });
    for (const id in buttons) { const [x, y] = at(id); buttons[id].style.left = x + '%'; buttons[id].style.top = y + '%'; }
  }
  function pick(id) {
    const mine = FACTS.filter(f => f[0] === id || f[1] === id);
    for (const k in buttons) {
      buttons[k].setAttribute('aria-pressed', k === id);
      buttons[k].classList.toggle('near', k !== id && mine.some(f => f[0] === k || f[1] === k));
    }
    FACTS.forEach((f, i) => lines[i].classList.toggle('on', mine.includes(f)));
    reading.textContent = mine.map(f => f[2]).join(' ');
  }
  narrow.addEventListener('change', place);
  place(); pick('pump');
})();
