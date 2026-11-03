(() => {
  const toc = document.querySelector('.toc');
  const content = document.querySelector('.post-content');
  if (!toc || !content) return;

  const tocPath = toc.querySelector('.toc-marker path');
  const items = [...toc.querySelectorAll('li')].flatMap((listItem) => {
    const anchor = listItem.querySelector(':scope > a');
    const href = anchor?.getAttribute('href');
    const target = href?.startsWith('#') && document.getElementById(href.slice(1));
    return target ? [{ listItem, anchor, target }] : [];
  });
  if (!items.length) return;

  // Content is flat, so a section is every block from its heading up to the next one.
  const sectionOf = new Map();
  let section = null;
  for (const block of content.children) {
    section = items.find((item) => item.target === block) ?? section;
    if (section) sectionOf.set(block, section);
  }

  const onScreen = new Set();
  let pathLength = 0;

  const render = () => {
    const visible = new Set([...onScreen].map((block) => sectionOf.get(block)));
    let start = pathLength;
    let end = 0;
    for (const item of items) {
      const isVisible = visible.has(item);
      item.listItem.classList.toggle('visible', isVisible);
      if (isVisible) {
        start = Math.min(start, item.pathStart);
        end = Math.max(end, item.pathEnd);
      }
    }
    if (start < end) {
      tocPath.setAttribute('stroke-dashoffset', '1');
      tocPath.setAttribute('stroke-dasharray', `1, ${start}, ${end - start}, ${pathLength}`);
      tocPath.setAttribute('opacity', 1);
    } else {
      tocPath.setAttribute('opacity', 0);
    }
  };

  const drawPath = () => {
    const d = [];
    let indent;
    items.forEach((item, i) => {
      const x = item.anchor.offsetLeft - 5;
      const y = item.anchor.offsetTop;
      const height = item.anchor.offsetHeight;

      if (i === 0) {
        d.push('M', x, y, 'L', x, y + height);
        item.pathStart = 0;
      } else {
        if (indent !== x) d.push('L', indent, y);
        d.push('L', x, y);
        tocPath.setAttribute('d', d.join(' '));
        item.pathStart = tocPath.getTotalLength();
        d.push('L', x, y + height);
      }

      indent = x;
      tocPath.setAttribute('d', d.join(' '));
      item.pathEnd = tocPath.getTotalLength();
    });
    pathLength = tocPath.getTotalLength();
    render();
  };

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) onScreen.add(entry.target);
      else onScreen.delete(entry.target);
    }
    render();
  }, { rootMargin: '-10% 0px -20% 0px' });
  for (const block of sectionOf.keys()) observer.observe(block);

  window.addEventListener('resize', drawPath);
  drawPath();
})();
