import {createSpace} from './space.js'
import {projects,contact,siteURL} from './projects.js'

const $=s=>document.querySelector(s)
const all=s=>[...document.querySelectorAll(s)]
const icon=(name,cls='')=>'<svg aria-hidden="true" class="icon '+cls+'"><use href="#'+name+'"/></svg>'
const clamp=(v,max=1)=>Math.max(0,Math.min(v,max))
const ease=x=>x*x*(3-2*x)
const fields=['Все сферы',...new Set(projects.map(p=>p.field))]
const subset=n=>projects.filter(p=>!n||p.field===fields[n])
const industryOf=project=>fields.indexOf(project.field)
const reduces=matchMedia('(prefers-reduced-motion: reduce)')
const modal=$('#panel'),viewer=$('#viewer'),scenes=$('#scenes')
const home={kind:'home',name:'Главная',slug:'home',world:'ice'}
const about={kind:'about',name:'Обо мне',slug:'about',world:'moon'}
const end={kind:'contact',name:'Связаться',slug:'contact',world:'sea'}
let group=0,stops=[],sections=[],current=0,pos=0,flight=null,bridge=null,dirty=true
let mx=0,my=0,tx=0,ty=0,lastPaint=0,startTime=performance.now(),drag=null
let lastAnnounced='',audio=null,enabled=false
const universe=createSpace($('#space'),$('#sky'),()=>dirty=true)
const isOpen=()=>modal.open||viewer.open
const choosingField=()=>current===0&&!group
const label=text=>'<div class="eyebrow">'+icon('shine')+text+'</div>'
const nextButton=text=>'<button class="pill primary" data-step="1">'+text+icon('arrow')+'</button>'
const copy=(body,buttons)=>'<div class="copy">'+body+'<div class="actions">'+buttons+'</div></div>'

function fieldOptions(className){
  return fields.slice(1).map((field,index)=>{
    const industry=index+1
    const planet=universe.thumbnail(subset(industry)[0].world)
    return '<button class="'+className+'" data-group="'+industry+'" aria-pressed="'+(industry===group)+'">'+
      '<img alt="" src="'+planet+'" decoding="async"><span>'+field+'</span>'+icon('arrow')+'</button>'
  }).join('')
}

function section(item){
  const node=document.createElement('section')
  node.className='scene '+(item.kind==='contact'?'contact-scene':item.kind)
  node.setAttribute('aria-label',item.name)
  if(item.kind==='home'){
    node.innerHTML='<div class="copy">'+label('Веб-дизайн и разработка')+
      '<h1>Сергей <span>Слободчиков</span></h1>'+
      '<div class="field-select" role="group" aria-label="Выберите сферу">'+
      '<div class="field-prompt">Выберите сферу, чтобы посмотреть работы</div>'+
      '<div class="field-options">'+fieldOptions('field-option')+'</div></div></div>'
  }else if(item.kind==='about'){
    node.innerHTML=copy(label('Обо мне')+'<h2>Сергей<br>Слободчиков</h2><p>Проектирую и разрабатываю сайты для бизнеса. Продумываю путь от первого знакомства до записи на процедуру, заказа мебели или выбора столика.</p>',nextButton('Связаться')+'<button class="text-action" data-action="catalog">'+icon('grid')+'Все работы</button>')
  }else if(item.kind==='contact'){
    node.innerHTML=copy(label('Связаться')+'<h2>Обсудим<br>ваш сайт?</h2><p>Расскажите о своём деле и о том, что хотите показать будущим клиентам.</p>','<a class="pill primary" target="_blank" rel="noopener noreferrer" href="'+contact.href+'">'+contact.text+icon('exit','diagonal')+'</a><button class="text-action" data-go="home">В начало</button>')
    node.querySelector('.copy').insertAdjacentHTML('beforeend','<small>'+contact.note+'</small>')
  }else{
    const size=item.name.length>20?'xlong':item.name.length>12?'long':''
    node.innerHTML=copy(label(item.field+' &nbsp;·&nbsp; Демо')+'<h2 class="'+size+'">'+item.name+'</h2><p>'+item.copy+'</p>',
      '<button class="pill primary" data-action="view">Смотреть сайт'+icon('exit','diagonal')+'</button><button class="text-action" data-action="fields" aria-haspopup="dialog">Сменить сферу'+icon('down')+'</button>')+
      '<button class="preview" data-action="view" aria-label="Открыть демо «'+item.name+'»"><img decoding="async" width="1440" height="900" alt="Демонстрационный сайт — '+item.name+'" draggable="false"><b>'+icon('exit')+'</b></button>'
  }
  node.inert=true
  return node
}
function build(n){
  group=n
  const works=n?subset(n).map(project=>({...project,kind:'work'})):[]
  stops=[home,...works,about,end]
  sections=stops.map(section)
  scenes.replaceChildren(...sections)
  dirty=true
}
// Start the destination download at the beginning of a gesture, before the flight.
function prepare(index,priority='high'){
  const stop=stops[index]
  if(!stop)return
  universe.prepare(stop.world,priority)
  if(stop.kind!=='work')return
  const image=sections[index].querySelector('.preview img')
  image.fetchPriority=priority
  if(!image.hasAttribute('src'))image.src='./assets/work/'+stop.slug+'.webp'
}
function active(index){
  current=index
  prepare(index)
  const stop=stops[index],kind=stop.kind
  for(const el of all('nav button')){
    const yes=el.dataset.go===kind||(el.dataset.action==='catalog'&&kind==='work')
    if(yes)el.setAttribute('aria-current','page')
    else el.removeAttribute('aria-current')
  }
  $('.controls').hidden=choosingField()
  $('.arrows [data-step="-1"]').disabled=index===0
  $('.arrows [data-step="1"]').disabled=index===stops.length-1
  $('#hintText').textContent=kind==='contact'?'В начало':kind==='home'?'Листайте вниз':kind==='about'?'К контактам':index===stops.length-3?'Об авторе':'Следующая работа'
  const announce=kind==='work'?stop.name+' — '+stop.field:stop.name
  if(lastAnnounced!==announce){$('#announcement').textContent=announce;lastAnnounced=announce}
  document.title=(index?stop.name+' — Сергей Слободчиков':'Сергей Слободчиков — дизайн и разработка сайтов')
}

