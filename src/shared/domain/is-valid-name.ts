// Expects the name already trimmed. Control characters (a line break, a NUL)
// and halves of a broken emoji have no place in a name, and some databases
// cannot store them.
export function isValidName(name: string, maxLength: number): boolean {
  return (
    name.length >= 1 &&
    name.length <= maxLength &&
    !/[\p{Cc}\p{Cs}]/u.test(name)
  );
}
