export function articlePlainText(value: Object | string | null): string {
  if (value === null) return '';
  const raw = typeof value === 'string' ? value : JSON.stringify(value);
  const pattern: RegExp = /"text"\s*:\s*"((?:\\.|[^"\\])*)"/g;
  const fragments: string[] = [];
  let match: RegExpExecArray | null = pattern.exec(raw);
  while (match !== null) {
    try {
      fragments.push(JSON.parse('"' + match[1] + '"') as string);
    } catch (_error) {
      fragments.push(match[1]);
    }
    match = pattern.exec(raw);
  }
  return fragments.length > 0 ? fragments.join('') : (typeof value === 'string' ? value : '');
}
