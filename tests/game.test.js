const test=require('node:test')
const assert=require('node:assert/strict')
const {Game,piece}=require('../assets/game')
const single=piece(0,0,1)

test('Only refill after the third legal move',()=>{
 const g=new Game()
 g.hand.fill(single)
 g.play(0,0,0)
 assert.equal(g.play(1,0,0),null)
 assert.equal(g.score,6)
 g.play(1,1,0)
 assert.deepEqual(g.hand,[null,null,single])
 g.play(2,2,0)
 assert.equal(g.hand.filter(Boolean).length,3)
})
test('Row, column and box clear simultaneously',()=>{
 const g=new Game()
 g.hand.fill(single)
 for(let i=1;i<9;i++)g.board[i]=g.board[i*9]=1
 for(const i of [10,11,19,20])g.board[i]=2
 const result=g.play(0,0,0)
 assert.equal(result.count,3)
 assert.equal(result.gain,456)
 assert.equal(result.cleared.length,21)
 assert.ok(!g.board.some(Boolean))
})
test('Streak increases and resets',()=>{
 const g=new Game()
 g.hand.fill(single)
 g.board.fill(1,1,9)
 g.board.fill(1,10,18)
 assert.equal(g.play(0,0,0).gain,56)
 assert.equal(g.play(1,0,1).gain,106)
 assert.equal(g.play(2,0,0).gain,6)
 assert.equal(g.streak,2)
 g.hand.fill(single)
 g.play(0,1,0)
 g.play(1,2,0)
 assert.equal(g.streak,2)
 g.play(2,3,0)
 assert.equal(g.streak,0)
})
test('Game ends when remaining pieces cannot fit',()=>{
 const g=new Game()
 g.board=g.board.map((_,i)=>i%2)
 g.hand=[single,piece(1,0,2),null]
 assert.ok(g.moves())
 assert.equal(g.play(0,0,0).over,true)
})
test('All five specials fit at edges in every orientation',()=>{
 const g=new Game()
 for(let id=12;id<17;id++)for(let r=0;r<4;r++){
  const p=piece(id,r,1)
  assert.ok(g.fits(p,9-p.w,9-p.h))
  assert.ok(!g.fits(p,10-p.w,9-p.h))
 }
})

test('16 distinct active shapes and three reserves',()=>{
 for(let n=0;n<100;n++){
  const g=new Game()
  assert.equal(new Set(g.active).size,16)
  assert.equal(g.reserve.length,3)
  assert.ok(g.hand.every(p=>g.active.includes(p.id)))
 }
})
test('Exchange before next deal, carry excess, repeat after another 15',()=>{
 const g=new Game()
 const out=g.active[0], into=g.reserve[0]
 g.progress=14
 g.hand=[single,null,null]
 g.board.fill(1,1,9)
 for(let i=1;i<9;i++)g.board[i*9]=1
 assert.equal(g.play(0,0,0).over,false)
 assert.ok(g.pending)
 assert.ok(g.hand.every(p=>!p))
 assert.equal(g.exchange(out,out),false)
 assert.ok(g.exchange(out,into))
 assert.ok(g.reserve.includes(out))
 assert.ok(g.active.includes(into))
 assert.equal(g.progress,1)
 assert.ok(g.hand.every(p=>g.active.includes(p.id)))
 assert.equal(g.exchange(into,out),false)
 g.progress+=13
 g.hand[0]=single
 g.board.fill(1,1,9)
 const remaining=g.hand.slice(1)
 g.play(0,0,0)
 assert.ok(g.exchange(into,out))
 assert.deepEqual(g.hand.slice(1),remaining)
 assert.equal(g.progress,0)
})
test('Top ten retains previous ties and sorts new entries',()=>{
 const {ranked,qualifies}=require('../assets/game')
 let scores=[]
 for(let i=1;i<=10;i++)scores=ranked(scores,i,'Name')
 assert.ok(!qualifies(scores,1))
 scores=ranked(scores,11,' Max ')
 assert.equal(scores.length,10)
 assert.equal(scores[0].name,'Max')
 assert.equal(scores[9].score,2)
})

test('Deals unlock in stages and stay unlocked after a swap',()=>{
 const g=new Game()
 for(const [progress,limit] of [[0,6],[4,6],[5,12],[9,12],[10,16],[14,16],[15,19]]){
  g.progress=progress
  const expected=g.active.filter(id=>limit===16 ? id<12 || id>=15 : id<limit)
  assert.deepEqual(g.available,expected)
  assert.equal(g.pending,progress===15)
  g.deal()
  assert.ok(g.hand.every(p=>g.available.includes(p.id)))
 }
 assert.ok(g.exchange(g.active[0],g.reserve[0]))
 assert.deepEqual(g.available,g.active)
})
test('A blocked horizontal piece becomes playable after clearing a row',()=>{
 const g=new Game()
 g.board=g.board.map((_,i)=>i%2)
 g.board.fill(1,1,9)
 g.hand=[single,piece(1,0,2),null]
 assert.equal(g.canPlace(g.hand[1]),false)
 g.play(0,0,0)
 assert.equal(g.canPlace(g.hand[1]),true)
})

test('A gap inside a saved hand preserves the multiplier and cookie patterns',()=>{
 const g=new Game()
 g.hand.fill(single)
 g.board.fill(1,1,9)
 g.board.fill(1,10,18)
 g.play(0,0,0)
 g.play(1,4,4)
 const restored=Object.assign(new Game(),JSON.parse(JSON.stringify(g)))
 assert.equal(restored.seeds[40],single.cells[0][2])
 assert.equal(restored.play(2,0,1).gain,106)
 assert.equal(restored.streak,2)
 assert.equal(restored.clearedThisHand,false)
})
