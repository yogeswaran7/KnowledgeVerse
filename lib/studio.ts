export type Point = {label:string;aliases:string[]}
export type Question = {id:string;en:string;ta:string;marks:number;model:string;points:Point[]}
export type Topic = {id:string;title:string;page:number;source:string;en:string;ta:string;glossary:{en:string;ta:string}[];questions:Question[]}
export type Lesson = {id:string;title:string;subject:string;file:string;description:string;topics:Topic[];uploaded?:boolean;original?:string;skipped?:number[]}
export type Attempt = {id:string;at:number;lesson:string;topic:string;question:string;stage:number;earned:number;max:number;english:number|null;section:string;title:string;answer:string;original:string;model:string;tip:string;caution:string;prompt:string;rubricType:string;evidence:{point:string;evidence:string|null}[];guided:boolean}
export type Health = {model:{enabled?:boolean;ready:boolean;detail:string};stt:{ready:boolean;detail:string};tts:{ready:boolean;detail:string;languages?:string[]}}
export type Reply = {english:string;tamil:string;mode:string;topic:string;page:number;reason?:string;grounded:boolean}
export type Screen = 'home'|'library'|'studio'|'practice'|'progress'|'settings'
export const stages = ['Familiar language','Bilingual concepts','Guided English','Independent English']
export async function api<T>(path:string, init?:RequestInit):Promise<T> {
  if (process.env.NEXT_PUBLIC_KV_HOSTED === '1') return (await import('../hosting/browser')).hostedApi<T>(path,init);
  const res = await fetch('/api/'+path,{cache:'no-store',...init});
  if(!res.ok) {
    const body = await res.json().catch(()=>({}));
    throw new Error(typeof body.detail === 'string' ? body.detail : 'The local service could not complete this step.');
  }
  return res.json();
}
export function post(data:unknown):RequestInit {return {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}}
export function read<T>(key:string, fallback:T):T {
  try{return JSON.parse(localStorage.getItem('lingua.'+key) || 'null') ?? fallback} catch{return fallback}
}
export function save(key:string,value:unknown){try{localStorage.setItem('lingua.'+key,JSON.stringify(value))}catch{/* Session continues if browser storage is disabled. */}}
export function voiceCommand(input:string) {
  const s=input.trim().toLowerCase().replace(/[?.,!]+$/g,'');
  const patterns:Record<string,string[]> = {
    explain:['explain again','explain this','sollunga again','marubadi sollunga','மீண்டும் விளக்கவும்'],
    tamil:['tamil la sollunga','tamil la sollu','in tamil','தமிழில் சொல்லுங்கள்','தமிழ்ல சொல்லுங்க'],
    next:['ask another question','next question','adutha kelvi','அடுத்த கேள்வி'],
    exam:['start exam','exam start pannu','தேர்வை தொடங்கு','தேர்வைத் தொடங்கு'],
    slow:['repeat slowly','slow ah sollunga','methuva sollunga','மெதுவாக சொல்லுங்கள்'],
    progress:['show progress','progress kaatu','முன்னேற்றம் காட்டு']
  };
  return Object.keys(patterns).find(key=>patterns[key].includes(s));
}
