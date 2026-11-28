// A form's problems arrive as one object from a submit, and focus goes to the first. A fix drops
// its own problem and leaves the rest: that's no new submit, and focus stays where the person is
// typing (it used to jump to the next field with a problem after one keystroke, 2026-11-29).

/** Whether `now` only drops problems `before` showed: fewer of them, each one already there. */
function onlyFixes(before: object, now: object) {
  const names = Object.keys(now)
  return names.length < Object.keys(before).length && names.every((name) => name in before)
}

export { onlyFixes }
