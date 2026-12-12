import {formatTime, progress, remaining} from '../core/timer.js'
import type {Timer} from '../core/model.js'
import {button, choices, escape} from '../core/ui.js'

export type TimerView = {key:string; seconds:number; kind:'tooth'|'glass'|'task'; numeric:boolean; guidance:boolean; reminder:boolean}
const toothShape = 'M66 49c-28 15-24 44-12 68 10 24 11 59 29 59 14 0 10-48 27-48 16 0 14 48 28 48 16 0 20-34 29-59 13-27 17-57-10-70-20-10-30 4-47 4-18 0-28-12-44-2Z'
const spots = [[68,74],[149,71],[70,121],[153,131],[110,65],[118,126],[83,151],[137,151]]
const phases = ['topLeft','topMiddle','topRight','lowerLeft','lowerMiddle','lowerRight']

export function toothProgress(ratio:number) {
  const cheer = Math.max(0, (ratio-.75)/.25)
  const smile = Math.min(1,ratio/.8)
  return {
    cheer,
    worried:Math.max(0,1-ratio/.55),
    mouth:`M${101-5*smile} 112Q110 ${98+30*smile} ${119+5*smile} 112`,
    finished:ratio >= 1,
    phase:Math.min(phases.length-1,Math.floor(ratio*phases.length)),
    spots:spots.map((_,i)=>Math.min(1,Math.max(0,(i+1)-ratio*spots.length))),
    happy:ratio >= .85,
  }
}

export function sandLevels(ratio:number) {
  const height = 68*(1-ratio)
  const pile = 72*Math.sqrt(ratio)
  return {height,top:101-height,pile:`M28 184 Q80 ${184-pile} 132 184 Z`,surface:184-pile/2}
}

export function toothArt(finished = false) {
  return `<svg class="tooth-visual" viewBox="0 0 220 205" data-happy="${finished}" data-finished="${finished}" aria-hidden="true">
    <circle cx="110" cy="100" r="95" fill="#efdfc3"/>
    <path d="${toothShape}" fill="#f3e4ce" stroke="#9a805e" stroke-width="4"/>
    <path class="tooth-clean" d="${toothShape}" fill="#fffdf5" stroke="#9a805e" stroke-width="4"/>
    <g class="tooth-spots">${spots.map(([x,y],i)=>`<circle class="tooth-spot" cx="${x}" cy="${y}" r="${i%2 ? 7 : 9}" fill="${i%2?'#dca79e':'#d7ad6d'}"/>`).join('')}</g>
    <g class="tooth-eyes"><path d="M88 91h.1m43 0h.1" stroke="#365648" stroke-width="8" stroke-linecap="round"/></g>
    <path class="tooth-brows" d="M80 84q6-1 13-7m34 0q7 6 13 7" fill="none" stroke="#365648" stroke-width="2.8" stroke-linecap="round"/>
    <path class="tooth-mouth" d="${toothProgress(0).mouth}" fill="none" stroke="#365648" stroke-width="3" stroke-linecap="round"/>
    <g class="tooth-grin">
      <path d="M80 91q8-11 16 0m27 0q8-11 16 0" fill="none" stroke="#365648" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="76" cy="106" rx="8" ry="5" fill="#f6bfaa"/><ellipse cx="144" cy="106" rx="8" ry="5" fill="#f6bfaa"/>
      <path d="M95 105q15 5 30 0-4 18-15 18t-15-18Z" fill="#365648"/>
      <path d="M103 118q7-6 14 0-7 6-14 0Z" fill="#f6bfaa"/>
    </g>
    <path class="tooth-shine" d="M28 56l4 9 9 4-9 4-4 9-4-9-9-4 9-4Zm160 57 4 11 11 4-11 4-4 11-4-11-11-4 11-4Zm-8-79 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="#f8d47d" stroke="#b48141" stroke-width="1.5" stroke-linejoin="round"/>
  </svg>`
}

const toothbrush=`<svg class="moving-brush" viewBox="0 0 220 205" aria-hidden="true">
  <g class="brush-bubbles" fill="#fff3dc" stroke="#bd946e" stroke-width="1.5">
    <circle cx="76" cy="106" r="7"/><circle cx="98" cy="122" r="5"/>
    <circle cx="126" cy="95" r="8"/><circle cx="144" cy="109" r="5"/>
  </g><g class="brush-stroke">
    <g transform="translate(81 108) rotate(-17)">
      <path d="M4 3v10m7-10v10m7-10v10m7-10v10m7-10v10" stroke="#be9876" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M2 0h38l17-4h39" fill="none" stroke="#46766b" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M60-4h36" stroke="#a9d8bd" stroke-width="4" stroke-linecap="round"/>
    </g>
  </g>
</svg>`

export function brushingDuration(field:string,seconds:number,allowDefault=false) {
  const options:[number,string][]=[[30,'30 s'],[60,'1 min'],[120,'2 min'],[180,'3 min']]
  if(allowDefault) options.unshift([0,'Tool default'])
  if(!options.some(([value])=>value===seconds)) options.push([seconds,formatTime(seconds*1000)])
  return choices('Brushing duration',field,seconds,options)
}

