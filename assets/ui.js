const $=s=>document.querySelector(s)
const colors=['','ff608c dc174e','54edd3 009990','ffdd53 f78c14','b58aff 7842d4','67d7ff 2070dc','c4f663 62ad23']
const grid=$('#grid'), rack=$('footer'), floating=$('#float'), modal=$('#modal')
const game=new Game()
let best=0, selected=-1, drag=null
try{
 const saved=JSON.parse(localStorage.tetroku)
 best=saved.best
 Object.assign(game,saved.game)
}catch{}
function paint(el,c){
 if(!c) return
 const [light,dark]=colors[c].split(' ')
 el.classList.add('candy')
 el.style.setProperty('--light','#'+light)
 el.style.setProperty('--dark','#'+dark)
}
function board(){
 grid.replaceChildren()
 game.board.forEach((c,i)=>{
  const el=document.createElement('div')
  el.className='tile'+((Math.floor(i/27)+Math.floor(i%9/3))%2?' alt':'')
  paint(el,c)
  grid.append(el)
 })
}
function shape(p,size){
 const el=document.createElement('div')
 el.className='shape'
 el.style.gridTemplateColumns='repeat('+p.w+','+size+')'
 el.style.gridTemplateRows='repeat('+p.h+','+size+')'
 p.cells.forEach(([x,y])=>{
  const block=document.createElement('div')
  block.style.gridArea=(y+1)+' / '+(x+1)
  paint(block,p.color)
  el.append(block)
 })
 return el
}
function render(){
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
   el.onpointerdown=e=>begin(e,i)
  }else el.style.opacity=.4
  rack.append(el)
 })
}
function dialog(end){
 modal.hidden=false
 $('h2').textContent=end?'Blech voll!':'So geht’s'
 $('p').textContent=end?'Kein Teil passt mehr. '+game.score+' Punkte · Rekord '+best:
 'Zieh alle drei Teile aufs Blech, dann gibt’s Nachschub. Alternativ Teil und linke obere Ecke antippen. Volle Reihen, Spalten und 3×3-Felder verschwinden. Jedes Teil bringt 5 Punkte plus 1 je Stein. Räumst du n Linien oder Felder auf einmal, erhältst du 50 × n² × Serie extra. Jeder Abräumer in Folge erhöht die Serie!'
 $('#ok').textContent=end?'Neue Runde':'Weiter'
 $('#ok').onclick=()=>{
  modal.hidden=true
  if(end){
   Object.assign(game,new Game())
   save()
   $('#note').textContent='Zieh ein Teil aufs Blech!'
   render()
  }
 }
}
function save(){
 best=Math.max(best,game.score)
 try{localStorage.tetroku=JSON.stringify({game,best})}catch{}
}
function place(x,y){
 const result=game.play(selected,x,y)
 if(!result){board();return}
 selected=-1
 save()
 render()
 $('#note').textContent='+'+result.gain+' Punkte'+(result.count?'  ·  '+result.count+' geräumt  ·  Serie ×'+game.streak:'')
 result.cleared.forEach(k=>grid.children[k].animate([{background:'white',transform:'scale(1.2)'},{transform:'scale(1)'}],350))
 if(result.over) dialog(true)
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
 if(game.fits(p,x,y))p.cells.forEach(([a,b])=>{
  const tile=grid.children[9*(y+b)+x+a]
  paint(tile,p.color)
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
$('#help').onclick=()=>dialog(false)
render()
if(!game.moves())dialog(true)
