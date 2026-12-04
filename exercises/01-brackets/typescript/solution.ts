const OPENER_FOR = new Map([
  [")", "("],
  ["]", "["],
  ["}", "{"],
]);

export function isBalanced(s: string): boolean {
  const stack: string[] = [];
  for (const ch of s) {
    if (ch === "(" || ch === "[" || ch === "{") {
      stack.push(ch);
      continue;
    }
    const opener = OPENER_FOR.get(ch);
    if (opener !== undefined && stack.pop() !== opener) return false;
  }
  return stack.length === 0;
}
