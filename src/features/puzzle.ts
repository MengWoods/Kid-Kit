import {localDate, type Routine} from '../core/model.js'

type Scene = {id:string; sky:string; far:string; near:string; light:string; silhouette:string; detail:string}
const hills = 'M0 119Q56 74 118 116T225 111T320 112V158H0Z'
const rainbow = ['#e97478','#ffae68','#ffe189','#9ed078','#68bac4','#a98dcc']
  .map((color,index)=>`<path d="M${53+index*8} 121a${87-index*8} ${87-index*8} 0 0 1 ${174-index*16} 0" fill="none" stroke="${color}" stroke-width="8"/>`).join('')
const pine = (x:number,y:number,scale:number,color:string)=>
  `<path d="M0-57L-17-30H-10L-23-9H-4V0H4V-9H23L10-30H17Z" transform="translate(${x} ${y}) scale(${scale})" fill="${color}"/>`
const birds = '<path d="M43 40q10-8 20 2 10-10 20-2M101 57q7-6 14 2 7-8 14-2M161 32q8-7 16 2 8-9 16-2" fill="none" stroke="#435c83" stroke-width="3" stroke-linecap="round"/>'
const bedroom = '<rect x="34" y="13" width="72" height="65" rx="8" fill="#374369" stroke="#d4b3b0" stroke-width="5"/><path d="M84 27a17 17 0 1 0 11 25 19 19 0 0 1-11-25" fill="#ffe6aa"/><path d="M230 116V80m-12 0h24l-6-21h-12z" fill="#ffd395" stroke="#ffd395" stroke-width="4"/><path d="M83 146V91m143 55v-31" stroke="#59446f" stroke-width="8" stroke-linecap="round"/><rect x="85" y="101" width="57" height="26" rx="12" fill="#f3cecf"/><path d="M131 110q36-12 74 0 20 1 20 16v13H87v-17h44z" fill="#9988cc"/><path d="M153 115v20m24-22v22m24-22v22" stroke="#c3a9d8" stroke-width="4"/>'
const cabin = '<path d="M53 103L109 60l55 43z" fill="#65485f"/><path d="M64 101h87v40H64z" fill="#9e6564"/><path d="M80 108h22v18H80zm28 0h22v18h-22z" fill="#ffda91"/><path d="M91 108v18m28-18v18" stroke="#7b555d" stroke-width="2"/>'
const lamps = [56,151,257].map((x,i)=>`<g transform="translate(${x} ${i===1?101:130})"><circle cy="-36" r="18" fill="#ffd990" opacity=".22"/><path d="M0 0v-29m-8-7h16l-4 9h-8z" stroke="#ffd990" stroke-width="4" fill="#ffe7a4"/></g>`).join('')
const morning:Scene[] = [
  {id:'meadow',sky:'#ffe4aa',far:'#bbce7e',near:'#7fa25c',light:'#fff4bb',
    silhouette:'M0 119Q56 74 118 116T225 111T320 112V158H0Z',
    detail:'<g fill="#f3a5a4"><circle cx="31" cy="128" r="5"/><circle cx="46" cy="137" r="4"/><circle cx="279" cy="128" r="6"/><circle cx="290" cy="139" r="4"/></g>'},
  {id:'mountains',sky:'#ffdaad',far:'#ae8fbc',near:'#766eaa',light:'#fff1c1',
    silhouette:'M0 119L50 49L104 118L172 78L204 114L255 58L320 125V158H0Z',
    detail:'<path d="M37 67L50 49l16 21-14-5-7 6Zm207 5 11-14 14 16-11-3-7 5Z" fill="#fff5df"/>'},
  {id:'islands',sky:'#fbd6a7',far:'#86bcac',near:'#4f9e95',light:'#fff2bd',
    silhouette:'M0 119Q37 90 84 120Q160 135 222 116Q270 74 320 112V158H0Z',
    detail:'<path d="M22 132h35m-20 9h41m165-6h36m-60 12h52" fill="none" stroke="#f4e1b4" stroke-width="2.5" stroke-linecap="round"/>'},
  {id:'orchard',sky:'#ffd7ab',far:'#aabd80',near:'#7c9a67',light:'#fff4be',
    silhouette:'M0 122Q80 82 153 126Q227 97 320 120V158H0Z',
    detail:'<path d="M30 141v-32m257 32v-37" stroke="#865846" stroke-width="5"/><g fill="#9ab461"><circle cx="30" cy="107" r="17"/><circle cx="287" cy="103" r="19"/></g><g fill="#df8778"><circle cx="23" cy="105" r="4"/><circle cx="35" cy="112" r="4"/><circle cx="281" cy="97" r="4"/><circle cx="293" cy="110" r="4"/></g>'},
  {id:'dunes',sky:'#ffd9b6',far:'#edb377',near:'#cf8759',light:'#fff0af',
    silhouette:'M0 100Q62 77 131 122Q209 144 262 100Q290 85 320 98V158H0Z',
    detail:'<path d="M17 128Q47 110 93 129m137 12q45-26 77-23" fill="none" stroke="#ffe0a6" stroke-width="3" stroke-linecap="round"/>'},
  {id:'rainbow',sky:'#a8dfef',far:'#bbe090',near:'#75b780',light:'#fff2aa',silhouette:hills,detail:rainbow},
  {id:'birds',sky:'#b8e3f7',far:'#badb9f',near:'#8db984',light:'#fff5cc',silhouette:hills,detail:birds},
  {id:'forest',sky:'#cbe9d2',far:'#9abb90',near:'#679f85',light:'#fff0af',silhouette:hills,
    detail:[25,57,99,211,247,285,311].map((x,i)=>pine(x,142,.9+i%3*.24,i%2?'#386e60':'#54896b')).join('')},
  {id:'playground',sky:'#bce5ef',far:'#c4d997',near:'#85af72',light:'#fff2a1',silhouette:hills,
    detail:'<path d="M46 137L79 65h62l29 72M79 65h62m-43 7v40m24-40v40" fill="none" stroke="#566f91" stroke-width="5" stroke-linecap="round"/><path d="M94 111h32" stroke="#f4ba60" stroke-width="7"/><path d="M203 131V79h34v52m-34-36h34m-34 16h34m-34 15h34" fill="none" stroke="#936e5e" stroke-width="5"/><path d="M236 78q10 43 47 50h14" fill="none" stroke="#ea896b" stroke-width="8" stroke-linecap="round"/>'},
]

