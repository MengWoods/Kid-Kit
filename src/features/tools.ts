import {childFace} from './faces.js'
import {random, type Data} from '../core/model.js'
import {button, holdOutline, choices as choiceField, escape} from '../core/ui.js'
import {configOf, type ToolId} from './registry.js'
import {checkField, numberField} from './timers.js'

export type ToolRuntime = {dice:string[]; rolling:boolean; angle:number; spinning:boolean; result:string; light:number; auto:boolean; switchAt:number; moved:boolean; prompt:string[]; feeling:number}
export const runtime:ToolRuntime = {dice:[],rolling:false,angle:0,spinning:false,result:'',light:0,auto:false,switchAt:0,moved:false,prompt:[],feeling:-1}
export const animals = ['🐸','🐻','🐰','🦋','🦩','🐢']
export const moves = ['Jump like a frog','Walk like a bear','Hop like a rabbit','Fly like a butterfly','Stand like a flamingo','Stretch like a turtle']
export const colors = ['🔴 Red','🟠 Orange','🟡 Yellow','🟢 Green','🔵 Blue','🟣 Purple']
export const shapes = ['⚪ Circle','⬜ Square','🔺 Triangle','❤️ Heart','⭐ Star','🔶 Diamond']
export const feelings = [
  {label:'happy',tone:'yellow',beat:.24,notes:[60,64,67,72,71,67,64,72]},
  {label:'sad',tone:'blue',beat:.46,notes:[69,67,64,62,60,57]},
  {label:'crying',tone:'lilac',beat:.41,notes:[76,74,71,69,74,72,69,64]},
  {label:'angry',tone:'peach',beat:.21,notes:[50,50,53,50,48,48,51,48,50]},
  {label:'worried',tone:'pink',beat:.29,notes:[64,65,64,62,64,65,64,60]},
  {label:'scared',tone:'lilac',beat:.19,notes:[71,72,71,72,68,69,68,69,64]},
  {label:'excited',tone:'yellow',beat:.16,notes:[60,64,67,72,67,72,76,79,76,72,79,84]},
  {label:'surprised',tone:'peach',beat:.22,notes:[60,60,67,79,76,72]},
  {label:'laughing',tone:'mint',beat:.2,notes:[60,72,62,74,64,76,67,65,60]},
  {label:'tired',tone:'blue',beat:.52,notes:[67,64,65,62,60]},
  {label:'calm',tone:'mint',beat:.48,notes:[60,67,69,67,64,60]},
  {label:'loved',tone:'pink',beat:.34,notes:[65,69,72,76,74,72,69,65]},
]
const storyParts = [['🦉 A curious owl','🐉 A little dragon','🐭 A brave mouse','🐙 A friendly octopus'],['🌲 A forest','🏝️ An island','🏰 A castle','🌖 The moon'],['🔑 A key','🧣 A scarf','🧺 A basket','🪁 A kite'],['🌧️ It starts to rain','💌 A letter arrives','🎵 Someone hears music','🌈 A rainbow appears']]
export const makeStory = () => storyParts.map(random)
const palette = ['#e9acc4','#ead18e','#a6cba8','#b9acdc','#a7c7df','#f3ba99','#a5d5cd']
const select = (label:string,key:string,value:string,values:string[]) => choiceField(label,key,value,values.map(option=>[option,option]))
export const getWheel = (data:Data) => data.wheels.find(w=>w.id===data.config.wheel?.wheel) ?? data.wheels[0]