// URLs preserve both the chosen industry and the currently visited planet.
function address(view=false){
  const key=stops[current].slug
  return '#'+key+(group?'~'+group:'')+(view?'/view':'')
}
function remember(){
  history.replaceState(null,'',address())
}
function restore(){
  const viewing=location.hash.endsWith('/view')
  const [slug,filter]=location.hash.slice(1).replace(/\/view$/,'').split('~')
  const n=Number(filter)||0
  const project=projects.find(item=>item.slug===slug)
  const industry=project?industryOf(project):Number.isInteger(n)&&fields[n]?n:0
  if(viewer.open)hideViewer(false)
  if(modal.open)modal.close()
  build(industry)
  pos=Math.max(0,stops.findIndex(s=>s.slug===slug))
  flight=bridge=drag=null
  active(pos)
  if(project){
    if(location.hash!==address(viewing))history.replaceState(null,'',address(viewing))
    if(viewing)showViewer(false)
  }
  dirty=true
}
function go(value,n=group){
  const previous={...stops[current],order:current}
  const outgoing=sections[current]
  const change=n!==group
  if(change)build(n)
  const target=clamp(value,stops.length-1)
  if(modal.open)modal.close()
  if(!change&&target===current&&!drag&&Math.abs(pos-target)<.001&&!flight)return
  const direct=change||Math.abs(pos-target)>1.05||bridge
  if(direct){
    bridge=[previous,{...stops[target],order:target}]
    if(!reduces.matches&&outgoing.classList.contains('live')){
      const ghost=outgoing.cloneNode(true)
      ghost.className=ghost.className.replace('live','outgoing')
      ghost.setAttribute('aria-hidden','true')
      scenes.append(ghost)
      ghost.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-3%) scale(1.055)'}],
        {duration:420,easing:'ease-in',fill:'forwards'}).onfinish=()=>ghost.remove()
    }
    pos=0
  }
  active(target);remember()
  const to=bridge?1:target
  const duration=reduces.matches?0:Math.max(310,Math.abs(to-pos)**.5*1150)
  flight={from:pos,to,start:performance.now(),duration}
  dirty=true
  if(enabled)chime()
}
function step(n){
  if(choosingField())return
  if(current+n>=0&&current+n<stops.length)go(current+n)
}
function updateSections(){
  for(const [i,node] of sections.entries()){
    const d=bridge?(i===current?1-pos:1):i-pos
    const a=1-ease(clamp((Math.abs(d)-.035)/.39))
    const visible=a>.001
    if(!visible){
      if(node.hidden)continue
      node.classList.remove('live')
      node.hidden=true
      node.inert=true
      continue
    }
    node.hidden=false
    node.inert=false
    const live=i===current&&a>.78&&!drag
    node.classList.toggle('live',live)
    node.setAttribute('aria-hidden',String(!live))
    node.style.opacity=a
    node.style.transform=reduces.matches?'none':'translate3d(0,'+d*6+'%,0) scale('+(1-d*.105)+')'
  }
}
function paint(now){
  const paused=isOpen()||document.hidden
  const moving=flight||drag||Math.abs(tx-mx)+Math.abs(ty-my)>.01
  if(!dirty&&(paused||reduces.matches||now-lastPaint<1000/(moving?60:30)-1)){
    requestAnimationFrame(paint);return
  }
  const elapsed=Math.max(1,now-lastPaint),prev=pos
  lastPaint=now
  if(flight){
    const t=flight.duration?clamp((now-flight.start)/flight.duration):1
    pos=flight.from+(flight.to-flight.from)*ease(t)
    if(t===1){pos=current;flight=bridge=null}
    dirty=true
  }
  mx+=(tx-mx)*.075;my+=(ty-my)*.075
  if(dirty)updateSections()
  universe.draw(pos,bridge||stops,now-startTime,Math.min(1,Math.abs(pos-prev)*580/elapsed),mx,my,reduces.matches)
  dirty=false
  requestAnimationFrame(paint)
}
function offer(mode,title,html){
  modal.dataset.mode=mode
  $('#panelTitle').textContent=title
  $('#panelBody').innerHTML=html
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
}
function fieldMenu(){
  offer('fields','Выберите сферу',fieldOptions('list-item'))
}
function catalog(n){
  const tabs=fields.map((field,i)=>'<button data-filter="'+i+'" aria-pressed="'+(n===i)+'">'+field+'</button>').join('')
  const cards=subset(n).map(p=>'<button class="card" data-pick="'+p.slug+'"><img loading="lazy" decoding="async" width="1440" height="900" alt="" src="./assets/work/'+p.slug+'.webp"><span>'+p.name+'</span><small>'+p.field+' · Демо</small></button>').join('')
  offer('catalog','Работы','<div class="filters">'+tabs+'</div><div class="cards">'+cards+'</div>')
}
function chooseProject(slug){
  const project=projects.find(item=>item.slug===slug)
  if(!project)return
  const industry=industryOf(project)
  go(subset(industry).indexOf(project)+1,industry)
}
function menu(){
  offer('menu','Меню',[
    ['data-go="home"','Главная'],['data-action="catalog"','Работы'],['data-action="fields"','Выбрать сферу'],['data-go="about"','Обо мне'],['data-go="contact"','Связаться']
  ].map(([attr,text])=>'<button class="list-item" '+attr+'>'+text+'<small>'+icon('arrow')+'</small></button>').join(''))
}

