// Telefondaki puan tabloları.
import { ROLES } from '../config.js';
import { uid } from '../state.js';
import { pointReasons, standings } from '../game/score.js';
import { escapeHtml, setHtml } from './dom.js';

const rowHtml = (id, name, note, value) => `
  <div class="score-row ${id === uid ? 'me' : ''}">
    <div><b>${escapeHtml(name)}</b><small>${escapeHtml(note)}</small></div>
    <span>${escapeHtml(value)}</span>
  </div>
`;

// Kim hangi roldeydi ve neden kaç puan aldı.
export function renderMatchPoints(el, points, list) {
  const rows = list.filter(p => points && points[p.id])
    .sort((a, b) => points[b.id].total - points[a.id].total || a.name.localeCompare(b.name, 'tr'));
  setHtml(el, rows.map(p => rowHtml(p.id, ROLES[p.role] ? `${p.name} (${ROLES[p.role].short})` : p.name, pointReasons(points[p.id]).join(' • ') || 'Puan yok', `+${Number(points[p.id].total)}`)).join(''));
}

export function renderStandings(el, scores) {
  setHtml(el, standings(scores).map(s => rowHtml(s.id, `${s.rank}. ${s.name}`, `${s.wins} galibiyet`, s.total)).join(''));
}
