// A touch stick is a direct flight control, even when mouse steering is off.
// Keep it independent from the throttle rail and from held keyboard keys.
export function createFlightAxes(input) {
  const keys = new Set();
  const held = new Set();
  let stickX = 0;
  let stickY = 0;
  let mouseDown = false;

  function sync() {
    input.throttleDelta = Number(keys.has('KeyW')) - Number(keys.has('KeyS'));
    input.yaw = Number(keys.has('KeyA') || keys.has('ArrowLeft'))
      - Number(keys.has('KeyD') || keys.has('ArrowRight')) - stickX;
    input.pitch = Number(keys.has('ArrowUp')) - Number(keys.has('ArrowDown')) - stickY;
    input.roll = Number(keys.has('KeyQ')) - Number(keys.has('KeyE'));
    input.boost = held.has('boost') || keys.has('ShiftLeft') || keys.has('ShiftRight');
    input.brake = keys.has('KeyZ');
    input.firePrimary = held.has('fire') || held.has('pulse') || keys.has('Space') || (input.mouseSteerEnabled && mouseDown);
  }

  return {
    keys,
    sync,
    steer(x, y) {
      stickX = x;
      stickY = y;
      sync();
    },
    setMouseDown(down) {
      mouseDown = down;
      sync();
    },
    hold(action, down) {
      if (down) held.add(action);
      else held.delete(action);
      sync();
    },
    reset() {
      keys.clear();
      held.clear();
      mouseDown = false;
      stickX = stickY = input.mouseX = input.mouseY = 0;
      sync();
    },
  };
}
