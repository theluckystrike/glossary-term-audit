import { describe, expect, it } from 'vitest';
import vectors from './vectors/glossary-term-audit.json';
import { audit, containsTerm, declaredPairs, loadGlossary, proseBlocks, readCsv, type Options } from '../src/audit';
describe('Acceptance vectors', () => {
    for (const c of vectors.cases)
        it(c.name, () => { const [s, t, csv, options] = c.args; expect(audit(s as string, t as string, csv as string, options as Options | undefined)).toMatchObject(c.expected); });
});
describe('CSV and pair declarations', () => {
    it('reads a newline inside a quoted field and tracks the next row', () => { expect(readCsv('a,b\n"two\nlines",x\ny,z')).toEqual([{ cells: ['a', 'b'], row: 1 }, { cells: ['two\nlines', 'x'], row: 2 }, { cells: ['y', 'z'], row: 4 }]); });
    it('rejects trailing text after a quoted field', () => { expect(() => readCsv('"a"b,c')).toThrow('text after'); });
    it('rejects a quote in unquoted text', () => { expect(() => readCsv('a"b,c')).toThrow('unexpected quote'); });
    it('does not silently reinterpret headers', () => { expect(() => loadGlossary('approved,source,forbidden')).toThrow('headers'); });
    it('reads declared pair paths with commas', () => { expect(declaredPairs('source,target\n"a,b.md",c.md')).toEqual([{ source: 'a,b.md', target: 'c.md', row: 2 }]); });
    it('normalizes Windows backslashes in declared pair paths', () => { expect(declaredPairs('source,target\r\nen\\Source.md,fr\\Target.md')).toEqual([{ source: 'en/Source.md', target: 'fr/Target.md', row: 2 }]); });
    it('rejects parent paths', () => { expect(() => declaredPairs('source,target\n../a.md,b.md')).toThrow('parent paths'); });
    it('rejects missing target paths', () => { expect(() => declaredPairs('source,target\na.md,')).toThrow('two note paths'); });
});
describe('Defensive edge cases', () => {
    it('strips UTF-8 BOM before YAML front matter and CRLF prose', () => {
        const md = '\uFEFF---\r\ntitle: Test\r\n---\r\npump runs\r\n\r\nsecond block';
        expect(proseBlocks(md)).toEqual([{ text: 'pump runs', line: 3 }, { text: 'second block', line: 5 }]);
    });
    it('strips UTF-8 BOM at the start of prose without front matter', () => {
        const r = audit('\uFEFFpump', '\uFEFFpompe', '\uFEFFsource,approved,forbidden\r\npump,pompe,pompa');
        expect(r.error).toBeNull();
        expect(r.findings).toEqual([]);
    });
    it('handles nullish or empty inputs safely', () => {
        expect(readCsv(null as unknown as string)).toEqual([]);
        expect(proseBlocks(undefined as unknown as string)).toEqual([]);
        expect(containsTerm('', 'pump', { wholeTerm: true, ignoreCase: true })).toBe(false);
        expect(containsTerm(null as unknown as string, 'pump', { wholeTerm: true, ignoreCase: true })).toBe(false);
        expect(containsTerm('pump', undefined as unknown as string, { wholeTerm: true, ignoreCase: true })).toBe(false);
    });
});
