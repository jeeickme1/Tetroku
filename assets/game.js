const shapes = [
 '1','11','111','1111','11/11','10/11','100/111','001/111',
 '111/010','110/011','011/110','11111',
 // Herz, Krone, Ring, Treppe und Diagonale
 '101/111/010','10101/11111','111/101/111','100/110/011','100/010/001',
 // Kreuz und Becher
 '010/111/010','101/111',
 // H, Schale, Schleife
 '101/111/101','101/101/111','110/011/110'
]
const exchangeInterval=15
const perfectStart=5
const darkStart=perfectStart+5
const previewRounds=3
function perfect(age){return age>=perfectStart && age<darkStart}
const specials=['Herz','Krone','Ring','Treppe','Diagonale','Kreuz','Becher','H','Schale','Schleife']
const firstSpecial=shapes.length-specials.length
const sizes=shapes.map(shape=>shape.replace(/[^1]/g,'').length)
const unlockAt=[0,0,0,0,0,0, 5,5,5,5,5,5, 15,30,30,10,10,10,10,30,30,15]
const rand=n=>Math.floor(Math.random()*n)
const pick=items=>items[rand(items.length)]

// Weight the basic pieces separately from the announced slots.
function drawWeight(id,difficulty,preferred){
 const size=sizes[id]
 let weight
 if(size<=2)weight=1-.92*difficulty
 else if(size===3)weight=1-.5*difficulty
 else weight=1+(size-3)*difficulty
 return preferred===id ? weight*3 : weight
}
function weightedPick(pool,weights){
 let ticket=Math.random()*weights.reduce((sum,w)=>sum+w,0)
 for(let i=0;i<pool.length;i++){
  ticket-=weights[i]
  if(ticket<0)return pool[i]
 }
 return pool[pool.length-1]
}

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
  this.roundsPlayed=0
  this.pair=null
  this.offers=null
  this.waitingPairs=[]
  this.required=null
  this.largeChance=5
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
  const pool=this.active.filter(id=>this.totalCleared>=unlockAt[id])
  // A chosen pair can also bring a shape back from the reserve.
  return this.pair ? [...new Set([...pool,...this.pair])] : pool
 }
 get difficulty(){
  return Math.min(1,(this.totalCleared+this.roundsPlayed)/100)
 }
 get pairTotal(){
  return this.exchanges<2 ? 9 : this.exchanges<4 ? 10 : 11
 }
 prepareOffers(){
  if(!this.pending || this.offers)return
  // The small side uses basic shapes. The large side always has 6–8 cells.
  this.offers=[8,7,6].map(large=>{
   const small=this.pairTotal-large
   const candidates=shapes.map((_,id)=>id)
   return [
    pick(candidates.filter(id=>id<firstSpecial && sizes[id]===small)),
    pick(candidates.filter(id=>sizes[id]===large))
   ]
  })
 }
 scheduleRequired(){
  if(this.required)return
  if(this.waitingPairs.length){
   const [easy,hard]=this.waitingPairs.shift()
   this.required={rounds:2,part:piece(hard,rand(4),1),partner:piece(easy,rand(4),2)}
   return
  }
  if(this.totalCleared<30)return
  const large=this.available.filter(id=>sizes[id]>=7)
  if(!large.length)return
  const hit=rand(100)<this.largeChance
  this.largeChance=hit || this.largeChance===10 ? 5 : this.largeChance+1
  if(hit){
   const weights=large.map(id=>this.pair && this.pair[1]===id ? 3 : 1)
   this.required={rounds:2,part:piece(weightedPick(large,weights),rand(4),1)}
  }
 }
 deal(){
  this.clearedThisHand=false
  if(this.hand)this.roundsPlayed++
  const pool=this.available.filter(id=>id<firstSpecial)
  const weights=pool.map(id=>drawWeight(id,this.difficulty,this.pair && this.pair[0]))
  const start=rand(6)
  this.hand=[0,1,2].map(i=>piece(weightedPick(pool,weights),rand(4),1+(start+5*i)%6))
  // Reserve different slots even when both countdowns expire together.
  const slots=[0,1,2]
  const insert=part=>{this.hand[slots.splice(rand(slots.length),1)[0]]=part}
  if(this.required && --this.required.rounds===0){
   this.required.part.required=true
   insert(this.required.part)
   if(this.required.partner)insert(this.required.partner)
   this.required=null
  }
  if(this.upcoming && --this.upcoming.rounds===0){
   insert(this.upcoming.part)
   this.upcoming=null
  }
  if(!this.upcoming){
   const choices=this.available.filter(id=>id>=firstSpecial && sizes[id]<7)
   if(choices.length){
    const weights=choices.map(id=>drawWeight(id,this.difficulty,this.pair && this.pair[1]))
    this.upcoming={rounds:previewRounds,part:piece(weightedPick(choices,weights),rand(4),1)}
   }
  }
  this.scheduleRequired()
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
 get pending(){
  return this.progress>=exchangeInterval && (!this.hand.some(Boolean)||this.moves())
 }
 exchange(index){
  if(!this.pending || !Number.isInteger(index) || !this.offers || !this.offers[index])return false
  this.pair=this.offers[index]
  this.waitingPairs.push(this.pair)
  this.offers=null
  this.exchanges++
  this.progress-=exchangeInterval
  if(!this.pending && !this.hand.some(Boolean))this.deal()
  this.prepareOffers()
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
  this.prepareOffers()
  return {gain,bonus,golden,cleared,count:full.length,over:!this.pending && !this.moves()}
 }
}
if(typeof module!=='undefined') module.exports={Game,piece,groups,qualifies,ranked,drawWeight,sizes}
