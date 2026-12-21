'use strict';
const find = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);
const currency = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 0
});
const views = all('[data-view]');
const rows = all('[data-bid]');
const decision = find('.decision');
const next = find('#next');
let current;
let nextAction;

function guide(label, view, bid = null) {
  next.querySelector('span').textContent = label;
  nextAction = () => render(view, bid);
}

function outcome(view, bid, result) {
  const company = simulation.name(view);
  const gc = view === 'gc';
  const denied = result.status === 403;
  decision.classList.toggle('denied', denied);
  decision.querySelector('use').setAttribute('href', denied ? '#lock' : '#shield');
  let title, detail;
  if (denied) {
    title = 'Access denied';
    detail = bid + ' belongs to another company. The response contains no price.';
    const owner = view === 'apex' ? 'volt' : 'apex';
    guide('Open as ' + simulation.name(owner), owner, bid);
  } else if (bid) {
    title = bid + ' · Access granted';
    detail = gc ? 'The general contractor can open any bid on this job.'
                : company + ' owns this bid. The response includes its price.';
    if (gc) guide('View as Apex Electric', 'apex');
    else guide('Compare both bids', 'gc');
  } else if (gc) {
    title = 'Both bids visible';
    detail = 'The general contractor can compare both offers for this job.';
    guide('View as Apex Electric', 'apex');
  } else {
    const other = view === 'apex' ? 'B-105' : 'B-104';
    title = 'Only your bid is visible';
    detail = company + ' can see its own price. Try opening the other bid by ID.';
    guide('Open bid ' + other, view, other);
  }
  find('#result').textContent = title;
  find('#reason').textContent = detail;
  find('#who').textContent = company;
  find('#request').textContent = bid ? 'Open bid ' + bid : 'List bids for Birch House';
  find('#status').textContent = denied ? '403 Forbidden' : '200 OK';
  find('#payload').textContent = JSON.stringify(result.body, null, 2);
  find('#explanation').textContent = detail;
}

function render(view, bid = null) {
  current = view;
  const list = simulation.request(view);
  views.forEach(button => button.setAttribute('aria-pressed', button.dataset.view === view));
  rows.forEach(row => {
    const id = row.dataset.bid;
    const entry = list.body.find(item => item.id === id);
    const price = row.querySelector('.price');
    row.classList.toggle('selected', bid === id);
    row.classList.toggle('blocked', !entry);
    if (entry) price.textContent = currency.format(entry.amountUSD);
    else price.innerHTML = '<svg aria-hidden="true"><use href="#lock"/></svg>Private';
    row.title = 'Open bid ' + id;
  });
  outcome(view, bid, bid ? simulation.request(view, bid) : list);
}

views.forEach(button => button.addEventListener('click', () => render(button.dataset.view)));
rows.forEach(button => button.addEventListener('click', () => render(current, button.dataset.bid)));
find('#reset-view').addEventListener('click', () => render('gc'));
next.addEventListener('click', () => nextAction());
render('gc');

const film = find('#film');
const video = find('video');
all('[data-dialog]').forEach(button => button.addEventListener('click', () => {
  document.getElementById(button.dataset.dialog).showModal();
}));
all('[data-close]').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
all('dialog').forEach(dialog => dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const { top, left, bottom, right } = dialog.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right ||
      event.clientY < top || event.clientY > bottom) dialog.close();
}));

function showVideo() {
  if (location.hash !== '#watch') {
    if (film.open) film.close();
    return;
  }
  if (!film.open) film.showModal();
  video.currentTime = 0;
  video.play().catch(() => { /* Playback can still be started with the native controls. */ });
}
film.addEventListener('close', () => {
  video.pause();
  if (location.hash === '#watch') history.replaceState(null, '', location.pathname + location.search);
});
find('.watch').addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  history.replaceState(null, '', '#watch');
  showVideo();
});
window.addEventListener('hashchange', showVideo);
showVideo();