const bedtime:Scene[] = [
  {id:'night',sky:'#655780',far:'#a080a5',near:'#655881',light:'#ffe3a2',
    silhouette:'M0 119Q63 80 114 120Q190 150 245 104Q281 79 320 111V158H0Z',
    detail:'<path d="M31 33v10m-5-5h10M289 53v12m-6-6h12M63 16v8m-4-4h8M276 22v8m-4-4h8" stroke="#ffe5ae" stroke-width="2" stroke-linecap="round"/>'},
  {id:'bedroom',sky:'#786486',far:'#957d9b',near:'#625275',light:'#ffe3a2',silhouette:'M0 103H320V158H0Z',detail:bedroom},
  {id:'lamplight',sky:'#424e79',far:'#665c82',near:'#6c6388',light:'#ffe3a2',silhouette:hills,
    detail:'<path d="M81 158Q130 113 201 105Q172 123 206 158Z" fill="#a38592"/>'+lamps},
  {id:'fireplace',sky:'#9a6d78',far:'#a97c82',near:'#755363',light:'#ffd499',silhouette:'M0 120H320V158H0Z',
    detail:'<path d="M87 130V40h146v90" fill="#bb8276" stroke="#e0a28e" stroke-width="8"/><path d="M119 130V91q0-30 41-30t41 30v39Z" fill="#604353"/><path d="M79 42h162M80 132h160" stroke="#754c5d" stroke-width="8" stroke-linecap="round"/><path d="M135 124q-12-17 13-38-2 15 10 16 9-7 12-29 31 32 12 51Z" fill="#f1a05d"/><path d="M151 125q-5-8 13-24 0 10 7 11 4 8-1 13z" fill="#ffda84"/>'},
  {id:'cabin',sky:'#4b5574',far:'#71688b',near:'#555b78',light:'#fff0bf',silhouette:hills,
    detail:cabin+pine(24,141,1.3,'#454e6c')+pine(203,143,1.2,'#414d67')+pine(283,141,1.45,'#444a69')},
  {id:'moonlit-sea',sky:'#45577d',far:'#666d99',near:'#53698d',light:'#fff1c1',silhouette:'M0 115Q70 91 143 114T320 112V158H0Z',
    detail:'<path d="M219 110h58m-49 10h52m-78 11h56m-29 10h51" stroke="#d6b7b6" stroke-width="3" stroke-linecap="round"/><path d="M78 120h52l-10 9H88zM104 84v31H81z" fill="#e1cdd8"/>'},
  {id:'sleeping-fox',sky:'#54587e',far:'#756587',near:'#595772',light:'#ffe9b5',silhouette:hills,
    detail:'<ellipse cx="153" cy="127" rx="78" ry="15" fill="#474865"/><path d="M98 116q5-35 45-36 45-1 50 34-32 19-91 13Z" fill="#d58a70"/><path d="M148 111q31-35 65-10 15 16-8 28-23 13-72 0Z" fill="#e6a184"/><path d="M99 117l-14-26 24 11 21-16 1 26q-12 23-32 5" fill="#e6a184"/><path d="M92 112q19 1 28 11-16 9-28-11m105 11q18-8 20-17 9 15-12 23z" fill="#f7d8b7"/><path d="M104 113q4 5 8 0" fill="none" stroke="#624655" stroke-width="2"/>'},
]