function device(mobile){
  viewer.classList.toggle('mobile',mobile)
  for(const el of all('[data-device]'))el.setAttribute('aria-pressed',String((el.dataset.device==='mobile')===mobile))
  $('#loading').src='./assets/work/'+stops[current].slug+(mobile?'-mobile':'')+'.webp'
}
function reveal(rect,back=false){
  if(reduces.matches||!rect?.width||!viewer.animate)return null
  const area='inset('+[rect.top,innerWidth-rect.right,innerHeight-rect.bottom,rect.left].map(x=>Math.max(0,x)+'px').join(' ')+' round 16px)'
  return viewer.animate([{clipPath:area,opacity:.65},{clipPath:'inset(0 round 0px)',opacity:1}],
    {duration:back?330:540,easing:'cubic-bezier(.27,.75,.22,1)',direction:back?'reverse':'normal'})
}
let closeAnimation=null, viewerHistoryLength=0
function showViewer(push=true){
  const item=stops[current]
  if(item.kind!=='work'||viewer.open)return
  const rect=sections[current].querySelector('.preview').getBoundingClientRect()
  if(push)history.pushState({viewer:true},'',address(true))
  viewerHistoryLength=history.length
  $('#viewerTitle').textContent=item.name+' · Демо'
  $('#external').href=siteURL(item)
  device(innerWidth<=760)
  const frame=document.createElement('iframe')
  const status=$('#loadStatus')
  status.hidden=false
  status.textContent='Загружаю сайт…'
  const delay=setTimeout(()=>{
    if(frame.isConnected&&!frame.classList.contains('loaded'))status.textContent='Сайт загружается дольше обычного'
  },9500)
  frame.title='Демо — '+item.name
  frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox')
  function showContent(){
    clearTimeout(delay)
    if(!frame.isConnected)return
    status.hidden=true
    frame.classList.add('loaded')
  }
  frame.addEventListener('load',()=>{
    showContent()
    try{
      frame.contentWindow.addEventListener('keydown',e=>{if(e.key==='Escape')closeViewer()})
    }catch{ /* Different hosts keep their frame isolated. */ }
  })
  frame.src=siteURL(item)
  $('#embed').replaceChildren(frame)
  // On Pages both sites share an origin. Show the document as soon as it can
  // be read, even if below-the-fold media is still loading. Other hosts use load.
  if(new URL(frame.src).origin===location.origin){
    const revealReadyPage=()=>{
      if(!frame.isConnected||frame.classList.contains('loaded'))return
      const doc=frame.contentDocument
      if(!doc)return
      if(doc.URL!=='about:blank'&&doc.readyState!=='loading'&&doc.body?.childElementCount){
        requestAnimationFrame(showContent)
      }else setTimeout(revealReadyPage,80)
    }
    setTimeout(revealReadyPage,80)
  }
  viewer.showModal()
  reveal(rect)
  if(enabled)audio.out.gain.setTargetAtTime(.006,audio.ctx.currentTime,.25)
}
function hideViewer(animate=true){
  const finish=()=>{
    viewer.close()
    $('#embed').replaceChildren()
    if(enabled)audio.out.gain.setTargetAtTime(.041,audio.ctx.currentTime,.22)
    closeAnimation=null;dirty=true
  }
  closeAnimation=animate&&reveal(sections[current].querySelector('.preview')?.getBoundingClientRect(),true)
  if(closeAnimation)closeAnimation.onfinish=finish
  else finish()
}
function closeViewer(){
  if(closeAnimation)return
  // Embedded sites can add their own anchor or page visits to the joint history.
  // The close button must always dismiss the frame, even after those visits.
  const canPop=history.state?.viewer&&history.length===viewerHistoryLength
  hideViewer()
  if(canPop){
    history.back()
    setTimeout(()=>{if(!viewer.open&&location.hash.endsWith('/view'))remember()},550)
  }else remember()
}
viewer.addEventListener('cancel',e=>{e.preventDefault();closeViewer()})
modal.addEventListener('click',e=>{
  if(e.target!==modal)return
  const {left,right,top,bottom}=modal.getBoundingClientRect()
  if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom)modal.close()
})
window.addEventListener('popstate',()=>{
  if(closeAnimation&&location.hash===address())return
  if(viewer.open&&location.hash===address())hideViewer()
  else restore()
})

