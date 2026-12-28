import { DOMAINS } from '../data/domains';
import type { Paper } from '../types/paper';

// Keep the captions deliberately short enough to read on a phone-sized print.
export const plateQuestions: Record<string, string> = {
  '1706.03762': '读到一个词时，模型该把多少注意力分给句中的其他词？',
  W2125847683: '一个人能按规则写出正确的中文答复，就意味着他懂中文吗？',
  W2112349015: '一本书离开作者，到了不同的读者手里，会生出多少种意义？',
  W2096411220: '估计一件事发生的概率时，我们为何容易高估那些最先想起的例子？',
};

// Read the base palette without switching the live page out of dark mode.
function paperStyle() {
  for (const sheet of document.styleSheets) {
    try {
      for (const rule of sheet.cssRules) {
        if (
          rule instanceof CSSStyleRule &&
          rule.selectorText === ':root' &&
          rule.style.getPropertyValue('--ink')
        )
          return rule.style;
      }
    } catch {
      // A cross-origin stylesheet may be inaccessible to the CSSOM.
    }
  }
  return getComputedStyle(document.documentElement);
}

export async function downloadPlate(paper: Paper, art: HTMLCanvasElement, edition: number): Promise<void> {
  const canvas = document.createElement('canvas');
  // A fixed 9:11 print grid, independent of the viewport and device pixel ratio.
  canvas.width = 1800;
  canvas.height = 2200;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('浏览器无法生成图版');

  const theme = paperStyle();
  const token = (name: string) => theme.getPropertyValue('--' + name).trim();
  const brand = token('brand');
  const ink = token('ink');
  const mono = token('font-mono');
  const display = token('font-display');
  const sans = token('font-sans');
  const number = String(edition + 1).padStart(2, '0');
  const inset = parseFloat(token('space-12'));
  const width = 900 - 2 * inset;
  ctx.scale(2, 2);
  ctx.fillStyle = token('bg');
  ctx.fillRect(0, 0, 900, 1100);
  // Snapshot the drawing before waiting for fonts. Rotation may still be in progress.
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(art, 30, 91, 840, 630);

  await Promise.allSettled([display, mono, sans].map((family) => document.fonts.load('500 20px ' + family)));

  const rule = (y: number) => {
    ctx.fillStyle = token('stroke-strong');
    ctx.fillRect(inset, y, width, 1);
  };

  // Draw the same orbital mark as the masthead, in print coordinates.
  ctx.save();
  ctx.translate(inset + 16, 53);
  ctx.rotate((38 * Math.PI) / 180);
  ctx.strokeStyle = brand;
  ctx.lineWidth = 1.7;
  for (const x of [-7, -2.3, 2.3, 7]) {
    ctx.beginPath();
    ctx.ellipse(x, 0, 6, 14.5, 0, 0, 2 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
  ctx.font = '600 29px ' + display;
  ctx.fillStyle = ink;
  ctx.fillText('PaperLens', inset + 40, 63);
  ctx.textAlign = 'right';
  ctx.font = '500 15px ' + mono;
  ctx.fillStyle = brand;
  ctx.fillText('PLATE   ' + number + ' / 04', 900 - inset, 60);
  ctx.textAlign = 'left';
  rule(88);

  // A plate index with the current position marked in blue ink.
  rule(724);
  for (let i = 0; i < 4; i++) {
    const x = inset + (width * i) / 4;
    ctx.fillStyle = i === edition ? brand : token('stroke-strong');
    ctx.fillRect(x, 720, 1, 9);
    if (i === edition) ctx.fillRect(x, 723, width / 4, 3);
  }
  ctx.fillStyle = token('stroke-strong');
  ctx.fillRect(900 - inset, 720, 1, 9);

  const lines = paper.title.replace(/:\s+/, ':\n').split('\n');
  const size = lines.length > 1 ? 54 : 68;
  ctx.font = '450 ' + size + 'px ' + display;
  const longest = Math.max(...lines.map((line) => ctx.measureText(line).width));
  ctx.font = '450 ' + Math.min(size, (size * width) / longest) + 'px ' + display;
  ctx.fillStyle = ink;
  lines.forEach((line, i) => ctx.fillText(line, inset, 844 - (lines.length - 1 - i) * size, width));

  const authors = paper.authors.length > 3 ? paper.authors[0] + ' et al.' : paper.authors.join('  ·  ');
  const venue = paper.venue.replace(new RegExp(' ' + paper.year + '$'), '');
  ctx.font = '500 18px ' + sans;
  ctx.fillStyle = brand;
  ctx.fillText([authors, venue, paper.year].join('    /    '), inset, 889, width);
  ctx.fillStyle = ink;
  ctx.font = '400 23px ' + display;
  ctx.fillText(plateQuestions[paper.id] ?? paper.brief, inset, 969, width);

  rule(1018);
  ctx.fillStyle = token('ink-secondary');
  ctx.font = '400 15px ' + mono;
  ctx.fillText('paper.dadaohuifu.cn/#/paper/' + encodeURIComponent(paper.id), inset, 1060, width * 0.72);
  ctx.textAlign = 'right';
  ctx.font = '500 16px ' + sans;
  ctx.fillText(DOMAINS[paper.category].label, 900 - inset, 1060, width * 0.26);

  const image = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!image) throw new Error('浏览器无法保存图版');
  const link = document.createElement('a');
  link.download = 'PaperLens-' + number + '-' + paper.year + '.png';
  link.href = URL.createObjectURL(image);
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
