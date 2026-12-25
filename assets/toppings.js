// Cache transparent layers so moving a piece never rerolls its decorations.
const patterns=new Map()
function topping(seed){
 if(patterns.has(seed))return patterns.get(seed)
 let state=seed
 function random(){
  state=(Math.imul(state,1664525)+1013904223)>>>0
  return state/4294967296
 }
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=120
 const ctx=canvas.getContext('2d')
 function oval(x,y,w,h,fill){
  ctx.fillStyle=fill
  ctx.beginPath()
  ctx.ellipse(x,y,w,h,0,0,Math.PI*2)
  ctx.fill()
 }
 const sweets=['#ed1746','#008bea','#19aa49','#ff7900','#ffde17','#9635dd']
 const color=()=>sweets[Math.floor(random()*sweets.length)]
 function chip(){
  ctx.rotate(random()*Math.PI)
  const size=8+random()*5
  ctx.scale(size,size)
  ctx.fillStyle='#522516'
  ctx.beginPath()
  ctx.moveTo(-1,-.4)
  ctx.lineTo(-.45,-1)
  ctx.lineTo(.85,-.7)
  ctx.lineTo(1,.52)
  ctx.lineTo(.3,1)
  ctx.lineTo(-.92,.65)
  ctx.fill()
  oval(-.18,-.34,.53,.27,'#965438')
 }
 function lentil(){
  oval(0,2,13,11,'#823922')
  oval(0,0,13,11,color())
  oval(-3,-4,6,2.7,'#ffffffaa')
 }
 function bear(){
  const jelly=color()
  oval(0,2,15,23,'#8a360f55')
  for(const side of [-1,1]) oval(side*10,-17,6,6,jelly)
  oval(0,6,12,15,jelly)
  oval(0,-9,15,13,jelly)
  for(const side of [-1,1]){
   oval(side*12,4,6,8,jelly)
   oval(side*9,17,7,7,jelly)
   oval(side*9,15,4,3,'#ffffff60')
   oval(side*6,-11,2,2,'#501920')
  }
  oval(0,-5,5,4,'#ffffff70')
  oval(0,-6,2,1.6,'#501920')
  oval(-5,-17,5,2,'#ffffffa0')
 }
 for(let i=0;i<85;i++){
  const x=random()*106-53,y=random()*106-53
  if(x*x+y*y<2700) oval(60+x,60+y,1+random()*2,1.5,random()<.5?'#ffedac99':'#8c410f44')
 }
 const type=seed%3
 const spots=type===2 ? [[40,55,bear],[81,35,chip],[80,78,lentil]]
  : [[36,34,chip],[80,36,type?lentil:chip],[38,79,type?lentil:chip],[81,78,chip]]
 ctx.translate(60,60)
 ctx.rotate((random()-.5)*(type===2?.75:2.6))
 for(const [x,y,draw] of spots){
  ctx.save()
  ctx.translate(x-60+random()*10-5,y-60+random()*10-5)
  ctx.rotate(random()-.5)
  draw()
  ctx.restore()
 }
 const layer='url('+canvas.toDataURL()+')'
 if(patterns.size>=180) patterns.delete(patterns.keys().next().value)
 patterns.set(seed,layer)
 return layer
}
