const test=require('node:test')
const assert=require('node:assert/strict')
const {Game,piece,drawWeight,sizes}=require('../assets/game')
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

test('Three random exclusions and only basic pieces at the start',()=>{
 for(let n=0;n<100;n++){
  const g=new Game()
  assert.equal(new Set(g.active).size,sizes.length-3)
  assert.ok(g.hand.every(p=>p.id<=5 && g.active.includes(p.id)))
 }
})
test('Exchange before next deal, carry excess, repeat after another 15',()=>{
 const g=new Game()
 g.progress=14
 g.hand=[single,null,null]
 g.board.fill(1,1,9)
 for(let i=1;i<9;i++)g.board[i*9]=1
 assert.equal(g.play(0,0,0).over,false)
 assert.ok(g.pending)
 assert.ok(g.hand.every(p=>!p))
 const offers=structuredClone(g.offers)
 assert.equal(g.exchange(3),false)
 assert.ok(g.exchange(0))
 assert.deepEqual(g.pair,offers[0])
 assert.equal(g.progress,1)
 assert.ok(g.hand.every(p=>g.available.includes(p.id)))
 assert.equal(g.exchange(1),false)
 g.progress+=13
 g.hand[0]=single
 g.board.fill(1,1,9)
 const remaining=g.hand.slice(1)
 g.play(0,0,0)
 assert.ok(g.exchange(1))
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

test('Unlock thresholds count groups across exchanges',()=>{
 const g=new Game()
 g.active=sizes.map((_,id)=>id)
 for(const progress of [0,4,5,9,10,14,15]){
  g.progress=progress
  assert.equal(g.available.includes(6),progress>=5)
  assert.equal(g.available.includes(15),progress>=10)
  assert.equal(g.available.includes(12),progress>=15)
  assert.equal(g.pending,progress===15)
 }
 g.prepareOffers()
 assert.ok(g.exchange(2))
 assert.equal(g.totalCleared,15)
 assert.ok(g.available.includes(12))
 g.progress=14
 assert.ok(!g.available.some(id=>sizes[id]>=7))
 g.progress++
 g.prepareOffers()
 assert.ok(g.exchange(2))
 assert.equal(g.totalCleared,30)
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

test('Baking only advances on legal moves and dark cookies stay on the tray',()=>{
 const g=new Game()
 g.hand.fill(single)
 g.play(0,0,0)
 assert.equal(g.ages[0],0)
 assert.equal(g.play(1,0,0),null)
 assert.equal(g.ages[0],0)
 for(let n=1;n<=13;n++){
  g.hand.fill(single)
  assert.ok(g.play(0,n%7,1+Math.floor(n/7)*3))
  assert.equal(g.ages[0],Math.min(n,10))
  assert.equal(g.board[0],1)
 }
})
test('Five visible golden turns double only the corresponding clearing shares',()=>{
 for(let age=0;age<=10;age++){
  const g=new Game()
  g.hand.fill(single)
  g.board.fill(1,1,9)
  g.ages.fill(age,1,4)
  g.streak=2
  const result=g.play(0,0,0)
  const bonus=age>=5 && age<10 ? 50 : 0
  assert.equal(result.bonus,bonus)
  assert.equal(result.gain,156+bonus)
  assert.equal(g.score,result.gain)
  assert.ok(g.ages.every(age=>age===0))
 }
})
test('A golden cookie counts for each cleared group at an intersection',()=>{
 const g=new Game()
 g.hand.fill(single)
 g.board.fill(1,1,9)
 for(const i of [9,10,11,18,19,20])g.board[i]=1
 g.ages[1]=5
 const result=g.play(0,0,0)
 assert.equal(result.bonus,22)
 assert.deepEqual(result.golden,[1])
})
test('Preview survives saving and delivers the exact special after three hands',()=>{
 const g=new Game()
 g.progress=10
 g.deal()
 const expected=g.upcoming.part
 assert.equal(g.upcoming.rounds,3)
 assert.ok(expected.id>=15)
 assert.ok(g.hand.every(p=>p.id<12))
 const restored=Object.assign(new Game(),JSON.parse(JSON.stringify(g)))
 for(const remaining of [2,1]){
  restored.deal()
  assert.equal(restored.upcoming.rounds,remaining)
  assert.ok(restored.hand.every(p=>p.id<12))
 }
 restored.deal()
 assert.deepEqual(restored.hand.filter(p=>p.id>=12),[expected])
 assert.equal(restored.upcoming.rounds,3)
})
test('Each milestone gives three stable light/heavy choices, increasing from 9 to 11',()=>{
 const g=new Game()
 for(const sum of [9,9,10,10,11,11,11]){
  g.progress=15
  g.prepareOffers()
  assert.equal(g.offers.length,3)
  assert.deepEqual(g.offers.map(([a,b])=>[sizes[a],sizes[b]]),[8,7,6].map(b=>[sum-b,b]))
  const restored=Object.assign(new Game(),JSON.parse(JSON.stringify(g)))
  restored.prepareOffers()
  assert.deepEqual(restored.offers,g.offers)
  assert.ok(g.exchange(0))
  assert.equal(g.offers,null)
 }
})
test('Singles and doubles decline as complex shapes gain weight, preference is temporary',()=>{
 const g=new Game()
 const weight=id=>drawWeight(id,g.difficulty,g.pair?.[0])
 for(const id of [0,1,2,8,11]){
  const values=[0,5,15,30,50,100].map(progress=>{
   g.progress=progress
   return weight(id)
  })
  for(let i=1;i<values.length;i++)assert.ok(id<=2 ? values[i]<values[i-1] : values[i]>values[i-1])
 }
 g.progress=15
 g.active=g.active.filter(id=>id!==0)
 g.prepareOffers()
 const base=weight(0)
 g.exchange(0)
 assert.ok(g.available.includes(0))
 assert.equal(weight(0),3*base)
 g.progress=15
 g.prepareOffers()
 g.exchange(1)
 assert.ok(!g.available.includes(0))
 assert.ok(weight(0)<base)
})
test('Both parts of a chosen pair arrive after two hands, even with a regular special due',()=>{
 const g=new Game()
 g.progress=15
 g.prepareOffers()
 g.exchange(0)
 g.deal()
 const {partner,part,rounds}=g.required
 assert.equal(rounds,2)
 assert.equal(part.cells.length,8)
 assert.equal(partner.cells.length,1)
 const special=g.upcoming.part
 g.upcoming.rounds=2
 g.deal()
 assert.equal(g.required.rounds,1)
 assert.ok(g.hand.every(p=>p.cells.length<7))
 const saved=Object.assign(new Game(),JSON.parse(JSON.stringify(g)))
 saved.deal()
 assert.deepEqual(saved.hand.find(p=>p.required),{...part,required:true})
 assert.ok(saved.hand.some(p=>p.id===partner.id))
 assert.ok(saved.hand.some(p=>p.id===special.id))
 const requiredIndex=saved.hand.findIndex(p=>p.required)
 saved.hand=saved.hand.map((p,i)=>i===requiredIndex?p:null)
 assert.equal(saved.play((requiredIndex+1)%3,0,0),null)
 assert.ok(saved.play(requiredIndex,0,0))
 assert.ok(saved.hand.every(Boolean))
})
test('Extra large pieces roll from 5 through 10 percent, reset on hit or at cap, wait two full hands',t=>{
 const g=new Game()
 g.exchanges=2
 const random=t.mock.method(Math,'random',()=>.10)
 for(const next of [6,7,8,9,10,5]){
  g.deal()
  assert.equal(g.required,null)
  assert.equal(g.largeChance,next)
  assert.ok(g.hand.every(p=>p.cells.length<=6))
 }
 random.mock.mockImplementation(()=>.05)
 g.deal()
 assert.equal(g.largeChance,6)
 assert.equal(g.required,null)
 g.deal()
 assert.equal(g.required.rounds,2)
 assert.equal(g.largeChance,5)
 const expected=structuredClone(g.required.part)
 assert.ok(expected.cells.length>=7)
 g.deal()
 assert.equal(g.required.rounds,1)
 assert.equal(g.largeChance,5)
 g.deal()
 assert.deepEqual(g.hand.find(p=>p.required),{...expected,required:true})
})
test('A new selection cannot overwrite a pending large piece',()=>{
 const g=new Game()
 g.progress=15
 g.required={rounds:1,part:piece(13,1,1)}
 g.prepareOffers()
 g.exchange(1)
 g.deal()
 assert.ok(g.hand.some(p=>p.required && p.id===13))
 assert.equal(g.required.rounds,2)
 assert.equal(g.required.partner.id,1)
})
