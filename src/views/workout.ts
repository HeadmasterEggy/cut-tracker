// 「训练」页：分部位展示动作，悬停/点击图片循环播放双帧动图，点击动作可记入本机「今天」页
import { S } from '../state';
import { $, esc, today, toast } from '../util';
import type { WorkoutExercise, WorkoutPlan } from '../types';

const DONE_KEY = 'cut-tracker-workout-done-v1';
let activePlanId = '';
let playTimer: number | null = null;
let playingEl: HTMLElement | null = null;

function loadDoneMap(): Record<string, string[]> {
  try {
    const raw = localStorage.getItem(DONE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed as Record<string, string[]>;
    }
  } catch (e) {}
  return {};
}

function saveDoneMap(map: Record<string, string[]>) {
  try { localStorage.setItem(DONE_KEY, JSON.stringify(map)); } catch (e) {}
}

export function exKey(planId: string, exId: string) {
  return `${planId}:${exId}`;
}

export interface DoneWorkoutItem {
  key: string;
  planId: string;
  group: string;
  name: string;
  sets: string;
}

export function getDoneKeys(ds: string): string[] {
  return loadDoneMap()[ds] || [];
}

export function getDoneWorkouts(ds: string): DoneWorkoutItem[] {
  const keys = getDoneKeys(ds);
  if (!keys.length) return [];
  const plans = S.workouts || [];
  const out: DoneWorkoutItem[] = [];
  for (const k of keys) {
    const [pid, eid] = k.split(':');
    const wp = plans.find(p => p.id === pid);
    const ex = wp?.exercises.find(e => e.id === eid);
    if (wp && ex) {
      out.push({ key: k, planId: wp.id, group: wp.group || wp.title, name: ex.name, sets: ex.sets });
    }
  }
  return out;
}

export function toggleDoneWorkout(key: string, ds = today()): boolean {
  const map = loadDoneMap();
  const list = map[ds] ? [...map[ds]] : [];
  const idx = list.indexOf(key);
  let added = false;
  if (idx >= 0) {
    list.splice(idx, 1);
  } else {
    list.push(key);
    added = true;
  }
  if (list.length) map[ds] = list; else delete map[ds];
  saveDoneMap(map);
  return added;
}

export function removeDoneWorkout(key: string, ds: string) {
  const map = loadDoneMap();
  const list = (map[ds] || []).filter(k => k !== key);
  if (list.length) map[ds] = list; else delete map[ds];
  saveDoneMap(map);
}

function stopAnim() {
  if (playTimer != null) { clearInterval(playTimer); playTimer = null; }
  if (playingEl) {
    playingEl.classList.remove('playing', 'f2');
    const tag = playingEl.querySelector<HTMLElement>('.wk-gif');
    if (tag) tag.textContent = 'GIF';
    playingEl = null;
  }
}

function startAnim(el: HTMLElement) {
  if (playingEl === el) return;
  stopAnim();
  if (!el.dataset.hasFrames) return;
  playingEl = el;
  el.classList.add('playing', 'f2');
  const tag = el.querySelector<HTMLElement>('.wk-gif');
  if (tag) tag.textContent = '▶ 演示中';
  playTimer = window.setInterval(() => {
    if (!playingEl || !playingEl.isConnected) { stopAnim(); return; }
    playingEl.classList.toggle('f2');
  }, 650);
}

function renderExercise(planId: string, ex: WorkoutExercise, idx: number, doneSet: Set<string>) {
  const k = exKey(planId, ex.id);
  const on = doneSet.has(k);
  const f1 = ex.frames?.[0] || ex.image || '';
  const f2 = ex.frames?.[1] || '';
  const hasAnim = Boolean(f1 && f2);
  const media = f1
    ? `<div class="wk-media${hasAnim ? ' animable' : ''}" ${hasAnim ? 'data-has-frames="1"' : ''} title="${hasAnim ? '悬停或点击播放动作演示' : ''}">
        <img class="wk-img-1" src="${esc(f1)}" alt="${esc(ex.name)}" loading="lazy">
        ${f2 ? `<img class="wk-img-2" src="${esc(f2)}" alt="" aria-hidden="true" loading="lazy">` : ''}
        <div class="wk-media-top">
          <span class="wk-badge focus">${esc(ex.focus)}</span>
          <span class="wk-idx">${String(idx + 1).padStart(2, '0')}</span>
        </div>
        <div class="wk-media-bot">
          <div class="wk-media-bl">
            <span class="wk-badge">${esc(ex.equipment)}</span>
            ${ex.rest ? `<span class="wk-badge">休息 ${esc(ex.rest)}</span>` : ''}
          </div>
          ${hasAnim ? `<span class="wk-badge wk-gif">GIF</span>` : ''}
        </div>
      </div>`
    : '';

  return `
    <article class="wk-ex${on ? ' on' : ''}" data-exk="${esc(k)}">
      ${media}
      <div class="wk-body">
        <div class="wk-ex-h">
          <div class="wk-ex-title">
            <h3>${esc(ex.name)}</h3>
            ${ex.en ? `<div class="wk-en">${esc(ex.en)}</div>` : ''}
          </div>
          <div class="wk-sets">${esc(ex.sets)}</div>
        </div>
        <div class="wk-act-row">
          <button type="button" class="wk-log-btn${on ? ' on' : ''}" data-wck="${esc(k)}" data-wname="${esc(ex.name)}" aria-pressed="${on}">
            ${on ? '✓ 今天已练' : '+ 记到今天'}
          </button>
          <details class="wk-more">
            <summary>要点${ex.avoid ? ' & 避坑' : ''}</summary>
            <ul class="wk-cues">
              ${ex.cues.map(c => `<li>${esc(c)}</li>`).join('')}
            </ul>
            ${ex.avoid ? `<div class="wk-avoid"><b>避坑：</b>${esc(ex.avoid)}</div>` : ''}
          </details>
        </div>
      </div>
    </article>`;
}

