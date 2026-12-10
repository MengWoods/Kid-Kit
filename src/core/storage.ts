import {initialData, themes, tones, type Data} from './model.js'

const record = (value:unknown):value is Record<string,unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const nonempty = (value:unknown):value is string => typeof value === 'string' && value.trim().length > 0
const strings = (value:unknown):value is string[] => Array.isArray(value) && value.every(nonempty)
const number = (value:unknown):value is number => typeof value === 'number' && Number.isFinite(value)
const safeKeys = (value:Record<string,unknown>) => Object.keys(value).every(key => !['__proto__','constructor','prototype'].includes(key))
const identifier = (value:unknown) => typeof value === 'string' && /^[a-zA-Z0-9_-]+$/.test(value) && safeKeys({[value]:true})
const unique = (values:unknown[]) => new Set(values).size === values.length

const configLimits:Record<string,Record<string,[number,number] | string[] | 'boolean'>> = {
  teeth:{seconds:[1,86400],guidance:'boolean',reminder:'boolean'},
  hourglass:{seconds:[1,86400],numeric:'boolean',reminder:'boolean'},
  dice:{count:[1,6],sides:[2,100],kind:['numbers','colors','animals','movement'],shake:'boolean'},
  traffic:{seconds:[1,120],random:'boolean'},
  counter:{number:[0,9999],target:[0,9999]},
  movement:{repetitions:'boolean'},
  hunt:{kind:['both','colors','shapes']},
}
function validConfig(tool:string, key:string, value:unknown) {
  const limits=configLimits[tool]?.[key]
  if (tool==='wheel' && key==='wheel') return identifier(value)
  if (limits==='boolean') return typeof value==='boolean'
  if (limits && typeof limits[0]==='number') {
    return number(value) && Number.isInteger(value) && value>=limits[0] && value<=Number(limits[1])
  }
  if (limits) return limits.some(option=>option===value)
  return typeof value==='string' || typeof value==='boolean' || number(value)
}

export function validData(value:unknown):value is Data {
  if (!record(value)) return false
  const {routines, done, config, active, timers, wheels, favorites, recent} = value
  return Array.isArray(routines) && routines.every(r => record(r) && identifier(r.id) && nonempty(r.name) && nonempty(r.icon)
    && tones.some(t => t === r.tone) && ['daily','manual'].includes(String(r.reset)) && Array.isArray(r.days)
    && r.days.every(d => Number.isInteger(d) && d >= 0 && d <= 6)
    && Array.isArray(r.tasks) && r.tasks.every(t => record(t) && identifier(t.id) && nonempty(t.name) && nonempty(t.icon)
      && number(t.seconds) && t.seconds >= 0 && t.seconds <= 86400 && typeof t.enabled === 'boolean'
      && themes.some(theme => theme === t.theme) && (t.activity === undefined || t.activity === 'brush')
      && (t.label === undefined || typeof t.label === 'string')
      && (t.image === undefined || (typeof t.image === 'string' && /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(t.image) && t.image.length < 2800000)))
    && (r.label === undefined || typeof r.label === 'string') && unique(r.tasks.map(t => t.id)))
    && unique(routines.map(r => r.id))
    && record(done) && safeKeys(done) && Object.values(done).every(strings)
    && record(active) && safeKeys(active) && Object.values(active).every(nonempty)
    && record(timers) && safeKeys(timers) && Object.values(timers).every(t => record(t) && ['running','paused','ready'].includes(String(t.status))
      && (t.status !== 'ready' || t.remaining === 0) && (t.status !== 'paused' || Number(t.remaining) > 0) && number(t.duration) && t.duration > 0 && t.duration <= 86400000 && number(t.deadline) && number(t.remaining) && t.remaining >= 0 && t.remaining <= t.duration)
    && record(config) && safeKeys(config) && Object.entries(config).every(([tool,c]) => record(c) && safeKeys(c) && Object.entries(c).every(([key,v]) => validConfig(tool,key,v)))
    && Array.isArray(wheels) && wheels.every(w => record(w) && identifier(w.id) && nonempty(w.name) && strings(w.choices) && w.choices.length >= 2 && w.choices.length <= 16)
    && unique(wheels.map(w => w.id)) && strings(favorites) && strings(recent)
}

let database:Promise<IDBDatabase>|undefined
function open() {
  database ??= new Promise((resolve,reject) => {
    const request = indexedDB.open('little-toolbox', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('family')
    request.onsuccess = () => {
      request.result.onversionchange = () => {request.result.close();database=undefined}
      resolve(request.result)
    }
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('Close other KidKit windows and try again.'))
  })
  return database
}

let revision = 0

export async function load():Promise<Data> {
  const db = await open()
  return new Promise((resolve,reject) => {
    const transaction = db.transaction('family','readwrite')
    const store = transaction.objectStore('family')
    const current = store.get('current')
    let loaded:Data
    let invalid = false
    current.onsuccess = () => {
      const row:unknown = current.result
      if (row === undefined) {
        loaded = initialData()
        store.put({revision:0,data:loaded},'current')
      } else if (record(row) && number(row.revision) && validData(row.data)) {
        revision = row.revision
        loaded = row.data
      } else if (validData(row)) {
        loaded = row
        store.put({revision:0,data:loaded},'current')
      } else {
        invalid = true
        transaction.abort()
      }
    }
    transaction.oncomplete = () => resolve(loaded)
    transaction.onabort = () => reject(invalid ? new Error('Stored data could not be read.') : transaction.error)
  })
}

export class StorageConflict extends Error {}

export async function save(data:Data) {
  const db = await open()
  return new Promise<void>((resolve,reject) => {
    const transaction = db.transaction('family','readwrite')
    const store = transaction.objectStore('family')
    const current = store.get('current')
    let conflict = false
    let next = revision
    current.onsuccess = () => {
      const row:unknown = current.result
      const currentRevision = record(row) && number(row.revision) ? row.revision : 0
      if (currentRevision !== revision) {
        conflict = true
        transaction.abort()
        return
      }
      next = revision+1
      store.put({revision:next,data},'current')
    }
    transaction.oncomplete = () => {revision=next;resolve()}
    transaction.onabort = () => reject(conflict ? new StorageConflict('Another tab changed the saved data.') : transaction.error)
  })
}

export function parseBackup(text:string) {
  const backup:unknown = JSON.parse(text)
  if (!record(backup) || backup.version !== 1 || !validData(backup.data)) throw new Error('Invalid backup')
  return backup.data
}
