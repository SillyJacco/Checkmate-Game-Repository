const assert = require('assert');
const fs = require('fs');
const vm = require('vm');

const CM = {
  progress: {
    settings: { speed: 1 },
    customUnits: {},
    unlockedUnits: [],
  },
  UNITS: {},
  LEVELS: [{ name: 'Test', enemies: [] }],
  ui: {},
  audio: null,
};
CM.storage = { load: () => CM.progress, save: () => {} };

const documentMock = {
  getElementById: () => null,
  querySelector: () => null,
  querySelectorAll: () => [],
};
const context = { window: CM, CM, document: documentMock, console, setTimeout, clearTimeout, Promise, Map, Set };
vm.createContext(context);
vm.runInContext(fs.readFileSync('js/data.js', 'utf8'), context);
vm.runInContext(fs.readFileSync('js/game.js', 'utf8'), context);

function game() {
  const instance = new CM.Game(1);
  instance.cols = 16;
  instance.rows = 8;
  instance.cellSize = 52;
  instance.units = [];
  instance.enemies = [];
  return instance;
}

function piece(id, player, col, row) {
  const u = CM.UNITS[id];
  return { id, player, col, row, range: u.range, symbol: u.symbol, moved: false, aiming: false, flying: false, dragonPhase: id === 'dragon' ? 'move' : null, acted: false, el: null };
}

function reset(g) { g.units = []; g.enemies = []; }
function key(p) { return `${p.col}:${p.row}`; }

{
  const g = game();
  const rook = piece('rook', true, 7, 3);
  g.units.push(rook);
  g.enemies.push(piece('pawn', false, 7, 6));
  g.enemies.push(piece('pawn', false, 10, 3));
  g.enemies.push(piece('pawn', false, 7, 0));
  g.enemies.push(piece('pawn', false, 4, 3));
  const targets = g.attackTargets(rook).map(key);
  assert(targets.includes('10:3')); assert(targets.includes('4:3'));
  assert(targets.includes('7:6')); assert(targets.includes('7:0'));

  reset(g);
  g.units.push(rook);
  g.units.push(piece('pawn', true, 8, 3));
  g.enemies.push(piece('pawn', false, 10, 3));
  assert(!g.canCaptureCell(rook, 10, 3));

  g.units = [rook]; g.enemies = [piece('pawn', false, 9, 3)];
  assert(g.canCaptureCell(rook, 9, 3));
  g.enemies = [piece('pawn', false, 10, 4)];
  assert(!g.canCaptureCell(rook, 10, 4));
}

{
  const g = game();
  const bishop = piece('bishop', true, 7, 3);
  g.units.push(bishop);
  g.enemies.push(piece('pawn', false, 10, 6));
  g.enemies.push(piece('pawn', false, 4, 0));
  const targets = g.attackTargets(bishop).map(key);
  assert(targets.includes('10:6')); assert(targets.includes('4:0'));

  reset(g); g.units.push(bishop);
  g.units.push(piece('pawn', true, 8, 4));
  g.enemies.push(piece('pawn', false, 10, 6));
  assert(!g.canCaptureCell(bishop, 10, 6));
}

{
  const g = game();
  const knight = piece('knight', true, 7, 3);
  g.units.push(knight);
  [[9,4],[9,2],[5,4],[5,2],[8,5],[8,1],[6,5],[6,1]].forEach(([c,r])=>g.enemies.push(piece('pawn', false, c, r)));
  const targets = g.attackTargets(knight).map(key);
  [[9,4],[9,2],[5,4],[5,2],[8,5],[8,1],[6,5],[6,1]].forEach(([c,r])=>assert(targets.includes(`${c}:${r}`)));
}

{
  const g = game();
  const pawn = piece('pawn', true, 7, 3);
  g.units.push(pawn);
  g.enemies.push(piece('pawn', false, 8, 2));
  g.enemies.push(piece('pawn', false, 8, 4));
  g.enemies.push(piece('pawn', false, 6, 2));
  const targets = g.attackTargets(pawn).map(key);
  assert(targets.includes('8:2')); assert(targets.includes('8:4')); assert(!targets.includes('6:2'));
}

{
  const g = game();
  const archer = piece('archer', true, 7, 3); archer.aiming=true;
  g.units.push(archer);
  g.enemies.push(piece('pawn', false, 12, 3));
  g.enemies.push(piece('pawn', false, 10, 2));
  const targets=g.attackTargets(archer).map(key);
  assert(targets.includes('12:3')); assert(targets.includes('10:2'));

  reset(g); g.units.push(archer);
  g.units.push(piece('pawn', true, 9, 3));
  g.enemies.push(piece('pawn', false, 12, 3));
  assert(!g.canCaptureCell(archer,12,3));
}

