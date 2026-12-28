import { describe, expect, it } from 'vitest';
import { issueLink, REPO } from '../src/ansicht/rueckmeldung';

describe('Rückmeldung auf GitHub', () => {
  const lies = (l: string | null) => new URL(l!).searchParams;
  it('Ohne Angabe beim Bauen gibt es kein Ziel', () => expect(REPO).toBeNull());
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
