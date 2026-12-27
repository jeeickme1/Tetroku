const $=s=>document.querySelector(s)
const bakingColors=[
 'fff2cd f5d599','ffebbb f3c582','ffe4a8 edb568','ffdb92 e59d49','ffd078 d78936',
 'ffbe49 c16a1d','ffba45 bf661b','ffb540 bd621a','ffaf39 b65c17','ffa832 ad5014',
 'a35a32 663419'
]
const grid=$('#grid'), rack=$('footer'), floating=$('#float'), modal=$('#modal')
const game=new Game()
let previewEnabled=true, scores=[], recorded=false, best=0, selected=-1, drag=null
try{
 const saved=JSON.parse(localStorage.tetroku)
 previewEnabled=saved.previewEnabled!==false
 best=saved.best
 scores=saved.scores||[]
 recorded=!!saved.recorded
 Object.assign(game,saved.game)
 // Older saves recorded only whether at least one exchange had occurred.
 if(saved.game.exchanges===undefined){
  game.exchanges=saved.game.exchanged===false?0:1
  delete game.exchanged
 }
 if(saved.game.roundsPlayed===undefined){
  // The earlier catalog ended at id 18. Preserve its three exclusions.
  game.active.push(19,20,21)
 }
 game.prepareOffers()
 if(!saved.game.seeds){
  game.seeds=game.board.map(c=>c?newSeed():null)
  for(const p of game.hand)if(p)for(const cell of p.cells)cell.push(newSeed())
  game.clearedThisHand=game.streak>0 && game.hand.includes(null)
 }
 if(saved.game.roundsPlayed===undefined)save()
}catch{}
function paint(el,c,seed,age=0){
 if(!c) return
 const [light,dark]=bakingColors[age].split(' ')
 el.classList.add('cookie')
 if(perfect(age)){
  el.classList.add('perfect')
  el.setAttribute('aria-label','Goldbraun, doppelte Punkte für noch '+(darkStart-age)+' Züge')
 }
 el.style.setProperty('--topping',topping(seed))
 el.style.setProperty('--light','#'+light)
 el.style.setProperty('--dark','#'+dark)
}
function board(){
 grid.replaceChildren()
 game.board.forEach((c,i)=>{
  const el=document.createElement('div')
  el.className='tile'+((Math.floor(i/27)+Math.floor(i%9/3))%2?' alt':'')
  paint(el,c,game.seeds[i],game.ages[i])
  grid.append(el)
 })
}
function shape(p,size){
 const el=document.createElement('div')
 el.className='shape'
 el.style.gridTemplateColumns='repeat('+p.w+','+size+')'
 el.style.gridTemplateRows='repeat('+p.h+','+size+')'
 p.cells.forEach(([x,y,seed])=>{
  const block=document.createElement('div')
  block.style.gridArea=(y+1)+' / '+(x+1)
  paint(block,p.color,seed)
  el.append(block)
 })
 return el
}
function renderForecast(){
 const box=$('#forecast')
 box.replaceChildren()
 const alerts=[game.required,game.upcoming].filter(Boolean)
 box.hidden=!previewEnabled || !alerts.length
 if(box.hidden)return
 for(const next of alerts){
  const {part,rounds}=next
  const name=specials[part.id-firstSpecial]
  const warning=document.createElement('div')
  const mandatory=next===game.required
  warning.className=mandatory?'warning required':'warning'
  const icon=shape(part,Math.min(.83,2.4/Math.max(part.w,part.h))+'em')
  const label=document.createElement('span')
  const title=mandatory ? 'Pflicht' : name
  const countdown='in '+rounds+(rounds===1?' Runde':' Runden')
  label.append(title,document.createElement('br'),countdown)
  warning.setAttribute('aria-label',name+' '+countdown)
  warning.append(icon,label)
  box.append(warning)
 }
}
function render(){
 renderForecast()
 const progress=$('#progress')
 progress.replaceChildren()
 progress.append('Tausch '+game.progress+' / '+exchangeInterval)
 if(game.pair)progress.append(document.createElement('br'),'Paar '+game.pair.map(id=>sizes[id]).join(' + '))
 board()
 $('#score').textContent=game.score
 $('#best').textContent=best
 $('#combo').textContent='×'+game.streak
 rack.replaceChildren()
 game.hand.forEach((p,i)=>{
  const el=document.createElement('button')
  el.className='slot'+(i===selected?' selected':'')
  if(p){
   el.append(shape(p,Math.min(7,26/Math.max(p.w,p.h))+'em'))
   if(p.required)el.classList.add('must-play')
   el.disabled=!game.canPlace(p)
   if(el.disabled)el.setAttribute('aria-label','Passt momentan nicht')
   else el.onpointerdown=e=>begin(e,i)
  }else el.style.opacity=.4
  rack.append(el)
 })
}
function save(){
 best=Math.max(best,game.score)
 try{localStorage.tetroku=JSON.stringify({game,best,scores,recorded,previewEnabled})}catch{}
}
function place(x,y){
 const result=game.play(selected,x,y)
 if(!result){board();return}
 selected=-1
 save()
 render()
 const detail=result.bonus ? 'inkl. +'+result.bonus+' Goldbonus' : result.count+' geräumt'
 $('#note').textContent='+'+result.gain+' Punkte'+(result.count?'  ·  '+detail:'')
 result.cleared.forEach(k=>{
  const background=result.golden.includes(k)?'#ffde48':'white'
  grid.children[k].animate([{background,transform:'scale(1.2)'},{transform:'scale(1)'}],350)
 })
 if(result.over) finish()
 else if(game.pending) exchangeMenu()
}
function metrics(){
 const r=grid.children[0].getBoundingClientRect()
 return {r,step:grid.children[1].getBoundingClientRect().left-r.left}
}
function begin(e,i){
 if(drag||!e.isPrimary)return
 selected=i
 render()
 drag={id:e.pointerId,x:e.clientX,y:e.clientY}
 document.body.setPointerCapture(e.pointerId)
}
function move(e){
 if(!drag||drag.id!==e.pointerId)return
 if(!drag.active && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return
 const {r,step}=metrics(),p=game.hand[selected]
 if(!drag.active){
  floating.append(shape(p,r.width+'px'))
  drag.active=true
 }
 const left=e.clientX-p.w*step/2
 const top=Math.max(0,e.clientY-(p.h+.65)*step)
 floating.style.left=left+'px'
 floating.style.top=top+'px'
 const x=Math.round((left-r.left)/step),y=Math.round((top-r.top)/step)
 if(x===drag.col&&y===drag.row)return
 drag.col=x
 drag.row=y
 board()
 if(game.fits(p,x,y))p.cells.forEach(([a,b,seed])=>{
  const tile=grid.children[9*(y+b)+x+a]
  paint(tile,p.color,seed)
  tile.classList.add('ghost')
 })
}
document.onpointermove=move
document.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return
 move(e)
 const d=drag
 drag=null
 floating.replaceChildren()
 if(d.active)place(d.col,d.row)
}
document.onpointercancel=()=>{drag=null;floating.replaceChildren();board()}
grid.onpointerdown=e=>{
 if(selected<0||drag)return
 const {r,step}=metrics()
 place(Math.floor((e.clientX-r.left)/step),Math.floor((e.clientY-r.top)/step))
}
const panel=$('article')
function show(title,text=''){
 modal.hidden=false
 modal.className=''
 panel.replaceChildren()
 const heading=document.createElement('h2')
 heading.textContent=title
 panel.append(heading)
 if(text){
  const summary=document.createElement('p')
  summary.textContent=text
  panel.append(summary)
 }
}
function action(label,fn,secondary=false){
 const btn=document.createElement('button')
 btn.textContent=label
 btn.onclick=fn
 if(secondary)btn.className='secondary'
 panel.append(btn)
 return btn
}
function resume(){
 modal.hidden=true
 render()
 if(game.pending) exchangeMenu()
 else if(!game.moves()) finish()
}
function start(){
 Object.assign(game,new Game())
 recorded=false
 selected=-1
 $('#note').textContent='Zieh einen Keks aufs Blech!'
 save()
 resume()
}
function menu(){
 show('Tetroku','Kekse legen · Blech leeren')
 modal.className='home'
 const sample=document.createElement('div')
 sample.className='sample'
 for(const c of [2,1,4]){
  const cookie=document.createElement('div')
  paint(cookie,c,999+(c===4?0:c),c===2?0:c===1?perfectStart:darkStart)
  sample.append(cookie)
 }
 panel.prepend(sample)
 if(game.score && !recorded){
  action('Fortsetzen · '+game.score,resume)
  action('Neues Spiel',()=>{
   show('Neu starten?','Die laufende Partie geht verloren.')
   action('Neu starten',start)
   action('Zurück',menu,true)
  },true)
 }else action('Neues Spiel',start)
 action('Bestenliste',leaderboard,true)
 action('Spielregeln',()=>rules(menu),true)
 const toggle=action('',()=>{
  previewEnabled=!previewEnabled
  updateToggle()
  renderForecast()
  save()
 },true)
 function updateToggle(){
  toggle.textContent='Vorschau · '+(previewEnabled?'An':'Aus')
  toggle.setAttribute('aria-pressed',String(previewEnabled))
 }
 updateToggle()
 action('Ende',()=>{
  save()
  if(location.protocol==='file:' && /Android/.test(navigator.userAgent)){
   location.href='tetroku://exit'
  }else{
   show('Bis bald!','Du kannst diesen Tab jetzt schließen.')
   action('Zum Startmenü',menu)
  }
 },true)
}
function rules(back){
 show('So geht’s','Zieh drei Teile nacheinander aufs Blech oder tippe Teil und Ziel an. Graue Teile passen gerade nicht. Volle Reihen, Spalten und 3×3-Boxen verschwinden.')
 const steps=[
  'Nach 5 weiteren Zügen sind Kekse 5 Züge lang goldbraun. Der Stern verdoppelt ihren Anteil an den Räumpunkten. Danach bleiben sie dunkel.',
  'Pro Teil gibt’s 5 Punkte plus 1 je Keks. Für n Gruppen gibt’s 50 × n² × Serie. Jeder Abräumer erhöht die Serie. Ein Dreiersatz ohne Räumung beendet sie.',
  'Kleine Teile werden seltener. Alle 15 Gruppen wählst du ein Paar. Die leichte Form wird häufiger und beide kommen einmal zusammen.',
  'Eine Runde sind drei Teile. Die Vorschau zeigt Sonderformen 3 Runden vorher, Pflichtteile 2. Alle drei Teile müssen aufs Blech, die Reihenfolge ist frei.'
 ]
 for(const text of steps){
  const line=document.createElement('p')
  line.textContent=text
  panel.append(line)
 }
 action('Zurück',back)
}
function leaderboard(){
 show('Bestenliste',scores.length?'Top 10 auf diesem Gerät':'Noch keine Einträge')
 scores.forEach(({name,score},i)=>{
  const row=document.createElement('div')
  row.className='rank'
  const label=document.createElement('span')
  label.textContent=(i+1)+'. '+name
  const points=document.createElement('b')
  points.textContent=score
  row.append(label,points)
  panel.append(row)
 })
 action('Startmenü',menu)
}
function finish(){
 if(!recorded && qualifies(scores,game.score)){
  show('Top 10!',game.score+' Punkte · Wie heißt du?')
  const input=document.createElement('input')
  input.maxLength=16
  input.placeholder='Dein Name'
  input.setAttribute('aria-label','Dein Name')
  panel.append(input)
  const submit=()=>{
   if(recorded)return
   scores=ranked(scores,game.score,input.value)
   recorded=true
   save()
   leaderboard()
  }
  input.onkeydown=e=>{if(e.key==='Enter')submit()}
  action('Eintragen',submit)
  action('Ohne Eintrag',()=>{recorded=true;save();menu()},true)
 }else{
  recorded=true
  save()
  show('Blech voll!',game.score+' Punkte · Rekord '+best)
  action('Neue Runde',start)
  action('Startmenü',menu,true)
 }
}
function exchangeMenu(){
 show('Formtausch','Wähle ein Paar mit '+game.pairTotal+' Keksen. Die leichte Form kommt bis zum nächsten Tausch häufiger. Beide Teile bekommst du einmal zusammen.')
 const list=document.createElement('div')
 list.className='pairs'
 panel.append(list)
 let selectedPair
 game.offers.forEach((pair,index)=>{
  const btn=document.createElement('button')
  btn.setAttribute('aria-pressed','false')
  const [easy,hard]=pair
  btn.setAttribute('aria-label',sizes[easy]+'er und '+specials[hard-firstSpecial]+' mit '+sizes[hard]+' Keksen')
  for(const id of pair){
   const part=piece(id,0,1)
   btn.append(shape(part,Math.min(1,4.5/part.w,3.2/part.h)+'em'))
   if(id===easy)btn.append('+')
  }
  const numbers=document.createElement('b')
  numbers.textContent=sizes[easy]+' + '+sizes[hard]
  btn.append(numbers)
  btn.onclick=()=>{
   selectedPair=index
   for(const item of list.children)item.setAttribute('aria-pressed',String(item===btn))
   confirm.disabled=false
  }
  list.append(btn)
 })
 const confirm=action('Paar wählen',()=>{
  if(game.exchange(selectedPair)){
   save()
   resume()
  }
 })
 confirm.disabled=true
}
$('#menu').onclick=menu
$('#help').onclick=()=>rules(resume)
render()
if(!recorded && !game.pending && !game.moves())finish()
else menu()
