// Giriş noktası: ekranları birbirine bağlar.
// Giriş: kurucu / katıl -> fotoğraf -> lobi
// Maç (roomView.js, oda evresine göre): lobi -> gece -> tartışma -> oylama -> gün sonu -> (gece | oyun sonu)
import { state } from './state.js';
import { initPhotos } from './services/photos.js';
import { initRoomSync, render } from './services/roomSync.js';
import { initSession, hostRoom, joinRoom, forgetSession } from './screens/session.js';
import { initTopbar } from './screens/topbar.js';
import { initHostSetup } from './screens/hostSetup.js';
import { initJoin } from './screens/join.js';
import { initPhoto, openPhotoStep } from './screens/photo.js';
import { initLobby } from './screens/lobby.js';
import { initNight } from './screens/night.js';
import { initDay } from './screens/day.js';
import { initDayEnd } from './screens/dayEnd.js';
import { initBoard, showBoardWaiting, stopBoard } from './screens/board.js';
import { renderRoom } from './screens/roomView.js';

// Eski sürüm rolleri okunabilir halde tarayıcıda saklıyordu
Object.keys(localStorage).filter(key => key.startsWith('rootville_online_room_')).forEach(key => localStorage.removeItem(key));

initRoomSync({
  onRender: renderRoom,
  onClosed: () => (state.roleMode === 'board' ? showBoardWaiting() : forgetSession('Oda kapatıldı.'))
});
initPhotos(render);
initTopbar();
initSession({ onLeave: stopBoard });
initHostSetup({ onReady: () => (state.hostPlays ? openPhotoStep() : hostRoom()) });
initJoin({ onReady: openPhotoStep });
initPhoto({ onDone: () => (state.roleMode === 'host' ? hostRoom() : joinRoom()) });
initLobby();
initNight();
initDay();
initDayEnd();
initBoard();
