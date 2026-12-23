// Publikum. Beginnt höflich, endet im Livechat.
import { pick, rnd } from './fx.js';
const el = document.querySelector('#chat');
const FORMAL = ['Dr. Wagenknecht', 'Fr. Hildebrandt', 'Hr. Pfannkuch', 'Vereinsvorstand', 'Hr. Oberle', 'Schiedsrichter'];
const USERS = ['xX_Bauer69_Xx', 'gabelkönig', 'levis_linker_turm', 'rizzard_wagner', 'kevin_ohne_plan', 'aura_farmer', 'moai_enjoyer', 'pipi_im_brett', 'ohio_finalboss', 'sigma_günther', 'zugzwanga', 'cappu_carla', 'elo_minus_12', 'oma_streamt', 'fianchetto_fan', 'stockfisch_stäbchen'];
const COL = ['#c2005a', '#0b5bd3', '#8a3ffc', '#a34700', '#00704a', '#b3001b', '#5b2a86'];
const L = {
  move0: ['Ein solider Zug.', 'Man vernimmt anerkennendes Nicken.', 'Das kennt man aus der Literatur.', 'Bitte nicht husten.', 'Klassisch. Zeitlos.', 'Tarrasch hätte das begrüßt.'],
  move1: ['äh was war das für ein Geräusch', 'Ist der Ton Absicht?', 'ok das war weird aber weiter', 'Herr Pfannkuch, Ihr Handy!', 'war das ein Furz??', 'ich glaub mein Tab ist kaputt'],
  move: ['bro is cooking 🔥', 'W move', 'L move', 'chat ist das real?', '💀💀💀', 'wer hat ihn kochen lassen', 'mein Opa spielt besser und der ist ein Stuhl', 'nah das ist wild', '+ aura', 'das ist crazy werk', 'kein Bruder macht sowas', 'only in ohio', 'ich hab 3 IQ vom Zugucken verloren', 'Stockfish hat das Chatten verlassen', 'POV: du hast nie Taktik geübt', '67 67 67', 'der Move riecht nach 400 Elo', 'speichert den Clip'],
  capture: ['ER IST WEG 💀', 'RIP in Frieden', 'EMOTIONAL DAMAGE', 'nah er hat ihn GELÖSCHT', 'Familie ist informiert', 'F im chat', 'F', 'F', 'F', 'das war mein Lieblings-NPC', 'polizei ist unterwegs', 'gekocht. serviert. gegessen.'],
  rook: ['THE ROOOOOK', 'THE ROOOOOOOOK', 'er hat den ROOK bewegt', 'THE ROOK 🗿', 'levy hat es gespürt', 'ROOOOOOOK'],
  rooksac: ['HE SACRIFICES THE ROOOOK', 'levy weint gerade (freude)', 'THE ROOK IST TOT', 'NEIN NICHT DER ROOK'],
  check: ['SCHACH SCHACH SCHACH', 'er ist in seinen Wänden', 'king ist cooked', 'lauf bruder LAUF'],
  ep: ['HOLY HELL', 'google en passant', 'new response just dropped', 'actual zombie', 'ruft den exorzisten an!', 'Ziegelstein lore', 'EN PASSANT GEFORSST'],
  epHint: ['EN PASSANT IST PFLICHT', 'mach es. MACH ES.', 'drück den bauern du feigling', 'google en passant bitte', 'ich seh ein en passant 👀'],
  blunder: ['?????', 'BLUNDER 💀', 'er hat den Verstand eingestellt', 'das war kein Zug das war ein Hilferuf', 'uninstall schach', 'gratis Figur, wer will'],
  brilliant: ['BRILLIANT !!', 'er sieht die Matrix', '3000 elo move', 'magnus schwitzt'],
  promo: ['kevin hat sich hochgearbeitet', 'glow up des jahrhunderts', 'von NPC zu main character', 'W karriere'],
  mate: ['GG', 'GG EZ', 'gg go next', 'ENTE', 'die Ente hat gesprochen', 'er ist VERNICHTET', 'touch grass', 'DAS WAR KINO'],
  draw: ['langweiligstes finale', 'bruh', 'patt?? PATT???', 'geld zurück'],
  undo: ['skill issue', 'er hat strg+z gedrückt im echten leben', '−1000 aura', 'feigling lol'],
  castle: ['er zieht um', 'mietvertrag unterschrieben', 'rochade W', 'mama ich will auch rochieren'],
};
export function say(kind, n = 1, stage = 4) {
  if (kind === 'move') kind = stage === 0 ? 'move0' : stage === 1 ? 'move1' : 'move';
  const l = [...L[kind]].sort(() => Math.random() - .5), u = [...(stage === 0 ? FORMAL : USERS)].sort(() => Math.random() - .5);
  for (let i = 0; i < n; i++) setTimeout(() => line(u[i % u.length], l[i % l.length]), i * rnd(120, 420));
}
export function line(user, txt) {
  const li = document.createElement('li'), b = document.createElement('b'); b.textContent = user + ': ';
  b.style.color = COL[[...user].reduce((a, c) => a + c.charCodeAt(0), 0) % COL.length]; li.append(b, txt); el.append(li); while (el.children.length > 40) el.firstChild.remove();
}
export const clear = () => { el.textContent = ''; };
