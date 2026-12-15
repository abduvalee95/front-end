// Match the billing parser without rounding through a JavaScript number.
export function isCoursePrice(value: string): boolean {
  return /^\d+(\.\d+)?$/.test(value.trim());
}
