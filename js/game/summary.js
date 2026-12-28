import { ROLES } from '../config.js';
import { state, alivePlayers } from '../state.js';
import { pushSummary } from '../services/sync.js';
import { $ } from '../ui/dom.js';

// Tahtaya giden veri. Yaşayan oyuncuların rolü oyun bitene kadar gönderilmez.
function buildBoardPayload(opts) {
  const aliveCount = alivePlayers().length;
  return {
    day: state.round,
    phaseLabel: opts.phaseLabel || `GÜN ${state.round}`,
    headline: opts.headline || `GÜN ${state.round}`,
    detail: opts.detail || '',
    winner: opts.winner || null,
    good: opts.good !== false,
    showVotes: Boolean(opts.showVotes),
    passVotes: opts.passVotes || 0,
    ejected: opts.ejected || null,
    aliveCount,
    deadCount: state.players.length - aliveCount,
    players: state.players.map(p => ({
      name: p.name,
      alive: p.alive,
      status: p.status || 'ONLINE',
      photo: p.photo || '',
      votes: opts.showVotes ? (state.voteTallies[p.id] || 0) : 0,
      role: (!p.alive || opts.winner) ? ROLES[p.role].label : ''
    })),
    updatedAt: Date.now()
  };
}

export function publishToBoard(opts) {
  return pushSummary(buildBoardPayload(opts), (text) => { $('autoSyncStatus').textContent = text; });
}
