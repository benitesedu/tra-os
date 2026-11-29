export const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
export const score=(h,e,won)=>won?Math.max(0,100-h*15-e*5):0;
export const BRAZIL_TIME_ZONE='America/Sao_Paulo';
export function brazilDay(now=new Date()){const parts=new Intl.DateTimeFormat('en-US',{timeZone:BRAZIL_TIME_ZONE,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);const values=Object.fromEntries(parts.map(({type,value})=>[type,value]));return `${values.year}-${values.month}-${values.day}`;}
export function addDays(day,offset){const date=new Date(`${day}T12:00:00Z`);date.setUTCDate(date.getUTCDate()+offset);return date.toISOString().slice(0,10);}
export function dailyIndex(day,_locale,count){return ((Math.floor(Date.parse(day+'T00:00:00Z')/86400000)*3)%count+count)%count;}
