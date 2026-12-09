window.CM=window.CM||{};
CM.progress=CM.storage.load();
CM.army=['pawn','knight','rook'];

if(window.location.hostname==='localhost'||window.location.hostname==='127.0.0.1'||window.location.protocol==='file:'){
  const devScript=document.createElement('script');devScript.src='js/admin.js';document.head.appendChild(devScript);
}

function toast(message){CM.ui.toast(message)}

function renderSplash(){ CM.ui.screen(`<section class="screen splash"><div class="splash-content"><h1>CHECKMATE</h1><div class="splash-sub">El último reino</div><button class="action-btn primary" data-action="main-menu">Entrar al reino</button></div></section>`); }

function renderMenu(){ CM.ui.screen(`<section class="screen main-menu">${CM.ui.topbar('<button class="icon-btn" data-action="settings" title="Configuración">⚙</button>')}<div class="panel menu-panel"><div class="story-kicker">Comandante del Reino Blanco</div><h1>La guerra por el Gran Tablero</h1><div class="menu-grid"><button class="action-btn primary" data-action="story">Historia</button><button class="action-btn primary" data-action="map">Mapa del reino</button><button class="action-btn" data-action="encyclopedia">Enciclopedia</button><button class="action-btn" data-action="settings">Configuración</button><button class="action-btn primary" data-install-app hidden>Instalar Checkmate</button></div></div></section>`); updateInstallButton(); }

function renderStory(){ CM.ui.screen(`<section class="screen story">${CM.ui.topbar()}<div class="panel story-box"><div class="story-kicker">Prólogo</div><h1>El tablero quebrado</h1><p>Durante siglos, los reinos compartieron la paz bajo las reglas del Gran Tablero. Ahora, la Reina Negra ha roto el juramento y su ejército avanza desde la Ciudadela.</p><div class="dialogue"><b>Comandante Aldric</b><br>— Reunid las piezas de nuestros ancestros. Cada territorio perdido será recuperado.</div><p>Conduce al Reino Blanco por diez provincias hasta alcanzar el Rey Negro. El destino del tablero depende de tu siguiente movimiento.</p><div class="modal-actions"><button class="action-btn" data-action="main-menu">Volver</button><button class="action-btn primary" data-action="map">Ver el mapa</button></div></div></section>`); }

