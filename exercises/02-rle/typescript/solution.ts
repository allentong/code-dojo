export function encode(s: string): string {
  const parts: string[] = [];
  let start = 0;
  while (start < s.length) {
    let end = start + 1;
    while (end < s.length && s[end] === s[start]) end++;
    parts.push(`${end - start}${s[start]}`);
    start = end;
  }
  return parts.join("");
}

export function decode(s: string): string {
  const parts: string[] = [];
  let count = 0;
  for (const ch of s) {
    if (ch >= "0" && ch <= "9") {
      count = count * 10 + Number(ch);
    } else {
      parts.push(ch.repeat(count));
      count = 0;
    }
  }
  return parts.join("");
}
