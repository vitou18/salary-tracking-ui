import { describe, expect, it } from 'vitest';
import en from './en.json';
import km from './km.json';

const keys = (o: object, prefix = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) =>
    typeof v === 'object' && v !== null ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );

/** Plural forms differ by language (English: _one, _other; Khmer: _other only). */
const base = (list: string[]) =>
  [...new Set(list.map((k) => k.replace(/_(zero|one|two|few|many|other)$/, '')))].sort();

describe('translations', () => {
  it('km.json has exactly the keys of en.json', () => {
    expect(base(keys(km))).toEqual(base(keys(en)));
  });

  it('every plural key has its "other" form in both languages', () => {
    for (const list of [keys(en), keys(km)]) {
      for (const k of list.filter((x) => /_(zero|one|two|few|many)$/.test(x)))
        expect(list).toContain(k.replace(/_[a-z]+$/, '_other'));
    }
  });
});
