// Hides an upcoming webinar once it has ended, so the list stays right between weekly rebuilds.
document.querySelectorAll('[data-ends]').forEach((el) => {
  if (Date.parse(el.dataset.ends) < Date.now()) el.hidden = true;
});
const list = document.querySelector('[data-upcoming]');
if (list && !list.querySelector('[data-ends]:not([hidden])')) list.hidden = true;
