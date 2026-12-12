import {available, sessionKey, themes, tones, type Data, type Routine, type Task} from '../core/model.js'
import {button, choices, completionSticker, escape, holdOutline, icon, progressBar} from '../core/ui.js'
import {routinePuzzle} from './puzzle.js'
import {brushingDuration, toothArt} from './timers.js'

type T = (key:string)=>string
export function routineStats(routine:Routine, data:Data) {
  const key = sessionKey(routine)
  const enabled = routine.tasks.filter(task=>task.enabled)
  const done = enabled.filter(task=>(data.done[key] ?? []).includes(task.id))
  return {key,enabled,done,pending:enabled.filter(task=>!done.includes(task)),ratio:enabled.length ? done.length/enabled.length : 0}
}
export const labelOf = (item:Routine|Task,t:T) => item.label && t(item.label) !== item.label ? t(item.label) : item.name
export const taskArt = (task:Task) => task.image ? `<img class="task-photo" src="${escape(task.image)}" alt="">` : escape(task.icon)

export function routineCard(r:Routine,data:Data,t:T) {
  const stats = routineStats(r,data)
  return `<button class="routine-card ${r.tone} hold-action" aria-describedby="hold-instructions" data-action="route:routine/${r.id}"><span class="routine-art" aria-hidden="true">${escape(r.icon)}</span><span class="routine-info"><strong>${escape(labelOf(r,t))}</strong><span>${available(r) ? `${stats.done.length} / ${stats.enabled.length} ${t('completed')}` : 'Scheduled for another day'}</span>${progressBar(stats.ratio)}</span><span class="card-next">${icon('next',18)}</span>${holdOutline}</button>`
}
export function childRoutine(r:Routine,data:Data,t:T,parent:boolean,newlyDone='') {
  const stats = routineStats(r,data)
  const active = data.active[stats.key]
  const activeStatus = active ? data.timers[stats.key+'/'+active]?.status : undefined
  const allDone = stats.ratio === 1
  const taskRoute=(task:Task)=>`route:task/${r.id}/${task.id}`
  const pending=stats.pending.map((task,index)=>{
    const status=activeStatus==='paused'?'pausedStatus':activeStatus==='ready'?'readyStatus':'activeStatus'
    return `<button class="task-card ${tones[index%tones.length]} ${task.id===active?'active-task':''} hold-action" data-action="${escape(task.activity==='brush'?taskRoute(task):'finish-card:'+task.id)}" aria-describedby="hold-instructions"><span aria-hidden="true">${taskArt(task)}</span><span class="task-label"><strong>${escape(labelOf(task,t))}</strong>${task.id===active?`<small>${escape(t(status))}</small>`:''}</span>${holdOutline}</button>`
  }).join('')
  const finished=stats.done.map(task=>`<button class="task-card finished-card hold-action ${task.id===newlyDone?'just-finished':''}" data-action="${escape('undo-task:'+task.id)}" aria-describedby="undo-instructions" aria-label="${escape(labelOf(task,t)+' · '+t('finishedTask'))}"><span class="finished-art" aria-hidden="true">${task.activity==='brush'?toothArt(true):taskArt(task)}</span><strong>${escape(labelOf(task,t))}</strong>${completionSticker()}${holdOutline}</button>`).join('')
  return `<div class="routine-page"><div class="pagehead routine-heading"><div><h1>${escape(labelOf(r,t))}</h1><p>${stats.done.length} / ${stats.enabled.length} ${t('completed')}</p></div>${parent ? button(t('edit'),`route:edit/${r.id}`,'secondary routine-edit') : ''}</div>
  <section class="routine-shelf" aria-labelledby="pending-title"><h2 id="pending-title">${escape(t('pendingTasks'))}</h2>
  <div class="task-grid routine-grid" tabindex="0" role="region" aria-labelledby="pending-title">
  ${!available(r) ? '<p class="routine-empty">This routine is scheduled for another day.</p>' : allDone ? `<p class="routine-empty routine-congrats">${escape(t('finishedRoutine').replace('{name}',labelOf(r,t)))}</p>` : pending || '<p class="routine-empty">There are no enabled tasks.</p>'}
  </div></section>
  <section class="routine-shelf finished-shelf" aria-labelledby="finished-title"><h2 id="finished-title">${escape(t('finishedTasks'))}</h2>
  <div class="task-grid routine-grid" tabindex="0" role="region" aria-labelledby="finished-title">${finished || `<p class="routine-empty">${escape(t('noFinishedTasks'))}</p>`}</div></section>
  ${routinePuzzle(r,stats.enabled.length,stats.done.length,allDone && !!newlyDone,data.config.pictures?.[r.id])}</div>`
}

export function editor(r:Routine,data:Data,t:T) {
  const stats = routineStats(r,data)
  return `<div class="pagehead"><h1>${escape(t('edit'))}</h1><p>Changes save as you go.</p></div>
  <div class="panel fields">
  <label>Routine name<input maxlength="80" data-field="r:name" value="${escape(labelOf(r,t))}"></label>
  <label>Routine emoji<input maxlength="12" data-field="r:icon" value="${escape(r.icon)}"></label>
  ${choices('Color','r:tone',r.tone,tones.map(tone=>[tone,tone]))}
  ${choices('Progress reset','r:reset',r.reset,[['daily','Each local day'],['manual','When reset manually']])}
  <fieldset class="days"><legend>Available days</legend>${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((day,i)=>`<label><input type="checkbox" data-field="day:${i}" ${r.days.includes(i)?'checked':''}>${day}</label>`).join('')}</fieldset>
  </div>
  <div class="section-title"><h2>Tasks</h2>${button('Add task','add-task','secondary')}</div>
  ${r.tasks.map((task,i)=>`<details class="panel edit-task"><summary><span aria-hidden="true">${taskArt(task)}</span> ${escape(labelOf(task,t))} ${task.enabled?'':'(disabled)'}</summary>
  <div class="fields">
  <label>Name<input maxlength="80" data-field="task:${task.id}:name" value="${escape(labelOf(task,t))}"></label>
  <label>Emoji<input maxlength="12" data-field="task:${task.id}:icon" value="${escape(task.icon)}"></label>
  ${task.activity==='brush'?brushingDuration('task:'+task.id+':seconds',task.seconds,true):''}
  ${choices('Activity','task:'+task.id+':activity',task.activity ?? '',[['','Everyday task'],['brush','Toothbrushing']])}
  ${choices('Celebration','task:'+task.id+':theme',task.theme,themes.map(theme=>[theme,theme]))}
  <label class="check"><input type="checkbox" data-field="task:${task.id}:enabled" ${task.enabled?'checked':''}> Enabled</label>
  <label>Custom image (up to 2 MB)<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-field="task:${task.id}:image"></label>
  </div>
  <div class="controls">
  ${task.image?button('Remove image','remove-image:'+task.id,'secondary'):''}
  ${i>0?button('Move up','up:'+task.id,'secondary'):''}
  ${i<r.tasks.length-1?button('Move down','down:'+task.id,'secondary'):''}
  ${button('Duplicate','duplicate:'+task.id,'secondary')}${button('Remove','remove:'+task.id,'secondary danger')}
  </div></details>`).join('')}
  <div class="panel"><h2>Completed tasks</h2>${stats.done.map(task=>`<div class="record"><span>${escape(labelOf(task,t))}</span>${button('Restore','restore:'+task.id,'secondary')}</div>`).join('') || '<p>No completed tasks in this session.</p>'}
  ${stats.done.length?button('Reset this session','reset-session','secondary'):''}</div>${button('Delete routine','delete-routine','secondary danger')}`
}