export function timerMarkup(view:TimerView,timer:Timer|undefined,t:(key:string)=>string) {
  const danceDelay=timer?.status==='ready' ? Math.min(0,timer.deadline-Date.now()) : 0
  const visual = view.kind === 'tooth' ? `<div class="brushing-art" style="--dance-delay:${danceDelay}ms" data-running="${timer?.status==='running'}">${toothArt(timer?.status==='ready')}${toothbrush}</div>`
    : view.kind === 'glass' ? `<svg viewBox="0 0 160 210" class="glass-visual" aria-hidden="true">
    <defs><clipPath id="glass-clip"><path d="M35 26h90c0 47-23 61-42 77 19 16 42 39 42 81H35c0-42 24-65 42-81-18-16-42-30-42-77Z"/></clipPath></defs>
    <path d="M35 26h90c0 47-23 61-42 77 19 16 42 39 42 81H35c0-42 24-65 42-81-18-16-42-30-42-77Z" fill="#fff8e9" stroke="#ac7d60" stroke-width="3"/>
    <g clip-path="url(#glass-clip)" fill="#e7ac55"><rect id="sand-top" x="30" y="35" width="100" height="68"/><path id="sand-stream" d="M80 101V184" opacity="0"/><path id="sand-bottom" d="M28 184H132Z"/></g>
    <path d="M31 25h98m-98 160h98" stroke="#a6775b" stroke-width="12" stroke-linecap="round"/></svg>`
    : '<div class="simple-clock" aria-hidden="true">⏱️</div>'
  return `<div class="timer-display" data-countdown="${view.numeric}">${visual}${view.kind==='tooth' && view.guidance ? `<div class="brush-phases" aria-hidden="true">${phases.map(()=>'<span></span>').join('')}</div>` : ''}<div class="time-stepper">${view.kind==='tooth' && !timer?button('−10 s','brush-step:-10','secondary',view.seconds<=10):''}<output id="time-left" class="timer-time"></output>${view.kind==='tooth' && !timer?button('+10 s','brush-step:10','secondary',view.seconds>=86400):''}</div><p id="timer-hint" aria-live="polite"></p><div class="progress timer-progress" role="progressbar" aria-label="Timer progress" aria-valuemin="0" aria-valuemax="100"><span></span></div></div>
  <div class="controls timer-controls">${timer?.status==='running'?button(t('pause'),'timer-pause'):
    timer?.status==='paused'?button(t('resume'),'timer-resume'):
      button(t('start'),'timer-start',view.kind==='tooth'?'primary hold-action':'primary',timer?.status==='ready')}
  ${button(t('reset'),'timer-reset','secondary hold-action',!timer)}
  ${button(t('cancel'),'timer-cancel','secondary hold-action',!timer)}</div>`
}
export function updateTimer(view:TimerView,timer:Timer|undefined,t:(key:string)=>string) {
  const ratio = timer ? progress(timer) : 0
  const setText = (selector:string,value:string) => {
    const node = document.querySelector(selector)
    if (node && node.textContent !== value) node.textContent = value
  }
  setText('#time-left',view.numeric ? formatTime(timer ? remaining(timer) : view.seconds*1000) : '')
  const brush = toothProgress(ratio)
  setText('#timer-hint',timer?.status==='ready' ? t(view.kind==='tooth'?'brushFinished':'ready') : view.guidance && timer ? t(phases[brush.phase]) : '')
  const bar = document.querySelector<HTMLElement>('.timer-progress')
  if (bar) {
    bar.setAttribute('aria-valuenow',String(Math.round(ratio*100)))
    bar.style.setProperty('--progress',`${ratio*100}%`)
  }
  if(view.kind==='tooth') {
    const tooth=document.querySelector<SVGElement>('.tooth-visual')
    document.querySelector('.brushing-art')?.setAttribute('data-phase',String(brush.phase))
    tooth?.style.setProperty('--clean',String(ratio))
    tooth?.style.setProperty('--cheer',String(brush.cheer))
    tooth?.style.setProperty('--worried',String(brush.worried))
    tooth?.setAttribute('data-happy',String(brush.happy))
    tooth?.setAttribute('data-finished',String(brush.finished))
    tooth?.querySelector('.tooth-mouth')?.setAttribute('d',brush.mouth)
    tooth?.querySelectorAll<SVGElement>('.tooth-spot').forEach((spot,i) => {
      spot.style.opacity=String(brush.spots[i])
      spot.style.transform=`scale(${.55+.45*brush.spots[i]})`
    })
    document.querySelectorAll('.brush-phases span').forEach((dot,i)=>{
      dot.classList.toggle('filled',brush.finished || i<brush.phase)
      dot.classList.toggle('current',!!timer && !brush.finished && i===brush.phase)
    })
  }
  if(view.kind==='glass') {
    const sand=sandLevels(ratio)
    document.querySelector('#sand-top')?.setAttribute('y',String(sand.top))
    document.querySelector('#sand-top')?.setAttribute('height',String(sand.height))
    document.querySelector('#sand-bottom')?.setAttribute('d',sand.pile)
    document.querySelector('#sand-stream')?.setAttribute('d',`M80 101V${sand.surface}`)
    document.querySelector('#sand-stream')?.setAttribute('opacity',timer?.status==='running' && ratio<1?'1':'0')
  }
}
export const numberField = (label:string,key:string,value:number,min:number,max:number) => `<label>${escape(label)}<input type="number" min="${min}" max="${max}" value="${value}" data-field="${key}"></label>`
export const checkField = (label:string,key:string,on:boolean) => `<label class="check"><input type="checkbox" data-field="${key}" ${on?'checked':''}> ${escape(label)}</label>`
