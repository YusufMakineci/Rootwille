// Gece: rol kartı ve gizli hamle.
import { ROLES } from '../config.js';
import { state, uid } from '../state.js';
import { isHost, forceResolve, nightWaiting, submissions } from '../game/host.js';
import { myProfile, submitAction, teammateTarget } from '../game/player.js';
import { legalTargets } from '../game/rules.js';
import { getRoom, render } from '../services/roomSync.js';
import { $, showToast, showSendError, renderTargets, toggleHidden } from '../ui/dom.js';
import { clockText, isUrgent, isHostLate } from '../ui/countdown.js';
import { showScreen } from '../ui/router.js';

let sending = false;

export function renderNight(room, { round, me, list }) {
  const actions = submissions(room, 'actions');
  const waiting = nightWaiting(room);
  const sent = Boolean(actions[uid]);
  const profile = me && me.alive ? myProfile(room) : null;

  $('nightClock').textContent = clockText();
  $('nightClock').classList.toggle('urgent', isUrgent());
  $('nightPhaseTag').textContent = `GECE ${round}`;
  $('actionPlayerName').textContent = me ? me.name : 'Oyun Yöneticisi';
  const open = Boolean(profile) && state.secretShown;
  toggleHidden('nightSecret', !open);
  toggleHidden('btnRevealRole', !profile);
  $('btnRevealRole').textContent = open ? '🙈 GİZLE' : '👁 ROLÜMÜ GÖR';
  $('roleBanner').className = 'banner cover'; // renk takımı ele vermesin diye herkeste aynı

  if (open) renderSecret(profile, list, actions, sent);
  else {
    $('actionRoleTag').textContent = profile ? 'GİZLİ ROL' : 'İZLEYİCİ';
    $('actionDesc').textContent = coverText(me, profile, sent);
  }

  $('nightProgressText').textContent = isHostLate() ? 'Süre doldu, kurucunun cihazı bekleniyor.' : `Hamlesini gönderen: ${waiting.filter(p => actions[p.id]).length} / ${waiting.length}`;
  toggleHidden('btnHostForceResolveNight', !isHost(room));
  showScreen('screenNight');
}

function coverText(me, profile, sent) {
  if (!me) return 'Oyunu yönetiyorsun. Herkes hamlesini yapınca sabah olur.';
  if (!me.alive) return 'Sistemden düştün. Maç bitene kadar rolünü ve bildiklerini kimseye söyleme!';
  if (profile === undefined) return 'Rolün çözülüyor...';
  if (profile === null) return 'Rolün bu cihazda açılamadı. Oyuna katıldığın tarayıcıyı kullan.';
  return sent ? '✓ Hamlen gönderildi. Gece bitene kadar değiştirebilirsin.' : 'Kimse ekranına bakmıyorsa rolünü aç ve hamleni yap.';
}

// Ekran her rolde aynı düzende ve renktedir: yandan bakan biri rolü olanı ayırt edemez.
// Bu gece hamlesi olmayanlar hedef yerine şüphelendikleri kişiyi seçer; bu seçim oyunu etkilemez ve gönderilmez.
function renderSecret(profile, list, actions, sent) {
  const role = ROLES[profile.role];
  const legal = legalTargets(profile, list);
  const canPick = legal.length > 0;
  const targets = canPick ? legal : list.filter(p => p.alive && p.id !== uid);
  const changed = state.selectedTarget && state.selectedTarget !== state.sentTarget;

  $('actionRoleTag').textContent = role.label;
  $('actionDesc').textContent = (profile.promoted ? 'Son virüs elendi, artık saldıran sensin! ' : '') + (profile.used && role.usedDesc ? role.usedDesc : role.desc) +
    (canPick ? '' : ' Bu gece hamlen yok: en çok kimden şüpheleniyorsan onu seç. Seçimin oyunu etkilemez.');
  renderTeam(profile, list, actions);
  renderTargets($('actionTargets'), targets, state.selectedTarget, 'selected', (id) => {
    state.selectedTarget = id;
    render();
  });

  $('btnSkipAction').disabled = sent && state.sentTarget === null;
  $('btnConfirmAction').disabled = sent && !changed;
  if (sent) $('btnConfirmAction').textContent = changed ? 'SEÇİMİMİ DEĞİŞTİR' : '✓ GÖNDERİLDİ';
  else $('btnConfirmAction').textContent = 'SEÇİMİMİ GÖNDER';
}

// Virüs takımı birbirini ve bu geceki seçimlerini görür. Ötekilerde aynı yerde hayattaki kişi sayısı yazar.
function renderTeam(profile, list, actions) {
  const mates = list.filter(p => (profile.team || []).includes(p.id) && p.id !== uid);
  $('nightTeamInfo').textContent = !mates.length ? `HAYATTA: ${list.filter(p => p.alive).length} KİŞİ` : 'EKİBİN: ' + mates.map(p => {
    const target = list.find(t => t.id === teammateTarget(profile, actions[p.id]));
    return (p.alive ? '' : '💀 ') + p.name + (target ? ` → ${target.name}` : '');
  }).join(' • ');
}

async function send(skip) {
  const room = getRoom();
  const profile = room && myProfile(room);
  if (!profile || sending) return;
  const list = Object.entries(room.players).map(([id, p]) => ({ ...p, id }));
  const canPick = legalTargets(profile, list).length > 0;
  const target = skip ? null : state.selectedTarget;
  if (!skip && !target) return showToast('Önce birini seç!');
  sending = true;
  const before = state.sentTarget;
  state.secretShown = false;
  state.selectedTarget = target;
  state.sentTarget = target;
  try {
    if (!await submitAction(profile, canPick ? target : null)) {
      state.sentTarget = before;
      showSendError();
    }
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
