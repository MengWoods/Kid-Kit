import {available, id, initialData, localDate, makeTask, random, sessionKey, type Routine, type Task} from './core/model.js'
import {load, save, StorageConflict} from './core/storage.js'
import {pause, remaining, resume, start} from './core/timer.js'
import {celebratePuzzle, chime, playFeeling, prepareAudio, setAmbientSound, stopMusic, toolSound} from './core/audio.js'
import {translate, type Language} from './core/i18n.js'
import {button, choices, escape, holdOutline, icon} from './core/ui.js'
import {childRoutine, editor, labelOf, routineCard, routineStats, taskArt} from './features/routines.js'
import {pictureOptions} from './features/puzzle.js'
import {configOf, registry, toolArt, toolInfo} from './features/registry.js'
import {brushingDuration, checkField, numberField, timerMarkup, updateTimer, type TimerView} from './features/timers.js'
import {animals, colors, feelings, getWheel, makeStory, moves, renderTool, runtime, shapes} from './features/tools.js'

const android = (window as Window & {
  LittleToolboxAndroid?: {setDarkMode?(enabled:boolean, background:string):void; brushHoldFeedback?():void}
}).LittleToolboxAndroid

const root = document.querySelector<HTMLElement>('#app')!
const readPref = (key:string) => {try {return localStorage.getItem('lt-'+key)} catch {return null}}
const writePref = (key:string,value:string) => {try {localStorage.setItem('lt-'+key,value)} catch {showToast('Preferences could not be saved.')}}

let data = initialData()
let storageOK = false
let loadFailed = false
let lang = (['en','zh','fi'].find(value=>value===readPref('language')) ?? 'en') as Language
let sound = readPref('sound') !== 'false'
let newlyDone = ''
let puzzleStarted: number|undefined