const scenes = [...morning,...bedtime]
export const pictureOptions = [['daily','Surprise me each day'],...scenes.map(scene=>
  [scene.id,scene.id.replaceAll('-',' ').replace(/^./,letter=>letter.toUpperCase())])]

function dailyPicture(routine:Routine, selected:unknown) {
  const pool = routine.id==='bedtime' ? bedtime : morning
  const date = localDate()
  const day = Date.parse(date+'T00:00:00Z')/86_400_000
  const hash = [...routine.id].reduce((value,letter)=>Math.imul(value ^ letter.charCodeAt(0),16777619),2166136261)>>>0
  // Shuffle each parity separately so adjacent days always show different pictures.
  const choices = pool.filter((_,index)=>index%2===(day&1))
  const daily = [...date].reduce((value,digit)=>Math.imul(value ^ digit.charCodeAt(0),16777619),hash)>>>0
  return scenes.find(scene=>scene.id===selected) ?? choices[daily%choices.length]
}

type Point = [number,number]
type Edge = {start:Point; end:Point; tab:number}
const width=320, height=158
function edgePath({start,end,tab}:Edge, reverse=false) {
  const [from,to] = reverse ? [end,start] : [start,end]
  if (!tab) return `L${to.join(' ')}`
  const dx=to[0]-from[0], dy=to[1]-from[1]
  const depth=tab*(reverse?-1:1)*Math.min(11,Math.hypot(dx,dy)*.26)
  const point=(along:number,out=0)=>`${from[0]+dx*along+Math.sign(dy)*depth*out} ${from[1]+dy*along-Math.sign(dx)*depth*out}`
  return `L${point(.43)} C${point(.46)} ${point(.40,.37)} ${point(.40,.6)}
    C${point(.40,1.15)} ${point(.60,1.15)} ${point(.60,.6)}
    C${point(.60,.37)} ${point(.54)} ${point(.57)} L${to.join(' ')}`
}

