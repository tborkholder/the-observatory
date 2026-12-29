export function eligible(state) {
  return state.ready && state.active && state.onscreen && state.visible && !state.paused && !state.reduced;
}

export function scheduler(draw, request, cancel) {
  const state = {};
  let frame = null, last = -Infinity;

  function tick(time) {
    frame = null;
    if (!eligible(state)) return;
    if (time - last >= 1000 / 30) {
      last = time;
      draw(time);
    }
    sync();
  }

  function sync(changes) {
    Object.assign(state, changes);
    if (eligible(state)) {
      if (frame === null) frame = request(tick);
    } else if (frame !== null) {
      cancel(frame);
      frame = null;
    }
  }
  return sync;
}
