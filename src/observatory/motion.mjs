export function eligible(state) {
  return state.ready && state.active && state.onscreen && state.visible && !state.paused && !state.reduced;
}

export function scheduler(draw, request, cancel) {
  const state = {};
  let frame = null, last = null, elapsed = 0;

  function tick(time) {
    frame = null;
    if (!eligible(state)) return;
    if (last === null || time - last >= 1000 / 30) {
      // All periods divide two minutes. Paused wall time never enters the phase.
      if (last !== null) elapsed = (elapsed + time - last) % 120000;
      last = time;
      draw(elapsed);
    }
    sync();
  }

  function sync(changes) {
    Object.assign(state, changes);
    if (eligible(state)) {
      if (frame === null) frame = request(tick);
    } else {
      last = null;
      if (frame !== null) cancel(frame);
      frame = null;
    }
  }
  return sync;
}