{
  const g = game();
  const bandit = piece('bandit', true, 7, 3);
  g.units.push(bandit);
  g.enemies.push(piece('pawn', false, 9, 3));
  g.enemies.push(piece('pawn', false, 7, 5));
  g.enemies.push(piece('pawn', false, 5, 3));
  const targets=g.attackTargets(bandit).map(key);
  assert(targets.includes('9:3')); assert(targets.includes('7:5')); assert(!targets.includes('5:3'));
}

{
  const g = game();
  const dragon = piece('dragon', true, 5, 2);
  g.units.push(dragon);
  g.enemies.push(piece('pawn', false, 6, 3));
  g.enemies.push(piece('pawn', false, 8, 5));
  g.units.push(piece('pawn', true, 4, 3));
  const targets=g.attackTargets(dragon).map(key);
  assert(targets.includes('6:3')); assert(!targets.includes('8:5')); assert(!targets.includes('4:3'));
  const moves=g.moveDestinations(dragon).map(key);
  assert(moves.includes('6:1')); assert(moves.includes('4:1')); assert(moves.includes('6:3')===false); assert(!moves.includes('5:2'));
}

{
  const g=game();
  const queen=piece('queen', false, 7, 3); g.enemies.push(queen);
  g.units.push(piece('pawn', true, 10, 6));
  g.units.push(piece('pawn', true, 7, 6));
  const targets=g.attackTargets(queen).map(key);
  assert(targets.includes('10:6')); assert(targets.includes('7:6'));

  const king=piece('king', false, 7, 3); g.enemies=[king]; g.units=[piece('pawn', true, 8, 4)];
  assert(g.canCaptureCell(king,8,4));
  g.units=[piece('pawn', true, 9, 5)];
  assert(!g.canCaptureCell(king,9,5));
}

{
  const g=game();
  const guard=piece('guard', false, 7, 3); g.enemies.push(guard);
  g.units.push(piece('pawn', true, 6, 2));
  g.units.push(piece('pawn', true, 6, 4));
  const targets=g.attackTargets(guard).map(key);
  assert(targets.includes('6:2')); assert(targets.includes('6:4'));
}

{
  const g=game();
  const rook=piece('rook',true,7,3); g.units.push(rook);
  const moves=g.moveDestinations(rook).map(key);
  assert(moves.includes('8:3')); assert(moves.includes('6:3')); assert(moves.includes('7:2')); assert(moves.includes('7:4')); assert(!moves.includes('8:4'));

  g.units.push(piece('pawn',true,8,3)); g.enemies=[];
  assert(!g.moveDestinations(rook).map(key).includes('9:3'));
}

{
  const g=game();
  const bishop=piece('bishop',true,7,3); g.units.push(bishop);
  const moves=g.moveDestinations(bishop).map(key);
  assert(moves.includes('8:2')); assert(moves.includes('8:4')); assert(moves.includes('6:2')); assert(moves.includes('6:4')); assert(!moves.includes('8:3'));
}

{
  const g=game();
  const knight=piece('knight',true,0,0); g.units.push(knight);
  const moves=g.moveDestinations(knight).map(key);
  assert(moves.includes('2:1')); assert(moves.includes('1:2')); assert(moves.length===2);
}

{
  const g=game();
  const pawn=piece('pawn',true,7,3); pawn.moved=false; g.units.push(pawn);
  const moves=g.moveDestinations(pawn).map(key);
  assert(moves.includes('8:3')); assert(moves.includes('9:3'));
  g.units.push(piece('pawn',true,8,4));
  assert(g.moveDestinations(pawn).map(key).includes('8:3'));
}

{
  const g=game();
  const archer=piece('archer',true,7,3); g.units.push(archer);
  const moves=g.moveDestinations(archer).map(key);
  assert(moves.includes('8:2')); assert(moves.includes('8:3')); assert(moves.includes('8:4')); assert(!moves.includes('6:3'));
}

{
  const g=game();
  const bandit=piece('bandit',true,7,3); g.units.push(bandit);
  const moves=g.moveDestinations(bandit).map(key);
  assert(moves.includes('8:3')); assert(moves.includes('9:3')); assert(moves.includes('7:2')); assert(moves.includes('7:4')); assert(!moves.includes('6:3'));
}

{
  const g=game();
  const dragon=piece('dragon',true,15,7); g.units.push(dragon);
  const destinations=g.moveDestinations(dragon);
  assert(destinations.length===1); assert(destinations.every(p=>p.col>=0&&p.col<g.cols&&p.row>=0&&p.row<g.rows));
  assert(destinations.every(p=>Math.abs(p.col-dragon.col)===1&&Math.abs(p.row-dragon.row)===1));
  dragon.dragonPhase='attack';
  assert(g.moveDestinations(dragon).length===0);
}

