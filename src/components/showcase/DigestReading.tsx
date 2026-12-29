import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { memo, useMemo, useState } from 'react';
import { getPaperById } from '../../data/catalog';
import { EDITION_DATE, topicsFor } from '../../data/edition';
import { DOMAINS } from '../../data/domains';
import { buildHash } from '../../hooks/useHashRouter';
import type { Paper } from '../../types/paper';
import { buildCuratedStarNodes } from '../../utils/search';

function Authors({ names }: { names: string[] }) {
  const [expanded, setExpanded] = useState(false);
  const more = names.length > 4;
  return (
    <div className="digest-authors">
      <span>{(more ? names.slice(0, 3) : names).join(' · ')}</span>
      {more && (
        <button aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>
          {expanded ? '收起作者名单' : '查看全部 ' + names.length + ' 位作者'}
        </button>
      )}
      {expanded && <div>{names.slice(3).join(' · ')}</div>}
    </div>
  );
}

function nextReadings(paper: Paper) {
  const { references, topics } = paper.digest!;
  const related = buildCuratedStarNodes(paper).map(({ paper }) => paper);
  // A reference can fall outside the graph's fourteen visible neighbors.
  const sameTopic = related.filter((work) => topicsFor(work.id).some((topic) => topics.includes(topic)));
  const pool = [...references.map(getPaperById), ...sameTopic, ...related];
  const unique = new Map<string, Paper>();
  for (const work of pool) {
    if (work && work.id !== paper.id) unique.set(work.id, work);
    if (unique.size === 3) break;
  }
  return [...unique.values()];
}

export const DigestReading = memo(function DigestReading({ paper }: { paper: Paper }) {
  const { titleZh, question, topics, references } = paper.digest!;
  const related = useMemo(() => nextReadings(paper), [paper]);
  return (
    <article className="digest">
      <header id="reading-0">
        <div className="digest-imprint">
          <span>{DOMAINS[paper.category].label}</span>
          <time dateTime={paper.date}>{paper.year}</time>
          <span>{paper.venue}</span>
        </div>
        <h1>{titleZh}</h1>
        <p className="digest-original">{paper.title}</p>
        <Authors names={paper.authors} />
        <p className="digest-lead">{paper.brief}</p>
      </header>

      <section id="reading-1" className="digest-note">
        <h2>解读</h2>
        <p>{paper.intuition}</p>
      </section>
      <section id="reading-2" className="digest-note digest-question">
        <h2>思考</h2>
        <p>{question}</p>
      </section>

      <section id="reading-3" className="digest-further">
        <div className="digest-heading">
          <h2>延伸阅读</h2>
          {topics.length > 0 && (
            <nav aria-label="对读专题">
              {topics.map((topic) => (
                <a href={'#/explore?topic=' + encodeURIComponent(topic)} key={topic}>
                  {topic} <ArrowRight size={14} aria-hidden="true" />
                </a>
              ))}
            </nav>
          )}
        </div>
        {related.map((work) => (
          <a
            key={work.id}
            className="digest-work"
            href={buildHash({ page: 'paper', id: work.id, read: true })}
          >
            <time>{work.year}</time>
            <div>
              <strong>{work.digest?.titleZh || work.title}</strong>
              <p>
                {references.includes(work.id) && <span>本文引用</span>}
                {work.authors[0]}
                {work.authors.length > 1 && ' 等'} · {work.venue}
              </p>
            </div>
            <ArrowRight size={17} aria-hidden="true" />
          </a>
        ))}
      </section>

      <footer>
        {paper.doi && (
          <a href={'https://doi.org/' + paper.doi} target="_blank" rel="noreferrer">
            DOI {paper.doi} <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        )}
        <span>
          Crossref 累计被引 {paper.cites.toLocaleString()} 次 · {EDITION_DATE} 快照
        </span>
      </footer>
    </article>
  );
});