const rotations=['rotateY(0deg)','rotateY(90deg)','rotateY(180deg)','rotateY(-90deg)','rotateX(90deg)','rotateX(-90deg)']
const pipLayouts=['4','08','048','0268','02468','023568']
function die(face:string,index:number) {
  const value=['⚀','⚁','⚂','⚃','⚄','⚅'].indexOf(face)+1
  const side=[3,1,2,2,1,3][value-1]
  const top= [2,3,1,1,3,2][value-1]
  const faces=value?[value,side,7-value,7-side,top,7-top]:[]
  const panels=(runtime.rolling?rotations:['rotateY(0deg)']).map((rotation,i)=>{
    const art=value?`<svg viewBox="0 0 60 60">${[...pipLayouts[faces[i]-1]].map(pip=>
      `<circle cx="${12+Number(pip)%3*18}" cy="${12+Math.floor(Number(pip)/3)*18}" r="5.6" fill="currentColor"/>`).join('')}</svg>`:escape(face)
    return `<span class="die-face" aria-hidden="true" style="--rotation:${rotation}">${art}</span>`
  })
  return `<span class="die" style="--die-delay:${index*16}ms;--die-direction:${index%2?-1:1}" aria-label="${escape(String(value||face))}">${panels.join('')}</span>`
}

