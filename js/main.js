// Giriş noktası: ekranları birbirine bağlar.
// Giriş: kurucu / katıl -> fotoğraf -> lobi
// Maç (roomView.js, oda evresine göre): lobi -> gece -> tartışma -> oylama -> gün sonu -> (gece | oyun sonu)
import { state } from './state.js';
import { initPhotos } from './services/photos.js';
import { initRoomSync, render } from './services/roomSync.js';
import { initSession, hostRoom, joinRoom, forgetSession, resume, sessionCode } from './screens/session.js';
import { initTopbar } from './screens/topbar.js';
import { initHostSetup } from './screens/hostSetup.js';
import { initJoin, openJoin } from './screens/join.js';
import { initPhoto, openPhotoStep } from './screens/photo.js';
import { initLobby } from './screens/lobby.js';
import { initNight } from './screens/night.js';
import { initDay } from './screens/day.js';
import { initDayEnd } from './screens/dayEnd.js';
import { initBoard, openBoard, showBoardMissing, leaveBoard } from './screens/board.js';
import { initHostPanel, hideHostPanel } from './screens/hostPanel.js';
import { initInfo } from './screens/info.js';
import { renderRoom } from './screens/roomView.js';
import { stopCountdown } from './ui/countdown.js';

// Eski sürüm rolleri okunabilir halde tarayıcıda saklıyordu
Object.keys(localStorage).filter(key => key.startsWith('rootville_online_room_')).forEach(key => localStorage.removeItem(key));

initRoomSync({
  onRender: renderRoom,
  onClosed: () => (state.roleMode === 'board' ? showBoardMissing() : forgetSession('Oda kapatıldı.')),
  onMissing: () => { if (state.roleMode === 'board') showBoardMissing(); }
});
initPhotos(render);
initTopbar();
initInfo();
initHostPanel();
initSession({
  onLeave() {
    leaveBoard();
    hideHostPanel();
    stopCountdown();
  }
});
initHostSetup({ onReady: () => (state.hostPlays ? openPhotoStep() : hostRoom()) });
initJoin({ onReady: openPhotoStep });
initPhoto({ onDone: () => (state.roleMode === 'host' ? hostRoom() : joinRoom()) });
initLobby();
initNight();
initDay();
initDayEnd();
initBoard();

// Karekod ?oda=1234 ile katılma formunu, yenilenen TV ekranı ?tv=1234 ile aynı odayı açar.
const params = new URLSearchParams(location.search);
const codeParam = (name) => (/^\d{4}$/.test(params.get(name)) ? params.get(name) : null);
if (codeParam('tv')) openBoard(codeParam('tv'));
else if (codeParam('oda')) {
  if (sessionCode() === codeParam('oda')) resume();
  else openJoin(codeParam('oda'));
}
