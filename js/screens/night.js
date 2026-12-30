// Gece: rol kartı ve gizli hamle.
import { ROLES, teamOfRole } from '../config.js';
import { state, uid } from '../state.js';
import { isHost, forceResolve, nightWaiting, submissions } from '../game/host.js';
import { myProfile, submitAction, teammateTarget } from '../game/player.js';
import { legalTargets } from '../game/rules.js';
import { getRoom, render } from '../services/roomSync.js';
import { $, showToast, showSendError, renderTargets, toggleHidden } from '../ui/dom.js';
import { showScreen } from '../ui/router.js';

let sending = false;

export function renderNight(room, { round, me, list }) {
  const actions = submissions(room, 'actions');
  const waiting = nightWaiting(room);
  const sent = Boolean(actions[uid]);
  const profile = me && me.alive ? myProfile(room) : null;

  $('nightPhaseTag').textContent = `Gece ${round}`;
  $('actionPlayerName').textContent = me ? me.name : 'Oyun Yöneticisi';
  const open = Boolean(profile) && state.secretShown;
  toggleHidden('nightSecret', !open);
  toggleHidden('btnRevealRole', !profile);
  $('btnRevealRole').textContent = open ? 'Gizle' : 'Rolümü gör';
  $('roleBanner').dataset.team = open ? teamOfRole(profile.role) : '';

  if (open) renderSecret(profile, list, actions, sent);
  else {
    $('actionRoleTag').textContent = profile ? 'Gizli rol' : 'İzleyici';
    $('actionDesc').textContent = coverText(me, profile, sent);
  }

  $('nightProgressText').textContent = `Hamlesini gönderen: ${waiting.filter(p => actions[p.id]).length} / ${waiting.length}`;
  toggleHidden('btnHostForceResolveNight', !isHost(room));
  showScreen('screenNight');
}

function coverText(me, profile, sent) {
  if (!me) return 'Oyunu yönetiyorsun. Herkes hamlesini yapınca sabah olur.';
  if (!me.alive) return 'Sistemden düştün. Rolünü ve bildiklerini kimseye söyleme!';
  if (profile === undefined) return 'Rolün çözülüyor...';
  if (profile === null) return 'Rolün bu cihazda açılamadı. Oyuna katıldığın tarayıcıyı kullan.';
  return sent ? 'Hamlen gönderildi. Sabahı bekle.' : 'Kimse ekranına bakmıyorsa rolünü aç ve hamleni yap.';
}

function renderSecret(profile, list, actions, sent) {
  const role = ROLES[profile.role];
  const targets = legalTargets(profile, list);
  const canPick = targets.length > 0 && !sent;

  $('actionRoleTag').textContent = role.label;
  $('actionDesc').textContent = profile.used && role.usedDesc ? role.usedDesc : role.desc;
  renderTeam(profile, list, actions);
  renderTargets($('actionTargets'), canPick ? targets : [], state.selectedTarget, (id) => {
    state.selectedTarget = id;
    render();
  });

  toggleHidden('btnSkipAction', !role.skip || !canPick);
  $('btnSkipAction').textContent = role.skip || '';
  $('btnConfirmAction').disabled = sent;
  $('btnConfirmAction').textContent = sent ? 'Hamlen gönderildi' : (targets.length ? role.confirm : 'Geceyi onayla');
}

// Virüs takımı birbirini ve bu geceki seçimlerini görür.
function renderTeam(profile, list, actions) {
  const mates = list.filter(p => (profile.team || []).includes(p.id) && p.id !== uid);
  toggleHidden('nightTeamInfo', !mates.length);
  $('nightTeamInfo').textContent = 'Ekibin: ' + mates.map(p => {
    const target = list.find(t => t.id === teammateTarget(profile, actions[p.id]));
    return p.name + (p.alive ? '' : ' (elendi)') + (target ? ` (hedefi ${target.name})` : '');
  }).join(', ');
}

async function send(skip) {
  const room = getRoom();
  const profile = room && myProfile(room);
  if (!profile || sending || submissions(room, 'actions')[uid]) return;
  const list = Object.entries(room.players).map(([id, p]) => ({ ...p, id }));
  const canPick = legalTargets(profile, list).length > 0;
  const target = skip || !canPick ? null : state.selectedTarget;
  if (canPick && !skip && !target) return showToast('Önce bir hedef seç!');
  sending = true;
  state.secretShown = false;
  try {
    if (!await submitAction(profile, target)) showSendError();
  } finally {
    sending = false;
  }
}

export function initNight() {
  $('btnRevealRole').onclick = () => {
    state.secretShown = !state.secretShown;
    render();
  };
  $('btnConfirmAction').onclick = () => send(false);
  $('btnSkipAction').onclick = () => send(true);
  $('btnHostForceResolveNight').onclick = () => {
    if (window.confirm('Hamlesini yapmayanlar atlanacak. Gece bitirilsin mi?')) forceResolve();
  };
}
