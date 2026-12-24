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
