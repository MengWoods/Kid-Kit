export const tones = ['sage', 'lilac', 'peach', 'blue', 'yellow', 'pink', 'mint'] as const
export const themes = ['bubble', 'flower', 'star'] as const
export type Task = {id:string; name:string; icon:string; seconds:number; enabled:boolean; theme:typeof themes[number]; image?:string; activity?:'brush'; label?:string}
export type Routine = {id:string; name:string; icon:string; tone:typeof tones[number]; tasks:Task[]; days:number[]; reset:'daily'|'manual'; label?:string}
export type Timer = {status:'running'|'paused'|'ready'; deadline:number; remaining:number; duration:number}
export type Wheel = {id:string; name:string; choices:string[]}
export type Config = Record<string, string|number|boolean>
export type Data = {routines:Routine[]; done:Record<string,string[]>; active:Record<string,string>; timers:Record<string,Timer>; wheels:Wheel[]; config:Record<string,Config>; favorites:string[]; recent:string[]}
export const id = () => crypto.randomUUID()
export const localDate = (date = new Date()) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(value => String(value).padStart(2,'0')).join('-')
export const sessionKey = (routine:Routine, date = new Date()) => routine.id + '/' + (routine.reset === 'daily' ? localDate(date) : 'manual')
export const available = (routine:Routine, date = new Date()) => routine.days.includes(date.getDay())
export const random = <T>(values:readonly T[]) => values[Math.floor(Math.random()*values.length)]
export const makeTask = (name:string, icon = '⭐', label?:string):Task => ({id:id(),name,icon,label,seconds:0,enabled:true,theme:'bubble'})
export function initialData():Data {
  const morning = [
    makeTask('Get out of bed','🛏️','wake'), {...makeTask('Brush teeth','🦷','brush'), activity:'brush' as const, seconds:120},
    makeTask('Get dressed','👕','dress'),makeTask('Eat breakfast','🥣','breakfast'),makeTask('Get ready to leave','🎒','leave'),
  ]
  const bedtime = [
    makeTask('Tidy up toys','🧸','tidy'),makeTask('Wash or take a bath','🛁','wash'),makeTask('Put on pajamas','👚','pajamas'),
    {...makeTask('Brush teeth','🦷','brush'),activity:'brush' as const,seconds:120},makeTask('Read a story','📖','read'),makeTask('Go to bed','🛌','sleep'),
  ]
  return {
    routines:[
      {id:'morning',name:'Morning routine',label:'morning',icon:'☀️',tone:'sage',tasks:morning,days:[0,1,2,3,4,5,6],reset:'daily'},
      {id:'bedtime',name:'Bedtime routine',label:'bedtime',icon:'🌙',tone:'lilac',tasks:bedtime,days:[0,1,2,3,4,5,6],reset:'daily'},
    ],
    done:{},active:{},timers:{},config:{},favorites:[],recent:[],
    wheels:[
      {id:'stories',name:'Bedtime stories',choices:['🐉 A dragon story','🐻 A bear story','🌙 A moon story']},
      {id:'family',name:'Family activities',choices:['🚶 Go for a walk','🎨 Make a picture','🧩 Do a puzzle']},
      {id:'first',name:'Who goes first?',choices:['🧒 Child','🧑 Grown-up']},
    ],
  }
}
