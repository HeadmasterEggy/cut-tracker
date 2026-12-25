// 「训练」页：以图片为主展示 data/log.json 里的训练动作，要点折叠收起，打卡状态只在当前页面生效
import { S } from '../state';
import { $, esc } from '../util';
import type { WorkoutExercise, WorkoutPlan } from '../types';

const doneEx = new Set<string>();

function exKey(planId: string, exId: string) {
  return `${planId}:${exId}`;
}

function renderExercise(planId: string, ex: WorkoutExercise, idx: number) {
  const k = exKey(planId, ex.id);
  const on = doneEx.has(k);
  const media = ex.image
    ? `<div class="wk-media">
        <img src="${esc(ex.image)}" alt="${esc(ex.name)}" loading="lazy">
        <div class="wk-media-top">
          <span class="wk-badge focus">${esc(ex.focus)}</span>
          <button type="button" class="wk-check" data-wck="${esc(k)}" aria-pressed="${on}" aria-label="标记完成">
            <span class="wk-box">${on ? '✓' : String(idx + 1).padStart(2, '0')}</span>
          </button>
        </div>
        <div class="wk-media-bot">
          <span class="wk-badge">${esc(ex.equipment)}</span>
          ${ex.rest ? `<span class="wk-badge">休息 ${esc(ex.rest)}</span>` : ''}
        </div>
      </div>`
    : '';

  return `
    <article class="wk-ex${on ? ' on' : ''}" data-exk="${esc(k)}">
      ${media}
      <div class="wk-body">
        <div class="wk-ex-h">
          ${!ex.image ? `<button type="button" class="wk-check" data-wck="${esc(k)}" aria-pressed="${on}" aria-label="标记完成">
            <span class="wk-box">${on ? '✓' : String(idx + 1).padStart(2, '0')}</span>
          </button>` : ''}
          <div class="wk-ex-title">
            <h3>${esc(ex.name)}</h3>
            ${ex.en ? `<div class="wk-en">${esc(ex.en)}</div>` : ''}
          </div>
          <div class="wk-sets">${esc(ex.sets)}</div>
        </div>
        <details class="wk-more">
          <summary>动作要点${ex.avoid ? ' & 避坑' : ''}</summary>
          <ul class="wk-cues">
            ${ex.cues.map(c => `<li>${esc(c)}</li>`).join('')}
          </ul>
          ${ex.avoid ? `<div class="wk-avoid"><b>避坑：</b>${esc(ex.avoid)}</div>` : ''}
        </details>
      </div>
    </article>`;
}

function renderPlan(wp: WorkoutPlan) {
  const total = wp.exercises.length;
  const done = wp.exercises.filter(ex => doneEx.has(exKey(wp.id, ex.id))).length;
  const pct = total ? Math.round(done / total * 100) : 0;
  const notes = wp.notes?.length
    ? `<details class="wk-notes-d"><summary>护腰提醒（点击查看）</summary><div class="wk-notes"><ul>${wp.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div></details>`
    : '';

  return `
    <div class="card wk-card">
      <div class="wk-head">
        <div>
          <div class="wk-title-row">
            <h2>${esc(wp.title)}</h2>
            ${wp.duration ? `<span class="rcp-pill">${esc(wp.duration)}</span>` : ''}
          </div>
          ${wp.subtitle ? `<p class="wk-sub">${esc(wp.subtitle)}</p>` : ''}
        </div>
        <div class="wk-prog-w">
          <div class="wk-prog-h"><span>本次打卡</span><b>${done} / ${total}</b></div>
          <div class="wk-bar"><i style="width:${pct}%"></i></div>
        </div>
      </div>
      ${notes}
      <div class="wk-list">
        ${wp.exercises.map((ex, i) => renderExercise(wp.id, ex, i)).join('')}
      </div>
    </div>`;
}

export function renderWorkout() {
  const list = S.workouts || [];
  $('wkList').innerHTML = list.length
    ? list.map(renderPlan).join('')
    : `<div class="card rcp-empty"><div class="rcp-empty-i">🏋️</div><b>还没有训练计划</b><div class="muted">告诉 AI 想练什么部位就能加进来</div></div>`;
}

export function initWorkout() {
  $('wkList').onclick = e => {
    const b = (e.target as Element).closest<HTMLElement>('[data-wck]'); if (!b) return;
    const k = b.dataset.wck!;
    if (doneEx.has(k)) doneEx.delete(k); else doneEx.add(k);
    renderWorkout();
  };
}
