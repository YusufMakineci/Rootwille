// Giriş noktası: ekranları birbirine bağlar.
// Akış: kurulum -> fotoğraf -> gece -> sabah -> oylama -> gün sonu -> (gece | yeni oyun)
import { initTopbar } from './screens/topbar.js';
import { initSetup, openSetup } from './screens/setup.js';
import { initPhoto, startPhotoRegistration } from './screens/photo.js';
import { initNight, startNight } from './screens/night.js';
import { initDay, openMorning } from './screens/day.js';
import { initVote, startVote } from './screens/vote.js';
import { initDayEnd, finishDay } from './screens/dayEnd.js';
import { initBoard } from './screens/board.js';

initTopbar();
initSetup({ onStart: startPhotoRegistration });
initPhoto({ onDone: startNight });
initNight({ onDone: openMorning });
initDay({ onStartVote: startVote });
initVote({ onDone: finishDay });
initDayEnd({ onNextNight: startNight, onNewMatch: openSetup });
initBoard();
