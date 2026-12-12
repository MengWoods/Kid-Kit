let context:AudioContext|undefined
let output:GainNode
let noise:AudioBuffer|undefined

export function prepareAudio(enabled:boolean) {
  if (!enabled && !context) return
  try {
    if (!context) {
      context=new AudioContext()
      output=context.createGain()
      output.connect(context.destination)
    }
    output.gain.value=enabled?1:0
    if (enabled && context.state==='suspended') void context.resume().catch(()=>{})
  } catch { /* Audio is optional. */ }
}

function play(enabled:boolean, effect:(audio:AudioContext)=>void) {
  if (!enabled || document.hidden) return
  prepareAudio(true)
  const audio=context
  if (!audio) return
  if (audio.state==='running') effect(audio)
  else if (audio.state==='suspended') void audio.resume().then(()=>{
    if (!document.hidden && output.gain.value>0) effect(audio)
  }).catch(()=>{})
}

function envelope(audio:AudioContext, time:number, duration:number, volume:number,destination:AudioNode=output) {
  const gain=audio.createGain()
  gain.gain.setValueAtTime(.0001,time)
  gain.gain.linearRampToValueAtTime(volume,time+Math.min(.025,duration/3))
  gain.gain.exponentialRampToValueAtTime(.0001,time+duration)
  gain.connect(destination)
  return gain
}

function tone(audio:AudioContext,time:number,frequency:number,duration:number,volume:number,destination?:AudioNode) {
  const oscillator=audio.createOscillator()
  oscillator.frequency.value=frequency
  oscillator.connect(envelope(audio,time,duration,volume,destination))
  oscillator.start(time)
  oscillator.stop(time+duration)
}

function rustle(audio:AudioContext,time:number,duration:number,frequency:number,volume:number) {
  if (!noise) {
    noise=audio.createBuffer(1,Math.ceil(audio.sampleRate*.25),audio.sampleRate)
    const samples=noise.getChannelData(0)
    for (let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1
  }
  const source=audio.createBufferSource()
  source.buffer=noise
  const filter=audio.createBiquadFilter()
  filter.type='bandpass'
  filter.frequency.value=frequency
  source.connect(filter).connect(envelope(audio,time,duration,volume))
  source.start(time)
  source.stop(time+duration)
}

export function chime(enabled:boolean,kind:'done'|'timer'|'sparkle'='done') {
  play(enabled,audio=>{
    const notes=kind==='sparkle'?[523,659,784,1047,784,1047,1319]:kind==='done'?[659.25,880]:[440,587.33]
    notes.forEach((frequency,index)=>tone(audio,audio.currentTime+index*.085,frequency,.27,.055))
  })
}

let musicTrack:GainNode|undefined
let musicRequest=0

export function stopMusic() {
  musicRequest++
  if(musicTrack && context) musicTrack.gain.setTargetAtTime(0,context.currentTime,.035)
  musicTrack=undefined
}

const pitch=(note:number)=>440*2**((note-69)/12)

function playMusic(enabled:boolean,duration:number,schedule:(audio:AudioContext,track:GainNode,now:number)=>void) {
  stopMusic()
  const request=musicRequest
  play(enabled,audio=>{
    if(request!==musicRequest) return
    const track=audio.createGain()
    track.connect(output)
    musicTrack=track

    const now=audio.currentTime
    schedule(audio,track,now)
    const end=audio.createConstantSource()
    end.connect(track)
    end.offset.value=0
    end.onended=()=>{
      track.disconnect()
      if(musicTrack===track) musicTrack=undefined
    }
    end.start(now)
    end.stop(now+duration)
  })
}

export function playFeeling(enabled:boolean,{notes,beat}:{notes:readonly number[],beat:number}) {
  playMusic(enabled,10,(audio,track,now)=>{
    for(let i=0;i*beat<9.7;i++) {
      const note=notes[i%notes.length]
      const time=now+i*beat
      tone(audio,time,pitch(note),Math.min(10-i*beat,beat*1.55),.055,track)
      if(i%4===0) tone(audio,time,pitch(note-12),Math.min(10-i*beat,beat*3),.028,track)
    }
  })
}

export function celebratePuzzle(enabled:boolean) {
  playMusic(enabled,10,(audio,track,now)=>{
    const beat=.3125
    const melody=[
      [72,76,79,76,74,77,81,77],
      [76,79,84,79,77,76,74,72],
      [74,77,81,77,76,79,84,79],
      [81,79,77,74,76,79,84],
    ]
    const bass=[48,53,48,55,50,48,55,48]
    melody.flat().forEach((note,i)=>tone(audio,now+i*beat,pitch(note),i===30?.58:.27,.055,track))
    bass.forEach((note,i)=>tone(audio,now+i*4*beat,pitch(note),.43,.04,track))
  })
}

export function toolSound(enabled:boolean,kind:'spin'|'dice',brief=false) {
  play(enabled,audio=>{
    const now=audio.currentTime
    if (kind==='dice') {
      const taps=brief?[0,.08]:[0,.07,.15,.25,.38,.54]
      taps.forEach((offset,index)=>{
        rustle(audio,now+offset,.06,1100,.11)
        tone(audio,now+offset,225+(index%3)*36,.075,.035)
      })
    } else {
      const clicks=brief?[0,.09]:[0,.045,.095,.15,.21,.28,.36,.45,.56,.7,.87,1.08,1.34]
      clicks.forEach(offset=>tone(audio,now+offset,760,.045,.047))
    }
  })
}


type AmbientKind='tooth'|'glass'
const loops:Partial<Record<AmbientKind,AudioBuffer>>={}
let ambient:AmbientKind|undefined
let loop:{source:AudioBufferSourceNode; gain:GainNode}|undefined

export function setAmbientSound(kind:AmbientKind|undefined) {
  if(kind===ambient) return
  ambient=kind
  if(loop && context) {
    loop.gain.gain.setTargetAtTime(0,context.currentTime,.025)
    loop.source.stop(context.currentTime+.12)
    loop=undefined
  }
  if(!kind) return
  play(true,audio=>{
    if(ambient!==kind || loop) return
    const length=Math.round(audio.sampleRate*1.6)
    const cached=loops[kind]
    const buffer=cached ?? (loops[kind]=audio.createBuffer(1,length,audio.sampleRate))
    if(!cached) {
      const samples=buffer.getChannelData(0)
      let previous=0
      for(let i=0;i<length;i++) {
        previous=.78*previous+.22*(Math.random()*2-1)
        const pulse=kind==='tooth'?.12+.88*Math.sin(3*Math.PI*i/length)**2:.28+.25*Math.sin(2*Math.PI*i/length)**2
        samples[i]=previous*pulse
      }
    }
    const source=audio.createBufferSource()
    const filter=audio.createBiquadFilter()
    const gain=audio.createGain()
    source.buffer=buffer
    source.loop=true
    filter.type='bandpass'
    filter.frequency.value=kind==='tooth'?1100:2300
    gain.gain.setValueAtTime(0,audio.currentTime)
    gain.gain.linearRampToValueAtTime(kind==='tooth'?.27:.14,audio.currentTime+.12)
    source.connect(filter).connect(gain).connect(output)
    source.start()
    loop={source,gain}
  })
}
