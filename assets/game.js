const shapes = [
 '1','11','111','1111','11/11','10/11','100/111','001/111',
 '111/010','110/011','011/110','11111',
 // Herz, Krone, Ring, Treppe und Diagonale
 '101/111/010','10101/11111','111/101/111','100/110/011','100/010/001',
 // Kreuz und Becher
 '010/111/010','101/111'
]
const exchangeInterval=15
// Number of cleared groups needed for each shape in the first round.
const unlockAt=[0,0,0,0,0,0, 5,5,5,5,5,5, 15,15,15,10,10,10,10]
function newSeed(){return Math.floor(Math.random()*4294967296)}
function piece(id, turns, color){
 let rows=shapes[id].split('/')
 for(let t=0;t<turns;t++)
   rows=Array.from(rows[0],(_,x)=>rows.map(r=>r[x]).reverse().join(''))
 const cells=[]
 rows.forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='1') cells.push([x,y,newSeed()])}))
 return {id,cells,w:rows[0].length,h:rows.length,color}
}
const nine=Array.from({length:9},(_,i)=>i)
const groups=nine.flatMap(i=>[
 nine.map(j=>9*i+j),nine.map(j=>9*j+i),
 nine.map(j=>27*Math.floor(i/3)+3*(i%3)+9*Math.floor(j/3)+j%3)
])
function qualifies(scores,score){
 return score>0 && (scores.length<10 || score>scores[9].score)
}
function ranked(scores,score,name){
 if(!qualifies(scores,score)) return scores
 return [...scores,{score,name:name.trim().slice(0,16)||'Gast'}]
   .sort((a,b)=>b.score-a.score).slice(0,10)
}
class Game {
 constructor(){
  this.seeds=Array(81).fill(null)
  this.board=Array(81).fill(0)
  this.score=this.streak=0
  this.active=shapes.map((_,i)=>i)
  while(this.active.length>shapes.length-3)
   this.active.splice(Math.floor(Math.random()*this.active.length),1)
  this.exchanged=false
  this.progress=0
  this.deal()
 }
 get available(){
  return this.active.filter(id=>this.exchanged || this.progress>=unlockAt[id])
 }
 deal(){
  this.clearedThisHand=false
  const pool=this.available
  const rand=n=>Math.floor(Math.random()*n)
  const start=rand(6)
  this.hand=[0,1,2].map(i=>piece(pool[rand(pool.length)],rand(4),1+(start+5*i)%6))
 }
 fits(p,x,y){
  return p && x>=0 && y>=0 && x+p.w<=9 && y+p.h<=9 &&
   p.cells.every(([a,b])=>!this.board[(y+b)*9+x+a])
 }
 canPlace(p){
  return !!p && nine.some(y=>nine.some(x=>this.fits(p,x,y)))
 }
 moves(){
  return this.hand.some(p=>this.canPlace(p))
 }
 get reserve(){
  return shapes.map((_,i)=>i).filter(i=>!this.active.includes(i))
 }
 get pending(){
  return this.progress>=exchangeInterval && (!this.hand.some(Boolean)||this.moves())
 }
 exchange(outgoing,incoming){
  if(!this.pending || !this.active.includes(outgoing) || !this.reserve.includes(incoming)) return false
  this.active[this.active.indexOf(outgoing)]=incoming
  this.exchanged=true
  this.progress-=exchangeInterval
  if(this.progress<exchangeInterval && !this.hand.some(Boolean)) this.deal()
  return true
 }
 play(i,x,y){
  if(this.pending) return null
  const p=this.hand[i]
  if(!this.fits(p,x,y)) return null
  for(const [a,b,seed] of p.cells){
   const index=(y+b)*9+x+a
   this.board[index]=p.color
   this.seeds[index]=seed
  }
  this.hand[i]=null
  const full=groups.filter(g=>g.every(k=>this.board[k]))
  const cleared=[...new Set(full.flat())]
  for(const k of cleared){
   this.board[k]=0
   this.seeds[k]=null
  }
  if(full.length){
   this.streak++
   this.clearedThisHand=true
  }else if(!this.hand.some(Boolean) && !this.clearedThisHand){
   this.streak=0
  }
  const gain=5+p.cells.length+50*full.length**2*this.streak
  this.score+=gain
  this.progress+=full.length
  if(this.progress<exchangeInterval && !this.hand.some(Boolean)) this.deal()
  return {gain,cleared,count:full.length,over:!this.pending && !this.moves()}
 }
}
if(typeof module!=='undefined') module.exports={Game,piece,groups,qualifies,ranked}
