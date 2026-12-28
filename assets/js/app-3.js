(() => {
  if (window.matchMedia('(max-width: 820px)').matches) return;
  const layer = document.querySelector('.floating-layer');
  if (!layer || layer.children.length) return;
  const symbols = ['♡', '✦', '♥', '✧'];
  for (let i = 0; i < 18; i++) {
    const s = document.createElement('span');
    s.className = 'floating-symbol';
    s.textContent = symbols[i % symbols.length];
    s.style.left = (4 + (i * 53) % 92) + '%';
    s.style.top = (6 + (i * 37) % 86) + '%';
    s.style.animationDelay = (i * 0.7) + 's';
    s.style.fontSize = (14 + (i % 5) * 4) + 'px';
    layer.appendChild(s);
  }
})();
