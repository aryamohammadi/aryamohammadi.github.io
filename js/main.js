// Play the six open guitar strings with the mouse, touch or keyboard.
(() => {
  const guitar = document.querySelector('#gwrap');
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!guitar || !Context) return;
  const notes = [82.41, 110, 146.83, 196, 246.94, 329.63];
  const keys = Array.from(guitar.querySelectorAll('[data-note]'));
  const samples = new Map();
  let audio;

  // Build a pluck with a short loop of noise that softens with each pass.
  function sample(frequency) {
    if (samples.has(frequency)) return samples.get(frequency);
    const rate = audio.sampleRate;
    const buffer = audio.createBuffer(1, Math.round(rate * 1.6), rate);
    const data = buffer.getChannelData(0);
    const period = Math.round(rate / frequency);
    const ring = Float32Array.from({length: period}, () => Math.random() * 2 - 1);
    for (let i = 0; i < data.length; i++) {
      const next = ring[(i + 1) % period];
      data[i] = ring[i % period];
      ring[i % period] = 0.498 * (data[i] + next);
    }
    samples.set(frequency, buffer);
    return buffer;
  }

  function pluck(index, delay = 0) {
    audio ??= new Context();
    if (audio.state === 'suspended') audio.resume();
    const source = audio.createBufferSource();
    const volume = audio.createGain();
    source.buffer = sample(notes[index]);
    volume.gain.value = 0.16;
    source.connect(volume).connect(audio.destination);
    source.start(audio.currentTime + delay / 1000);
    window.setTimeout(() => {
      const key = keys[index];
      key.classList.add('playing');
      window.setTimeout(() => key.classList.remove('playing'), 350);
    }, delay);
  }

  guitar.hidden = false;
  guitar.querySelector('[data-strum]').addEventListener('click', () => {
    keys.forEach((key, i) => pluck(i, i * 70));
  });
  keys.forEach((key, i) => key.addEventListener('click', () => pluck(i)));
})();
