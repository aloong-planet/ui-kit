// otp-field::REQ-001/AC-07 and the boundary of group sizes in otp-field: the slots split into the app's groups only when
// every size is a whole number above 0 and the sizes add up to the field's length
export function groupsAddUp(length: number, sizes: readonly number[]): boolean {
  return (
    sizes.every((size) => Number.isInteger(size) && size > 0) &&
    sizes.reduce((sum, size) => sum + size, 0) === length
  )
}