function puzzlePieces(total:number) {
  const rows=Math.max(1,Math.round(Math.sqrt(total*height/width)))
  const columns=Array.from({length:rows},(_,row)=>Math.floor(total/rows)+Number(row<total%rows))
  const divisions=(count:number)=>Array.from({length:count+1},(_,i)=>width*i/count)
  const horizontal=Array.from({length:rows+1},(_,row)=>{
    const y=height*row/rows
    const points=[...new Set([...divisions(columns[row-1]??1),...divisions(columns[row]??1)])].sort((a,b)=>a-b)
    return points.slice(1).map((x,i):Edge=>({start:[points[i],y],end:[x,y],tab:row===0||row===rows?0:(row+i)%2?1:-1}))
  })
  return columns.flatMap((count,row)=>{
    const y=height*row/rows, bottom=height*(row+1)/rows
    const xs=divisions(count)
    const vertical=xs.map((x,i):Edge=>({start:[x,y],end:[x,bottom],tab:i===0||i===count?0:(row+i)%2?1:-1}))
    return xs.slice(1).map((right,i)=>{
      const left=xs[i]
      const spans=(index:number)=>horizontal[index].filter(edge=>edge.start[0]>=left && edge.end[0]<=right)
      return `M${left} ${y} ${spans(row).map(edge=>edgePath(edge)).join(' ')} ${edgePath(vertical[i+1])}
        ${spans(row+1).reverse().map(edge=>edgePath(edge,true)).join(' ')} ${edgePath(vertical[i],true)} Z`
    })
  })
}

export function routinePuzzle(routine:Routine,total:number,done:number,celebrate:boolean,selected:unknown) {
  const complete=total>0 && done===total
  const scene=dailyPicture(routine,selected)
  const pieces=puzzlePieces(total)
  const indoor=['bedroom','fireplace'].includes(scene.id)
  return `<svg class="routine-puzzle ${complete?'puzzle-complete':''} ${celebrate?'puzzle-celebrate':''}" viewBox="0 0 ${width} ${height}" data-scene="${scene.id}" aria-hidden="true">
    ${done?`<defs>
      <linearGradient id="puzzle-sky" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <linearGradient id="puzzle-glint"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff6c1" stop-opacity=".65"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <g id="puzzle-art">
        <rect width="${width}" height="${height}" fill="${scene.sky}"/><rect width="${width}" height="${height}" fill="url(#puzzle-sky)"/>
        ${indoor?'':`<circle cx="252" cy="32" r="18" fill="${scene.light}"/>`}
        <path d="${scene.silhouette}" fill="${scene.far}"/>
        <path d="M0 139Q70 120 153 144Q230 126 320 135V158H0Z" fill="${scene.near}"/>
        ${scene.detail}
      </g>
      <clipPath id="puzzle-earned">${pieces.slice(0,done).map(piece=>`<path d="${piece}"/>`).join('')}</clipPath>
    </defs>
    <use href="#puzzle-art"${complete?'':' clip-path="url(#puzzle-earned)"'}/>` : ''}
    <rect class="puzzle-outline" x="1" y="1" width="${width-2}" height="${height-2}" rx="7"/>
    ${pieces.map((piece,i)=>`<path d="${piece}" class="puzzle-piece ${i<done?'colored':''}"/>`).join('')}
    ${complete?`<g class="bonus-sky">
      <g fill="none" stroke-width="5" stroke-linecap="round">
        ${['#ff9391','#ffbc65','#ffe78c','#87dfb6','#87caff','#cab1f6'].map((color,i)=>
          `<path stroke="${color}" d="M${28+i*5} 73Q102 ${-55+i*10} ${176-i*5} 73"/>`).join('')}
      </g>
      <g fill="#fffdf7">
        <path id="puff" d="M16 82a11 11 0 0 1 4-22a16 16 0 0 1 30 1a11 11 0 1 1 6 21Z"/>
        <use href="#puff" x="125"/>
      </g>
      <g class="gulls" stroke="#455772" stroke-linecap="round" fill="none" stroke-width="3">
        <path d="M0 0q10-2 16 8q5-10 16-8m-67 16q8-2 12 6q5-8 12-6m-35-27q8-2 12 6q5-8 12-6"/>
      </g>
    </g>`:''}
    ${complete?'<rect class="puzzle-glint" x="-185" y="-35" width="115" height="240" fill="url(#puzzle-glint)"/><path class="puzzle-stars" d="M31 15v20m-10-10h20M286 91v24m-12-12h24M69 118v14m-7-7h14M199 18v12m-6-6h12" fill="none" stroke="#fff4ba" stroke-width="3" stroke-linecap="round"/>':''}
  </svg>`
}
