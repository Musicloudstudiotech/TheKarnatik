document.addEventListener('play', event => {
  const current = event.target;
  if (!(current instanceof HTMLAudioElement) || current.paused) return;
  for (const player of document.querySelectorAll('audio')) {
    if (player !== current && !player.paused) player.pause();
  }
}, true);
