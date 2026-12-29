// Giriş noktası: ekranları birbirine bağlar.
// Giriş: kurucu / katıl -> fotoğraf -> lobi
// Maç (roomView.js, oda evresine göre): lobi -> gece -> gündüz oylaması -> gün sonu -> (gece | oyun sonu)
import { initRoomSync } from './services/roomSync.js';
import { initTopbar } from './screens/topbar.js';
import { initHostSetup } from './screens/hostSetup.js';
import { initJoin } from './screens/join.js';
import { initPhoto, openPhotoStep } from './screens/photo.js';
import { initLobby, enterLobby } from './screens/lobby.js';
import { initNight } from './screens/night.js';
import { initDay } from './screens/day.js';
import { initDayEnd } from './screens/dayEnd.js';
import { initBoard } from './screens/board.js';
import { renderRoom } from './screens/roomView.js';

initRoomSync(renderRoom);
initTopbar();
initHostSetup({ onReady: openPhotoStep });
initJoin({ onReady: openPhotoStep });
initPhoto({ onDone: enterLobby });
initLobby();
initNight();
initDay();
initDayEnd();
initBoard();