function renderPlan(wp: WorkoutPlan, doneSet: Set<string>) {
  const total = wp.exercises.length;
  const done = wp.exercises.filter(ex => doneSet.has(exKey(wp.id, ex.id))).length;
  const pct = total ? Math.round(done / total * 100) : 0;
  const notes = wp.notes?.length
    ? `<details class="wk-notes-d"><summary>训练提醒（点击查看）</summary><div class="wk-notes"><ul>${wp.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div></details>`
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
          <div class="wk-prog-h"><span>本部位今日已练</span><b>${done} / ${total}</b></div>
          <div class="wk-bar"><i style="width:${pct}%"></i></div>
        </div>
      </div>
      ${notes}
      <div class="wk-list">
        ${wp.exercises.map((ex, i) => renderExercise(wp.id, ex, i, doneSet)).join('')}
      </div>
    </div>`;
}

export function renderWorkout() {
  stopAnim();
  const plans = S.workouts || [];
  if (!plans.length) {
    $('wkList').innerHTML = `<div class="card rcp-empty"><div class="rcp-empty-i">🏋️</div><b>还没有训练计划</b><div class="muted">告诉 AI 想练什么部位就能加进来</div></div>`;
    return;
  }
  if (!activePlanId || !plans.some(p => p.id === activePlanId)) activePlanId = plans[0].id;
  const doneKeys = getDoneKeys(today());
  const doneSet = new Set(doneKeys);
  const cur = plans.find(p => p.id === activePlanId)!;

  const navHtml = `
    <div class="card wk-nav-card">
      <div class="wk-nav-h">
        <div class="wk-nav-tabs" role="tablist" aria-label="训练部位">
          ${plans.map(p => {
            const cnt = p.exercises.filter(e => doneSet.has(exKey(p.id, e.id))).length;
            return `<button type="button" class="wk-tab${p.id === activePlanId ? ' on' : ''}" data-wp="${esc(p.id)}" role="tab" aria-selected="${p.id === activePlanId}">
              <span>${esc(p.group || p.title)}</span>
              <small>${cnt ? `✓${cnt}` : p.exercises.length}</small>
            </button>`;
          }).join('')}
        </div>
        <div class="wk-nav-tip">悬停或点击动作图看动图 · 点「+ 记到今天」同步到主页（本机保存）${doneKeys.length ? ` · 今日共 <b>${doneKeys.length}</b> 个动作` : ''}</div>
      </div>
    </div>`;

  $('wkList').innerHTML = navHtml + renderPlan(cur, doneSet);
}

export function initWorkout() {
  const root = $('wkList');

  root.addEventListener('pointerenter', e => {
    if ((e as PointerEvent).pointerType === 'touch') return;
    const m = (e.target as Element).closest<HTMLElement>('.wk-media[data-has-frames]');
    if (m) startAnim(m);
  }, true);

  root.addEventListener('pointerleave', e => {
    if ((e as PointerEvent).pointerType === 'touch') return;
    const m = (e.target as Element).closest<HTMLElement>('.wk-media[data-has-frames]');
    if (m && playingEl === m) stopAnim();
  }, true);

  root.onclick = e => {
    const tab = (e.target as Element).closest<HTMLElement>('[data-wp]');
    if (tab) {
      activePlanId = tab.dataset.wp!;
      renderWorkout();
      return;
    }
    const ck = (e.target as Element).closest<HTMLElement>('[data-wck]');
    if (ck) {
      const k = ck.dataset.wck!;
      const name = ck.dataset.wname || '该动作';
      const added = toggleDoneWorkout(k);
      renderWorkout();
      toast(added ? `已记入今天：${name}` : `已取消：${name}`);
      return;
    }
    const media = (e.target as Element).closest<HTMLElement>('.wk-media[data-has-frames]');
    if (media) {
      if (playingEl === media) stopAnim(); else startAnim(media);
    }
  };
}
