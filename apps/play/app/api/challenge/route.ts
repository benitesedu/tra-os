import {library} from '../../../../../packages/database/content';
import {dailyIndex,normalize,score} from '../../../../../packages/game-engine/index.mjs';
import { cookies } from 'next/headers';
import { clearGameProgress, currentUser, getGameProgress, saveGameProgress, saveGameScore, SESSION_COOKIE } from '../../../lib/auth';

type Feedback='correct'|'present'|'absent';

function evaluate(guess:string,answer:string):Feedback[]{
  const feedback:Feedback[]=Array.from({length:guess.length},()=> 'absent');
  const remaining:Record<string,number>={};
  for(let i=0;i<answer.length;i++)if(i>=guess.length||guess[i]!==answer[i])remaining[answer[i]]=(remaining[answer[i]]||0)+1;
  for(let i=0;i<guess.length;i++)if(i<answer.length&&guess[i]===answer[i])feedback[i]='correct';
  for(let i=0;i<guess.length;i++)if(feedback[i]==='absent'&&remaining[guess[i]]){feedback[i]='present';remaining[guess[i]]--;}
  return feedback;
}

export async function POST(req:Request){const b=await req.json();const locale=['pt','en','es'].includes(b.locale)?b.locale:'pt';const day=new Date().toISOString().slice(0,10);const c=library[dailyIndex(day,locale,library.length)];const answer=normalize(c.translations[locale]);const guess=typeof b.guess==='string'?normalize(b.guess):'';const action=['start','hint','guess'].includes(b.action)?b.action:'start';let level=Math.max(1,Math.min(5,Number(b.level)||1));let errors=Math.max(0,Math.min(5,Number(b.errors)||0));let user=null;try{user=await currentUser((await cookies()).get(SESSION_COOKIE)?.value);if(user){const saved=await getGameProgress(user.id,day,locale);level=saved?.level||1;errors=saved?.errors||0;if(action==='hint'){level=Math.min(5,level+1);await saveGameProgress(user.id,day,locale,level,errors);}}}catch{user=null;}const won=action==='guess'&&guess.length>0&&guess===answer;const nextErrors=Math.min(5,errors+(action==='guess'&&guess.length>0&&!won?1:0));const failed=action==='guess'&&!won&&guess.length>0&&nextErrors>=5;const points=score(level-1,nextErrors,won);if(user&&action==='guess'){try{if(won||failed){await saveGameScore(user,{challengeDate:day,languageCode:locale,points,won,hints:level-1,errors:nextErrors});await clearGameProgress(user.id,day,locale);}else await saveGameProgress(user.id,day,locale,level,nextErrors);}catch{ /* Keep the game response available if persistence is temporarily unavailable. */ }}return Response.json({day,locale,wordLength:answer.length,feedback:guess?evaluate(guess,answer):[],drawing:{...c.drawing,layers:won?c.drawing.layers:c.drawing.layers.slice(0,level)},won,failed,errors:nextErrors,points,answer:won||failed?c.translations[locale]:null},{headers:{'Cache-Control':'no-store'}})}
