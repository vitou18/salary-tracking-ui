import { describe, expect, it } from 'vitest';
import en from './en.json';
import km from './km.json';

const keys = (o: object, prefix = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) =>
    typeof v === 'object' && v !== null ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );

describe('translations', () => {
  it('km.json has exactly the keys of en.json', () => {
    expect(keys(km).sort()).toEqual(keys(en).sort());
  });
});
