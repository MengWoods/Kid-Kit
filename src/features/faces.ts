const eyes = {
  open:'M36 54v4m28-4v4',
  smile:'M29 56q7-11 14 0m14 0q7-11 14 0',
  closed:'M29 54q7 8 14 0m14 0q7 8 14 0',
  tight:'M29 50l13 6-13 3m42-9-13 6 13 3',
}
const concern='M28 46l13-6m18 0 13 6'
const raised='M27 44q8-10 15-4m16 0q7-6 15 4'
const expressions:Record<string,[keyof typeof eyes,string,string]>={
  happy:['smile','','M36 69q14 17 28 0'],
  sad:['open',concern,'M39 79q11-13 22 0'],
  crying:['tight',concern,'M37 81q13-28 26 0Z'],
  angry:['open','M27 42l16 7m14 0 16-7','M37 77q13-11 26 0'],
  worried:['open',concern,'M39 75q5-7 11-2t11-2'],
  scared:['open',raised,'M40 80q0-24 20 0Z'],
  excited:['open',raised,'M34 67h32q-16 32-32 0Z'],
  surprised:['open',raised,'M44 74a6 9 0 1 0 12 0a6 9 0 1 0-12 0'],
  laughing:['tight','','M32 65q18 5 36 0q-18 40-36 0Z'],
  tired:['closed',concern,'M45 75a5 8 0 1 0 10 0a5 8 0 1 0-10 0'],
  calm:['closed','','M42 71q8 6 16 0'],
  loved:['closed','','M36 69q14 17 28 0'],
}

export function childFace(label:string) {
  const [eye,brows,mouth]=expressions[label]
  return `<svg class="child-face" viewBox="0 0 100 100" aria-hidden="true">
    <g fill="#ffca97" stroke="#a25740" stroke-width="2">
      <circle cx="13" cy="58" r="10"/><circle cx="87" cy="58" r="10"/>
      <rect x="12" y="12" width="76" height="82" rx="36"/>
    </g>
    <path fill="#54322d" d="M12 56Q-1 13 38 8Q46 0 59 4L55 8Q98 10 87 56L77 32Q61 37 44 24Q37 36 23 38Z"/>
    <path d="M23 66h5m44 0h5" stroke="#f5917a" stroke-width="8" stroke-linecap="round"/>
    <g stroke="#42252a" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <path d="${eyes[eye]}" stroke-width="${eye==='open'?7:4}"/>
      <path d="${brows}" stroke-width="3.5"/>
      <path d="${mouth}" stroke-width="3" fill="${mouth.endsWith('Z')?'#833248':'none'}"/>
    </g>
    ${label==='laughing'?'<path d="M41 78q9-8 18 0q-9 10-18 0" fill="#ff9297"/>':''}
    ${label==='crying'||label==='sad'?'<path d="M32 62q-12 15 0 15q8 0 0-15" fill="#55bcef"/>':''}
    ${label==='crying'?'<path d="M68 62q12 19 0 19q-9 0 0-19" fill="#55bcef"/>':''}
    ${label==='loved'?'<path d="M82 34Q54 12 74 9Q80 9 82 15Q86 4 95 11Q103 19 82 34" fill="#e94568"/>':''}
    ${label==='scared'||label==='worried'?'<path d="M81 36q-12 16 0 16q9 0 0-16" fill="#74cdf4"/>':''}
    ${label==='tired'?'<path d="M72 30h10l-10 10h10m0-25h13L82 26h13" fill="none" stroke="#4884b2" stroke-width="3"/>':''}
  </svg>`
}
