// 「菜谱」页：只读展示 data/log.json 里的减脂菜谱，备菜勾选只在当前页面生效
import { S } from '../state';
import { $, $in, esc } from '../util';
import type { Recipe, RecipeIngredient } from '../types';

let activeTag = '';
const checked = new Set<string>();

function ingKey(recipeId: string, group: string, idx: number) {
  return `${recipeId}:${group}:${idx}`;
}

function renderCheckList(recipeId: string, group: string, title: string, items: RecipeIngredient[]) {
  if (!items.length) return '';
  const done = items.filter((_, i) => checked.has(ingKey(recipeId, group, i))).length;
  return `
    <div class="rcp-group">
      <div class="rcp-gh">
        <h3>${esc(title)}</h3>
        <span class="rcp-count${done === items.length ? ' ok' : ''}">${done} / ${items.length}</span>
      </div>
      <ul class="rcp-ings">
        ${items.map((it, i) => {
          const k = ingKey(recipeId, group, i);
          const on = checked.has(k);
          return `<li><button type="button" class="rcp-ing${on ? ' on' : ''}" data-ck="${esc(k)}" aria-pressed="${on}">
            <span class="rcp-box" aria-hidden="true">${on ? '✓' : ''}</span>
            <span class="rcp-in">${esc(it.name)}</span>
            <span class="rcp-ia">${esc(it.amount)}</span>
          </button></li>`;
        }).join('')}
      </ul>
    </div>`;
}

function renderCard(r: Recipe) {
  const tags = (r.tags || []).map(t => `<span class="rcp-tag">${esc(t)}</span>`).join('');
  const meta = [
    r.time ? `<span class="rcp-meta-i">⏱ ${esc(r.time)}</span>` : '',
    r.servings ? `<span class="rcp-meta-i">🍽 ${esc(r.servings)}</span>` : '',
    `<span class="rcp-meta-i">📝 ${r.steps.length} 步</span>`,
  ].filter(Boolean).join('');
  const tips = r.tips?.length
    ? `<div class="rcp-tips"><div class="rcp-tips-h">小贴士</div><ul>${r.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`
    : '';

  return `
    <article class="card rcp-card" data-rid="${esc(r.id)}">
      <div class="rcp-hero">
        <div class="rcp-media">
          ${r.image
            ? `<img src="${esc(r.image)}" alt="${esc(r.title)}" loading="lazy">`
            : `<div class="rcp-noimg"><span>🍲</span></div>`}
          <div class="rcp-scrim"></div>
          ${tags ? `<div class="rcp-tags">${tags}</div>` : ''}
          <div class="rcp-hero-cap">
            <h2>${esc(r.title)}</h2>
            ${r.subtitle ? `<p>${esc(r.subtitle)}</p>` : ''}
          </div>
        </div>
        <div class="rcp-meta">
          <div class="rcp-meta-l">${meta}</div>
          ${r.source ? `<div class="rcp-src">来源：${esc(r.source)}</div>` : ''}
        </div>
      </div>
      <div class="rcp-body">
        <div class="rcp-prep">
          ${renderCheckList(r.id, 'ing', '食材', r.ingredients)}
          ${r.seasonings?.length ? renderCheckList(r.id, 'sea', '调料', r.seasonings) : ''}
        </div>
        <div class="rcp-steps-w">
          <div class="rcp-gh"><h3>做法步骤</h3><span class="rcp-count">${r.steps.length} 步</span></div>
          <ol class="rcp-steps">
            ${r.steps.map((st, i) => `
              <li>
                <span class="rcp-sno">${String(i + 1).padStart(2, '0')}</span>
                <p>${esc(st)}</p>
              </li>`).join('')}
          </ol>
          ${tips}
        </div>
      </div>
    </article>`;
}

export function renderRecipes() {
  const all = S.recipes || [];
  const q = $in('rcpSearch').value.trim().toLowerCase();
  const tags = Array.from(new Set(all.flatMap(r => r.tags || [])));
  if (activeTag && !tags.includes(activeTag)) activeTag = '';

  $('rcpCount').textContent = all.length ? `共 ${all.length} 道` : '暂无';
  const chipsEl = $('rcpTags');
  chipsEl.hidden = tags.length === 0;
  chipsEl.innerHTML = [`<button type="button" class="chip${!activeTag ? ' on' : ''}" data-tag="">全部</button>`]
    .concat(tags.map(t => `<button type="button" class="chip${activeTag === t ? ' on' : ''}" data-tag="${esc(t)}">${esc(t)}</button>`))
    .join('');

  const list = all.filter(r => {
    if (activeTag && !(r.tags || []).includes(activeTag)) return false;
    if (!q) return true;
    const hay = [
      r.title, r.subtitle || '', r.source || '',
      ...(r.tags || []),
      ...r.ingredients.map(i => i.name),
      ...(r.seasonings || []).map(i => i.name),
    ].join(' ').toLowerCase();
    return hay.includes(q);
  });

  $('rcpList').innerHTML = list.length
    ? list.map(renderCard).join('')
    : `<div class="card rcp-empty"><div class="rcp-empty-i">🍲</div><b>${all.length ? '没找到匹配的菜谱' : '还没有收录菜谱'}</b><div class="muted">${all.length ? '换个关键词或标签试试' : '把食谱截图发给 Claude 就能收进来'}</div></div>`;
}

export function initRecipes() {
  $in('rcpSearch').oninput = () => renderRecipes();
  $('rcpTags').onclick = e => {
    const b = (e.target as Element).closest<HTMLElement>('[data-tag]'); if (!b) return;
    activeTag = b.dataset.tag || '';
    renderRecipes();
  };
  $('rcpList').onclick = e => {
    const b = (e.target as Element).closest<HTMLElement>('[data-ck]'); if (!b) return;
    const k = b.dataset.ck!;
    if (checked.has(k)) checked.delete(k); else checked.add(k);
    renderRecipes();
  };
}
