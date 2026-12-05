// Mouse and keyboard, read as actions: the game polls takeActions() once a
// frame, so a held key or a click never fires twice.
//
// Every letter key picks a fruit — so the action keys are never letters:
// Enter submits, Backspace undoes one pick, Escape pauses. HINT, CLEAR and
// RESOW are buttons under the basket (mouse / touch).
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_BACK = 4;
export const ACTION_SUBMIT = 8;

export function createInput(canvas) {
  let actions = 0;
  let click = null;
  let typed = '';

  function keyDown(event) {
    if (event.repeat) return;
    const key = event.key;
    if (key === ' ' || key === 'Enter') {
      actions |= ACTION_CONFIRM;
      if (key === 'Enter') actions |= ACTION_SUBMIT;
    } else if (key === 'Escape') actions |= ACTION_PAUSE;
    else if (key === 'Backspace') actions |= ACTION_BACK;
    else if (/^[a-zA-Z]$/.test(key)) typed += key.toUpperCase();
    if (key === ' ' || key.startsWith('Arrow')) event.preventDefault();
  }

  function pointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    click = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  canvas.addEventListener('pointerdown', pointerDown);
  window.addEventListener('keydown', keyDown);

  function takeActions() {
    const next = actions;
    actions = 0;
    return next;
  }

  function takeClick() {
    const next = click;
    click = null;
    return next;
  }

  function takeTyped() {
    const next = typed;
    typed = '';
    return next;
  }

  return { takeActions, takeClick, takeTyped };
}