function renderMap(){
 const positions=[[80,470],[175,385],[280,450],[390,350],[500,430],[610,330],[720,410],[830,300],[915,390],[940,230]];
 let nodes=''; positions.forEach((p,i)=>{const n=i+1;const status=n<CM.progress.unlockedLevel?'completed':n===CM.progress.unlockedLevel?'available':'locked';const l=CM.LEVELS[i];nodes+=`<button class="level-node ${status} ${n===10?'boss':''}" style="left:${p[0]}px;top:${p[1]}px" data-level="${n}" ${n>CM.progress.unlockedLevel?'disabled':''}><strong>${n}</strong><span>${l.territory}</span></button>`;});
 let paths=''; for(let i=0;i<positions.length-1;i++){const a=positions[i],b=positions[i+1];paths+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#d2b66d" stroke-width="5" stroke-dasharray="11 9"/>`;}
 CM.ui.screen(`<section class="screen map-screen">${CM.ui.topbar('<button class="icon-btn" data-action="settings" title="Configuración">⚙</button>')}<div class="map-wrap"><div class="map-board"><svg class="path-svg" viewBox="0 0 1000 590"><g>${paths}</g></svg>${nodes}</div></div><aside id="levelInfo" class="level-info panel" style="display:none"></aside></section>`);
 document.querySelectorAll('.level-node:not(.locked)').forEach(btn=>btn.onclick=()=>showLevelInfo(Number(btn.dataset.level))); 
}

function showLevelInfo(n){ const l=CM.LEVELS[n-1],status=n<CM.progress.unlockedLevel?'Completado':n===CM.progress.unlockedLevel?'Disponible':'Bloqueado';const el=document.getElementById('levelInfo');el.style.display='block';el.innerHTML=`<div class="story-kicker">Nivel ${n} · ${status}</div><h3>${l.name}</h3><p>${l.desc}</p><p><b>Territorio:</b> ${l.territory}</p><p><b>Dificultad:</b> ${l.difficulty}</p><p><b>Enemigos:</b> ${l.enemies.join(', ')}</p><p><b>Recompensa:</b> ${l.reward} oro</p>${l.boss?'<p><b>Jefe:</b> '+(n===10?'Reina Negra y Rey Negro':l.boss)+'</p>':''}<div class="actions"><button class="action-btn" data-close-level>Cerrar</button>${n<=CM.progress.unlockedLevel?'<button class="action-btn primary" data-action="prepare" data-level="'+n+'">Preparar ejército</button>':''}</div>`; }

function renderPrepare(n){ const l=CM.LEVELS[n-1]; const unlockText={pawn:'Desde el inicio',knight:'Desde el inicio',rook:'Desde el inicio',bishop:'Completar nivel 3',archer:'Completar nivel 6',bandit:'Completar nivel 9',dragon:'Completar nivel 10'}; const cards=Object.entries(CM.UNITS).filter(([id])=>id==='king'||id==='queen'?false:true).map(([id,u])=>{const locked=!CM.progress.unlockedUnits.includes(id);const selected=CM.army.includes(id);return `<button class="army-card ${selected?'selected':''} ${locked?'locked':''}" data-unit="${id}" ${locked?'disabled':''}><div class="unit-token" style="background:${u.color}">${u.symbol}</div><h3>${u.name}</h3><p>${u.description}</p><p>Movimiento ${u.move} · Captura ${u.capture} · Refuerzos ${u.cost}</p><small>${locked?'Bloqueada: '+unlockText[id]:unlockText[id]}</small></button>`}).join(''); CM.ui.screen(`<section class="screen">${CM.ui.topbar(`Nivel ${n}`)}<div class="prepare panel"><h2>Preparación — ${l.name}</h2><p>${l.desc}</p><div class="prepare-layout"><div class="army-list">${cards}</div><aside class="panel army-summary"><h3>Ejército activo</h3><div id="armyCount">${CM.army.length} / 6 unidades</div><p id="armyNames">${CM.army.map(id=>CM.UNITS[id].name).join(', ')}</p><button class="action-btn primary" id="startBattle">Iniciar batalla</button></aside></div></div></section>`);
 document.querySelectorAll('.army-card').forEach(btn=>btn.onclick=()=>{const id=btn.dataset.unit;if(CM.army.includes(id)){CM.army=CM.army.filter(x=>x!==id)}else if(CM.army.length<6){CM.army.push(id)}else return toast('Máximo de 6 unidades');renderPrepare(n)});
 document.getElementById('startBattle').onclick=()=>startBattle(n);
}

function startBattle(n){ const game=new CM.Game(n);CM.currentGame=game;game.start(); }

function renderEncyclopedia(){ const cards=Object.entries(CM.UNITS).map(([id,u])=>`<article class="unit-card"><div class="unit-token" style="background:${u.color}">${u.symbol}</div><h3>${u.name}</h3><p>${u.description}</p><p>Movimiento ${u.move} · Captura ${u.capture}</p><p>Alcance ${u.range}</p><p>Costo ${u.cost} Refuerzos</p><small>Habilidad: ${u.special||'Ninguna'}</small></article>`).join(''); CM.ui.screen(`<section class="screen">${CM.ui.topbar()}<div class="encyclopedia panel"><h2>Enciclopedia del reino</h2><div class="unit-grid">${cards}</div></div></section>`); }

function renderSettings(){ CM.ui.screen(`<section class="screen main-menu">${CM.ui.topbar()}<div class="panel menu-panel"><h2>Configuración</h2><div class="settings-row"><span>Efectos</span><label><input id="effectsEnabled" type="checkbox" ${CM.progress.settings.effectsEnabled!==false?'checked':''}> Activos</label><input id="effectsVol" type="range" min="0" max="100" value="${CM.progress.settings.effects}"></div><div class="settings-row"><span>Velocidad predeterminada</span><select id="gameSpeed"><option value="1" ${CM.progress.settings.speed==1?'selected':''}>Normal</option><option value="1.5" ${CM.progress.settings.speed==1.5?'selected':''}>Rápida</option><option value="2" ${CM.progress.settings.speed==2?'selected':''}>Máxima</option></select></div><div class="modal-actions"><button class="action-btn" data-action="reset">Reiniciar campaña</button><button class="action-btn primary" data-action="main-menu">Guardar</button></div></div></section>`); const save=()=>{CM.progress.settings.effects=Number(document.getElementById('effectsVol').value);CM.progress.settings.speed=Number(document.getElementById('gameSpeed').value);CM.progress.settings.effectsEnabled=document.getElementById('effectsEnabled').checked;CM.storage.save(CM.progress);CM.audio?.setVolume();};document.querySelectorAll('input,select').forEach(el=>el.onchange=save); }

function resetCampaign(){ CM.ui.modal('Reiniciar campaña','<p>Se borrará todo el progreso, niveles y configuraciones modificadas.</p>',`<button class="action-btn" id="cancelReset">Cancelar</button><button class="action-btn danger" id="confirmReset">Borrar progreso</button>`); document.getElementById('cancelReset').onclick=()=>CM.ui.closeModal();document.getElementById('confirmReset').onclick=()=>{CM.progress=CM.storage.reset();CM.ui.closeModal();toast('Campaña reiniciada');renderMenu();}; }

let deferredInstallPrompt=null;
function updateInstallButton(){document.querySelectorAll('[data-install-app]').forEach(button=>{button.hidden=!deferredInstallPrompt;});}
async function installGame(){if(!deferredInstallPrompt)return;const prompt=deferredInstallPrompt;deferredInstallPrompt=null;updateInstallButton();await prompt.prompt();const choice=await prompt.userChoice;if(choice.outcome==='dismissed')toast('Puedes instalar Checkmate desde el menú del navegador.');}

window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferredInstallPrompt=event;updateInstallButton();});
window.addEventListener('appinstalled',()=>{deferredInstallPrompt=null;updateInstallButton();toast('Checkmate se instaló correctamente.');});
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){
  navigator.serviceWorker.register('./sw.js').catch(error=>console.error('No se pudo registrar el modo sin conexión de Checkmate.',error));
}

function handleAction(target){ const action=target.dataset.action;if(!action)return;
  if(action==='main-menu'||action==='story'||action==='map'||action==='encyclopedia'||action==='settings'||action==='prepare'||action==='reset'){if(CM.currentGame){CM.currentGame.stop();CM.currentGame=null;}}
  if(action==='main-menu')renderMenu();if(action==='story')renderStory();if(action==='map')renderMap();if(action==='encyclopedia')renderEncyclopedia();if(action==='settings')renderSettings();if(action==='prepare')renderPrepare(Number(target.dataset.level));if(action==='reset')resetCampaign(); }

document.addEventListener('click',e=>{if(CM.audio)CM.audio.unlock();const install=e.target.closest('[data-install-app]');if(install){installGame().catch(error=>{console.error('No se pudo instalar Checkmate.',error);toast('No se pudo completar la instalación.');});return;}const target=e.target.closest('[data-action]');if(target){if(CM.audio)CM.audio.effect('button');handleAction(target);}const close=e.target.closest('[data-close-level]');if(close)document.getElementById('levelInfo').style.display='none';});
renderSplash();
