window.CM = window.CM || {};

CM.Game = class {
  constructor(levelIndex) {
    this.levelIndex = levelIndex;
    this.level = CM.LEVELS[levelIndex - 1];
    this.cols = 16;
    this.rows = 8;
    this.cellSize = 52;
    this.units = [];
    this.enemies = [];
    this.effects = [];
    this.fortressPlayerCaptured = false;
    this.fortressEnemyCaptured = false;
    this.refuerzos = CM.progress.initialReinforcements || 5;
    this.phase = 'planning';
    this.playerPending = new Map();
    this.enemyPending = new Map();
    this.cardHand=[];
    this.selectedCardIndex=-1;
    this.cardTurnsUsed=0;
    this.cardUsedThisCycle=false;
    this.cardDeployPending=[];
    this.nextDeployId=1;
    this.shuffleAnimating=false;
    this.enemyResources=5;
    this.turn = 'player';
    this.busy = false;
    this.ended = false;
    this.selectedUnitId = null;
    this.selectedPiece = null;
    this.mode = 'select';
    this.actionTaken = new Set();
    this.animationSpeed = Number(CM.progress.settings.speed) || 1;
    this.queenAlive = false;
    this.kingAlive = false;
    this.queenDefeated = false;
    this.kingDefeated = false;
    this.formationSeed = Math.floor(Math.random()*1000000);
    this.playerTurnCount=0;
    this.enemyTurnCount=0;
    this.lastFormationKey=null;
  }

  start() { this.render(); this.generateInitialHand(); this.spawnStartingEnemies(); if (this.levelIndex === 10) this.queenAlive = true; this.renderCards(); this.beginPlayerTurn(); }
  stop() { this.ended = true; this.clearEnemyPreview(); this.cardDeployPending=[]; document.querySelectorAll('.pending-deploy').forEach(el=>el.remove()); }

  template(id) {
    const base = CM.UNITS[id] || CM.UNITS.pawn;
    return { ...base, ...(CM.progress.customUnits[id] || {}) };
  }

  render() {
    let cells = '';
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const cls = ((r + c) % 2 ? 'dark' : 'light') + (c === 0 || c === this.cols - 1 ? ' castle-cell' : '');
        cells += `<div class="cell ${cls}" data-row="${r}" data-col="${c}"></div>`;
      }
    }
    const cards = '';
    CM.ui.screen(`<section class="screen battle-screen">
      <div class="battle-hud">
        <div><b>Fortaleza Blanca</b><small>Objetivo: conquistar el extremo enemigo</small></div>
        <div class="turn-status" id="turnStatus"><strong>PLANIFICACIÓN</strong><span id="enemyCount">Enemigos: 0</span></div>
        <div class="resource"><strong id="reinforcements">${this.refuerzos}</strong> Refuerzos</div>
        <div class="battle-actions"><button class="action-btn primary" id="endTurnBtn">FINALIZAR TURNO</button><button class="icon-btn" data-action="main-menu" title="Salir a menú">⌂</button></div>
      </div>
      <div class="board-shell"><div class="board" id="board">${cells}</div></div>
      <div class="deployment panel" id="deployment"><div id="cardHand" class="card-hand"></div><button class="action-btn" id="shuffleCards">BARAJAR · 3 R</button></div>
      <div id="battleMessage" class="battle-message">Selecciona una pieza o despliega un refuerzo.</div>
    </section>`);
    this.bind();
  }

  deployCard(id) {
    const u = this.template(id);
    return `<article class="game-card" data-card-id="${id}" title="${u.description}"><div class="game-card-art">${u.symbol}</div><h3>${u.name}</h3><p>${u.description}</p><small>Movimiento: ${u.move}</small><strong>${u.cost} Refuerzos</strong></article>`;
  }

  bind() {
    document.getElementById('shuffleCards').onclick=()=>this.shuffleCards();
    document.querySelectorAll('.cell').forEach(cell => cell.onclick = () => this.handleCellClick(Number(cell.dataset.col), Number(cell.dataset.row)));
    document.getElementById('endTurnBtn').onclick = () => this.endPlayerTurn();
  }

  spawnStartingEnemies() {
    const seed=this.formationSeed;
    let variant=((seed + this.levelIndex*7) % 3);
    const previousKey=CM.lastEnemyFormation&&CM.lastEnemyFormation[this.levelIndex];
    if(previousKey===variant&&variant<2)variant=(variant+1)%3;
    if(!CM.lastEnemyFormation)CM.lastEnemyFormation={};
    CM.lastEnemyFormation[this.levelIndex]=variant;
    this.lastFormationKey=variant;

    const composition=(this.level.enemies||['pawn']).filter(id=>id!=='king'&&id!=='queen'&&id!=='guard');
    const count=Math.min(4+Math.floor(this.levelIndex/2),10);
    const formations=[
      positions=>positions.map((p,i)=>({row:p.row,col:p.col,id:composition[i%composition.length]})),
      positions=>positions.map((p,i)=>({row:p.row,col:p.col,id:composition[(i+variant)%composition.length]})),
      positions=>positions.map((p,i)=>({row:p.row,col:p.col,id:composition[(i*2+variant)%composition.length]}))
    ];
    const positions=[];
    for(let i=0;i<count;i++){
      if(variant===0)positions.push({row:(i*2+1)%8,col:15-(i%3)});
      if(variant===1)positions.push({row:(i*3+1)%8,col:15-Math.floor(i/2)});
      if(variant===2)positions.push({row:(i*2+5)%8,col:14-(i%4)});
    }
    formations[variant](positions).forEach(p=>{if(!this.occupied(p.col,p.row))this.addPiece(p.id,false,p.col,p.row,this.template(p.id));});

    if(this.levelIndex===10){
      this.addPiece('queen',false,14,2,this.template('queen'));
    }else if(this.level.boss){
      const id=['rook','bishop','bandit','dragon','queen'].includes(this.level.boss)?this.level.boss:'rook';
      const bossPositions=[{row:4,col:14},{row:2,col:15},{row:6,col:13}];
      const boss=bossPositions[variant];
      if(!this.occupied(boss.col,boss.row))this.addPiece(id,false,boss.col,boss.row,this.template(id));
    }
    this.updateHud();
  }

  getFormationInfo(){return {seed:this.formationSeed,variant:this.lastFormationKey};}

  addPiece(id, player, col, row, template = null, deployed=false) {
    const u = template || this.template(id);
    const ownerTurn=player?this.playerTurnCount:this.enemyTurnCount;
    const piece = { id, player, col, row, range: u.range, symbol: u.symbol, moved: false, aiming: false, flying: false, dragonPhase: id === 'dragon' ? 'move' : null, acted: false, deployed, deployedOnTurn: deployed ? ownerTurn : null, canAttack: !deployed, el: null };
    (player ? this.units : this.enemies).push(piece);
    this.drawPiece(piece);
    return piece;
  }

  drawPiece(piece) {
    const board = document.getElementById('board');
    if (!board) return;
    const el = document.createElement('div');
    el.className = `entity ${piece.player ? '' : 'enemy'} ${piece.id === 'king' || piece.id === 'queen' || piece.id === 'dragon' ? 'boss' : ''}`;
    el.textContent = piece.symbol;
    el.innerHTML = piece.symbol;
    board.appendChild(el);
    piece.el = el;
    el.onclick=(event)=>{event.stopPropagation();this.handleCellClick(piece.col,piece.row);};
    this.positionPiece(piece, false);
  }

  positionPiece(piece, animate = true) {
    if (!piece.el) return;
    const boss = piece.id === 'king' || piece.id === 'queen' || piece.id === 'dragon';
    const offset = boss ? 2 : 4;
    if (animate) piece.el.style.transition = `left ${Math.max(.12, .42 / this.animationSpeed)}s ease-in-out, top ${Math.max(.12, .42 / this.animationSpeed)}s ease-in-out`;
    piece.el.style.left = `${piece.col * this.cellSize + offset}px`;
    piece.el.style.top = `${piece.row * this.cellSize + offset}px`;
    piece.el.dataset.col = String(piece.col);
    piece.el.dataset.row = String(piece.row);
  }

  handleCellClick(col, row) {
    if (this.state !== 'PLAYER_TURN' || this.turn !== 'player' || this.busy || this.ended) return;
    const occupant = this.pieceAt(col, row);

    if (this.mode === 'select') {
      const pending=this.cardDeployPending.find(action=>action.col===col&&action.row===row);
      if(pending){this.cancelDeployment(pending.id);return;}
    }

    if (this.mode === 'archerAim') {
      if (this.selectedPiece && occupant && !occupant.player) {
        const valid = this.attackTargets({...this.selectedPiece, aiming:true}).some(p => p.col === col && p.row === row);
        if (valid) {
          this.performAttack(this.selectedPiece,occupant);
          this.setMessage('Ataque de arquero ejecutado.');
        }
      }
      return;
    }

    if (this.mode === 'dragonMove') {
      if (this.selectedPiece) {
        if (occupant && !occupant.player && this.attackTargets(this.selectedPiece).some(p=>p.col===col&&p.row===row)) {
          this.performAttack(this.selectedPiece,occupant);
        } else if (!occupant && this.moveDestinations(this.selectedPiece).some(p=>p.col===col&&p.row===row)) {
          this.movePiece(this.selectedPiece,col,row);
          this.selectedPiece.dragonPhase='attack';
        }
      }
      return;
    }

    if (this.mode === 'dragonAttack') {
      if (this.selectedPiece && occupant && !occupant.player && this.attackTargets(this.selectedPiece).some(p=>p.col===col&&p.row===row)) {
        this.performAttack(this.selectedPiece,occupant);
      }
      return;
    }

    if (this.mode === 'deploy') {
      if (col > 1) return this.setMessage('Solo puedes desplegar en las dos primeras columnas, junto a la Fortaleza.');
      if (occupant) return this.setMessage('La casilla está ocupada.');
      if (this.isDeployReserved(col,row)) return this.setMessage('Esa casilla ya está reservada.');
      const u = this.template(this.selectedUnitId);
      if (this.refuerzos < u.cost) return this.setMessage(`Necesitas ${u.cost} Refuerzos.`);
      this.refuerzos -= u.cost;
      const cardIndex=this.selectedCardIndex;
      const cardId=this.cardHand[cardIndex];
      this.cardHand.splice(cardIndex,1);
      const piece=this.addPiece(cardId,true,col,row,this.template(cardId),true);
      piece.el?.classList.add('deploying','deploy-confirm');
      this.effect(col,row,'deploy-effect');
      setTimeout(()=>piece.el?.classList.remove('deploy-confirm'),700);
      this.cardUsedThisCycle=true;
      this.selectedCardIndex=-1;
      this.selectedUnitId=null;
      this.mode='select';
      this.clearHighlights();
      this.renderCards();
      this.updateHud();
      this.checkEnemyArmyVictory();
      this.checkDefeat();
      this.setMessage(`${u.name} desplegado inmediatamente.`);
      return;
    }

    if (occupant && occupant.player) {
      this.selectedPiece = occupant;
      this.mode = 'piece';
      this.showPieceOptions(occupant);
      return;
    }

    if (this.selectedPiece) {
      const target = occupant && !occupant.player ? occupant : null;
      if (target && this.attackTargets(this.selectedPiece).some(p => p.col === col && p.row === row)) {
        this.performAttack(this.selectedPiece, target);
      } else if (!occupant && this.moveDestinations(this.selectedPiece).some(p => p.col === col && p.row === row)) {
        this.movePiece(this.selectedPiece, col, row);
      } else {
        this.setMessage('Movimiento o ataque no válido.');
      }
    }
  }

  showPieceOptions(piece) {
    if (this.actionTaken.has(piece)) return this.setMessage(`${this.template(piece.id).name} ya realizó una acción.`);
    this.clearHighlights();
    document.querySelectorAll('.entity.selected').forEach(el=>el.classList.remove('selected'));
    piece.el?.classList.add('selected');
    document.querySelectorAll('.deploy-card').forEach(b => b.classList.remove('selected'));
    const moves = this.moveDestinations(piece);
    const targets = this.attackTargets(piece);
    moves.forEach(p => this.highlight(p.col, p.row, 'move'));
    targets.forEach(p => {this.highlight(p.col,p.row,'attack');const target=this.pieceAt(p.col,p.row);target?.el?.classList.add('targeted');});

    if (piece.id === 'archer') {
      this.mode = 'piece';
      this.setArcherControls(piece);
    } else if (piece.id === 'dragon') {
      this.mode = 'piece';
      this.setDragonControls(piece);
    } else {
      let controls=document.getElementById('pieceControls');
      if(!controls){controls=document.createElement('div');controls.id='pieceControls';controls.className='piece-controls';document.querySelector('.battle-screen').appendChild(controls);} 
      controls.innerHTML=`<button class="action-btn" id="cancelPlanBtn">Cancelar movimiento</button>`;
      document.getElementById('cancelPlanBtn').onclick=()=>this.cancelPlayerPlan(piece);
    }
  }

  setArcherControls(piece) {
    let controls = document.getElementById('pieceControls');
    if (!controls) {
      controls = document.createElement('div'); controls.id = 'pieceControls'; controls.className = 'piece-controls';
      document.querySelector('.battle-screen').appendChild(controls);
    }
    controls.innerHTML = `<button class="action-btn ${piece.aiming ? 'primary' : ''}" id="aimBtn">${piece.aiming ? 'APUNTANDO' : 'APUNTAR'}</button><button class="action-btn" id="cancelArcherPlan">Cancelar movimiento</button>`;
    document.getElementById('cancelArcherPlan').onclick=()=>this.cancelPlayerPlan(piece);
    document.getElementById('aimBtn').onclick = () => {
      if (this.state !== 'PLAYER_TURN' || this.turn !== 'player' || this.busy || this.actionTaken.has(piece)) return;
      if(piece.aiming){
        piece.aiming=false;
        this.mode='piece';
        this.clearHighlights();
        this.moveDestinations(piece).forEach(p=>this.highlight(p.col,p.row,'move'));
        this.attackTargets(piece).forEach(p=>this.highlight(p.col,p.row,'attack'));
        this.setArcherControls(piece);
        this.setMessage('Modo Posición activado.');
        return;
      }
      piece.aiming = true;
      this.mode = 'archerAim';
      this.clearHighlights();
      this.attackTargets(piece).forEach(target => this.highlight(target.col, target.row, 'attack'));
      const direction=piece.player?1:-1;
      for(const dr of [-1,0,1]){
        for(let dc=1;dc<=5;dc++){
          const col=piece.col+direction*dc,row=piece.row+dr;
          if(!this.inBounds(col,row))break;
          const occupant=this.pieceAt(col,row);
          if(occupant){if(!occupant.player)this.highlight(col,row,'attack');break;}
          this.highlight(col,row,'flight');
        }
      }
      this.setMessage('Modo Apuntar activado. Elige una casilla objetivo en las tres direcciones delanteras.');
    };
  }

  setDragonControls(piece) {
    let controls = document.getElementById('pieceControls');
    if (!controls) {
      controls = document.createElement('div'); controls.id = 'pieceControls'; controls.className = 'piece-controls';
      document.querySelector('.battle-screen').appendChild(controls);
    }
    const inMovePhase=piece.dragonPhase==='move';
    const label=inMovePhase?'MOVIMIENTO':'ATAQUE';
    controls.innerHTML = `<button class="action-btn primary" id="dragonModeBtn">${label}</button><button class="action-btn" id="cancelDragonPlan">Cancelar acción</button>`;
    document.getElementById('cancelDragonPlan').onclick=()=>this.cancelPlayerPlan(piece);
    document.getElementById('dragonModeBtn').onclick = () => {
      if (this.state !== 'PLAYER_TURN' || this.turn !== 'player' || this.busy || this.actionTaken.has(piece)) return;
      this.clearHighlights();
      if(piece.dragonPhase==='move'){
        this.mode='dragonMove';
        this.moveDestinations(piece).forEach(p=>this.highlight(p.col,p.row,'move'));
        this.attackTargets(piece).forEach(p=>this.highlight(p.col,p.row,'attack'));
        this.setMessage('Dragón en movimiento. Elige una casilla diagonal adyacente.');
      }else{
        this.mode='dragonAttack';
        this.attackTargets(piece).forEach(p=>this.highlight(p.col,p.row,'attack'));
        this.setMessage('Dragón en ataque. Elige un enemigo diagonal adyacente.');
      }
    };
  }

  moveDestinations(piece) {
    const out=[];
    if(piece.aiming||piece.flying)return out;
    const direction=piece.player?1:-1;
    const add=(col,row)=>{if(this.inBounds(col,row)&&!this.occupied(col,row))out.push({col,row});};
    const slide=(dirs,range)=>{dirs.forEach(([dc,dr])=>{for(let i=1;i<=range;i++){const col=piece.col+dc*i,row=piece.row+dr*i;if(!this.inBounds(col,row)||this.occupied(col,row))break;add(col,row);}});};

    if(piece.id==='pawn'||piece.id==='guard'){
      const firstCol=piece.col+direction;
      if(this.inBounds(firstCol,piece.row)&&!this.occupied(firstCol,piece.row)){
        add(firstCol,piece.row);
        if(!piece.moved){const secondCol=piece.col+direction*2;if(this.inBounds(secondCol,piece.row)&&!this.occupied(secondCol,piece.row))add(secondCol,piece.row);}
      }
    }else if(piece.id==='rook'){
      slide([[1,0],[-1,0],[0,1],[0,-1]],piece.range||7);
    }else if(piece.id==='bishop'){
      slide([[1,1],[1,-1],[-1,1],[-1,-1]],piece.range||7);
    }else if(piece.id==='queen'){
      slide([[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]],piece.range||7);
    }else if(piece.id==='king'){
      slide([[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]],1);
    }else if(piece.id==='knight'){
      [[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]].forEach(([dc,dr])=>add(piece.col+dc,piece.row+dr));
    }else if(piece.id==='archer'){
      [-1,0,1].forEach(dr=>add(piece.col+direction,piece.row+dr));
    }else if(piece.id==='bandit'){
      for(let i=1;i<=2;i++){
        const col=piece.col+direction*i;if(!this.inBounds(col,piece.row)||this.occupied(col,piece.row))break;add(col,piece.row);
      }
      for(let dr=-1;dr<=1;dr+=2)for(let i=1;i<=2;i++){
        const col=piece.col,row=piece.row+dr*i;if(!this.inBounds(col,row)||this.occupied(col,row))break;add(col,row);
      }
    }else if(piece.id==='dragon'){
      if(piece.dragonPhase==='move'){
        [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([dc,dr])=>add(piece.col+dc,piece.row+dr));
      }
    }
    return out;
  }

  canCaptureCell(piece, col, row) {
    if (!this.inBounds(col, row) || !piece || piece.canAttack===false) return false;
    if (piece.col === col && piece.row === row) return false;
    const target = this.pieceAt(col, row);
    if (!target || target.player === piece.player) return false;

    if (piece.id === 'rook') {
      if (piece.col !== col && piece.row !== row) return false;
      const dc = Math.sign(col-piece.col);
      const dr = Math.sign(row-piece.row);
      const distance = Math.abs(col-piece.col)+Math.abs(row-piece.row);
      if (distance < 1 || distance > (piece.range || 7)) return false;
      for (let step=1; step<distance; step++) {
        if (this.pieceAt(piece.col+dc*step,piece.row+dr*step)) return false;
      }
      return true;
    }

    return this.attackTargets(piece).some(p=>p.col===col&&p.row===row);
  }

  attackTargets(piece) {
    const out=[];
    if(piece?.canAttack===false)return out;
    const direction=piece.player?1:-1;
    const addEnemy=(col,row)=>{if(!this.inBounds(col,row))return false;const target=this.pieceAt(col,row);if(!target)return true;if(target.player!==piece.player){out.push({col,row});}return false;};
    const slide=(dirs,range)=>{dirs.forEach(([dc,dr])=>{for(let i=1;i<=range;i++){const col=piece.col+dc*i,row=piece.row+dr*i;if(!this.inBounds(col,row))break;if(!addEnemy(col,row))break;}});};

    if(piece.id==='pawn'||piece.id==='guard'){
      addEnemy(piece.col+direction,piece.row-1);
      addEnemy(piece.col+direction,piece.row+1);
    }else if(piece.id==='rook'){
      slide([[1,0],[-1,0],[0,1],[0,-1]],piece.range||7);
    }else if(piece.id==='bishop'){
      slide([[1,1],[1,-1],[-1,1],[-1,-1]],piece.range||7);
    }else if(piece.id==='queen'){
      slide([[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]],piece.range||7);
    }else if(piece.id==='king'){
      slide([[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]],1);
    }else if(piece.id==='knight'){
      [[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]].forEach(([dc,dr])=>addEnemy(piece.col+dc,piece.row+dr));
    }else if(piece.id==='archer'){
      if(piece.aiming){[-1,0,1].forEach(dr=>{for(let dc=1;dc<=5;dc++){const col=piece.col+direction*dc,row=piece.row+dr;if(!this.inBounds(col,row))break;if(!addEnemy(col,row))break;}});}
    }else if(piece.id==='bandit'){
      [[direction,0],[0,1],[0,-1]].forEach(([dc,dr])=>{for(let i=1;i<=2;i++){const col=piece.col+dc*i,row=piece.row+dr*i;if(!this.inBounds(col,row))break;if(!addEnemy(col,row))break;}});
    }else if(piece.id==='dragon'){
      [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([dc,dr])=>addEnemy(piece.col+dc,piece.row+dr));
    }
    return out;
  }

  movePiece(piece, col, row) {
    if (this.state !== 'PLAYER_TURN' || this.busy) return;
    if (!this.moveDestinations(piece).some(p=>p.col===col&&p.row===row)) return;
    piece.col=col;piece.row=row;piece.moved=true;piece.acted=true;
    if(piece.id==='dragon')piece.dragonPhase='attack';
    this.actionTaken.add(piece);
    this.positionPiece(piece,true);
    this.clearHighlights();
    this.mode='select';
    this.refreshEnemyPreview();
    this.setMessage(`${this.template(piece.id).name} preparado para moverse. Cambia o cancela antes de finalizar.`);
  }

  performAttack(attacker, target) {
    if (target.player === attacker.player || this.state !== 'PLAYER_TURN' || this.busy) return;
    if (!this.canCaptureCell(attacker,target.col,target.row)) return;
    this.removePiece(target);
    if(attacker.id==='dragon'){
      if(attacker.dragonPhase==='attack'){
        attacker.dragonPhase='move';
      }else{
        attacker.col=target.col;attacker.row=target.row;attacker.dragonPhase='attack';attacker.moved=true;this.positionPiece(attacker,true);
      }
    }else if(attacker.id!=='archer'){
      attacker.col=target.col;attacker.row=target.row;attacker.moved=true;this.positionPiece(attacker,true);
    }
    attacker.acted=true;this.actionTaken.add(attacker);this.clearHighlights();this.mode='select';
    if(CM.audio)CM.audio.effect('capture');
    this.checkEnemyArmyVictory();this.checkDefeat();
    this.refreshEnemyPreview();
    this.setMessage(`${this.template(attacker.id).name} preparado para capturar a ${this.template(target.id).name}.`);
  }

  capturePiece(target, attacker) {
    if(CM.audio)CM.audio.effect('capture');
    const targetCol = target.col, targetRow = target.row;
    this.removePiece(target);
    if (attacker) {
      attacker.col = targetCol;
      attacker.row = targetRow;
      this.positionPiece(attacker, true);
      attacker.moved = true;
    }
  }

  effect(col, row, cls = 'attack-effect') {
    const board = document.getElementById('board');
    if (!board) return;
    const el = document.createElement('div'); el.className = `effect ${cls}`; el.style.transform = `translate(${col * this.cellSize + 8}px,${row * this.cellSize + 8}px)`; board.appendChild(el); setTimeout(() => el.remove(), 700);
  }

  removePiece(piece) {
    if (piece.el) {piece.el.classList.add('defeated','captured');this.effect(piece.col,piece.row,'impact-effect');}
    setTimeout(() => { if (piece.el) piece.el.remove(); }, 300);
    const list = piece.player ? this.units : this.enemies;
    const index = list.indexOf(piece);
    if (index >= 0) list.splice(index, 1);
    if (!piece.player && piece.id === 'queen') { this.queenDefeated = true; }
    if (!piece.player && piece.id === 'king') { this.kingDefeated = true; }
    if (!piece.player && piece.id === 'queen') this.checkBossPhase();
    this.updateHud();
  }

  availableCardIds(){
    return ['pawn','knight','rook','bishop','archer','bandit','dragon'].filter(id=>CM.progress.unlockedUnits.includes(id)&&CM.UNITS[id]);
  }

  generateRandomHand(count=3,previous=[]){
    const available=[...this.availableCardIds()].sort(()=>Math.random()-.5);
    const preferred=available.filter(id=>!previous.includes(id));
    const remaining=available.filter(id=>previous.includes(id));
    const pool=[...preferred,...remaining];
    const hand=[];
    for(let i=0;i<count&&pool.length;i++) hand.push(pool[i]);
    return hand;
  }

  generateInitialHand(){this.cardHand=this.generateRandomHand(CM.progress.cardHandSize||3);}

  renderCards(){
    const hand=document.getElementById('cardHand');
    if(!hand)return;
    hand.innerHTML=this.cardHand.map((id,index)=>this.deployCard(id).replace(`data-card-id="${id}"`,`data-card-index="${index}" data-card-id="${id}"`).replace('</article>',`<button class="discard-card" data-discard-index="${index}">Descartar</button></article>`)).join('') + (this.cardHand.length===0?'<div class="empty-hand">Sin cartas</div>':'') + (this.cardHand.length?'<button class="action-btn discard-all" id="discardAllCards">Descartar todas</button>':'');
    hand.querySelectorAll('.game-card').forEach(card=>card.onclick=e=>{if(e.target.classList.contains('discard-card'))return;this.selectCard(Number(card.dataset.cardIndex));});
    hand.querySelectorAll('.discard-card').forEach(btn=>btn.onclick=e=>{e.stopPropagation();this.discardCard(Number(btn.dataset.discardIndex));});
    document.getElementById('discardAllCards')?.addEventListener('click',()=>this.discardAllCards());
  }

  selectCard(index){
    if(this.phase!=='planning'||this.busy)return;
    const id=this.cardHand[index];if(!id)return;
    if(this.selectedCardIndex===index&&this.mode==='deploy'){
      this.deselectCard();
      return;
    }
    this.selectedCardIndex=index;this.selectedUnitId=id;this.selectedPiece=null;this.mode='deploy';
    document.querySelectorAll('.game-card').forEach(c=>c.classList.remove('selected'));document.querySelector(`[data-card-index="${index}"]`)?.classList.add('selected');
    this.clearHighlights();this.showDeployCells();this.renderPendingDeployments();this.setMessage(`${this.template(id).name} seleccionada. Elige una casilla válida.`);if(CM.audio)CM.audio.effect('card');
  }

  deselectCard(){
    this.selectedCardIndex=-1;
    this.selectedUnitId=null;
    this.selectedPiece=null;
    this.mode='select';
    document.querySelectorAll('.game-card').forEach(c=>c.classList.remove('selected'));
    this.clearHighlights();
    this.renderPendingDeployments();
    this.setMessage('Carta deseleccionada.');
  }

  discardAllCards(){
    if(this.phase!=='planning'||this.busy||this.cardHand.length===0)return;
    const refund=this.refundForCards(this.cardHand.length);
    CM.ui.modal('Descartar toda la mano',`<p>Descartarás ${this.cardHand.length} cartas por ${this.formatRefuerzos(refund)} Refuerzos.</p>`,`<button class="action-btn" id="cancelDiscardAll">Cancelar</button><button class="action-btn danger" id="confirmDiscardAll">Descartar todas</button>`);
    document.getElementById('cancelDiscardAll').onclick=()=>CM.ui.closeModal();
    document.getElementById('confirmDiscardAll').onclick=()=>{const count=this.cardHand.length;this.cardHand=[];this.refuerzos=this.normalizeRefuerzos(this.refuerzos+refund);this.updateHud();this.renderCards();CM.ui.closeModal();this.setMessage(`${count} cartas descartadas. +${this.formatRefuerzos(refund)} Refuerzos.`);if(CM.audio)CM.audio.effect('discard');};
  }

  discardCard(index){
    if(this.phase!=='planning'||this.busy||!this.cardHand[index])return;
    this.cardHand.splice(index,1);
    if(this.selectedCardIndex===index)this.deselectCard();
    else if(this.selectedCardIndex>index)this.selectedCardIndex--;
    const refund=this.refundForCards(1);this.refuerzos=this.normalizeRefuerzos(this.refuerzos+refund);this.updateHud();this.renderCards();this.setMessage(`Carta descartada. +${this.formatRefuerzos(refund)} Refuerzo.`);if(CM.audio)CM.audio.effect('discard');
  }

  shuffleCards(){
    if(this.phase!=='planning'||this.busy||this.shuffleAnimating)return;
    const cost=Number.isFinite(Number(CM.progress.shuffleCost))?Number(CM.progress.shuffleCost):3;
    if(!this.cardHand.length)return this.setMessage('No hay cartas para barajar.');
    if(this.refuerzos<cost)return this.setMessage(`Necesitas ${this.formatRefuerzos(cost)} Refuerzos para barajar.`);
    this.refuerzos=this.normalizeRefuerzos(this.refuerzos-cost);this.shuffleAnimating=true;
    const old=[...this.cardHand];const hand=document.getElementById('cardHand');if(hand)hand.classList.add('shuffling');
    setTimeout(()=>{this.cardHand=this.generateRandomHand(CM.progress.cardHandSize||3,old);this.shuffleAnimating=false;if(hand)hand.classList.remove('shuffling');this.selectedCardIndex=-1;this.selectedUnitId=null;this.mode='select';this.renderCards();this.clearHighlights();this.renderPendingDeployments();this.updateHud();this.setMessage('Cartas barajadas.');if(CM.audio)CM.audio.effect('shuffle');},400);
  }

  replenishCards(){
    const maxCards=CM.progress.cardHandSize||3;
    const missing=Math.max(0,maxCards-this.cardHand.length);
    if(missing===0)return;
    const available=this.availableCardIds().filter(id=>!this.cardHand.includes(id));
    for(let i=available.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [available[i],available[j]]=[available[j],available[i]];
    }
    while(this.cardHand.length<maxCards&&available.length){
      this.cardHand.push(available.shift());
    }
  }

  endPlayerTurn() {
    if (this.state !== 'PLAYER_TURN' || this.busy || this.ended) return;
    this.playerPending.clear();
    this.clearEnemyPreview();
    this.clearHighlights();
    document.querySelectorAll('.deploy-card').forEach(b => b.disabled = true);
    document.getElementById('endTurnBtn').disabled = true;
    this.beginEnemyTurn();
  }

  async beginEnemyTurn(){
    if(this.ended||this.state==='ENEMY_TURN'||this.state==='ENEMY_ACTION')return;
    this.state='ENEMY_THINKING';this.phase='enemy';this.turn='enemy';this.busy=true;
    this.enemyTurnCount++;
    this.enemies.forEach(piece=>{if(piece.deployed&&piece.deployedOnTurn<this.enemyTurnCount)piece.canAttack=true;});
    this.clearEnemyPreview();this.clearHighlights();
    document.querySelectorAll('.deploy-card').forEach(b=>b.disabled=true);
    document.querySelectorAll('.game-card').forEach(c=>c.classList.remove('selected'));
    this.selectedCardIndex=-1;this.selectedUnitId=null;this.selectedPiece=null;this.mode='select';
    document.querySelector('.battle-screen')?.classList.add('enemy-phase');
    document.getElementById('turnStatus').innerHTML='<strong>TURNO DEL ENEMIGO</strong><span>EL ENEMIGO ESTÁ PENSANDO...</span>';
    await this.wait(350);
    if(this.ended)return;
    this.state='ENEMY_ACTION';
    for(const piece of [...this.enemies]){
      if(this.ended||!this.enemies.includes(piece))continue;
      await this.executeEnemyAction(piece);
      if(this.ended)return;
    }
    await this.deployEnemyReinforcement();
    this.checkEnemyArmyVictory();
    this.checkDefeat();
    if(!this.ended)this.beginPlayerTurn();
  }

  async executeEnemyAction(piece){
    if(!piece.el||this.ended)return;
    const targets=this.attackTargets(piece).map(p=>this.pieceAt(p.col,p.row)).filter(p=>p&&p.player);
    if(piece.id==='dragon'){
      if(piece.dragonPhase==='move'){
        const targets=this.attackTargets(piece).map(p=>this.pieceAt(p.col,p.row)).filter(p=>p&&p.player);
        if(targets.length){
          const target=targets[0];this.effect(target.col,target.row,'attack-effect');this.removePiece(target);
          piece.col=target.col;piece.row=target.row;piece.moved=true;piece.dragonPhase='attack';
          this.positionPiece(piece,true);await this.wait(420/this.animationSpeed);return;
        }
        const destinations=this.moveDestinations(piece).sort((a,b)=>{
          const da=this.units.length?Math.min(...this.units.map(u=>Math.abs(u.col-a.col)+Math.abs(u.row-a.row))):99;
          const db=this.units.length?Math.min(...this.units.map(u=>Math.abs(u.col-b.col)+Math.abs(u.row-b.row))):99;
          return da-db;
        });
        if(!destinations.length)return;
        piece.col=destinations[0].col;piece.row=destinations[0].row;piece.moved=true;piece.dragonPhase='attack';
        this.positionPiece(piece,true);await this.wait(420/this.animationSpeed);return;
      }
      const attackTargets=this.attackTargets(piece).map(p=>this.pieceAt(p.col,p.row)).filter(p=>p&&p.player);
      if(!attackTargets.length)return;
      const target=attackTargets[0];this.effect(target.col,target.row,'attack-effect');this.removePiece(target);
      piece.dragonPhase='move';await this.wait(420/this.animationSpeed);return;
    }
    if(targets.length){
      const target=targets[0];
      if(!this.canCaptureCell(piece,target.col,target.row))return;
      this.effect(target.col,target.row,'attack-effect');
      this.removePiece(target);
      if(piece.id!=='archer'){piece.col=target.col;piece.row=target.row;piece.moved=true;this.positionPiece(piece,true);}
      if(CM.audio)CM.audio.effect('capture');
      await this.wait(420/this.animationSpeed);return;
    }
    const moves=this.moveDestinations(piece).sort((a,b)=>{
      const da=this.units.length?Math.min(...this.units.map(u=>Math.abs(u.col-a.col)+Math.abs(u.row-a.row))):99;
      const db=this.units.length?Math.min(...this.units.map(u=>Math.abs(u.col-b.col)+Math.abs(u.row-b.row))):99;
      return da-db;
    });
    if(!moves.length)return;
    const occupiedDestination=moves.filter(p=>this.pieceAt(p.col,p.row))[0];
    const destination=occupiedDestination||moves[0];
    if(!destination)return;
    piece.col=destination.col;piece.row=destination.row;piece.moved=true;this.positionPiece(piece,true);
    if(CM.audio)CM.audio.effect('move');
    await this.wait(420/this.animationSpeed);
  }

  async deployEnemyReinforcement(){
    this.enemyResources++;
    const costs={pawn:1,knight:3,rook:3,bishop:3,bandit:2,archer:3};
    const available=Object.keys(costs).filter(id=>costs[id]<=this.enemyResources);
    if(!available.length)return;
    const id=available[Math.floor(Math.random()*available.length)];
    const cells=[];for(let row=0;row<this.rows;row++)for(let col=this.cols-8;col<this.cols;col++)if(!this.occupied(col,row))cells.push({col,row});
    if(!cells.length)return;
    const destination=cells[Math.floor(Math.random()*cells.length)];
    this.enemyResources-=costs[id];
    const piece=this.addPiece(id,false,destination.col,destination.row,this.template(id),true);
    piece.el?.classList.add('deploying','deploy-confirm');this.effect(destination.col,destination.row,'deploy-effect');
    setTimeout(()=>piece.el?.classList.remove('deploy-confirm'),700);
    await this.wait(380/this.animationSpeed);
  }

  checkDefeat(){
    if(this.ended||this.units.length>0)return;
    if(!this.canPlayerDeploy())this.defeat();
  }

  prepareEnemyPlans(preview=false) {
    if(preview)this.clearEnemyPreview();
    this.enemyPending.clear();
    [...this.enemies].forEach(piece => {
      if(piece.id==='archer')piece.aiming=true;
      if(piece.id==='dragon'){
        const destinations=this.moveDestinations(piece).sort((a,b)=>{
          const da=this.units.length?Math.min(...this.units.map(u=>Math.abs(u.col-a.col)+Math.abs(u.row-a.row))):99;
          const db=this.units.length?Math.min(...this.units.map(u=>Math.abs(u.col-b.col)+Math.abs(u.row-b.row))):99;
          return da-db;
        });
        if(destinations.length){const destination=destinations[0];this.enemyPending.set(piece,{type:'dragon',to:destination});if(preview)this.markEnemyPending(piece,destination.col,destination.row);}
        return;
      }
      const targets = this.attackTargets(piece).map(p => this.pieceAt(p.col,p.row)).filter(p => p && p.player);
      if (targets.length) {
        this.enemyPending.set(piece,{type:'capture',to:{col:targets[0].col,row:targets[0].row},target:targets[0],kind:'enemy'});
        if(preview)this.markEnemyPending(piece,targets[0].col,targets[0].row);
        return;
      }
      const moves = this.moveDestinations(piece).sort((a,b) => {
        const da=this.units.length?Math.min(...this.units.map(u=>Math.abs(u.col-a.col)+Math.abs(u.row-a.row))):99;
        const db=this.units.length?Math.min(...this.units.map(u=>Math.abs(u.col-b.col)+Math.abs(u.row-b.row))):99;
        return da-db;
      });
      if (moves.length) {
        const occupiedAtDestination = moves.filter(p=>this.pieceAt(p.col,p.row));
        const destination = occupiedAtDestination[0] || moves[0];
        this.enemyPending.set(piece,{type:'move',to:destination});
        if(preview)this.markEnemyPending(piece,destination.col,destination.row);
      }
    });
  }

  async legacyResolveSimultaneous() {
    const snapshotAtStart=[...this.units,...this.enemies].map(p=>({piece:p,col:p.col,row:p.row}));
    const occupied=new Set(snapshotAtStart.map(s=>`${s.col}:${s.row}`));
    const deployDestinations=new Map();
    this.cardDeployPending.forEach(pending=>{
      const destKey=`${pending.col}:${pending.row}`;
      if(!occupied.has(destKey)&&!deployDestinations.has(destKey)){deployDestinations.set(destKey,pending);occupied.add(destKey);}
      else this.setMessage('Despliegue cancelado por conflicto de casilla.');
    });
    deployDestinations.forEach(pending=>{
      const piece=this.addPiece(pending.type,true,pending.col,pending.row,null,true);
      piece.el?.classList.add('deploying');
      this.effect(pending.col,pending.row,'deploy-effect');
      if(CM.audio)CM.audio.effect('deploy');
    });
    document.querySelectorAll('.pending-deploy').forEach(el=>el.remove());
    this.cardDeployPending=[];
    const snapshot = [...this.units,...this.enemies].map(p=>({piece:p,col:p.col,row:p.row}));
    const allPlans=[...this.playerPending.entries()].map(([piece,plan])=>({piece,plan,player:true})).concat([...this.enemyPending.entries()].map(([piece,plan])=>({piece,plan,player:false})));
    const validPlans=[];

    allPlans.forEach(entry=>{
      if (!snapshot.some(s=>s.piece===entry.piece)) return;
      const plan=entry.plan;
      if (!this.inBounds(plan.to.col,plan.to.row)) return;
      if (plan.type==='move' && !this.moveDestinations(entry.piece).some(p=>p.col===plan.to.col&&p.row===plan.to.row)) return;
      if (plan.type==='capture' && !this.attackTargets(entry.piece).some(p=>p.col===plan.to.col&&p.row===plan.to.row)) return;
      validPlans.push(entry);
    });

    const destGroups=new Map();
    validPlans.forEach(entry=>{const key=`${entry.plan.to.col}:${entry.plan.to.row}`;if(!destGroups.has(key))destGroups.set(key,[]);destGroups.get(key).push(entry);});
    const blocked=new Set();
    destGroups.forEach(group=>{if(group.length>1)group.forEach(entry=>blocked.add(entry.piece));});

    const resolvedMoves=[];
    validPlans.forEach(entry=>{
      if (blocked.has(entry.piece)) return;
      const {piece,plan}=entry;
      if (plan.type==='capture') {
        const target=plan.target;
        if (!target || !snapshot.some(s=>s.piece===target)) return;
        if (!this.canCaptureCell(piece,plan.to.col,plan.to.row)) return;
        resolvedMoves.push({piece,to:plan.to,kind:'capture',target});
      } else {
        resolvedMoves.push({piece,to:plan.to,kind:'move'});
      }
    });

    const capturedTargets=new Set(resolvedMoves.filter(move=>move.kind==='capture').map(move=>move.target));
    resolvedMoves.forEach(move=>{
      if(capturedTargets.has(move.piece)) move.cancelled=true;
    });

    const moveGroups=new Map();
    resolvedMoves.forEach(move=>{const key=`${move.to.col}:${move.to.row}`;if(!moveGroups.has(key))moveGroups.set(key,[]);moveGroups.get(key).push(move);});
    moveGroups.forEach((group,key)=>{if(group.length>1){group.forEach(move=>{move.cancelled=true;});this.setMessage(`Conflicto resuelto: ambas piezas cancelaron el destino ${key}.`);}});

    const activeMoves=resolvedMoves.filter(move=>!move.cancelled);
    const captureMoves=activeMoves.filter(move=>move.kind==='capture');

    activeMoves.forEach(move=>{
      if (move.piece.el) move.piece.el.classList.remove('pending');
      if (move.kind==='capture') {
        this.effect(move.to.col,move.to.row,'attack-effect');
      }
    });

    captureMoves.forEach(move=>{
      const targetStillPresent=snapshot.some(s=>s.piece===move.target);
      if(targetStillPresent){
        this.playerPending.delete(move.target);
        this.enemyPending.delete(move.target);
        this.removePiece(move.target);
      }
    });

    await Promise.all(activeMoves.map(move=>new Promise(resolve=>{
      if (move.kind === 'capture') {
        if(move.piece.id!=='archer'){
          move.piece.col=move.to.col;
          move.piece.row=move.to.row;
          move.piece.moved=true;
          this.positionPiece(move.piece,true);
        }
        if(CM.audio)CM.audio.effect('capture');
        setTimeout(resolve,420/this.animationSpeed);
        return;
      }
      move.piece.col=move.to.col;move.piece.row=move.to.row;move.piece.moved=true;
      this.positionPiece(move.piece,true);
      if(CM.audio)CM.audio.effect(move.kind==='capture'?'capture':'move');
      setTimeout(resolve,420/this.animationSpeed);
    })));


    activeMoves.forEach(move=>{if(move.piece.player&&move.piece.col===this.cols-1)this.fortressEnemyCaptured=true;if(!move.piece.player&&move.piece.col===0)this.fortressPlayerCaptured=true;});
    if(!this.ended){
      this.checkEnemyArmyVictory();
      if(!this.ended&&this.units.length===0&&!this.canPlayerDeploy())this.defeat();
    }

    if(!this.ended) this.beginPlayerTurn();
  }

  beginPlayerTurn() {
    if(this.ended)return;
    this.phase = 'planning';
    this.turn = 'player';
    this.state='PLAYER_TURN';
    this.busy = false;
    this.playerPending.clear();
    this.enemyPending.clear();
    this.actionTaken.clear();
    this.playerTurnCount++;
    this.units.forEach(piece => { piece.acted = false; if(piece.deployed&&piece.deployedOnTurn<this.playerTurnCount)piece.canAttack=true; });
    this.refuerzos += CM.progress.reinforcementPerTurn || 1;
    this.cardTurnsUsed++;
    const replenishEvery=CM.progress.cardReplenishTurns||2;
    if(this.cardTurnsUsed>=replenishEvery){
      this.replenishCards();
      this.cardUsedThisCycle=false;
      this.cardTurnsUsed=0;
      if(this.cardHand.length< (CM.progress.cardHandSize||3)) this.setMessage('La baraja no tiene suficientes cartas disponibles.');
    }
    this.renderCards();
    document.querySelectorAll('.deploy-card').forEach(b => b.disabled = false);
    document.getElementById('endTurnBtn').disabled = false;
    document.getElementById('turnStatus').innerHTML = '<strong>TURNO DEL JUGADOR</strong><span>Planificación activa</span>';
    document.querySelector('.battle-screen').classList.remove('enemy-phase');
    this.clearEnemyPreview();
    this.clearHighlights();
    this.updateHud();
    this.units.forEach(piece=>{piece.flying=false;piece.pendingDestination=null;if(piece.el){piece.el.classList.remove('pending');piece.el.innerHTML=piece.symbol;}});
    document.getElementById('turnStatus').innerHTML='<strong>TURNO DEL JUGADOR</strong><span>Planificación activa</span>';
    document.getElementById('endTurnBtn').disabled=false;
    document.querySelectorAll('.deploy-card').forEach(b=>b.disabled=false);
    this.setMessage(`Nueva fase de planificación. Recibes +${CM.progress.reinforcementPerTurn || 1} Refuerzo.`);
  }

  checkBossPhase() {
    if (this.levelIndex === 10 && this.queenAlive && this.queenDefeated && !this.kingAlive) {
      this.kingAlive = true;
      this.addPiece('king', false, 15, 5, this.template('king'));
      this.setMessage('Fase 2: el Rey Negro entra en combate.');
    }
  }

  highlight(col, row, type) {
    const cell = document.querySelector(`.cell[data-col="${col}"][data-row="${row}"]`);
    if (cell) cell.classList.add(type);
  }

  clearHighlights() {
    document.querySelectorAll('.cell.move,.cell.attack,.cell.flight,.cell.planned,.cell.planned-capture,.cell.deploy-pending,.cell.selected-row').forEach(c => c.classList.remove('move', 'attack', 'flight', 'planned', 'planned-capture', 'deploy-pending', 'selected-row'));
    document.querySelectorAll('.entity.selected,.entity.targeted').forEach(el=>el.classList.remove('selected','targeted'));
    if (this.phase === 'planning' && this.playerPending) this.restorePlayerPlans();
  }

  restorePlayerPlans() {
    this.playerPending.forEach((plan,piece) => {
      if (!piece.el || !plan.to) return;
      piece.el.classList.add('pending');
      piece.el.innerHTML = `${piece.symbol}<i class="pending-dot"></i>`;
      piece.pendingDestination={col:plan.to.col,row:plan.to.row};
      this.highlight(plan.to.col,plan.to.row,plan.type==='capture'||plan.type==='archer'?'planned-capture':'planned');
    });
  }

  markEnemyPending(piece,col,row) {
    if (!piece.el) return;
    piece.el.classList.add('enemy-pending');
    const plan=this.enemyPending.get(piece);
    const targetType=plan?.type==='capture'?'enemy-capture':'enemy-planned';
    this.highlight(col,row,targetType);
    this.renderEnemyArrow(piece,col,row,plan?.type==='capture');
  }

  renderEnemyArrow(piece,col,row,capture=false){
    const board=document.getElementById('board');
    if(!board||!piece.el)return;
    const arrow=document.createElement('div');
    arrow.className=`enemy-preview-arrow ${capture?'capture-threat':''}`;
    const startX=piece.col*this.cellSize+26;
    const startY=piece.row*this.cellSize+26;
    const endX=col*this.cellSize+26;
    const endY=row*this.cellSize+26;
    const dx=endX-startX,dy=endY-startY;
    const distance=Math.sqrt(dx*dx+dy*dy);
    const angle=Math.atan2(dy,dx)*180/Math.PI;
    arrow.style.left=`${startX}px`;arrow.style.top=`${startY-3}px`;
    arrow.style.width=`${distance}px`;
    arrow.style.transform=`rotate(${angle}deg)`;
    board.appendChild(arrow);
  }

  clearEnemyPreview(){
    document.querySelectorAll('.enemy-preview-arrow').forEach(el=>el.remove());
    document.querySelectorAll('.entity.enemy-pending').forEach(el=>el.classList.remove('enemy-pending'));
    document.querySelectorAll('.cell.enemy-planned,.cell.enemy-capture').forEach(c=>c.classList.remove('enemy-planned','enemy-capture'));
  }

  refreshEnemyPreview(){
    if(this.phase!=='planning'||this.ended)return;
    this.clearEnemyPreview();
    this.clearEnemyPreview();
  }

  markPending(piece, col, row) {
    if (!piece.el) return;
    piece.el.classList.add('pending');
    piece.el.innerHTML = `${piece.symbol}<i class="pending-dot"></i>`;
    if (col !== undefined && row !== undefined) piece.pendingDestination={col,row};
  }

  cancelPlayerPlan(piece) {
    if (this.phase !== 'planning') return;
    this.playerPending.delete(piece);
    piece.pendingDestination=null;
    if (piece.el) {piece.el.classList.remove('pending');piece.el.innerHTML=piece.symbol;}
    this.clearHighlights();
    this.restorePlayerPlans();
    this.refreshEnemyPreview();
    this.setMessage('Movimiento preparado cancelado.');
  }

  showDeployCells() {
    for (let row = 0; row < this.rows; row++) for (let col = 0; col <= 1; col++) if (!this.occupied(col, row)&&!this.isDeployReserved(col,row)) this.highlight(col, row, 'move');
  }

  isDeployReserved(col,row){return this.cardDeployPending.some(action=>action.col===col&&action.row===row);}

  renderPendingDeployments(){
    document.querySelectorAll('.pending-deploy').forEach(el=>el.remove());
    document.querySelectorAll('.cell.deploy-pending').forEach(cell=>cell.classList.remove('deploy-pending'));
    const board=document.getElementById('board');
    if(!board)return;
    this.cardDeployPending.forEach(action=>{
      this.highlight(action.col,action.row,'deploy-pending');
      const preview=document.createElement('div');
      preview.className='pending-deploy';
      preview.textContent=this.template(action.type).symbol;
      preview.dataset.deployId=String(action.id);
      preview.title='Despliegue pendiente. Pulsa para cancelar.';
      preview.style.left=`${action.col*this.cellSize+4}px`;
      preview.style.top=`${action.row*this.cellSize+4}px`;
      preview.onclick=event=>{event.stopPropagation();this.cancelDeployment(action.id);};
      action.el=preview;
      board.appendChild(preview);
    });
  }

  cancelDeployment(id){
    if(this.phase!=='planning'||this.busy)return;
    const index=this.cardDeployPending.findIndex(action=>action.id===id);
    if(index<0)return;
    const [action]=this.cardDeployPending.splice(index,1);
    action.el?.remove();
    this.cardHand.push(action.cardId);
    this.refuerzos+=action.cost;
    this.cardUsedThisCycle=this.cardDeployPending.length>0;
    this.clearHighlights();
    this.renderPendingDeployments();
    this.refreshEnemyPreview();
    this.renderCards();
    this.updateHud();
    this.setMessage('Despliegue cancelado. La carta y los Refuerzos fueron devueltos.');
    if(CM.audio)CM.audio.effect('discard');
  }

  pieceAt(col, row) { return [...this.units, ...this.enemies].find(p => p.col === col && p.row === row); }
  occupied(col, row) { return !!this.pieceAt(col, row)||this.isDeployReserved(col,row); }
  inBounds(col, row) { return col >= 0 && col < this.cols && row >= 0 && row < this.rows; }

  setMessage(message) {
    const el = document.getElementById('battleMessage');
    if (el) el.textContent = message;
  }

  normalizeRefuerzos(value){return Math.round((Number(value)||0)*2)/2;}
  formatRefuerzos(value){return this.normalizeRefuerzos(value).toFixed(this.normalizeRefuerzos(value)%1===0?0:1).replace('.0','');}
  refundForCards(count){const configured=Number(CM.progress.discardRefund);const rate=Number.isFinite(configured)?configured:0.5;return this.normalizeRefuerzos(count*rate);}

  updateHud() {
    const reinforcements = document.getElementById('reinforcements');
    if (reinforcements) reinforcements.textContent = this.formatRefuerzos(this.refuerzos);
    const shuffle=document.getElementById('shuffleCards');
    if(shuffle){const insufficient=this.refuerzos<3||!this.cardHand.length;shuffle.disabled=insufficient||this.shuffleAnimating;shuffle.title=insufficient&&!this.cardHand.length?'No hay cartas para barajar':'Necesitas 3 Refuerzos para barajar';}
    const enemyCount = document.getElementById('enemyCount');
    if (enemyCount) enemyCount.textContent = `Enemigos: ${this.enemies.length}`;
  }

  wait(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

  canPlayerDeploy() {
    if(!this.cardHand.length) return false;
    const freeCell=[];
    for(let row=0;row<this.rows;row++) for(let col=0;col<=1;col++) if(!this.occupied(col,row)) freeCell.push({col,row});
    if(!freeCell.length) return false;
    return this.cardHand.some(id=>this.template(id).cost<=this.refuerzos);
  }

  checkEnemyArmyVictory() {
    if(this.ended)return;
    if(this.enemies.length===0)this.victory();
  }

  victory() {
    if(CM.audio)CM.audio.effect('victory');
    if (this.ended) return;
    this.ended = true;
    if (this.testMode) { CM.ui.screen(`<section class="screen main-menu"><div class="panel menu-panel"><div class="story-kicker">Prueba completada</div><h1>${this.level.name}</h1><p>La simulación no modificó el progreso de campaña.</p><button class="action-btn primary" data-action="map">Volver al mapa</button></div></section>`); return; }
    if (!CM.progress.completed.includes(this.levelIndex)) CM.progress.completed.push(this.levelIndex);
    const unlockMap = { 3: 'bishop', 6: 'archer', 9: 'bandit', 10: 'dragon' };
    const unlock = unlockMap[this.levelIndex];
    if (unlock && !CM.progress.unlockedUnits.includes(unlock)) CM.progress.unlockedUnits.push(unlock);
    CM.progress.unlockedLevel = Math.max(CM.progress.unlockedLevel, Math.min(10, this.levelIndex + 1));
    CM.progress.lastLevel = this.levelIndex;
    CM.storage.save(CM.progress);

    if (unlock) {
      const u = this.template(unlock);
      CM.ui.modal('Nueva pieza desbloqueada', `<div class="unit-token">${u.symbol}</div><h3>${u.name}</h3><p>${u.description}</p><p>Captura ${u.capture} · Refuerzos ${u.cost}</p><p>Movimiento: ${u.move}</p>`, `<button class="action-btn primary" id="unlockContinue">Continuar</button>`);
      document.getElementById('unlockContinue').onclick = () => { CM.ui.closeModal(); CM.ui.screen(`<section class="screen main-menu"><div class="panel menu-panel"><div class="story-kicker">Victoria</div><h1>${this.level.name}</h1><p>El territorio ha sido liberado.</p><button class="action-btn primary" data-action="map">Volver al mapa</button></div></section>`); };
    } else {
      CM.ui.screen(`<section class="screen main-menu"><div class="panel menu-panel"><div class="story-kicker">Victoria</div><h1>${this.level.name}</h1><p>El territorio ha sido liberado.</p><button class="action-btn primary" data-action="map">Volver al mapa</button></div></section>`);
    }
  }

  defeat() {
    if(CM.audio)CM.audio.effect('defeat');
    if (this.ended) return;
    this.ended = true;
    CM.ui.screen(`<section class="screen main-menu"><div class="panel menu-panel"><div class="story-kicker">Derrota</div><h1>El castillo ha caído</h1><p>Reagrupa el ejército y prueba una formación distinta.</p><button class="action-btn primary" data-action="prepare" data-level="${this.levelIndex}">Reintentar</button><button class="action-btn" data-action="map">Mapa</button></div></section>`);
  }
};