// Synthesised ambient chord. Audio is created only after a deliberate button press.
function toggleAudio(){
  if(!audio){
    const ctx=new AudioContext(),out=ctx.createGain()
    out.gain.value=0;out.connect(ctx.destination)
    for(const hz of [73.42,110,146.83,220.3,293.66]){
      const osc=ctx.createOscillator(),gain=ctx.createGain(),lfo=ctx.createOscillator(),amp=ctx.createGain()
      osc.frequency.value=hz;gain.gain.value=27/hz
      lfo.frequency.value=.035+hz*.0002;amp.gain.value=15/hz
      lfo.connect(amp);amp.connect(gain.gain);osc.connect(gain);gain.connect(out)
      osc.start();lfo.start()
    }
    audio={ctx,out}
  }
  enabled=!enabled
  audio.ctx.resume().catch(()=>{})
  audio.out.gain.setTargetAtTime(enabled?.041:0,audio.ctx.currentTime,.25)
  const btn=$('#sound')
  btn.setAttribute('aria-pressed',String(enabled))
  btn.title=enabled?'Выключить звук':'Включить звук'
  btn.setAttribute('aria-label',btn.title)
  if(enabled)chime()
}
function chime(){
  const {ctx,out}=audio,osc=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime
  osc.frequency.value=[293.66,369.99,440,554.37,659.26][current%5]
  gain.gain.value=0;gain.gain.linearRampToValueAtTime(.33,now+.22);gain.gain.exponentialRampToValueAtTime(.001,now+2.7)
  osc.connect(gain);gain.connect(out);osc.start();osc.stop(now+2.8)
}
document.addEventListener('visibilitychange',()=>{
  if(audio){
    if(document.hidden)audio.ctx.suspend()
    else if(enabled)audio.ctx.resume()
  }
  dirty=true
})
document.addEventListener('click',e=>{
  const button=e.target.closest('button')
  if(!button||button.disabled)return
  const d=button.dataset
  if(button.id==='sound')return toggleAudio()
  if(d.action==='fields')return fieldMenu()
  if(d.action==='catalog')return catalog(group)
  if(d.action==='menu')return menu()
  if(d.action==='view')return showViewer()
  if(d.action==='close')return viewer.open?closeViewer():modal.close()
  if(d.device)return device(d.device==='mobile')
  if(d.group)return go(1,+d.group)
  if(d.filter!==undefined)return catalog(+d.filter)
  if(d.pick)return chooseProject(d.pick)
  if(d.go)return go(stops.findIndex(s=>s.kind===d.go))
  if(button.id==='hint'&&current===stops.length-1)return go(0)
  if(d.step)step(+d.step)
})
let wheelTime=-Infinity,energy=0,wheelLock=false,oldDirection=0
window.addEventListener('wheel',e=>{
  if(isOpen()||e.ctrlKey||Math.abs(e.deltaY)<Math.abs(e.deltaX))return
  const now=performance.now(),dir=Math.sign(e.deltaY)
  if(now-wheelTime>155||oldDirection!==dir||(!flight&&Math.abs(e.deltaY)>20)){energy=0;wheelLock=false}
  wheelTime=now;oldDirection=dir
  if(wheelLock||drag||(flight&&now-flight.start<730))return
  energy+=e.deltaY*(e.deltaMode===1?17:e.deltaMode===2?innerHeight:1)
  if(Math.abs(energy)>24){wheelLock=true;step(dir)}
},{passive:true})
window.addEventListener('keydown',e=>{
  if(isOpen()||e.altKey||e.ctrlKey||e.metaKey||drag)return
  if(e.key===' '&&e.target.closest('button,a'))return
  const keys={ArrowDown:1,ArrowRight:1,PageDown:1,' ':e.shiftKey?-1:1,ArrowUp:-1,ArrowLeft:-1,PageUp:-1}
  if(e.key==='Home'||e.key==='End'){e.preventDefault();go(e.key==='Home'?0:stops.length-1)}
  if(keys[e.key]){e.preventDefault();if(!e.repeat)step(keys[e.key])}
})
window.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||isOpen())return
  tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1
  const target=e.target.closest('.preview')
  if(target){
    const r=target.getBoundingClientRect()
    target.style.setProperty('--rx',(0.5-(e.clientY-r.top)/r.height)*5+'deg')
    target.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*7+'deg')
  }
})
const stage=$('#stage')
stage.addEventListener('pointerover',e=>{
  if(e.pointerType!=='mouse'||isOpen()||flight||navigator.connection?.saveData)return
  const action=e.target.closest('button[data-step]')
  if(!action||action.contains(e.relatedTarget))return
  prepare(current+Number(action.dataset.step),'low')
})
stage.addEventListener('touchstart',e=>{
  if(e.touches.length!==1||isOpen()||choosingField())return
  if(flight){
    if(!sections[current].classList.contains('live'))return
    flight=bridge=null
    pos=current
    dirty=true
  }
  drag={x:e.touches[0].clientX,y:e.touches[0].clientY,offset:0}
},{passive:true})
stage.addEventListener('touchmove',e=>{
  if(!drag||e.touches.length!==1)return
  const dy=drag.y-e.touches[0].clientY,dx=drag.x-e.touches[0].clientX
  drag.offset=Math.abs(dy)>Math.abs(dx)?dy:dx
  if(Math.abs(drag.offset)<7)return
  const direction=Math.sign(drag.offset)
  if(drag.direction!==direction){
    drag.direction=direction
    prepare(current+direction)
  }
  if(reduces.matches)return
  pos=clamp(current+Math.max(-.95,Math.min(.95,drag.offset/(innerHeight*.63))),stops.length-1)
  dirty=true
},{passive:true})
function release(cancel){
  if(!drag)return
  const d=drag.offset
  if(Math.abs(d)>6||pos!==current)go(current+(!cancel&&Math.abs(d)>40?Math.sign(d):0))
  drag=null;dirty=true
}
stage.addEventListener('touchend',()=>release(false))
stage.addEventListener('touchcancel',()=>release(true))
window.addEventListener('resize',()=>{universe.resize();prepare(current);dirty=true})
reduces.addEventListener('change',()=>dirty=true)
restore()
if(current===0){
  stage.classList.add('intro')
  setTimeout(()=>stage.classList.remove('intro'),500)
}
requestAnimationFrame(paint)
