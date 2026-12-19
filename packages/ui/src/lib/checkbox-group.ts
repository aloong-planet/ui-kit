// The value a checkbox group reports when one of its boxes is ticked or unticked (checkbox::REQ-002/AC-03): the
// ticked options in the order of the options, however they were ticked. Values none of the options has are kept as the
// app passed them, in its order, before the ticked options (the boundary "a group value holding a value none of the
// options has" of checkbox).
export function checkboxGroupValue<V extends string>(
  options: readonly { value: V }[],
  current: readonly V[],
  changed: V,
  checked: boolean,
): V[] {
  const known = new Set<V>(options.map((option) => option.value))
  const ticked = new Set<V>(current)
  if (checked) ticked.add(changed)
  else ticked.delete(changed)
  return [
    ...current.filter((value) => !known.has(value)),
    ...options.filter((option) => ticked.has(option.value)).map((option) => option.value),
  ]
}
