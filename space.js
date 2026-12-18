// One perspective star field for the full route. Distances are measured in stops.
const tau=Math.PI*2, sin=Math.sin, cos=Math.cos
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const lerp=(a,b,t)=>a+(b-a)*t
const mix=(a,b,t)=>a.map((n,i)=>Math.round(lerp(n,b[i],t)))
const rgba=(c,a)=>'rgba('+c+','+a+')'
const colors={ice:[64,136,255],pearl:[247,138,178],ember:[255,112,54],sea:[62,218,191],moon:[140,175,234],sand:[234,170,94],iris:[163,128,255],rose:[253,173,149]}
const texture={sand:'moon',iris:'pearl',rose:'pearl'}
const miniatures={
  ice:'./assets/space/ice-mini.webp', moon:'./assets/space/moon-mini.webp',
  pearl:'./assets/space/pearl-mini.webp', ember:'./assets/space/ember-mini.webp',
  sea:'./assets/space/sea-mini.webp'
}
function sprite(color,stops) {
  const img=document.createElement('canvas')
  img.width=img.height=256
  const g=img.getContext('2d'), grad=g.createRadialGradient(128,128,0,128,128,128)
  for(const [at,alpha] of stops) grad.addColorStop(at,rgba(color,alpha))
  g.fillStyle=grad
  g.fillRect(0,0,256,256)
  return img
}
const light=[[0,1],[.06,.82],[.19,.32],[.42,.105],[.75,.026],[1,0]]
const mist=[[0,.8],[.37,.43],[.69,.105],[1,0]]
const glows=Object.fromEntries(Object.entries(colors).map(([k,c])=>[k,sprite(c,mist)]))
const shine=sprite([255,214,158],light)
const blue=sprite([135,198,255],light)
const fleck=sprite([246,251,255],light)
function seeded(seed) {
  return ()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
}

