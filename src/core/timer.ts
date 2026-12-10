import type {Timer} from './model.js'
export function remaining(timer:Timer, now = Date.now()) {
  return Math.max(0, Math.min(timer.duration, timer.status === 'running' ? timer.deadline - now : timer.remaining))
}
export function elapsed(timer:Timer, now = Date.now()) { return timer.duration - remaining(timer,now) }
export function progress(timer:Timer, now = Date.now()) { return elapsed(timer,now) / timer.duration }
export function start(seconds:number, now = Date.now()):Timer {
  const duration = Math.max(1,Math.min(86400,seconds)) * 1000
  return {status:'running',deadline:now + duration,remaining:duration,duration}
}
export function pause(timer:Timer, now = Date.now()):Timer {
  const left = remaining(timer,now)
  return {...timer, status:left ? 'paused' : 'ready',remaining:left}
}
export function resume(timer:Timer, now = Date.now()):Timer {
  return timer.status === 'paused' ? {...timer,status:'running',deadline:now + timer.remaining} : timer
}
export function formatTime(ms:number) {
  const seconds = Math.ceil(ms / 1000)
  return Math.floor(seconds/60) + ':' + String(seconds%60).padStart(2,'0')
}
