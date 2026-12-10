import test from 'node:test'
import assert from 'node:assert/strict'
import {start, pause, resume, remaining, elapsed, progress, formatTime} from '../dist/core/timer.js'
import {available, initialData, localDate, sessionKey} from '../dist/core/model.js'
import {validData, parseBackup} from '../dist/core/storage.js'
import {translate} from '../dist/core/i18n.js'

test('timers recover after reload, preserve time when paused and stop at zero', () => {
  const running = start(120, 1000)
  assert.equal(remaining(JSON.parse(JSON.stringify(running)), 31000), 90000)
  const paused = pause(running, 31000)
  assert.equal(remaining(paused, 1_000_000), 90000)
  const resumed = resume(paused, 1_000_000)
  assert.equal(elapsed(resumed, 1_015_000), 45000)
  assert.equal(progress(resumed, 1_030_000), .5)
  assert.equal(remaining(resumed, 2_000_000), 0)
  assert.equal(pause(resumed, 2_000_000).status, 'ready')
  assert.equal(formatTime(90_200), '1:31')
})
test('local days partition progress independently of routine definitions', () => {
  const routine = initialData().routines[0]
  const before = new Date(2026, 9, 24, 23, 59)
  const after = new Date(2026, 9, 25, 0, 1)
  assert.equal(localDate(before), '2026-10-24')
  assert.notEqual(sessionKey(routine, before), sessionKey(routine, after))
  assert.equal(sessionKey({...routine, reset:'manual'}, before), sessionKey({...routine, reset:'manual'}, after))
  assert.equal(available({...routine,days:[after.getDay()]}, before), false)
  assert.equal(available({...routine,days:[after.getDay()]}, after), true)
})
test('backup validation accepts an intact family and rejects malformed copies', () => {
  const data = initialData()
  data.timers.teeth = start(120)
  const serialized = JSON.stringify({version:1,data})
  assert.deepEqual(parseBackup(serialized), JSON.parse(JSON.stringify(data)))
  assert.throws(() => parseBackup(JSON.stringify({version:2,data})))
  assert.throws(() => parseBackup(serialized.replace('bubble','invalid')))
  assert.equal(validData({...data,routines:[data.routines[0],data.routines[0]]}),false)
  assert.equal(validData({...data,config:JSON.parse('{"__proto__":{}}')}),false)
})
test('built-in labels localize without touching data', () => {
  const data = initialData()
  const original = data.routines[0].name
  assert.equal(translate('fi',data.routines[0].label),'Aamurutiini')
  assert.equal(translate('zh','brush'),'刷牙')
  assert.equal(data.routines[0].name,original)
})

test('the production worker precaches all assets and waits for an update action', async () => {
  const {readFile, access} = await import('node:fs/promises')
  const {runInNewContext} = await import('node:vm')
  const dependencies = new Map()
  let cached = []
  let skipped = false
  let response
  const context = {
    URL,
    self:{
      location:new URL('https://toolbox.local'),
      addEventListener:(name,handler)=>dependencies.set(name,handler),
      skipWaiting:()=>{skipped=true},
    },
    caches:{open:async()=>({
      addAll:async assets=>{cached=Array.from(assets)},
      match:async key=>key==='./index.html'?'offline shell':undefined,
    })},
    fetch:()=>{throw Error('Network is unavailable')},
  }
  runInNewContext(await readFile('dist/sw.js','utf8'),context)
  let installation
  dependencies.get('install')({waitUntil:value=>{installation=value}})
  await installation
  assert.ok(cached.includes('./app.js'))
  assert.ok(cached.includes('./icon-192.png'))
  for (const asset of cached) await access('dist/'+asset)
  assert.equal(skipped,false)
  dependencies.get('fetch')({
    request:{url:'https://toolbox.local/',mode:'navigate',method:'GET'},
    respondWith:value=>{response=value},
  })
  assert.equal(await response,'offline shell')
  dependencies.get('message')({data:'apply-update'})
  assert.equal(skipped,true)
})

test('a brushing timer removes spots progressively and ends on the happy face', async () => {
  const {toothProgress, toothArt} = await import('../dist/features/timers.js')
  const start = toothProgress(0)
  const half = toothProgress(.5)
  const finish = toothProgress(1)
  assert.ok(start.spots.every(spot=>spot===1))
  assert.ok(half.spots.some(spot=>spot===0))
  assert.ok(half.spots.some(spot=>spot===1))
  assert.equal(half.phase,2)
  assert.equal(half.happy,false)
  assert.equal(start.worried,1)
  assert.equal(start.cheer,0)
  assert.equal(start.mouth,'M101 112Q110 98 119 112')
  const almostDone = toothProgress(.9)
  assert.equal(almostDone.happy,true)
  assert.equal(almostDone.finished,false)
  assert.equal(almostDone.worried,0)
  assert.ok(almostDone.cheer > 0 && almostDone.cheer < 1)
  assert.equal(almostDone.mouth,'M96 112Q110 128 124 112')
  assert.ok(finish.spots.every(spot=>spot===0))
  assert.equal(finish.happy,true)
  assert.match(toothArt(true),/data-happy="true"/)
})

