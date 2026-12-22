// Filter the public event calendar without tracking or sending any data.
const upcoming = document.querySelector('[data-upcoming]');
if (upcoming) {
  const filter = upcoming.querySelector('[data-event-topic]');
  const controls = upcoming.querySelector('[data-event-filters]');
  const status = upcoming.querySelector('[data-event-status]');
  const empty = upcoming.querySelector('[data-event-empty]');
  const events = [...upcoming.querySelectorAll('[data-ends]')];
  const groups = [...upcoming.querySelectorAll('[data-event-group]')];
  const render = () => {
    const now = Date.now();
    const active = events.filter((event) => Date.parse(event.dataset.ends) > now);
    for (const event of events) {
      event.hidden = !active.includes(event) || (filter.value !== '' && event.dataset.topic !== filter.value);
    }
    groups.forEach((group) => { group.hidden = !group.querySelector('[data-ends]:not([hidden])'); });
    const count = events.filter((event) => !event.hidden).length;
    controls.hidden = active.length === 0;
    status.textContent = count === 1 ? '1 event' : count + ' events';
    empty.hidden = count !== 0;
    empty.textContent = active.length === 0
      ? 'No upcoming events are listed right now. Check our recordings or get invites for the next session.'
      : 'No upcoming events match this topic. Choose another topic to see more events.';
  };
  filter.addEventListener('change', render);
  render();
  // Also expire cards if someone keeps the page open across the end time.
  window.setInterval(render, 60_000);
}

const recordingSearch = document.querySelector('[data-recording-search]');
if (recordingSearch) {
  const controls = document.querySelector('[data-recording-filters]');
  const status = document.querySelector('[data-recording-status]');
  const empty = document.querySelector('[data-recording-empty]');
  const cards = [...document.querySelectorAll('[data-recording]')];
  const render = () => {
    const search = recordingSearch.value.trim().toLocaleLowerCase();
    for (const card of cards) card.hidden = !card.dataset.recording.toLocaleLowerCase().includes(search);
    const count = cards.filter((card) => !card.hidden).length;
    status.textContent = count === 1 ? '1 recording' : count + ' recordings';
    empty.hidden = count !== 0;
  };
  controls.hidden = false;
  recordingSearch.addEventListener('input', render);
  render();
}
