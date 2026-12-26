const shapes = [
 '1','11','111','1111','11/11','10/11','100/111','001/111',
 '111/010','110/011','011/110','11111',
 // Herz, Krone, Ring, Treppe und Diagonale
 '101/111/010','10101/11111','111/101/111','100/110/011','100/010/001',
 // Kreuz und Becher
 '010/111/010','101/111'
]
const exchangeInterval=15
const perfectStart=5
const darkStart=perfectStart+5
const previewRounds=3
function perfect(age){return age>=perfectStart && age<darkStart}
const specials=['Herz','Krone','Ring','Treppe','Diagonale','Kreuz','Becher']
const firstSpecial=shapes.length-specials.length
// Large shapes have a minimum unlock threshold even after a swap.
const unlockAt=[0,0,0,0,0,0, 5,5,5,5,5,5, 15,15,15,10,10,10,10].map((threshold,id)=>
 shapes[id].replace(/[^1]/g,'').length>6 ? Math.max(threshold,30) : threshold)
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
  this.ages=Array(81).fill(0)
  this.exchanges=0
  this.upcoming=null
  this.seeds=Array(81).fill(null)
  this.board=Array(81).fill(0)
  this.score=this.streak=0
  this.active=shapes.map((_,i)=>i)
  while(this.active.length>shapes.length-3)
   this.active.splice(Math.floor(Math.random()*this.active.length),1)
  this.progress=0
  this.deal()
 }
 get totalCleared(){
  return this.exchanges*exchangeInterval+this.progress
 }
 get available(){
  return this.active.filter(id=>this.totalCleared>=unlockAt[id])
 }
 deal(){
  this.clearedThisHand=false
  const pool=this.available.filter(id=>id<firstSpecial)
  const rand=n=>Math.floor(Math.random()*n)
  const start=rand(6)
  this.hand=[0,1,2].map(i=>piece(pool[rand(pool.length)],rand(4),1+(start+5*i)%6))
  // Advance only on a fresh hand. Store the exact piece, including orientation.
  if(this.upcoming)this.upcoming.rounds--
  if(this.upcoming && this.upcoming.rounds===0){
   this.hand[rand(3)]=this.upcoming.part
   this.upcoming=null
  }
  if(!this.upcoming){
   const choices=this.available.filter(id=>id>=firstSpecial)
   if(choices.length){
    this.upcoming={rounds:previewRounds,part:piece(choices[rand(choices.length)],rand(4),1)}
   }
  }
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
  if(this.upcoming && this.upcoming.part.id===outgoing)this.upcoming=null
  this.exchanges++
  this.progress-=exchangeInterval
  if(this.progress<exchangeInterval && !this.hand.some(Boolean)) this.deal()
  return true
 }
 play(i,x,y){
  if(this.pending) return null
  const p=this.hand[i]
  if(!this.fits(p,x,y)) return null
  const fresh=[]
  for(const [a,b,seed] of p.cells){
   const index=(y+b)*9+x+a
   fresh.push(index)
   this.board[index]=p.color
   this.seeds[index]=seed
  }
  this.hand[i]=null
  const full=groups.filter(g=>g.every(k=>this.board[k]))
  const cleared=[...new Set(full.flat())]
  // Score the state visible before this move. Each group shares its
  // award equally across nine cookies, including intersecting groups.
  const golden=cleared.filter(k=>perfect(this.ages[k]))
  const shares=full.reduce((n,g)=>n+g.filter(k=>perfect(this.ages[k])).length,0)
  for(const k of cleared){
   this.ages[k]=0
   this.board[k]=0
   this.seeds[k]=null
  }
  if(full.length){
   this.streak++
   this.clearedThisHand=true
  }else if(!this.hand.some(Boolean) && !this.clearedThisHand){
   this.streak=0
  }
  const bonus=Math.round(50*full.length*this.streak*shares/9)
  const gain=5+p.cells.length+50*full.length**2*this.streak+bonus
  // Only previously placed cookies bake. A fresh piece starts at age zero.
  for(let k=0;k<this.board.length;k++){
   if(this.board[k] && !fresh.includes(k))this.ages[k]=Math.min(darkStart,this.ages[k]+1)
  }
  this.score+=gain
  this.progress+=full.length
  if(this.progress<exchangeInterval && !this.hand.some(Boolean)) this.deal()
  return {gain,bonus,golden,cleared,count:full.length,over:!this.pending && !this.moves()}
 }
}
if(typeof module!=='undefined') module.exports={Game,piece,groups,qualifies,ranked}
