const filters = document.querySelector('.filters');
const entries = document.querySelectorAll('[data-kind]');
filters.hidden = false;
filters.addEventListener('click', event => {
  const choice = event.target.closest('[data-show]');
  if (!choice) return;

  for (const button of filters.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button === choice));
  }
  for (const entry of entries) {
    entry.hidden = choice.dataset.show !== 'all' && choice.dataset.show !== entry.dataset.kind;
  }
});

// Figures remain direct links when JavaScript or native dialogs are unavailable.
const viewer = document.querySelector('dialog');
if (viewer.showModal) {
  for (const link of document.querySelectorAll('.figure')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const article = link.closest('article');
      viewer.querySelector('h3').textContent = article.querySelector('h3').textContent;
      viewer.querySelector('a').href = article.querySelector('.paper').href;
      const image = viewer.querySelector('img');
      image.alt = link.querySelector('img').alt;
      image.src = link.href;
      viewer.showModal();
    });
  }
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const box = viewer.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) viewer.close();
  });
}
