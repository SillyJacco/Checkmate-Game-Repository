window.CM = window.CM || {};

CM.defaultProgress = () => ({
  unlockedLevel:1, completed:[], unlockedUnits:['pawn','knight','rook'],
  initialReinforcements:5, reinforcementPerTurn:1,
  cardHandSize:3, discardRefund:0.5, shuffleCost:3, cardReplenishTurns:2,
  settings:{effects:70,speed:1,effectsEnabled:true},
  customUnits:{}, customLevels:{},
  lastLevel:1
});

CM.storage = {
  key:'checkmate.progress.v1',
  load(){ try { const saved=JSON.parse(localStorage.getItem(this.key))||{}; const progress={...CM.defaultProgress(),...saved}; progress.shuffleCost=3; progress.discardRefund=0.5; progress.unlockedUnits=['pawn','knight','rook']; if(progress.completed.includes(3)&&!progress.unlockedUnits.includes('bishop'))progress.unlockedUnits.push('bishop'); if(progress.completed.includes(6)&&!progress.unlockedUnits.includes('archer'))progress.unlockedUnits.push('archer'); if(progress.completed.includes(9)&&!progress.unlockedUnits.includes('bandit'))progress.unlockedUnits.push('bandit'); if(progress.completed.includes(10)&&!progress.unlockedUnits.includes('dragon'))progress.unlockedUnits.push('dragon'); return progress; } catch(e) { return CM.defaultProgress(); } },
  save(progress){ localStorage.setItem(this.key,JSON.stringify(progress)); },
  reset(){ localStorage.removeItem(this.key); return CM.defaultProgress(); }
};
