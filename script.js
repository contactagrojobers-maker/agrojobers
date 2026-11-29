const filters = document.querySelectorAll('.filter');
const cards = document.querySelectorAll('.profile-card');
filters.forEach(filter => filter.addEventListener('click', () => {
  filters.forEach(item => item.classList.remove('active'));
  filter.classList.add('active');
  const category = filter.textContent.trim();
  cards.forEach(card => {
    card.style.display = category === 'Tous les métiers' || card.dataset.category === category ? '' : 'none';
  });
}));

document.querySelector('.menu-toggle').addEventListener('click', () => {
  document.querySelector('.main-nav').classList.toggle('mobile-open');
});

const modal = document.querySelector('#profile-modal');
document.querySelectorAll('.profile-card .card-link').forEach(link => link.addEventListener('click', event => {
  event.preventDefault();
  const card = link.closest('.profile-card');
  document.querySelector('#detail-name').textContent = card.querySelector('h3').textContent;
  document.querySelector('#detail-role').textContent = `${card.querySelector('.role').textContent} · ${card.querySelector('.location').textContent.replace('⌖ ', '')}`;
  document.querySelector('#detail-image').src = card.querySelector('img').src;
  modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
}));
document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => {
  modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
}));
