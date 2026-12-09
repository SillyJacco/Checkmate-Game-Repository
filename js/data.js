window.CM = window.CM || {};

CM.UNITS = {
  pawn:{name:'Peón',symbol:'♟',color:'#55739a',range:2,cost:1,move:'pawn',capture:'pawn',description:'Avanza una casilla, dos en su primer movimiento y captura en diagonal.'},
  rook:{name:'Torre',symbol:'♜',color:'#657b72',range:7,cost:3,move:'line',capture:'line',description:'Avanza y captura en horizontal o vertical hasta siete casillas.'},
  bishop:{name:'Alfil',symbol:'♝',color:'#7480a2',range:7,cost:3,move:'diagonal',capture:'diagonal',description:'Se mueve y captura en diagonal hasta siete casillas.'},
  knight:{name:'Caballo',symbol:'♞',color:'#866d51',range:2,cost:3,move:'knight',capture:'knight',description:'Salta en forma de L y captura desde su casilla de llegada.'},
  queen:{name:'Reina Negra',symbol:'♛',color:'#9c7868',range:7,cost:0,move:'queen',capture:'queen',special:'Poder real y control amplio del tablero.',description:'Jefa enemiga que se mueve y captura en todas las direcciones.'},
  king:{name:'Rey Negro',symbol:'♚',color:'#a58f57',range:1,cost:0,move:'king',capture:'king',special:'Jefe protegido por la Reina y la guardia.',description:'Jefe enemigo que se mueve y captura una casilla en cualquier dirección.'},
  archer:{name:'Arquero',symbol:'➹',color:'#557a55',range:5,cost:3,move:'ranged',capture:'archerAim',special:'Posición y Apuntar.',description:'Avanza hacia delante y captura hasta cinco casillas delanteras o diagonales al apuntar.'},
  dragon:{name:'Dragón',symbol:'♢',color:'#93493d',range:1,cost:5,move:'dragonMove',capture:'dragonAttack',special:'Alterna movimiento diagonal y ataque diagonal.',description:'Se mueve una casilla en X, espera un turno y después ataca una casilla diagonal adyacente.'},
  bandit:{name:'Bandido',symbol:'⚔',color:'#6b6a48',range:2,cost:2,move:'bandit',capture:'bandit',special:'Movimiento rápido sin retroceso.',description:'Avanza hasta dos casillas y captura lateral o frontalmente hasta dos casillas.'},
  guard:{name:'Guardia Real',symbol:'♙',color:'#9a8a64',range:2,cost:2,move:'pawn',capture:'pawn',special:'Infantería de élite.',description:'Avanza hacia delante y captura diagonalmente hacia delante.'}
};

CM.LEVELS = [
 {name:'The First Move',territory:'Los Campos Blancos',difficulty:'Aprendiz',desc:'La primera línea enemiga pone a prueba a tu ejército.',enemies:['pawn'],reward:200,boss:null},
 {name:'The Forgotten Village',territory:'Pueblo Olvidado',difficulty:'Fácil',desc:'Recupera una aldea abandonada custodiada por infantería.',enemies:['pawn','bandit'],reward:260,boss:null},
 {name:"Rook's Fortress",territory:'Fortaleza de Piedra',difficulty:'Medio',desc:'Rompe las murallas protegidas por torres.',enemies:['rook','pawn','bandit'],reward:320,boss:'rook'},
 {name:"The Archer's Crossing",territory:'Cruce del Roble',difficulty:'Medio',desc:'Avanza bajo el fuego de arqueros enemigos.',enemies:['archer','pawn','knight'],reward:380,boss:null},
 {name:'The Dark Forest',territory:'Bosque Oscuro',difficulty:'Difícil',desc:'Los caminos cambian y el enemigo embosca tus columnas.',enemies:['bandit','archer','knight'],reward:440,boss:'bandit'},
 {name:'The Broken Kingdom',territory:'Reino Partido',difficulty:'Difícil',desc:'Restos de un reino ocupado por fuerzas variadas.',enemies:['pawn','rook','bishop','bandit'],reward:520,boss:'bishop'},
 {name:"Dragon's Territory",territory:'Cumbres Dracónicas',difficulty:'Élite',desc:'Criaturas antiguas defienden las montañas negras.',enemies:['dragon','knight','archer'],reward:620,boss:'dragon'},
 {name:'The Black Citadel',territory:'Ciudadela Negra',difficulty:'Élite',desc:'Las defensas principales del Reino Negro esperan.',enemies:['rook','bishop','queen','pawn'],reward:720,boss:'rook'},
 {name:'The Royal Guard',territory:'Patio Real',difficulty:'Maestro',desc:'La guardia personal rodea a los soberanos.',enemies:['king','queen','knight','archer','bandit'],reward:850,boss:'queen'},
 {name:'The Final Checkmate',territory:'El Gran Tablero',difficulty:'Legendario',desc:'Derrota a la Reina Negra y luego al Rey Negro.',enemies:['queen','king','dragon','guard'],reward:1200,boss:'final'}
];

CM.ENEMY_MULTIPLIER = {1:1,2:1.05,3:1.12,4:1.18,5:1.28,6:1.38,7:1.52,8:1.68,9:1.84,10:2.15};
