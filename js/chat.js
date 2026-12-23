// The audience. Starts polite, ends up as a livestream chat.
import { pick, rnd } from './fx.js';
const el = document.querySelector('#chat');
const FORMAL = ['Dr. Pemberton', 'Mrs. Hargreaves', 'Mr. Whitcombe', 'Club Committee', 'Mr. Ashworth', 'Arbiter'];
const USERS = ['xX_Pawn69_Xx', 'fork_king', 'levys_left_rook', 'rizzard_wagner', 'kevin_no_plan', 'aura_farmer', 'moai_enjoyer', 'pawn_storm_ceo', 'ohio_finalboss', 'sigma_steve', 'zugzwanga', 'cappu_carla', 'elo_minus_12', 'grandma_streams', 'fianchetto_fan', 'stockfish_sticks'];
const COL = ['#c2005a', '#0b5bd3', '#8a3ffc', '#a34700', '#00704a', '#b3001b', '#5b2a86'];
const L = {
  move0: ['A solid move.', 'One notices approving nods.', 'Familiar from the literature.', 'Please do not cough.', 'Classical. Timeless.', 'Tarrasch would have approved.'],
  move1: ['uh what was that noise', 'Is the sound intentional?', 'ok that was weird but go on', 'Mr. Whitcombe, your phone!', 'was that a fart??', 'i think my tab is broken'],
  move: ['bro is cooking 🔥', 'W move', 'L move', 'chat is this real?', '💀💀💀', 'who let him cook', 'my grandpa plays better and he is a chair', 'nah this is wild', '+ aura', 'crazy work', 'no way bro did that', 'only in ohio', 'i lost 3 IQ just watching', 'Stockfish has left the chat', 'POV: you never did a single puzzle', '67 67 67', 'this move smells like 400 elo', 'clip it'],
  capture: ['HE IS GONE 💀', 'rest in pieces', 'EMOTIONAL DAMAGE', 'nah he DELETED him', 'the family has been notified', 'F in chat', 'F', 'F', 'F', 'that was my favourite NPC', 'police are on their way', 'cooked. served. eaten.'],
  rook: ['THE ROOOOOK', 'THE ROOOOOOOOK', 'he moved the ROOK', 'THE ROOK 🗿', 'levy felt that', 'ROOOOOOOK'],
  rooksac: ['HE SACRIFICES THE ROOOOK', 'levy is crying rn (joy)', 'THE ROOK IS DEAD', 'NO NOT THE ROOK'],
  check: ['CHECK CHECK CHECK', 'he is in his walls', 'king is cooked', 'run bro RUN'],
  ep: ['HOLY HELL', 'google en passant', 'new response just dropped', 'actual zombie', 'call the exorcist!', 'brick lore', 'EN PASSANT FORCED'],
  epHint: ['EN PASSANT IS FORCED', 'do it. DO IT.', 'push the pawn you coward', 'google en passant please', 'i see an en passant 👀'],
  blunder: ['?????', 'BLUNDER 💀', 'he blundered his brain', 'that was not a move that was a cry for help', 'uninstall chess', 'free piece, any takers'],
  brilliant: ['BRILLIANT !!', 'he sees the matrix', '3000 elo move', 'magnus is sweating'],
  promo: ['kevin worked his way up', 'glow up of the century', 'from NPC to main character', 'W career'],
  mate: ['GG', 'GG EZ', 'gg go next', 'DUCK', 'the duck has spoken', 'he got OBLITERATED', 'touch grass', 'THIS IS CINEMA'],
  draw: ['most boring finale ever', 'bruh', 'draw?? A DRAW???', 'refund'],
  undo: ['skill issue', 'he pressed ctrl+z in real life', '−1000 aura', 'coward lol'],
  castle: ['he is moving house', 'lease signed', 'castling W', 'mom i want to castle too'],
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
