import type {Config} from '../core/model.js'
import {escape} from '../core/ui.js'

export const registry = [
  {id:'teeth', name:'teeth', description:'Brush along with a friendly tooth.', icon:'🦷', category:'Routine', tone:'mint', defaults:{seconds:120,guidance:true,reminder:true}, capabilities:['timer']},
  {id:'hourglass',name:'hourglass',description:'Watch time trickle by.',icon:'⏳',category:'Time',tone:'peach',defaults:{seconds:60,numeric:false,reminder:true},capabilities:['timer']},
  {id:'dice',name:'dice',description:'Give the dice a little roll.',icon:'🎲',category:'Play',tone:'lilac',defaults:{count:1,sides:6,kind:'numbers',shake:false},capabilities:['random','motion']},
  {id:'wheel',name:'wheel',description:'Let a spin help you choose.',icon:'🎡',category:'Play',tone:'pink',defaults:{wheel:'stories'},capabilities:['custom-choices','random']},
  {id:'traffic',name:'traffic',description:'Go, slow down, and stop.',icon:'🚦',category:'Move',tone:'yellow',defaults:{seconds:5,random:false},capabilities:['interval']},
  {id:'counter',name:'counter',description:'Count what you find.',icon:'🧮',category:'Discover',tone:'blue',defaults:{number:0,target:0},capabilities:['counter']},
  {id:'movement',name:'movement',description:'Move like a favorite animal.',icon:'🐸',category:'Move',tone:'sage',defaults:{repetitions:true},capabilities:['random']},
  {id:'hunt',name:'hunt',description:'Find a color or shape nearby.',icon:'🔍',category:'Discover',tone:'peach',defaults:{kind:'both'},capabilities:['random']},
  {id:'feelings',name:'feelings',description:'Find a face that feels like you.',icon:'😊',category:'Connect',tone:'lilac',defaults:{},capabilities:[]},
  {id:'story',name:'story',description:'Make up a story together.',icon:'📚',category:'Connect',tone:'mint',defaults:{},capabilities:['random']},
] as const
export type ToolId = typeof registry[number]['id']
export const toolInfo = (id:string) => registry.find(tool => tool.id === id)
export function configOf(id:string, config:Config = {}):Config {return {...toolInfo(id)?.defaults,...config}}
export function toolArt(id:string, symbol:string) {
  const designs:Record<string,string> = {
    teeth:'<path d="M25 25c-12 9-5 25-1 35 5 16 6 25 12 25 7 0 6-24 14-24s8 24 14 24 8-11 13-27c9-22 1-39-15-37-7 0-9 4-13 4-7 0-12-7-24 0Z" fill="#fffdf3" stroke="#648c84" stroke-width="2.5"/><path d="M37 46h.1m25 0h.1" stroke="#38584a" stroke-width="5"/><path d="M44 52q6 8 12 0" fill="none" stroke="#38584a" stroke-width="2.5"/><path d="M15 22v13m-6-6h12m60 43v14m-7-7h14" stroke="#5aa88c" stroke-width="2.5"/>',
    hourglass:'<g transform="rotate(-13 50 50)"><path d="M30 19h40c0 20-5 23-19 31 14 8 19 13 19 31H30c0-18 6-23 19-31-13-8-19-11-19-31Z" fill="#fff8e9" stroke="#a6775b" stroke-width="2"/><path d="M34 34h32c-5 9-11 11-16 14-5-3-12-6-16-14Zm1 44q15-24 30 0Z" fill="#eab663"/><path d="M28 18h44m-44 64h44" stroke="#a6775b" stroke-width="7" stroke-linecap="round"/></g><path d="M80 27v12m-6-6h12" stroke="#ad805e" stroke-width="2"/>',
    dice:'<g transform="rotate(-15 43 50)"><rect x="17" y="24" width="52" height="52" rx="13" fill="#fffaf4" stroke="#8f84ae" stroke-width="2.5"/><path d="M30 37h.1m13 13h.1m13 13h.1" stroke="#75629c" stroke-width="6" stroke-linecap="round"/></g><g transform="rotate(15 70 66)"><rect x="53" y="50" width="32" height="32" rx="8" fill="#b5a7d6" stroke="#8f84ae" stroke-width="2"/><path d="M62 59h.1m14 14h.1" stroke="#fffaf4" stroke-width="4" stroke-linecap="round"/></g>',
    wheel:'<path d="M50 49 23 84h54Z" fill="#ad778f"/><circle cx="50" cy="47" r="31" fill="#f3b4ca"/><path d="M50 47V16a31 31 0 0 1 27 47Z" fill="#f5d384"/><path d="m50 47 27 16a31 31 0 0 1-54 0Z" fill="#a9ccb2"/><path d="M50 47 23 63a31 31 0 0 1 27-47Z" fill="#c8b8dc"/><circle cx="50" cy="47" r="31" fill="none" stroke="#93647b" stroke-width="2"/><circle cx="50" cy="47" r="5" fill="#fff8ec"/><path d="M44 10h12l-6 13Z" fill="#93647b"/>',
    traffic:'<rect x="32" y="12" width="36" height="69" rx="12" fill="#566758"/><path d="M50 81v9m-12 0h24" stroke="#566758" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="27" r="7" fill="#f49d8a"/><circle cx="50" cy="46" r="7" fill="#f6cf73"/><circle cx="50" cy="65" r="7" fill="#a8d29f"/>',
    counter:'<rect x="17" y="20" width="66" height="60" rx="10" fill="#a4b9d1" stroke="#5f7894" stroke-width="2"/><path d="M25 34h50m-50 16h50m-50 16h50" stroke="#59738d" stroke-width="3"/><g stroke-width="9" stroke-linecap="round"><path d="M32 34h15" stroke="#f4be90"/><path d="M51 50h16" stroke="#efda91"/><path d="M33 66h23" stroke="#cae1bb"/></g>',
    movement:'<ellipse cx="50" cy="61" rx="34" ry="22" fill="#9dc888" stroke="#638c69" stroke-width="2"/><circle cx="33" cy="45" r="13" fill="#a8d191"/><circle cx="67" cy="45" r="13" fill="#a8d191"/><path d="M33 47h.1m34 0h.1" stroke="#365848" stroke-width="6" stroke-linecap="round"/><path d="M42 60q8 8 16 0" stroke="#365848" fill="none" stroke-width="2.5"/><circle cx="28" cy="60" r="4" fill="#f4b7aa"/><circle cx="72" cy="60" r="4" fill="#f4b7aa"/>',
  }
  return designs[id] ? `<svg class="tool-art" viewBox="0 0 100 100" aria-hidden="true">${designs[id]}</svg>` : `<span class="tool-emoji" aria-hidden="true">${escape(symbol)}</span>`
}
