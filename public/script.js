function drawWavy() {
  const card = document.getElementById('card-wavy');
  const svg  = document.getElementById('svg-wavy');
  const path = document.getElementById('path-wavy');
  const H = card.offsetHeight + 2;
  const W = 15;
  const step = 16;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

  let d = `M 0 0`;      // ✅ let — gets reassigned with +=
  let y = 0;            // ✅ let — gets reassigned
  let flip = 1;         // ✅ let — gets reassigned

  while (y < H) {
    const ny = Math.min(y + step, H);
    const mid = y + (ny - y) / 2;
    const cx = flip === 1 ? W : 0;
    d += ` Q ${cx} ${mid} 0 ${ny}`;
    y = ny;
    flip *= -1;
  }
  path.setAttribute('d', d);
}

function drawBrace() {
  const card = document.getElementById('card-brace');
  const svg  = document.getElementById('svg-brace');
  const path = document.getElementById('path-brace');
  const H = card.offsetHeight + 2;
  const W = 15;
  const r = 10;
  const mid = H / 2;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

  const d = `
    M 0 0
    Q ${r} 0 ${r} ${r}
    L ${r} ${mid - r}
    Q ${r} ${mid} ${W} ${mid}
    Q ${r} ${mid} ${r} ${mid + r}
    L ${r} ${H - r}
    Q ${r} ${H} 0 ${H}
  `;
  path.setAttribute('d', d);
}

window.addEventListener('load', () => {
  drawWavy();
  drawBrace();
});