// Expects the name already trimmed. Control characters (a line break, a NUL)
// have no place in a name, and some databases refuse to store them.
export function isValidName(name: string, maxLength: number): boolean {
  return name.length >= 1 && name.length <= maxLength && !/\p{Cc}/u.test(name);
}
