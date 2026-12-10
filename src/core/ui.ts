export const escape = (value:unknown) => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char] ?? char)
export function icon(name:string, size = 22) {
  const paths:Record<string,string> = {
    home:'<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 21v-7h6v7"/>',
    tools:'<rect x="3" y="7" width="18" height="14" rx="3"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18m-9-2v4"/>',
    routines:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v4H9zm0 10 2 2 4-4"/>',
    settings:'<circle cx="12" cy="12" r="3"/><path d="M20 14.5a2 2 0 0 0 0-5l-1.6-.4-.8-1.5.5-1.6a2 2 0 0 0-3.5-2l-1.2 1.1h-1.8l-1.2-1.1a2 2 0 0 0-3.5 2l.5 1.6-.8 1.5-1.6.4a2 2 0 0 0 0 5l1.6.4.8 1.5-.5 1.6a2 2 0 0 0 3.5 2l1.2-1.1h1.8l1.2 1.1a2 2 0 0 0 3.5-2l-.5-1.6.8-1.5z"/>',
    next:'<path d="m9 6 6 6-6 6"/>',back:'<path d="m15 6-6 6 6 6"/>', check:'<path d="m4 12 5 5L20 6"/>',
    spark:'<path d="M12 2c0 6 4 10 10 10-6 0-10 4-10 10 0-6-4-10-10-10 6 0 10-4 10-10Z"/>',
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] ?? ''}</svg>`
}
export const progressBar = (value:number) => `<span class="progress" role="progressbar" aria-label="Progress" aria-valuenow="${Math.round(value*100)}" aria-valuemin="0" aria-valuemax="100"><span style="width:${value*100}%"></span></span>`
export const holdOutline = '<svg class="hold-outline" aria-hidden="true" focusable="false"><rect width="100%" height="100%" pathLength="100"/></svg>'
export function button(label:string, action:string, style='primary', disabled=false) {
  const held=style.split(' ').includes('hold-action')
  return `<button class="${style}" data-action="${escape(action)}"${disabled?' disabled':''}${held?' aria-describedby="hold-instructions"':''}>${escape(label)}${held?holdOutline:''}</button>`
}
export function choices(label:string,field:string,selected:string|number,options:readonly (readonly [string|number,string,string?])[]) {
  return `<fieldset class="choices"><legend>${escape(label)}</legend><div class="choice-row">${options.map(([value,name,color])=>
    `<label class="choice"><input type="radio" name="${escape(field)}" data-field="${escape(field)}" value="${escape(value)}"${String(value)===String(selected)?' checked':''}><span>${color?`<i class="swatch" style="--swatch:${escape(color)}" aria-hidden="true"></i>`:''}${escape(name)}</span></label>`
  ).join('')}</div></fieldset>`
}
export const completionSticker = () => `<svg class="completion-sticker" viewBox="0 0 64 64" aria-hidden="true">
  <path d="M32 4c5 0 8 5 12 6 5 1 11 0 13 5 3 4 0 9 2 14 2 4 5 8 2 12-3 5-9 4-12 8s-4 10-10 11c-4 1-8-3-13-3-4 0-9 3-13 0-4-3-3-8-6-12-3-4-7-6-6-11 0-5 5-8 7-12 2-4 1-10 5-13 4-3 9 0 13-1Z" fill="#fffdf5" stroke="#ad8041" stroke-width="1.5"/>
  <circle cx="31" cy="32" r="22" fill="#ffdb83"/>
  <path class="sticker-eyes" d="M21 29q3-5 6 0m8 0q3-5 6 0" fill="none" stroke="#563d2f" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M24 36q7 10 14 0" fill="none" stroke="#563d2f" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M18 34h2m22 0h2" stroke="#b65c4d" stroke-width="2.5" stroke-linecap="round"/>
</svg>`
