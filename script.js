const themeButton = document.querySelector('.theme');
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeButton.setAttribute('aria-pressed', String(theme === 'dark'));
}

setTheme(document.documentElement.dataset.theme || (systemDark.matches ? 'dark' : 'light'));

themeButton.hidden = false;
themeButton.addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  setTheme(theme);
  try {
    localStorage.setItem('theme', theme);
  } catch {
    // The toggle still works when storage is disabled.
  }
});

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
