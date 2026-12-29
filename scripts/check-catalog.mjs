// Check the shipped data, graph and search offline. Only Vite's module loader is needed.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const app = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
});
try {
  const { CATALOG_PAPERS: papers, PAPER_MAP } = await app.ssrLoadModule('/src/data/catalog.ts');
  const { TOPICS, ADDITIONS } = await app.ssrLoadModule('/src/data/edition.ts');
  const { DOMAINS, OPENALEX_DISCIPLINES } = await app.ssrLoadModule('/src/data/domains.ts');
  const { buildCuratedStarNodes, scorePaperMatch } = await app.ssrLoadModule('/src/utils/search.ts');
  const { buildHash, parseHash } = await app.ssrLoadModule('/src/hooks/useHashRouter.ts');
  const seen = new Set();
  const titles = new Set();
  let links = 0;
  assert.equal(Object.keys(PAPER_MAP).length, papers.length, 'Duplicate paper ID');
  for (const [topic, members] of Object.entries(TOPICS)) {
    assert.ok(topic && members.length >= 2 && members.length === new Set(members).size, topic);
    for (const id of members) assert.ok(PAPER_MAP[id], 'Unknown paper in ' + topic + ' / ' + id);
  }
  for (const p of papers) {
    assert.ok(DOMAINS[p.category], p.category);
    const key = p.title.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
    assert.ok(key && !titles.has(key), p.title);
    titles.add(key);
    if (p.doi) {
      const doi = p.doi.toLowerCase();
      assert.ok(!seen.has(doi), doi);
      seen.add(doi);
    }
    const nodes = buildCuratedStarNodes(p);
    assert.ok(nodes.length > 0, 'Unconnected paper ' + p.id);
    assert.equal(new Set(nodes.map((n) => n.id)).size, nodes.length, p.id);
    assert.ok(
      nodes.every((n) => n.id !== p.id && PAPER_MAP[n.id] && n.label),
      p.id
    );
    if (!p.digest) continue;
    assert.equal(parseHash(buildHash({ page: 'paper', id: p.id, read: true })).id, p.id);
    assert.equal(p.absUrl, 'https://doi.org/' + p.doi);
    assert.equal(p.id, 'doi:' + p.doi.toLowerCase());
    assert.ok(p.authors.length && p.venue && p.year === Number(p.date.slice(0, 4)), p.id);
    assert.ok(p.digest.titleZh && p.brief && p.intuition && p.digest.question, p.id);
    assert.ok(p.digest.topics.length && nodes.length >= 3, p.id);
    assert.ok(Number.isInteger(p.cites) && p.cites >= 0, p.id);
    assert.ok(!p.pdfUrl?.includes('arxiv.org'), p.id);
    for (const q of [p.absUrl, p.digest.titleZh]) {
      const score = scorePaperMatch(p, q);
      assert.ok(score > 0 && papers.every((other) => scorePaperMatch(other, q) <= score), q);
    }
    for (const ref of p.digest.references) {
      assert.ok(PAPER_MAP[ref]?.doi && ref !== p.id, ref);
      assert.ok(
        nodes.some((n) => n.id === ref && n.label.includes('Crossref')),
        ref
      );
      links++;
    }
  }
  console.log({
    papers: papers.length,
    additions: ADDITIONS.length,
    disciplines: OPENALEX_DISCIPLINES.length - 1,
    topics: Object.keys(TOPICS).length,
    matchedReferences: links,
  });
} finally {
  await app.close();
}
