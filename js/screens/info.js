// Bilgi penceresi: "Nasıl oynanır?" ve bu cihazda saklanan son sıralama.
import { ROLES, WINNERS, FIRST_NIGHT_EXTRA } from '../config.js';
import { durationOf } from '../game/rules.js';
import { getRoom } from '../services/roomSync.js';
import { WIN_POINTS, FEATS, standings } from '../game/score.js';
import { $, escapeHtml, showToast, toggleHidden } from '../ui/dom.js';

const SCORES_KEY = 'rootville_last_scores';

const section = (title, body) => `<h3 class="score-title">${title}</h3>${body}`;
const rows = (items) => `<div class="score-table">${items.map(([name, note, value = '', color = '']) => `
  <div class="score-row"><div><b${color ? ` style="color:${color}"` : ''}>${escapeHtml(name)}</b><small>${escapeHtml(note)}</small></div><span>${escapeHtml(value)}</span></div>
`).join('')}</div>`;
const list = (items) => `<ul class="info-list">${items.map(text => `<li>${text}</li>`).join('')}</ul>`;

// DDoS ve Soytarı'nın açıklaması takımını zaten söylüyor
const TEAM_PREFIX = { HACKER: 'Virüs takımı. ', DDOS: '', JESTER: '' };

const roleRow = (key, value) => [ROLES[key].short, `${TEAM_PREFIX[key] ?? 'Köy takımı. '}${ROLES[key].desc}`, value, ROLES[key].color];

const rolesHtml = (dist) => rows(Object.keys(ROLES).filter(key => dist[key] > 0).map(key => roleRow(key, `×${dist[key]}`)));

// Maç sürerken en üstte o maçtaki rol sayıları da görünür.
const rulesHtml = (room) => [
  room && room.matchRoles ? section('BU MAÇTAKİ ROLLER', rolesHtml(room.matchRoles)) : '',
  section('AMAÇ', list([
    '<b>Köylüler</b> virüs takımının (Virüs ve DDoS) tamamını elerse kazanır.',
    '<b>Virüs takımı</b> hayattakilerin en az yarısına ulaşırsa kazanır.',
    '<b>Soytarı</b> gündüz oylamasında atılırsa tek başına kazanır ve oyun biter.',
    'Takımı kazanan oyuncu, elenmiş olsa da kazanır.'
  ])),
  section('BİR TUR', list([
    `<b>Gece:</b> Herkes kimse bakmazken rolünü açar ve hamlesini gönderir. Hamlesi olmayanlar da şüphelendiği kişiyi seçer, bu oyunu etkilemez. Süre ${durationOf(room, 'night')} saniye, ilk gece ${FIRST_NIGHT_EXTRA} saniye fazla.`,
    '<b>Sabah:</b> Ölenler ve virüs takımından olup olmadıkları açıklanır. Gizli raporun varsa telefonunda görürsün.',
    '<b>Tartışma:</b> Süre dolunca ya da herkes geçince oylama başlar.',
    `<b>Oylama:</b> Oy verirsin ya da pas geçersin. Süre ${durationOf(room, 'vote')} saniye. Birinin atılması için hayattakilerin en az yarısının oyu gerekir, eşitlikte kimse atılmaz. Bitince kimin kime oy verdiği ve atılanın virüs takımından olup olmadığı açıklanır.`,
    'Süre dolduğunda hamlesini göndermeyen atlanır, oy göndermeyen pas geçmiş sayılır.'
  ])),
  section('ROLLER', rows(Object.keys(ROLES).map(key => roleRow(key)))),
  section('BİLMEN GEREKENLER', list([
    'Gece hamleleri aynı anda olur: o gece ölen birinin hamlesi de geçerlidir.',
    'Analist taradığı gece ölürse sonucu göremez.',
    'DDoS saldırısına uğrayanın hamlesi çalışmaz ama tek kullanımlık hakkı da harcanmaz.',
    'Son virüs elenirse hayattaki DDoS saldırganı virüse dönüşür.',
    'Elenenin tam rolü maç bitince açılır. Elenenler o zamana kadar rolünü ve bildiklerini söylemez.',
    'Çıkış yapan ya da sayfası kapanan oyuncu ana ekrandaki “Odaya geri dön” ile kaldığı yerden devam eder.',
    'Elenenler odadan çıkmaz: takımları kazanırsa puan alırlar ve sonraki maçta yeniden oynarlar.'
  ])),
  section('PUANLAR', rows([
    [WINNERS.VILLAGE, 'Köy takımındaki herkese', `+${WIN_POINTS[WINNERS.VILLAGE]}`],
    [WINNERS.VIRUS, 'Virüs takımındaki herkese', `+${WIN_POINTS[WINNERS.VIRUS]}`],
    [WINNERS.JESTER, 'Soytarıya', `+${WIN_POINTS[WINNERS.JESTER]}`],
    ...Object.values(FEATS).map(f => [f.label, 'Yalnızca köy takımına', `+${f.points}`])
  ]))
].join('');

function openInfo(title, html, canCopy) {
  $('infoTitle').textContent = title;
  $('infoBody').innerHTML = html;
  toggleHidden('btnCopyInfo', !canCopy);
  toggleHidden('modalInfo', false);
  $('infoBody').scrollTop = 0;
}

// dist: lobideki kişi sayısına göre dağılım { rol: adet }
export function openMatchRoles(dist) {
  openInfo('Bu maçtaki roller', rolesHtml(dist));
}

const readScores = () => {
  try { return JSON.parse(localStorage.getItem(SCORES_KEY)); } catch (_e) { return null; }
};

export const renderLastScores = () => toggleHidden('btnLastScores', !readScores());

// Oda kapanınca puanlar silindiği için maç sonunu gören her cihaz bir kopyasını saklar.
export function rememberScores({ code, scores, state: { matchId } }) {
  if (!scores || (readScores() || {}).matchId === matchId) return;
  localStorage.setItem(SCORES_KEY, JSON.stringify({ code, scores, matchId, at: Date.now() }));
  renderLastScores();
}

const scoreRows = () => standings(readScores().scores).map(s => [`${s.rank}. ${s.name}`, `${s.wins} galibiyet`, String(s.total)]);

function openScores() {
  const { code, at } = readScores();
  openInfo('Son sıralama', section(`ODA ${escapeHtml(code)}, ${new Date(at).toLocaleString('tr-TR', { dateStyle: 'long', timeStyle: 'short' })}`, rows(scoreRows())), true);
}

export function initInfo() {
  $('btnRules').onclick = () => openInfo('Nasıl oynanır?', rulesHtml(getRoom()));
  $('btnLastScores').onclick = openScores;
  $('btnCloseInfo').onclick = () => toggleHidden('modalInfo', true);
  $('btnCopyInfo').onclick = async () => {
    try {
      await navigator.clipboard.writeText(scoreRows().map(([name, wins, total]) => `${name}: ${total} puan (${wins})`).join('\n'));
      showToast('Sıralama kopyalandı.');
    } catch (_e) {
      showToast('Kopyalanamadı, ekran görüntüsü al.');
    }
  };
  renderLastScores();
}
