import {
  ArrowUpRight,
  Bookmark,
  CornerDownLeft,
  Focus,
  Globe2,
  Library,
  Orbit,
  Search,
  X,
} from 'lucide-react';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CATALOG_PAPERS } from '../data/catalog';
import { useLibrary } from '../hooks/useLibrary';
import type { GraphCommands, Shortcut } from '../hooks/useQuickAccess';
import type { RouteState, Paper } from '../types/paper';
import { scorePaperMatch } from '../utils/search';
import '../styles/quick.css';

interface Props {
  graph: GraphCommands | null;
  actions: Shortcut[];
  navigate: (route: RouteState) => void;
  close: () => void;
}

interface Result extends Shortcut {
  group: string;
  detail?: string;
  icon: typeof Search;
}

function rank(papers: Paper[], term: string, limit: number) {
  if (!term) return papers.slice(0, limit);
  return papers
    .map((paper) => ({
      paper,
      score: paper.year.toString() === term ? 140 : scorePaperMatch(paper, term),
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ paper }) => paper);
}

export default function QuickSearch({ graph, actions, navigate, close }: Props) {
  const saved = useLibrary();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState('');
  const [cursor, setCursor] = useState(0);
  const query = value.trim();
  const rows = useMemo(() => {
    const results: Result[] = [];
    const seen = new Set<string>();
    function add(papers: Paper[], group: string, icon: Result['icon'], limit: number) {
      for (const p of rank(
        papers.filter((p) => !seen.has(p.id)),
        query,
        limit
      )) {
        seen.add(p.id);
        results.push({
          label: p.digest?.titleZh || p.title,
          group,
          icon,
          detail: [p.authors[0], p.year, p.digest ? p.title : p.venue].filter(Boolean).join(' · '),
          run: () =>
            graph && group === '图中定位' ? graph.locate(p.id) : navigate({ page: 'paper', id: p.id }),
        });
      }
    }
    const shortcuts = [...(graph?.actions ?? []), ...actions]
      .filter(
        ({ label, words }) =>
          !query || (label + ' ' + (words || '')).toLowerCase().includes(query.toLowerCase())
      )
      .map((item) => ({ ...item, group: '快捷操作', icon: ArrowUpRight }));
    if (query) {
      if (graph) add(graph.papers, '图中定位', Focus, 6);
      results.push(...shortcuts);
      add(saved, '我的收藏', Bookmark, 5);
      add(CATALOG_PAPERS, '文献目录', Library, 6);
      results.push({
        label: '在线检索 “' + query + '”',
        group: '学术检索',
        icon: Globe2,
        detail: 'Crossref · DOAJ · Europe PMC',
        run: () => {
          window.location.hash = '#/explore?q=' + encodeURIComponent(query) + '&source=online';
        },
      });
    } else {
      if (graph) add(graph.papers, '图中定位', Focus, 3);
      else add(saved, '最近收藏', Bookmark, 3);
      results.push(...shortcuts);
      if (!graph && !saved.length) add(CATALOG_PAPERS, '精选星图', Orbit, 3);
    }
    return results;
  }, [query, graph, saved, navigate, actions]);

  const index = Math.min(cursor, rows.length - 1);
  const active = rows[index];
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    input.current?.focus();
    const leave = () => close();
    window.addEventListener('hashchange', leave);
    return () => {
      window.removeEventListener('hashchange', leave);
      el.close();
    };
  }, [close]);
  const keyboard = useRef(true);
  useLayoutEffect(() => {
    if (keyboard.current) document.getElementById('quick-' + index)?.scrollIntoView({ block: 'nearest' });
  }, [index, query]);

  function pick(row: Result) {
    dialog.current?.close();
    close();
    row.run();
  }
  return (
    <dialog
      ref={dialog}
      aria-label="快捷查找"
      className="quick"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.nativeEvent.isComposing) return;
        if (e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
          e.preventDefault();
          close();
        }
      }}
    >
      <div className="quick-content">
        <div className="quick-bar">
          <Search size={20} />
          <input
            type="text"
            role="combobox"
            ref={input}
            autoComplete="off"
            aria-controls="quick-list"
            aria-expanded="true"
            aria-autocomplete="list"
            aria-label="查找论文或操作"
            aria-activedescendant={active ? 'quick-' + index : undefined}
            placeholder={graph ? '查找图中论文、作者或操作' : '搜索标题、作者、年份或操作'}
            value={value}
            onChange={(e) => {
              keyboard.current = true;
              setValue(e.target.value);
              setCursor(0);
            }}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === 'Enter' && active) {
                e.preventDefault();
                pick(active);
              }
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                keyboard.current = true;
                setCursor((index + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length);
              }
            }}
          />
          <button onClick={close} aria-label="关闭快捷查找">
            <X size={18} />
          </button>
        </div>
        <div id="quick-list" role="listbox" aria-label="查找结果" className="quick-body">
          {rows.map((row, i) => (
            <div key={row.group + i} role="presentation">
              {row.group !== rows[i - 1]?.group && (
                <div aria-hidden="true" className="quick-label">
                  {row.group}
                </div>
              )}
              <button
                role="option"
                id={'quick-' + i}
                aria-selected={i === index}
                aria-label={row.group + ' ' + row.label}
                title={row.label}
                tabIndex={-1}
                onMouseMove={() => {
                  keyboard.current = false;
                  setCursor(i);
                }}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(row)}
              >
                <row.icon size={17} strokeWidth={1.6} />
                <span>
                  {row.label}
                  {row.detail && <small>{row.detail}</small>}
                </span>
                {i === index && <CornerDownLeft size={14} />}
              </button>
            </div>
          ))}
        </div>
        <div className="quick-foot">
          <span>↑ ↓ 选择</span>
          <span>↵ 打开</span>
          <span>Esc 关闭</span>
        </div>
      </div>
    </dialog>
  );
}