export function renderTool(id:ToolId,data:Data,t:(key:string)=>string,parent:boolean,configSound=true) {
  const config = configOf(id,data.config[id])
  const customization = (html:string) => parent ? `<details class="panel tool-options"><summary>Tool options</summary><div class="fields">${html}</div></details>` : ''
  switch (id) {
    case 'dice': return `<div class="tool-play lilac"><div class="dice-pool ${runtime.rolling?'rolling':''}" aria-live="polite" aria-busy="${runtime.rolling}">${(runtime.dice.length ? runtime.dice : Array<string>(Number(config.count)).fill('?')).map(die).join('')}</div>${button(t('roll'),'roll')}</div>${customization(numberField('Dice','config:count',Number(config.count),1,6)+numberField('Sides','config:sides',Number(config.sides),2,100)+select('Faces','config:kind',String(config.kind),['numbers','colors','animals','movement'])+checkField('Shake to roll','config:shake',Boolean(config.shake))+(typeof DeviceMotionEvent !== 'undefined' && 'requestPermission' in DeviceMotionEvent ? button('Allow motion','allow-motion','secondary') : ''))}`
    case 'wheel': {
      const wheel = getWheel(data)
      const choices = wheel?.choices ?? []
      const emojiSize = choices.length <= 4 ? 36 : choices.length <= 8 ? 29 : choices.length <= 12 ? 24 : 20
      const graphemes = new Intl.Segmenter(undefined,{granularity:'grapheme'})
      const labels = choices.map(choice=>{
        const word = choice.split(/\s+/)[0]
        const first = graphemes.segment(word).containing(0)?.segment ?? ''
        const emoji = /[\p{Extended_Pictographic}\p{Regional_Indicator}\u20e3]/u.test(first)
        return `<b class="wheel-label${emoji?' wheel-emoji':''}">${escape(emoji ? first : word.slice(0,8))}</b>`
      })
      const slices = choices.map((_,i)=>`${palette[i%palette.length]} ${i*100/choices.length}% ${(i+1)*100/choices.length}%`).join(',')
      return `<div class="tool-play pink">
      ${wheel ? `${choiceField('Wheel','config:wheel',wheel.id,data.wheels.map(w=>[w.id,w.name]))}
      <div class="wheel-wrap"><div class="pointer"></div><div class="wheel-disc" style="--wheel-emoji-size:${emojiSize}px;background:conic-gradient(${slices});transform:rotate(${runtime.angle}deg)">${labels.map((label, i) => `<span style="--angle:${(i + .5) * 360 / choices.length}deg">${label}</span>`).join('')}</div></div>
      ${button(t('spin'), 'spin')}<output class="result" aria-live="polite">${escape(runtime.result)}</output>` : '<p>Add a wheel in parent mode.</p>'}</div>
      ${customization(`${wheel ? `<label>Wheel name<input data-field="wheel:name" maxlength="80" value="${escape(wheel.name)}"></label><label>Choices (2–16, one per line)<textarea data-field="wheel:choices" rows="5">${escape(wheel.choices.join('\n'))}</textarea></label>` : ''}<div class="controls">${button('Add wheel', 'add-wheel', 'secondary')}${wheel ? button('Delete wheel', 'delete-wheel', 'secondary danger') : ''}</div>`)}`
    }
    case 'traffic': return `<div class="tool-play yellow"><div class="signal" aria-label="${['Stop','Slow down','Go'][runtime.light]}">${['Stop','Slow down','Go'].map((state,i)=>`<button class="lamp lamp-${i} ${runtime.light===i?'lit':''}" aria-label="${state}" aria-pressed="${runtime.light===i}" data-action="light:${i}">${['■','●','▲'][i]}</button>`).join('')}</div><output class="result" aria-live="polite">${['Stop','Slow down','Go'][runtime.light]}</output>${button(runtime.auto?'Stop automatic':'Start automatic','auto')}</div>${customization(numberField('Switch every (seconds)','config:seconds',Number(config.seconds),1,120)+checkField('Random switching','config:random',Boolean(config.random)))}`
    case 'counter': {
      const value = Number(config.number)
      const target = Number(config.target)
      return `<div class="tool-play blue"><output class="count" aria-live="polite">${value}</output><div class="controls centered">${button('−','count:-1','secondary')}${button('+','count:1')}${button(t('reset'),'count:reset','secondary hold-action')}</div><div class="count-dots" aria-hidden="true">${'● '.repeat(Math.min(value,30))}</div>${target ? `<p>${value === target ? t('great') : 'Target: '+target}</p>` : ''}</div>${customization(numberField('Target (0 for none)','config:target',target,0,9999))}`
    }
    case 'movement': return `<div class="tool-play sage">${button(t('roll'),'move')}<div class="big-emoji" aria-hidden="true">${escape(runtime.prompt[0] ?? '🐸')}</div><p class="result" aria-live="polite">${escape(runtime.prompt[1] ?? 'Roll, then try the move!')}</p>${runtime.prompt[2] ? `<strong>${escape(runtime.prompt[2])}</strong>` : ''}</div>${customization(checkField('Suggest repetitions','config:repetitions',Boolean(config.repetitions)))}`
    case 'hunt': return `<div class="tool-play peach">${button(t('again'),'hunt')}<div class="big-emoji" aria-hidden="true">${escape(runtime.prompt[0]?.split(' ')[0] ?? '🔍')}</div><p class="result" aria-live="polite">${runtime.prompt[0] ? 'Find a '+escape(runtime.prompt[0].split(' ').slice(1).join(' ').toLowerCase()) : 'Look for something nearby.'}</p></div>${customization(select('Find','config:kind',String(config.kind),['both','colors','shapes']))}`
    case 'feelings': {
      const selected=feelings[runtime.feeling]
      if(selected) return `<section class="tool-play ${selected.tone}">
        <div role="status"><span class="feeling-face" aria-hidden="true">${childFace(selected.label)}</span>
        <h2 tabindex="-1">${escape(t(selected.label))}</h2></div>
        <div class="controls centered">${button(t('pickAgain'),'feel-clear','primary hold-action')}
        ${configSound ? button(t('hearAgain'),'feel-replay','secondary hold-action') : ''}</div></section>`
      return `<p>${escape(t('feelPrompt'))}</p><div class="feel-grid">${feelings.map((item,i)=>
        `<button class="task-card ${item.tone} hold-action" aria-describedby="hold-instructions" data-action="feel:${i}">
          <span aria-hidden="true">${childFace(item.label)}</span><strong>${escape(t(item.label))}</strong>${holdOutline}</button>`).join('')}</div>`
    }
    case 'story': return `<div class="story-grid">${(runtime.prompt.length ? runtime.prompt : makeStory()).map((part,i)=>`<div class="task-card ${['sage','lilac','peach','blue'][i]}"><strong>${['Character','Place','Object','Event'][i]}</strong><span aria-hidden="true">${escape(part.split(' ')[0])}</span><p>${escape(part.split(' ').slice(1).join(' '))}</p></div>`).join('')}</div>${button(t('again'),'story')}`
    default: return ''
  }
}