test('hourglass loses upper sand and builds a lower pile throughout the timer', async () => {
  const {sandLevels} = await import('../dist/features/timers.js')
  const empty = sandLevels(0)
  const halfway = sandLevels(.5)
  const full = sandLevels(1)
  assert.equal(empty.height,68)
  assert.equal(full.height,0)
  assert.equal(halfway.height,34)
  assert.ok(empty.surface > halfway.surface && halfway.surface > full.surface)
  assert.notEqual(empty.pile,halfway.pile)
  assert.notEqual(halfway.pile,full.pile)
})

test('completed routine cards remain child-accessible after reloading the saved record', async () => {
  const {childRoutine, routineStats} = await import('../dist/features/routines.js')
  const data = initialData()
  const morning = data.routines[0]
  morning.days = [0,1,2,3,4,5,6]
  const brush = morning.tasks.find(task=>task.activity==='brush')
  const empty = childRoutine(morning,data,key=>translate('en',key),false)
  assert.match(empty,/puzzle-outline/)
  assert.equal((empty.match(/class="puzzle-piece /g) ?? []).length,morning.tasks.length)
  assert.doesNotMatch(empty,/puzzle-art|colored/)
  data.done[sessionKey(morning)] = [brush.id]
  const reloaded = parseBackup(JSON.stringify({version:1,data}))
  const stats = routineStats(morning,reloaded)
  assert.equal(stats.pending.length,4)
  assert.equal(stats.done[0].id,brush.id)
  const html = childRoutine(morning,reloaded,key=>translate('en',key),false)
  assert.match(html,/Brush teeth · Completed/)
  assert.match(html,/data-action="finish-card:/)
  assert.equal((html.match(/puzzle-piece colored/g) ?? []).length,1)
  assert.ok(html.indexOf('finished-shelf') < html.indexOf('routine-puzzle'))
  assert.match(html,/<use href="#puzzle-art" clip-path="url\(#puzzle-earned\)"\/>/)
  assert.doesNotMatch(html,/puzzle-stars/)
  reloaded.done[sessionKey(morning)]=morning.tasks.map(task=>task.id)
  const finished=childRoutine(morning,reloaded,key=>translate('en',key),false,brush.id)
  assert.match(finished,/puzzle-celebrate/)
  assert.match(finished,/puzzle-stars/)
  assert.equal((finished.match(/puzzle-piece colored/g) ?? []).length,morning.tasks.length)
  assert.doesNotMatch(finished,/data-action="finish-card:/)
  const pendingCards = html.slice(0,html.indexOf('finished-shelf'))
  assert.doesNotMatch(pendingCards,/completion-sticker/)
  const completedCard = html.slice(html.indexOf('Brush teeth · Completed'))
  assert.match(completedCard,/completion-sticker/)
  assert.match(html,/data-happy="true"/)
})

test('routine artwork stays stable for the local day and changes at midnight', async ({mock}) => {
  const {childRoutine} = await import('../dist/features/routines.js')
  const data = initialData()
  const routine = data.routines[0]
  mock.timers.enable({apis:['Date'],now:new Date(2026, 11, 10, 23, 59)})
  const render = (item=routine) => childRoutine(item,data,key=>translate('en',key),false)
  const scene = (item=routine) => render(item).match(/data-scene="([^"]+)"/)?.[1]
  const today = scene()
  assert.ok(today)
  assert.equal(scene(),today)
  mock.timers.tick(2*60*1000)
  assert.notEqual(scene(),today)
  const bedtime = data.routines[1]
  assert.match(scene(bedtime),/^(night|bedroom|lamplight|fireplace|cabin|moonlit-sea|sleeping-fox)$/)
  data.config.pictures = {[routine.id]:'rainbow',[bedtime.id]:'fireplace'}
  assert.equal(scene(),'rainbow')
  assert.equal(scene(bedtime),'fireplace')
  mock.timers.tick(86_400_000)
  assert.equal(scene(),'rainbow')
  assert.equal(scene(bedtime),'fireplace')
})
