import { afterEach, describe, expect, it, vi } from 'vitest';
import { DIENST, issueLink, post, REPO, schicke } from '../src/ansicht/rueckmeldung';

describe('Rückmeldung auf GitHub', () => {
  const lies = (l: string | null) => new URL(l!).searchParams;
  it('Ohne Angabe beim Bauen gibt es kein Ziel', () => expect([REPO, DIENST]).toEqual([null, null]));
  it('Titel sagt Lob oder Kritik, der Text kommt unverändert an', () => {
    const q = lies(issueLink('a/b', false, 'Zu laut & „grell“\n#2', 'Tag 1', 'plan: 1,2'));
    expect(q.get('title')).toBe('Kritik: Zu laut & „grell“');
    expect(q.get('body')).toContain('Zu laut & „grell“\n#2');
    expect(q.get('body')).toContain('plan: 1,2');
    expect([...q.keys()]).toEqual(['title', 'body']);
  });
  it('Wird die Adresse zu lang, fällt erst die Liste der Flächen weg, dann gibt es keine', () => {
    const q = lies(issueLink('a/b', true, 'gut', 'Tag 1', 'x'.repeat(8000)));
    expect(q.get('body')).not.toContain('xxx');
    expect(issueLink('a/b', true, 'ü'.repeat(2000), 'Tag 1', '')).toBeNull();
  });
});

describe('Zettel ohne Konto', () => {
  const zettel = { lob: true, text: ' gut\nmehr ', wo: 'Tag 1', bild: 'data:image/jpeg;base64,AAAA' };
  afterEach(() => vi.unstubAllGlobals());
  it('schickt genau die vereinbarten Felder', () => {
    expect(post(zettel)).toEqual({ kind: 'feedback', typ: 'lob', titel: 'gut', text: 'gut\nmehr', zustand: 'Tag 1', bild: zettel.bild });
    expect(post({ ...zettel, lob: false, text: '', bild: null })).toEqual({ kind: 'feedback', typ: 'kritik', titel: 'Ohne Worte, siehe Bild', text: '', zustand: 'Tag 1' });
  });
  it('lässt weg, was der Dienst ablehnen würde', () => {
    expect(post({ ...zettel, bild: 'data:image/png;base64,AAAA' })).not.toHaveProperty('bild');
    expect(post({ ...zettel, bild: zettel.bild + 'A'.repeat(2_000_000) })).not.toHaveProperty('bild');
  });
  it('sagt nur dann ok, wenn der Zettel wirklich angekommen ist', async () => {
    const mit = async (a: () => Promise<Response>) => { vi.stubGlobal('fetch', a); return schicke('https://a.invalid/b', zettel); };
    expect(await mit(async () => Response.json({ ok: true }))).toBe('ok');
    expect(await mit(async () => Response.json({ ok: false }))).toBe('weg');
    expect(await mit(async () => new Response('<html>', { status: 200 }))).toBe('weg');
    expect(await mit(async () => new Response('', { status: 503 }))).toBe('weg');
    expect(await mit(async () => new Response('', { status: 429 }))).toBe('voll');
    expect(await mit(async () => { throw new TypeError('offline'); })).toBe('weg');
  });
});