{
  const g=game();
  const rook=piece('rook',true,7,3); g.units.push(rook);
  g.enemies.push(piece('pawn',false,7,1));
  g.enemies.push(piece('pawn',false,7,5));
  g.enemies.push(piece('pawn',false,4,3));
  g.enemies.push(piece('pawn',false,11,3));
  const targets=g.attackTargets(rook).map(key);
  assert(targets.includes('7:1')); assert(targets.includes('7:5')); assert(targets.includes('4:3')); assert(targets.includes('11:3'));

  const behind=g.enemies.find(p=>p.col===7&&p.row===1);
  assert(g.canCaptureCell(rook,behind.col,behind.row));

  reset(g); g.units.push(rook);
  g.units.push(piece('pawn',true,7,2));
  g.enemies.push(piece('pawn',false,7,0));
  assert(!g.attackTargets(rook).map(key).includes('7:0'));

  reset(g); g.units.push(rook);
  g.enemies.push(piece('pawn',false,7,2));
  g.enemies.push(piece('pawn',false,7,1));
  assert(g.attackTargets(rook).map(key).includes('7:2'));
  assert(!g.attackTargets(rook).map(key).includes('7:1'));
}

{
  const g=game();
  const cases=[
    ['rook',true,7,3,10,3,false],
    ['bishop',true,7,3,10,6,false],
    ['knight',true,7,3,9,4,false],
    ['pawn',true,7,3,8,2,false],
    ['guard',true,7,3,8,2,false],
    ['queen',true,7,3,10,6,false],
    ['king',true,7,3,8,4,false],
    ['bandit',true,7,3,9,3,false]
  ];
  for(const [id,player,col,row,targetCol,targetRow,blocked] of cases){
    reset(g);
    const attacker=piece(id,player,col,row);
    g.units.push(attacker);
    g.enemies.push(piece('pawn',false,targetCol,targetRow));
    const targets=g.attackTargets(attacker).map(key);
    assert(targets.includes(`${targetCol}:${targetRow}`),`${id} failed ${targetCol}:${targetRow}`);
    assert(g.canCaptureCell(attacker,targetCol,targetRow),`${id} canCapture failed`);
  }
}

{
  const g=game();
  const rook=piece('rook',true,7,3); g.units.push(rook);
  g.units.push(piece('pawn',true,9,3));
  g.enemies.push(piece('pawn',false,10,3));
  assert(!g.attackTargets(rook).map(key).includes('10:3'));

  const bishop=piece('bishop',false,7,3); g.enemies.push(bishop);
  g.enemies.push(piece('pawn',false,8,4));
  g.units.push(piece('pawn',true,9,5));
  assert(!g.attackTargets(bishop).map(key).includes('9:5'));
}

{
  const g=game();
  g.playerTurnCount=1;
  const pawn=piece('pawn',true,1,4);
  pawn.deployed=true;pawn.deployedOnTurn=1;pawn.canAttack=false;g.units.push(pawn);
  g.enemies.push(piece('pawn',false,2,3));
  assert(pawn.canAttack===false);
  assert(g.attackTargets(pawn).length===0);
  assert(!g.canCaptureCell(pawn,2,3));
  g.playerTurnCount=2;
  g.units.forEach(piece=>{if(piece.deployed&&piece.deployedOnTurn<g.playerTurnCount)piece.canAttack=true;});
  assert(pawn.canAttack===true);
}

{
  const g=game();
  g.refuerzos=5;
  assert(g.normalizeRefuerzos(g.refuerzos+g.refundForCards(1))===5.5);
  assert(g.normalizeRefuerzos(g.refuerzos+g.refundForCards(2))===6);
  assert(g.normalizeRefuerzos(g.refuerzos+g.refundForCards(3))===6.5);
  assert(g.formatRefuerzos(2.5)==='2.5');
  assert(g.formatRefuerzos(4)==='4');
  g.refuerzos=2.5;
  assert(g.refuerzos<3);
}

{
  const g=game();
  assert(g.enemyResources===5);
  g.levelIndex=10;
  g.queenAlive=true;
  g.kingAlive=false;
  const queen=piece('queen',false,14,2);
  g.enemies=[queen];
  g.removePiece(queen);
  assert(g.queenDefeated===true);
  assert(g.kingAlive===true);
  assert(g.enemies.some(enemy=>enemy.id==='king'));
}

console.log('combat_rules.test.js: all assertions passed');
