const shapes = [
 '1','11','111','1111','11/11','10/11','100/111','001/111',
 '111/010','110/011','011/110','11111',
 // Herz, Krone, Ring, Treppe und Diagonale
 '101/111/010','10101/11111','111/101/111','100/110/011','100/010/001'
]
function piece(id, turns, color){
 let rows=shapes[id].split('/')
 for(let t=0;t<turns;t++)
   rows=Array.from(rows[0],(_,x)=>rows.map(r=>r[x]).reverse().join(''))
 const cells=[]
 rows.forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='1') cells.push([x,y])}))
 return {cells,w:rows[0].length,h:rows.length,color}
}
const nine=Array.from({length:9},(_,i)=>i)
const groups=nine.flatMap(i=>[
 nine.map(j=>9*i+j),nine.map(j=>9*j+i),
 nine.map(j=>27*Math.floor(i/3)+3*(i%3)+9*Math.floor(j/3)+j%3)
])
class Game {
 constructor(){
  this.board=Array(81).fill(0)
  this.score=this.streak=0
  this.deal()
 }
 deal(){
  const rand=n=>Math.floor(Math.random()*n)
  const start=rand(6)
  this.hand=[0,1,2].map(i=>piece(rand(shapes.length),rand(4),1+(start+5*i)%6))
 }
 fits(p,x,y){
  return p && x>=0 && y>=0 && x+p.w<=9 && y+p.h<=9 &&
   p.cells.every(([a,b])=>!this.board[(y+b)*9+x+a])
 }
 moves(){
  return this.hand.some(p=>p && nine.some(y=>nine.some(x=>this.fits(p,x,y))))
 }
 play(i,x,y){
  const p=this.hand[i]
  if(!this.fits(p,x,y)) return null
  for(const [a,b] of p.cells) this.board[(y+b)*9+x+a]=p.color
  this.hand[i]=null
  const full=groups.filter(g=>g.every(k=>this.board[k]))
  const cleared=[...new Set(full.flat())]
  cleared.forEach(k=>this.board[k]=0)
  this.streak=full.length ? this.streak+1 : 0
  const gain=5+p.cells.length+50*full.length**2*this.streak
  this.score+=gain
  if(this.hand.every(p=>!p)) this.deal()
  return {gain,cleared,count:full.length,over:!this.moves()}
 }
}
if(typeof module!=='undefined') module.exports={Game,piece,groups}