export function createSpace(canvas,sky,invalidate) {
  const ctx=canvas.getContext('2d'), random=seeded(1914)
  const worlds={},requested=new Set()
  let W,H,small,px=0,py=0,time=0,backdrop='',lastSky='',lastTravel=0,direction=1
  const stars=Array.from({length:1350},()=>({
    x:random()*2-1,y:random()*2-1,z:random(),size:.25+random()**5*1.1,a:random(),phase:random()*tau
  }))
  const dust=Array.from({length:880},()=>[random(),random()+random()-1,random()])
  const spark=Array.from({length:115},()=>[random(),random()-.5,random()])
  const mark=[]
  for(let n=0;n<2;n++) for(let i=0;i<100;i++){
    const a=lerp(.75,tau-.75,random()), r=11+random()*3
    mark.push([(n-.5)*17+r*cos(a),r*sin(a),random(),random()*tau])
  }
  function load(name,src,priority='auto') {
    if(requested.has(src))return
    requested.add(src)
    const img=new Image()
    img.decoding='async'
    img.fetchPriority=priority
    img.onerror=()=>requested.delete(src)
    img.onload=()=>{
      if(worlds[name]?.width>=img.naturalWidth)return
      // Bake the edge once. The night side occludes the stars.
      const surface=document.createElement('canvas')
      const w=surface.width=surface.height=img.naturalWidth, c=surface.getContext('2d')
      c.drawImage(img,0,0)
      const r=w*(name==='ice'?.447:.463), mask=c.createRadialGradient(w/2,w/2,r*.985,w/2,w/2,w*.5)
      mask.addColorStop(0,'#000')
      mask.addColorStop(.23,'rgba(0,0,0,.77)')
      mask.addColorStop(.44,'rgba(0,0,0,.13)')
      mask.addColorStop(1,'transparent')
      c.globalCompositeOperation='destination-in'
      c.fillStyle=mask
      c.fillRect(0,0,w,w)
      worlds[name]=surface
      for(const [key,base] of Object.entries(texture)) if(name===base){
        const copy=document.createElement('canvas')
        copy.width=copy.height=w
        const cp=copy.getContext('2d')
        cp.filter=({iris:'hue-rotate(-70deg)',rose:'hue-rotate(25deg) saturate(.73)',sand:'sepia(1) saturate(1.9)'})[key]
        cp.drawImage(surface,0,0)
        worlds[key]=copy
      }
      invalidate()
    }
    img.src=src
  }
  function thumbnail(world){
    return miniatures[texture[world]||world]
  }
  function prepare(world,priority='high'){
    const name=texture[world]||world
    if(!name)return
    if(!worlds[name])load(name,miniatures[name])
    const file=name==='ice'&&W<=760?'ice-small':name
    if(!worlds[name]||worlds[name].width<(file==='ice-small'?680:name==='ice'?1120:592))
      load(name,'./assets/space/'+file+'.webp',priority)
  }
  function resize(){
    W=canvas.clientWidth; H=canvas.clientHeight
    small=W<=1024 && W/H<=1.03
    const dpr=Math.min(devicePixelRatio||1,small?2:1.55,Math.sqrt(3700000/(W*H)))
    canvas.width=W*dpr; canvas.height=H*dpr
    ctx.setTransform(dpr,0,0,dpr,0,0)
  }
  function stamp(image,x,y,r,alpha=1,ry=r){
    if(alpha<=0||r<.1)return
    ctx.globalAlpha=Math.min(1,alpha)
    ctx.drawImage(image,x-r,y-ry,r*2,ry*2)
    ctx.globalAlpha=1
  }
  function dot(x,y,r,alpha=1,color='#fff') {
    ctx.fillStyle=color;ctx.globalAlpha=clamp(alpha)
    ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill()
    ctx.globalAlpha=1
  }
  function field(pos,speed,jump,color){
    const midX=W*(small?.52:.6)+W*.12*sin(pos*1.5),midY=H*(.51+.12*cos(pos*1.57))
    const zTravel=pos*.79+time*.003
    const count=Math.min(stars.length,Math.ceil(W*H/1000)+180)
    ctx.fillStyle='#ddedff';ctx.lineCap='round'
    for(let i=0;i<count;i++){
      const s=stars[i],depth=(s.z-zTravel+100)%1
      if(depth<.02)continue
      const x=(s.x*W*.63+px*10)/depth,y=(s.y*H*.63+py*10)/depth
      const u=x+midX,v=y+midY
      if(u<0||u>W||v<0||v>H)continue
      const a=s.a*(.73+.26*sin(time*(.5+s.a)+s.phase))*clamp((1-depth)*7)
      const r=Math.min(1.6,s.size/(.65+depth))*(small?.83:1)
      if(speed>.055){
        const len=Math.min(.23,(speed*.065+jump*.035)/depth)
        ctx.strokeStyle=rgba(color,a*.7)
        ctx.lineWidth=Math.max(.5,r*1.25)
        ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(u-x*len,v-y*len);ctx.stroke()
      }
      if(r>.96&&a>.28)stamp(blue,u,v,10*r,a*.8)
      ctx.globalAlpha=a
      ctx.fillRect(u-r/2,v-r/2,r*1.22,r*1.22)
    }
    ctx.globalAlpha=1
  }
  function orbitPoint(r,a,tilt,offset=0) {
    const x=1.79*r*cos(a),y=.315*r*sin(a)+offset
    return [x*cos(tilt)-y*sin(tilt),x*sin(tilt)+y*cos(tilt)]
  }
  function rings(r,tilt,front,alpha,color) {
    ctx.save()
    ctx.rotate(tilt)
    const start=front?0:Math.PI,end=start+Math.PI
    for(const [size,a,line] of [[1,.49,.8],[1.04,.21,.6],[.973,.16,.7],[1.26,.19,.65],[.845,.12,.8]]){
      ctx.beginPath();ctx.ellipse(0,0,r*1.79*size,r*.315*size,0,start,end)
      ctx.strokeStyle=rgba(color,a*alpha);ctx.lineWidth=line;ctx.stroke()
    }
    ctx.fillStyle='#d5e7ff'
    for(const [p,h,b] of dust){
      const theta=p*tau+time*.011
      if((sin(theta)>0)!==front)continue
      const k=1+h*.17,x=r*1.79*k*cos(theta),y=r*(.315*k*sin(theta)+.014*h)
      ctx.globalAlpha=alpha*b*.69
      const width=.3+b*b*.92
      ctx.fillRect(x,y,width,width)
    }
    ctx.restore()
  }

  function flare(x,y,s,a){
    ctx.save()
    ctx.globalCompositeOperation='lighter'
    stamp(shine,x,y,s*5.2,.35*a)
    stamp(shine,x,y,s*1.7,.98*a)
    stamp(fleck,x,y,s*.96,a)
    stamp(shine,x,y,s*3.1,.85*a,s*.072)
    stamp(fleck,x,y,s*.058,.92*a,s*1.75)
    dot(x,y,s*.098,a)
    ctx.restore()
  }
  function comet(r,tilt,theta,alpha,scale) {
    const p=(n,offset=0)=>orbitPoint(r,theta+n,tilt,offset)
    const [x,y]=p(0)
    ctx.save();ctx.globalCompositeOperation='lighter'
    const steps=48
    for(let i=steps;i>0;i--){
      const t=i/steps,u=(i-1)/steps
      const last=p(t*1.24),next=p(u*1.24)
      for(const [w,a,c] of [[17,.054,[255,149,67]],[6,.18,[255,177,106]],[1.65,.96,[255,235,195]]]){
        ctx.lineWidth=(.18+.82*(1-t))*w*scale
        ctx.strokeStyle=rgba(c,a*(1-t)**1.35*alpha)
        ctx.beginPath();ctx.moveTo(...last);ctx.lineTo(...next);ctx.stroke()
      }
    }
    for(const [n,b,k] of spark) {
      const t=(n+.18*time)%1
      const pt=p(t*.88,b*(.6+t)*r*.089)
      dot(...pt,(.32+k*.69)*scale,alpha*(1-t)*k,'#ffe9bd')
    }
    ctx.restore()
  }

  function geometry(id,kind){
    const isHome=kind==='home',isWork=kind==='work'
    const r=small?Math.min(W*(isHome?.358:.405),H*(isHome?.176:.205)):Math.min(W*(isHome?.208:.217),H*(isHome?.342:.374))
    const x=W*(small?(isHome?.56:.59):(isHome?.761:isWork?.785:.768))
    const y=H*(small?(isHome?.666:isWork?.69:.70):(isWork?.492:.503))
    const tilt=(isHome?-.414:-.45+.13*sin(id*2.7))+.022*sin(time*.27)
    return {r,x,y,tilt}
  }
  function globe(id,item,d,alpha){
    const {r:base,x:origin,y:cy,tilt}=geometry(id,item.kind)
    const out=d>0,m=smooth(Math.abs(d)),zoom=out?1+2.7*m:1/(1+10*m)
    const world=item.world,isHome=item.kind==='home'
    const r=base*zoom
    const x=origin+(out?W*.86*m:-W*.28*m)+px*9
    const y=cy+(out?H*.37*m:-H*.13*m)+py*7+sin(time*.53+id)*3
    const color=mix(colors[world],[222,234,255],.65)
    const a=alpha*(isHome?1:.93),focus=smooth(1-Math.abs(d)*5)
    const theta=(small?2.105:isHome?2.185:2.33)+(small?.1:.16)*sin(time*.27+id)
    const anchor=orbitPoint(base,theta,tilt)
    const home=[origin+anchor[0]+px*9,cy+anchor[1]+py*7+sin(time*.53+id)*3]
    if(a<.001)return home
    ctx.save();ctx.translate(x,y)
    ctx.globalCompositeOperation='lighter'
    stamp(glows[world],-r*.43,-r*.31,r*1.83,.56*a)
    stamp(glows[world],-r*.69,-r*.47,r*1.05,.48*a)
    ctx.globalCompositeOperation='source-over'
    rings(r,tilt,false,a,color)
    const moon=worlds.moon
    if(moon) {
      const ang=time*.055+id*.43
      stamp(moon,-r*(1.12+.05*sin(ang)),-r*(.88+.07*cos(ang)),r*.092,a*.89)
      stamp(moon,r*(.82+.08*sin(ang)),-r*(.95+.06*cos(ang)),r*.052,a*.67)
    }
    ctx.save()
    ctx.rotate(.033*sin(time*.2+id)+.08*d+(world==='rose'?.48:world==='iris'?-.34:0))
    if(worlds[world])stamp(worlds[world],0,0,r*(world==='ice'?1.119:1.084),a)
    else dot(0,0,r,a,'#050813')
    ctx.restore()
    ctx.globalCompositeOperation='lighter'
    stamp(glows[world],-.74*r,-.63*r,r*.59,.42*a)
    stamp(blue,-.785*r,-.619*r,r*.46,(world==='ice'?.69:.14)*a)
    ctx.globalCompositeOperation='source-over'
    rings(r,tilt,true,a,color)
    const point=orbitPoint(r,.93+.09*sin(time*.26),tilt)
    stamp(fleck,...point,r*.042,a)
    dot(...point,1.35,a)
    const pt2=orbitPoint(r*1.26,2.52+.08*sin(time*.2),tilt)
    stamp(blue,...pt2,r*.052,a)
    dot(...pt2,1.65,a)
    if(focus>.001){
      ctx.translate(origin+px*9-x,cy+py*7+sin(time*.53+id)*3-y)
      comet(base,tilt,theta,focus*a,small?.71:1)
    }
    ctx.restore()
    return home
  }
  function draw(pos,stops,ms,speed,mouseX,mouseY,reduce) {
    time=reduce?0:ms*.001
    px=reduce?0:mouseX;py=reduce?0:mouseY
    const i=Math.floor(pos),j=Math.min(i+1,stops.length-1)
    const t=pos-i,a=stops[i],b=stops[j],jump=sin(Math.PI*t)**2
    const color=mix(colors[a.world],colors[b.world],smooth(t))
    const from=a.order??i,to=b.order??j,travel=lerp(from,to,t)
    if(Math.abs(travel-lastTravel)>.0001)direction=travel>lastTravel?1:-1
    lastTravel=travel
    const shift='translate3d('+(-travel*1.25+px*.45)+'%,'+(-1.3*sin(travel)+py*.6)+'%,0) scale('+(1+.055*jump)+')'
    if(shift!==lastSky){sky.style.transform=shift;lastSky=shift}
    if(backdrop!==String(color)){
      backdrop=String(color)
      document.documentElement.style.setProperty('--color',backdrop)
    }
    ctx.clearRect(0,0,W,H)
    field(travel,reduce?0:speed,jump,mix(color,[250,250,255],.71))
    const p1=globe(from,a,t,1-smooth((t-.09)/.47))
    let head=p1
    if(t>0){
      const p2=globe(to,b,t-1,smooth((t-.34)/.42))
      if(!reduce){
        const path=u=>[lerp(p1[0],p2[0],smooth(u))+(small?.23:-.115)*W*sin(tau*u)+ (small?.22:0)*W*sin(Math.PI*u),lerp(p1[1],p2[1],smooth(u))-.32*H*sin(u*Math.PI)]
        head=path(t)
        const k=sin(t*Math.PI),tail=(to<from?-1:1)*direction*.21
        ctx.save();ctx.globalCompositeOperation='lighter'
        for(let l=0;l<40;l++){
          const a=l/40,b=(l+1)/40
          ctx.strokeStyle=rgba([255,221,158],(1-a)*.85*k)
          ctx.lineWidth=(1-a)*2.75
          ctx.beginPath();ctx.moveTo(...path(clamp(t-a*tail)));ctx.lineTo(...path(clamp(t-b*tail)));ctx.stroke()
        }
        ctx.restore()
      }
    }
    flare(...head,(small?17:24)*(1+1.15*jump)+sin(time*2),1)
    if(from===0&&pos<.52&&pos>0&&!reduce){
      const k=smooth(pos/.52)
      for(const [x,y,z,phi] of mark) {
        const a=smooth(k+z*.18)
        dot(lerp(W*.055+x,head[0],a)+cos(phi)*W*.13*sin(a*Math.PI),lerp(H*.075+y,head[1],a)+sin(phi)*H*.22*sin(a*Math.PI),.35+z,.64*sin(Math.PI*a))
      }
    }
  }
  resize()
  load('moon',miniatures.moon)
  return {draw,resize,prepare,thumbnail}
}