function stopPuzzleCelebration() {
  puzzleStarted=undefined
  stopMusic()
}
let reduced = readPref('motion') === 'true'
let dark = readPref('dark') === 'true'
const themes = ['original','clay','olive','blue','purple','plum','amber','rose'] as const
const themeSwatches = ['#d3a66d','#b67760','#839359','#648fbc','#9577bf','#a46890','#ce9b38','#c77c8b']
let theme = themes.find(value=>value===readPref('theme')) ?? 'clay'
function applyTheme() {
  document.documentElement.classList.toggle('dark',dark)
  document.documentElement.dataset.theme=theme
  const background=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()
  document.querySelector('meta[name=theme-color]')?.setAttribute('content',background)
  android?.setDarkMode?.(dark,background)
}
applyTheme()
const systemMotion = matchMedia('(prefers-reduced-motion: reduce)')
let parent = false
let route = location.hash.slice(1) || readPref('view') || 'home'
let toast = ''
let toastTimeout = 0
let day = localDate()
let waiting:ServiceWorker|null = null
let holdStart = 0
let renderAfterHold = false
let holdingButton:HTMLButtonElement|undefined
let holdPointer: {id:number,x:number,y:number}|undefined
let completing = false
let wake:WakeLockSentinel|undefined
let wakePending = false
let applyUpdate = false
let openDetails = new Set<string>()
let wheelToken = 0
const t = (key:string) => translate(lang,key)
const motionOff = () => reduced || systemMotion.matches
const path = () => route.split('/')
const routine = () => data.routines.find(r=>r.id===path()[1])
const currentTask = () => routine()?.tasks.find(task=>task.id===path()[2] && task.enabled)
const currentTool = () => path()[0]==='tool' ? toolInfo(path()[1]) : undefined
const config = (tool:string) => configOf(tool,data.config[tool])
const setConfig = (tool:string,key:string,value:string|number|boolean) => {data.config[tool] ??= {}; data.config[tool][key]=value}
const persist = () => {
  if (loadFailed) return
  const snapshot = structuredClone(data)
  void save(snapshot).then(()=>{storageOK=true},(error:unknown)=>{
    storageOK=false
    showToast(error instanceof StorageConflict ? 'Another tab made changes. Close it before making more changes.' : 'Changes could not be saved. Keep this tab open and try again.')
  })
}
function showToast(message:string) {
  toast=message
  const node = root.querySelector('.toast')
  if (node) {node.textContent=message;node.classList.toggle('visible',Boolean(message))}
  clearTimeout(toastTimeout)
  toastTimeout=window.setTimeout(()=>{toast='';const current=root.querySelector('.toast');if(current){current.textContent='';current.classList.remove('visible')}},2400)
}
function navigate(next:string) {
  if (completing) return
  if (next === 'settings' && !parent) return
  if (route===next) {render();return}
  if(puzzleStarted!==undefined) stopPuzzleCelebration()
  runtime.auto=false
  runtime.prompt=[]
  runtime.result=''
  runtime.spinning=false
  wheelToken++
  if(runtime.feeling>=0) stopMusic()
  runtime.feeling=-1
  openDetails.clear()
  route=next
  history.pushState(null,'','#'+next)
  if (['home','tools','routines'].includes(next)) writePref('view',next)
  if(currentTool()?.id==='story') runtime.prompt=makeStory()
  render()
  window.scrollTo(0,0)
  root.querySelector<HTMLElement>('main')?.focus({preventScroll:true})
}
function timerView():TimerView|undefined {
  const task=currentTask()
  const r=routine()
  if(path()[0]==='task' && task?.activity==='brush' && r && available(r) && !routineStats(r,data).done.includes(task)) {
    const brush=config('teeth')
    return {key:sessionKey(r)+'/'+task.id,seconds:task.seconds || Number(brush.seconds),kind:task.activity?'tooth':'task',numeric:true,guidance:!!task.activity && Boolean(brush.guidance),reminder:!task.activity || Boolean(brush.reminder)}
  }
  const tool=currentTool()?.id
  if(tool==='teeth' || tool==='hourglass') {
    const c=config(tool)
    return {key:tool,seconds:Number(c.seconds),kind:tool==='teeth'?'tooth':'glass',numeric:tool==='teeth'||Boolean(c.numeric),guidance:tool==='teeth'&&Boolean(c.guidance),reminder:Boolean(c.reminder)}
  }
}
function toolsGrid(all = false) {
  const favorites=registry.filter(tool=>data.favorites.includes(tool.id))
  const tools=all ? registry : favorites.length ? favorites : registry.slice(0,3)
  return `<div class="tools-grid">${tools.map(tool=>`<div class="tool-slot"><button class="tool-card ${tool.tone} hold-action" aria-describedby="hold-instructions" data-action="route:tool/${tool.id}" title="${escape(tool.description)}">${toolArt(tool.id,tool.icon)}<strong>${escape(t(tool.name))}</strong>${holdOutline}</button>
    ${all?`<button class="favorite" aria-label="${escape(t('favorite')+' '+t(tool.name))}" aria-pressed="${data.favorites.includes(tool.id)}" data-action="favorite:${tool.id}">${data.favorites.includes(tool.id)?'★':'☆'}</button>`:''}</div>`).join('')}</div>`
}
function pageHead(title:string,sub='') {return `<div class="pagehead"><h1>${escape(title)}</h1>${sub?`<p>${escape(sub)}</p>`:''}</div>`}
function home() {
  return `<header class="home-header"><h1>KidKit</h1><img src="./garden.svg" alt="" width="110" height="65"></header>
  <section class="home-section"><div class="section-title"><h2>${t('daily')}</h2></div><div class="routines-grid">${data.routines.map(r=>routineCard(r,data,t)).join('') || '<p>No routines yet. A grown-up can add one in Settings.</p>'}</div></section>
  <section class="home-section"><div class="section-title"><h2>${t('my')}</h2><button class="text-btn hold-action" aria-describedby="hold-instructions" data-action="route:tools">${t('all')} ${icon('next',16)}${holdOutline}</button></div>${toolsGrid()}</section>`
}
function brushCompletionButton(ready:boolean,disabled=false) {
  return button(t('done'),'hold-brush',ready?'primary hold-action':'secondary hold-action',disabled)
}
function settingsButton(label:string) {
  return parent ? button(label,'route:settings','secondary')
    : `<button class="secondary hold-action" data-action="open-settings" aria-describedby="settings-hold">${escape(label)}${holdOutline}</button>`
}
function taskPage(r:Routine,task:Task) {
  if(!available(r)) return childRoutine(r,data,t,parent)
  const view=timerView()
  const timer=view && data.timers[view.key]
  const brush=task.activity==='brush'
  return `<div id="task-scene" class="task-scene ${r.tone}">${!brush?`<div class="big-emoji" aria-hidden="true">${taskArt(task)}</div>`:''}${pageHead(labelOf(task,t),brush?t('parentBrush'):'')}
  ${view ? timerMarkup(view,timer,t) : ''}
  <div class="controls centered">${brushCompletionButton(!brush || timer?.status==='ready')}</div></div>`
}
function toolPage() {
  const tool=currentTool()
  if(!tool) return pageHead('Tool unavailable')
  const view=timerView()
  const c=config(tool.id)
  return `${pageHead(t(tool.name),tool.id==='teeth'?t('parentBrush'):tool.description)}
  ${view?`<div class="tool-play ${tool.tone}">${tool.id==='hourglass'? `<div class="preset-row">${[30,60,120,180,300,600].map(seconds=>`<button class="secondary" aria-pressed="${seconds===view.seconds}" data-action="preset:${seconds}">${seconds<60?seconds+'s':seconds/60+'m'}</button>`).join('')}</div>`:''}
  ${timerMarkup(view,data.timers[view.key],t)}${tool.id==='teeth' ? brushCompletionButton(data.timers[view.key]?.status==='ready',Boolean(c.acknowledged && data.timers[view.key]?.status==='ready')) : ''}</div>${parent?`<details class="panel tool-options"><summary>Timer options</summary><div class="fields">${tool.id==='teeth'?brushingDuration('config:seconds',view.seconds):numberField('Duration (seconds)','config:seconds',view.seconds,1,86400)}${checkField('Sound reminders','config:reminder',Boolean(c.reminder))}${tool.id==='teeth'?checkField('Brushing guidance','config:guidance',Boolean(c.guidance)):checkField('Show numbers','config:numeric',Boolean(c.numeric))}</div></details>`:''}`
  :renderTool(tool.id,data,t,parent,sound)}`
}
function settings() {
  return `${pageHead(t('settings'),'Make KidKit work for your family.')}
  <div class="panel fields">${choices(t('language'),'pref:language',lang,[['en','English'],['zh','简体中文'],['fi','Suomi']])}
  ${checkField(t('sound'),'pref:sound',sound)}${checkField(t('motion'),'pref:motion',reduced)}${checkField(t('darkMode'),'pref:dark',dark)}
  ${choices(t('themeColor'),'pref:theme',theme,themes.map((value,index)=>[value,t(value),themeSwatches[index]]))}</div>
  <div class="panel"><div class="section-title"><h2>${t('routines')}</h2>${button(t('newRoutine'),'new-routine','secondary')}</div>
  ${data.routines.map(r=>`<div class="record"><span>${escape(r.icon)} ${escape(labelOf(r,t))}</span>${button(t('edit'),`route:edit/${r.id}`,'secondary')}</div>`).join('')}</div>
  <div class="panel fields"><h2>Puzzle pictures</h2>
  ${data.routines.map(r=>`<label>${escape(labelOf(r,t))}
    <select data-field="picture:${r.id}">${pictureOptions.map(([value,label])=>
      `<option value="${value}" ${value===data.config.pictures?.[r.id]?'selected':''}>${label}</option>`).join('')}</select>
  </label>`).join('')}</div>
  ${button('Return to child mode','lock','primary')}`
}
let renderedRoute = ''
function render() {
  renderAfterHold=false
  stopHold()
  const r=routine(), task=currentTask()
  if(path()[0]==='task' && r && task && routineStats(r,data).done.includes(task)) {
    route='routine/'+r.id
    history.replaceState(null,'','#'+route)
  }
  const [view]=path()
  const currentNav=view==='tool'?'tools':['routine','task','edit'].includes(view)?'routines':view
  const routineLayout=view==='routine' && r || view==='task' && r && task && !available(r)
  const shelfOffsets=route===renderedRoute ? [...root.querySelectorAll('.routine-grid')].map(shelf=>shelf.scrollLeft) : []
  renderedRoute=route
  const compact=['tool','routine','task','edit'].includes(view)
  let body:string
  switch(view) {
    case 'tools': body=pageHead(t('my'))+toolsGrid(true);break
    case 'tool': body=toolPage();break
    case 'routines': body=pageHead(t('routines'))+`<div class="routines-grid">${data.routines.map(r=>routineCard(r,data,t)).join('')}</div>`+(parent?button(t('newRoutine'),'new-routine','secondary'):settingsButton(t('parent')));break
    case 'routine': body=r?childRoutine(r,data,t,parent,newlyDone):pageHead('Routine unavailable');break
    case 'task': body=r&&task?taskPage(r,task):pageHead('Task unavailable');break
    case 'edit': body=r&&parent?editor(r,data,t):pageHead(t('parent'),t('hold'))+settingsButton(t('settings'));break
    case 'settings': body=parent?settings():pageHead(t('parent'),t('hold'))+settingsButton(t('settings'));break
    default: body=home()
  }
  document.documentElement.lang=lang==='zh'?'zh-Hans':lang
  document.documentElement.classList.toggle('reduce',motionOff())
  const previous = document.activeElement as HTMLElement | null
  const previousAction = previous?.dataset.action
  const previousField = previous?.dataset.field
  root.innerHTML=`<main id="content" class="content ${compact?'inner-page':''} ${routineLayout?'routine-layout':''}" tabindex="-1">
  ${loadFailed?'<aside class="notice" role="alert">Saved data could not be opened. Current changes will stay in this tab.</aside>':''}
  ${waiting?`<aside class="notice">An update is ready. ${button('Update app','update','secondary')}</aside>`:''}${body}</main>
  <nav class="bottom" aria-label="Main"><div>${['home','routines','tools','settings'].map(item=>{
    const locked=item==='settings' && !parent
    const action=locked?'open-settings':`route:${item==='routines' && view==='task' && r ? 'routine/'+r.id : item}`
    return `<button data-action="${action}" ${item===currentNav?'aria-current="page"':''} class="hold-action" aria-describedby="${locked?'settings-hold':'hold-instructions'}"><span>${icon(item,22)}</span>${t(item)}${holdOutline}</button>`
  }).join('')}</div></nav>
  <span id="settings-hold" hidden>${escape(t('hold'))}</span>
  <span id="hold-instructions" hidden>${escape(t('holdInstructions'))}</span>
  <span id="undo-instructions" hidden>${escape(t('holdUndoInstructions'))}</span>
  <div class="toast ${toast?'visible':''}" role="status">${escape(toast)}</div>`
  root.querySelectorAll('.routine-grid').forEach((shelf,index)=>shelf.scrollLeft=shelfOffsets[index] ?? 0)
  if(view==='routine') {
    newlyDone=''
    const elapsed=puzzleStarted===undefined ? 10_000 : performance.now()-puzzleStarted
    const puzzle=root.querySelector<SVGElement>('.puzzle-complete')
    if(puzzle && elapsed<10_000) {
      puzzle.style.setProperty('--celebration-delay',`-${elapsed}ms`)
      puzzle.classList.add('puzzle-celebrate')
    }
  }
  root.querySelectorAll<HTMLDetailsElement>('details').forEach(element=>{
    const key=element.querySelector<HTMLElement>('[data-field]')?.dataset.field
    if(key && openDetails.has(key)) element.open=true
  })
  if (previousAction || previousField) {
    const current = [...root.querySelectorAll<HTMLElement>('[data-action],[data-field]')].find(element =>
      previousAction ? element.dataset.action === previousAction :
        element.dataset.field === previousField && (!(element instanceof HTMLInputElement) || element.type!=='radio' || element.checked))
    current?.focus({preventScroll:true})
  }
  const timer=timerView()
  if(timer) updateTimer(timer,data.timers[timer.key],t)
  syncAmbient()
  void syncWakeLock()
}
async function syncWakeLock() {
  const view=timerView()
  const requested=!!view && data.timers[view.key]?.status==='running' && !document.hidden
  if (!requested) {if(wake){void wake.release().catch(()=>{});wake=undefined} return}
  if(wake && !wake.released || wakePending || !('wakeLock' in navigator)) return
  wakePending=true
  try {wake=await navigator.wakeLock.request('screen')} catch { /* Optional on supported displays. */ }
  wakePending=false
  const visible=timerView()
  if(wake && (!visible || data.timers[visible.key]?.status!=='running' || document.hidden)) {void wake.release().catch(()=>{});wake=undefined}
}
function tick() {
  let changed=false
  const view=timerView()
  const date=localDate()
  for (const [key,timer] of Object.entries(data.timers)) {
    if(timer.status==='running' && !remaining(timer)) {
      data.timers[key]=pause(timer)
      if(view?.key===key && view.reminder && !currentTask() && !document.hidden) chime(sound,view.kind==='tooth'?'sparkle':'timer')
      changed=true
    }
  }
  // A started routine timer can finish while the child is on another page.
  if(!completing && Object.values(data.timers).some(timer=>timer.status==='ready')) {
    for(const r of data.routines) {
      if(!available(r)) continue
      const {key,pending}=routineStats(r,data)
      for(const task of pending) {
        const timerKey=key+'/'+task.id
        if(task.activity!=='brush' || data.timers[timerKey]?.status!=='ready') continue
        if(view?.key===timerKey || route==='routine/'+r.id) {
          stopHold()
          complete(r,task)
          return
        }
        markDone(key,task)
        changed=true
      }
    }
  }
  if(changed) persist()
  if(day!==date) {day=date;changed=true}
  if(runtime.auto && Date.now()>=runtime.switchAt) {
    const c=config('traffic')
    runtime.light=c.random ? random([0,1,2].filter(light=>light!==runtime.light)) : (runtime.light+1)%3
    runtime.switchAt=Date.now()+Number(c.seconds)*1000
    changed=true
  }
  if(changed && holdingButton) renderAfterHold=true
  if((changed || renderAfterHold) && !completing && !holdingButton) render()
  else if(view) updateTimer(view,data.timers[view.key],t)
}
function syncAmbient() {
  const view=timerView()
  setAmbientSound(sound && !document.hidden && view &&
    data.timers[view.key]?.status==='running' && view.kind!=='task' ? view.kind : undefined)
}
function markDone(key:string,task:Task) {
  data.done[key]=[...new Set([...(data.done[key]??[]),task.id])]
  if(data.active[key]===task.id) delete data.active[key]
  delete data.timers[key+'/'+task.id]
}
function complete(r:Routine,task:Task,card?:HTMLElement) {
  const {key,pending}=routineStats(r,data)
  if(completing || !available(r) || !pending.includes(task)) return
  completing=true
  markDone(key,task)
  persist()
  syncAmbient()
  const routineFinished=pending.length===1
  if(!routineFinished) chime(sound)
  if(card && !motionOff()) card.classList.add('finishing-card')
  const scene=root.querySelector<HTMLElement>('#task-scene')
  if(scene && !motionOff()) {
    scene.querySelectorAll('button').forEach(button=>button.disabled=true)
    const effect=document.createElement('div')
    effect.className='completion-effect '+task.theme
    effect.setAttribute('aria-hidden','true')
    effect.innerHTML=`<span class="bubble">${task.theme==='flower'?'🌸':task.theme==='star'?'⭐':taskArt(task)}</span>${Array.from({length:10},(_,i)=>`<i style="--dx:${Math.cos(i*Math.PI/5)*98}px;--dy:${Math.sin(i*Math.PI/5)*98}px;--particle:${['#eab57d','#b0cfa1','#d8a8a2','#dfbd86'][i%4]}"></i>`).join('')}`
    scene.append(effect)
  }
  void syncWakeLock()
  setTimeout(()=>{
    completing=false
    newlyDone=task.id
    navigate('routine/'+r.id)
    if(routineFinished && root.querySelector('.puzzle-complete')) {
      puzzleStarted=performance.now()
      celebratePuzzle(sound)
    }
    const finished=root.querySelector<HTMLElement>('.just-finished')
    finished?.scrollIntoView({block:'nearest',inline:'nearest'})
    if(card) finished?.focus({preventScroll:true})
  },motionOff()?0:card?330:850)
}
function runTimer(action:string) {
  const view=timerView()
  if(!view) return
  const timer=data.timers[view.key]
  if(action==='timer-start') {
    data.timers[view.key]=start(view.seconds)
    if(view.key==='teeth') setConfig('teeth','acknowledged',false)
  }
  if(action==='timer-pause' && timer) data.timers[view.key]=pause(timer)
  if(action==='timer-resume' && timer) data.timers[view.key]=resume(timer)
  if(action==='timer-reset' || action==='timer-cancel') delete data.timers[view.key]
  const r=routine(), task=currentTask()
  if(r && task && path()[0]==='task') {
    const key=sessionKey(r)
    if(action==='timer-start') data.active[key]=task.id
    if(action==='timer-cancel' && data.active[key]===task.id) delete data.active[key]
  }
  persist();render()
}
function roll() {
  if(runtime.rolling) return
  toolSound(sound,'dice',motionOff())
  const c=config('dice')
  const values=c.kind==='colors'?colors.map(color=>color.split(' ')[0])
    :c.kind==='animals'?animals
    :c.kind==='movement'?['🤸','🏃','🦘','🧘','💃','🦶']
    :c.sides===6?['⚀','⚁','⚂','⚃','⚄','⚅']
    :Array.from({length:Number(c.sides)},(_,i)=>String(i+1))
  runtime.dice=Array.from({length:Number(c.count)},()=>random(values))
  runtime.rolling=!motionOff()
  render()
  if(!runtime.rolling) return
  window.setTimeout(()=>{
    runtime.rolling=false
    if(currentTool()?.id==='dice') render()
  },720)
}
function rememberDetails() {
  openDetails=new Set([...root.querySelectorAll<HTMLDetailsElement>('details[open]')].map(element=>element.querySelector<HTMLElement>('[data-field]')?.dataset.field ?? ''))
}
function interact(action:string) {
  if(completing) return
  prepareAudio(sound)
  rememberDetails()
  const [name,value]=action.split(':')
  const r=routine(), tool=currentTool()
  if(name==='route') {navigate(value);return}
  if(name.startsWith('timer-')) {runTimer(name);return}
  switch(name) {
    case 'favorite':
      if(!toolInfo(value)) return
      data.favorites=data.favorites.includes(value)?data.favorites.filter(id=>id!==value):[...data.favorites,value]
      break
    case 'brush-step': {
      const view=timerView()
      if(view?.kind!=='tooth' || data.timers[view.key]) return
      const seconds=Math.max(10,Math.min(86400,view.seconds+Number(value)))
      const task=currentTask()
      if(task) task.seconds=seconds
      else setConfig('teeth','seconds',seconds)
      break
    }
    case 'lock': parent=false;navigate('home');return
    case 'update':
      if(Object.values(data.timers).some(timer=>timer.status==='running') || ['routine','task','edit'].includes(path()[0])) {showToast('Finish your timer or leave the routine before updating.');return}
      applyUpdate=true;waiting?.postMessage('apply-update');return
    case 'new-routine': {
      if(!parent) return
      const next:Routine={id:id(),name:'New routine',icon:'🌼',tone:'sage',tasks:[],days:[0,1,2,3,4,5,6],reset:'daily'}
      data.routines.push(next);persist();navigate('edit/'+next.id);return
    }
    case 'finish-card': {
      const selected=r?.tasks.find(item=>item.id===value && item.activity!=='brush')
      const card=root.querySelector<HTMLElement>(`[data-action="finish-card:${CSS.escape(value)}"]`)
      if(r && selected && path()[0]==='routine') complete(r,selected,card??undefined)
      return
    }
    case 'undo-task': {
      if(!r || path()[0]!=='routine') return
      const {key,done}=routineStats(r,data)
      const selected=done.find(item=>item.id===value)
      if(!selected) return
      stopPuzzleCelebration()
      data.done[key]=data.done[key].filter(item=>item!==value)
      persist()
      render()
      const action=selected.activity==='brush'?`route:task/${r.id}/${value}`:'finish-card:'+value
      const pending=root.querySelector<HTMLElement>(`[data-action="${CSS.escape(action)}"]`)
      pending?.focus({preventScroll:true})
      pending?.scrollIntoView({block:'nearest',inline:'nearest'})
      return
    }
    case 'hold-brush': return
    case 'brush-done': setConfig('teeth','acknowledged',true);chime(sound);showToast(t('great'));break
    case 'preset': if(tool?.id==='hourglass') {setConfig('hourglass','seconds',Number(value));delete data.timers.hourglass} break
    case 'roll': roll();return
    case 'allow-motion': {
      const motion=window.DeviceMotionEvent as typeof DeviceMotionEvent & {requestPermission?:()=>Promise<string>}
      void motion.requestPermission?.().then(result=>showToast(result==='granted'?'Motion enabled.':'Motion permission was declined.'),()=>showToast('Motion permission is unavailable.'))
      return
    }
    case 'spin': {
      const wheel=getWheel(data)
      if(!wheel || runtime.spinning) return
      toolSound(sound,'spin',motionOff())
      const index=Math.floor(Math.random()*wheel.choices.length)
      const target=360-(index+.5)*360/wheel.choices.length
      runtime.angle+=360*4+(target-runtime.angle%360+360)%360
      runtime.result=''
      runtime.spinning=true
      const token=++wheelToken
      const disc=root.querySelector<HTMLElement>('.wheel-disc')
      if(disc) disc.style.transform=`rotate(${runtime.angle}deg)`
      setTimeout(()=>{if(token!==wheelToken)return;runtime.result=wheel.choices[index];runtime.spinning=false;render()},motionOff()?0:1650)
      return
    }
    case 'auto':
      runtime.auto=!runtime.auto
      runtime.switchAt=Date.now()+Number(config('traffic').seconds)*1000
      render();return
    case 'light': runtime.auto=false;runtime.light=Number(value);render();return
    case 'count': {
      const c=config('counter')
      const next=value==='reset'?0:Math.min(9999,Math.max(0,Number(c.number)+Number(value)))
      setConfig('counter','number',next)
      if(next && next===Number(c.target)) chime(sound)
      break
    }
    case 'move': {
      const move=Math.floor(Math.random()*moves.length)
      runtime.prompt=[animals[move],moves[move],config('movement').repetitions?`${random([2,3,4,5])} times`:'']
      render();return
    }
    case 'hunt': {
      const kind=config('hunt').kind
      runtime.prompt=[random(kind==='colors'?colors:kind==='shapes'?shapes:[...colors,...shapes])]
      render();return
    }
    case 'feel':
      runtime.feeling=Number(value)
      history.pushState({feeling:runtime.feeling},'','#tool/feelings/'+value)
      render()
      root.querySelector<HTMLElement>('.tool-play h2')?.focus()
      playFeeling(sound,feelings[runtime.feeling])
      return
    case 'feel-replay':
      playFeeling(sound,feelings[runtime.feeling])
      return
    case 'feel-clear': history.back();return
    case 'story': runtime.prompt=makeStory();render();return
    case 'add-wheel': {
      if(!parent) return
      const wheel={id:id(),name:'New wheel',choices:['🌱 First choice','🌼 Second choice']}
      data.wheels.push(wheel);setConfig('wheel','wheel',wheel.id);runtime.result='';break
    }
    case 'delete-wheel': {
      const wheel=getWheel(data)
      if(!parent||!wheel||!confirm('Delete this wheel?')) return
      data.wheels=data.wheels.filter(item=>item.id!==wheel.id);runtime.result='';break
    }
    default: {
      if(!r || !parent || path()[0]!=='edit') return
      const key=sessionKey(r)
      const index=r.tasks.findIndex(item=>item.id===value)
      const selected=r.tasks[index]
      if(name==='add-task') {
        const added=makeTask('New task')
        r.tasks.push(added);openDetails.add('task:'+added.id+':name')
      } else if(name==='reset-session' && confirm('Reset progress for this session?')) {
        delete data.done[key];delete data.active[key]
        for (const timer of Object.keys(data.timers)) if(timer.startsWith(key+'/')) delete data.timers[timer]
      } else if(name==='delete-routine' && confirm('Delete this routine?')) {
        data.routines=data.routines.filter(item=>item.id!==r.id)
        if(data.config.pictures) delete data.config.pictures[r.id]
        for(const record of [data.done,data.active,data.timers]) for(const item of Object.keys(record)) if(item.startsWith(r.id+'/')) delete record[item]
        persist();navigate('settings');return
      } else if(selected) {
        if(name==='restore') data.done[key]=(data.done[key]??[]).filter(item=>item!==value)
        if(name==='remove-image') delete selected.image
        if(name==='duplicate') r.tasks.splice(index+1,0,{...selected,id:id()})
        if(name==='remove' && confirm('Remove this task?')) {
          r.tasks.splice(index,1)
          for(const [session,items] of Object.entries(data.done)) if(session.startsWith(r.id+'/')) data.done[session]=items.filter(item=>item!==value)
          for(const [session,active] of Object.entries(data.active)) if(session.startsWith(r.id+'/') && active===value) delete data.active[session]
          for(const timer of Object.keys(data.timers)) if(timer.startsWith(r.id+'/') && timer.endsWith('/'+value)) delete data.timers[timer]
        }
        const target=index+(name==='up'?-1:name==='down'?1:0)
        if(target!==index && r.tasks[target]) [r.tasks[index],r.tasks[target]]=[r.tasks[target],r.tasks[index]]
      }
    }
  }
  persist();render()
}
async function change(field:HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement) {
  const [group,key,property]=(field.dataset.field??'').split(':')
  const input=field instanceof HTMLInputElement ? field : undefined
  const checked=Boolean(input?.checked)
  const value=field.value.trim()
  const r=routine(), tool=currentTool()
  rememberDetails()
  if(group==='pref' && parent) {
    if(key==='language' && (value==='en'||value==='zh'||value==='fi')) lang=value
    if(key==='sound') {sound=checked;prepareAudio(sound);chime(sound)}
    if(key==='motion') reduced=checked
    if(key==='dark') dark=checked
    if(key==='theme') theme=themes.find(option=>option===value) ?? theme
    if(key==='dark' || key==='theme') applyTheme()
    writePref(key,key==='language'?lang:key==='theme'?theme:String(checked));render();return
  }
  if(group==='picture' && parent && data.routines.some(item=>item.id===key) && pictureOptions.some(([option])=>option===value)) {
    setConfig('pictures',key,value)
  } else if(group==='config' && tool && (parent || key==='wheel')) {
    if(runtime.spinning && tool.id==='wheel') return
    if(tool.id==='teeth' && key==='seconds' && input?.type==='radio') {
      const seconds=Number(value)
      if(![30,60,120,180].includes(seconds) || seconds===Number(config(tool.id).seconds)) return
      setConfig(tool.id,key,seconds)
      delete data.timers[tool.id]
    } else if(input?.type==='number') {
      const parsed=Math.round(input.valueAsNumber)
      if(!Number.isFinite(parsed)) {render();return}
      setConfig(tool.id,key,Math.min(Number(input.max),Math.max(Number(input.min),parsed)))
      if(key==='seconds' && (tool.id==='hourglass'||tool.id==='teeth')) delete data.timers[tool.id]
    } else setConfig(tool.id,key,input?.type==='checkbox'?checked:value)
    if(key==='wheel') runtime.result=''
    if(tool.id==='dice') runtime.dice=[]
  } else if(group==='wheel' && parent && !runtime.spinning) {
    const wheel=getWheel(data)
    if(wheel && key==='name' && value) wheel.name=value
    if(wheel && key==='choices') {
      const choices=value.split('\n').map(line=>line.trim()).filter(Boolean)
      if(choices.length<2 || choices.length>16) {showToast('Enter between 2 and 16 choices.');render();return}
      wheel.choices=choices;runtime.result=''
    }
  } else if(parent && r && path()[0]==='edit') {
    if(group==='r') {
      if(key==='name' && value) {r.name=value;delete r.label}
      if(key==='icon' && value) r.icon=value
      if(key==='tone') r.tone=value as Routine['tone']
      if(key==='reset') r.reset=value as Routine['reset']
    }
    if(group==='day') r.days=checked?[...new Set([...r.days,Number(key)])]:r.days.filter(day=>day!==Number(key))
    const task=group==='task'?r.tasks.find(task=>task.id===key):undefined
    if(task) {
      if(property==='name'&&value) {task.name=value;delete task.label}
      if(property==='icon'&&value) task.icon=value
      if(property==='theme') task.theme=value as Task['theme']
      if(property==='enabled') task.enabled=checked
      if(property==='seconds') task.seconds=Math.min(86400,Math.max(0,Math.round(Number(value)||0)))
      if(property==='activity') task.activity=value==='brush'?'brush':undefined
      if(property==='image' && input?.files?.[0]) {
        const file=input.files[0]
        if(file.size>2_000_000 || !/^image\/(png|jpeg|webp|gif)$/.test(file.type)) {showToast('Choose a PNG, JPEG, WebP or GIF under 2 MB.');return}
        try {
          task.image=await new Promise<string>((resolve,reject)=>{
            const reader=new FileReader()
            reader.onload=()=>resolve(String(reader.result))
            reader.onerror=()=>reject(reader.error)
            reader.readAsDataURL(file)
          })
        } catch {showToast('This image could not be opened.');return}
      }
    }
  } else return
  persist()
  if(input?.type === 'text' || (input && !input.getAttribute('type')) || field instanceof HTMLTextAreaElement) {
    if(!value) field.value = group==='r' && r ? (key==='name' ? labelOf(r,t) : r.icon) : field.value
    if(group==='task' && property==='name' && r) {
      const updated=r.tasks.find(task=>task.id===key)
      const details=field.closest('details')
      const summary=details?.querySelector('summary')
      if(updated && summary) summary.innerHTML=`<span aria-hidden="true">${taskArt(updated)}</span> ${escape(labelOf(updated,t))} ${updated.enabled?'':'(disabled)'}`
    }
    return
  }
  render()
}
root.addEventListener('click',event=>{
  const target=(event.target as Element).closest<HTMLElement>('[data-action]')
  if(target?.dataset.action && !target.matches(holdSelector)) interact(target.dataset.action)
})
root.addEventListener('change',event=>{
  const target=event.target
  if(target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement) void change(target)
})
function stopHold() {
  clearTimeout(holdStart)
  holdingButton?.classList.remove('holding')
  holdingButton=undefined
  holdPointer=undefined
}
const holdSelector='button.hold-action'
function hold(control:HTMLButtonElement) {
  const action=control.dataset.action
  if(holdingButton || control.disabled || !action || completing) return
  const duration=action==='hold-brush'?1100:750
  prepareAudio(sound)
  holdingButton=control
  control.style.setProperty('--hold-duration',duration+'ms')
  control.classList.add('holding')
  holdStart=window.setTimeout(()=>{
    stopHold()
    if(!control.isConnected || control.disabled) return
    if(action==='hold-brush') {
      const view=timerView()
      if(!view || view.kind!=='tooth') return
      if(android?.brushHoldFeedback) android.brushHoldFeedback()
      else navigator.vibrate?.(35)
      const r=routine(), task=currentTask()
      if(r && task?.activity==='brush') complete(r,task)
      else if(view.key==='teeth') {
        data.timers.teeth={...(data.timers.teeth ?? start(view.seconds)),status:'ready',remaining:0}
        interact('brush-done')
      }
    } else if(action==='open-settings') {
      parent=true
      navigate('settings')
      if(!storageOK) showToast('Check local storage in this browser.')
    } else interact(action)
  },duration)
}
root.addEventListener('pointerdown',event=>{
  if(event.button!==0 || !event.isPrimary || holdingButton) return
  const control=(event.target as Element).closest<HTMLButtonElement>(holdSelector)
  if(!control) return
  hold(control)
  if(holdingButton) holdPointer={id:event.pointerId,x:event.clientX,y:event.clientY}
})
function stopPointerHold(event:PointerEvent) {
  if(holdPointer?.id===event.pointerId) stopHold()
}
window.addEventListener('pointerup',stopPointerHold)
window.addEventListener('pointercancel',stopPointerHold)
window.addEventListener('pointermove',event=>{
  if(holdPointer?.id===event.pointerId &&
    Math.hypot(event.clientX-holdPointer.x,event.clientY-holdPointer.y)>12) stopHold()
})
window.addEventListener('blur',stopHold)
root.addEventListener('pointerout',event=>{
  if(holdPointer?.id===event.pointerId && holdingButton && event.target instanceof Node && holdingButton.contains(event.target) &&
    (!(event.relatedTarget instanceof Node) || !holdingButton.contains(event.relatedTarget))) stopHold()
})
root.addEventListener('focusout',event=>{if(event.target===holdingButton) stopHold()})
for(const type of ['contextmenu','dragstart']) {
  root.addEventListener(type,event=>{if(event.target instanceof Element && event.target.closest('button')) event.preventDefault()})
}
root.addEventListener('keydown',event=>{
  const control=(event.target as Element).closest<HTMLButtonElement>(holdSelector)
  if(control && [' ','Enter'].includes(event.key)) {event.preventDefault();if(!event.repeat) hold(control)}
})
window.addEventListener('keyup',event=>{if(!holdPointer && [' ','Enter'].includes(event.key)) stopHold()})
window.addEventListener('popstate',event=>{
  const previous=runtime.feeling
  stopPuzzleCelebration()
  route=location.hash.slice(1)||'home'
  runtime.feeling=currentTool()?.id==='feelings' && feelings[event.state?.feeling] ? event.state.feeling : -1
  runtime.auto=false
  wheelToken++
  runtime.spinning=false
  runtime.prompt=[]
  runtime.result=''
  render()
  if(runtime.feeling>=0) playFeeling(sound,feelings[runtime.feeling])
  else if(previous>=0) root.querySelector<HTMLElement>(`[data-action="feel:${previous}"]`)?.focus()
})
document.addEventListener('visibilitychange',()=>{if(document.hidden) {stopHold();stopMusic()}tick();syncAmbient();void syncWakeLock()})
systemMotion.addEventListener('change',()=>document.documentElement.classList.toggle('reduce',motionOff()))
let lastShake=0
window.addEventListener('devicemotion',event=>{
  if(currentTool()?.id!=='dice'||!config('dice').shake||Date.now()-lastShake<850) return
  const a=event.accelerationIncludingGravity
  if(a && Math.hypot(a.x??0,a.y??0,a.z??0)>23) {lastShake=Date.now();roll()}
})
if(!android && 'serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(applyUpdate) location.reload()})
  void navigator.serviceWorker.register('./sw.js').then(registration=>{
    const notice=()=>{if(registration.waiting && navigator.serviceWorker.controller){waiting=registration.waiting;render()}}
    notice()
    registration.addEventListener('updatefound',()=>registration.installing?.addEventListener('statechange',notice))
  }).catch(()=>showToast('Offline installation is unavailable in this browser.'))
}
root.innerHTML='<main class="content" aria-busy="true"><p>Opening KidKit…</p></main>'
try {data=await load();storageOK=true} catch {loadFailed=true}
render()
tick()
setInterval(tick,200)
