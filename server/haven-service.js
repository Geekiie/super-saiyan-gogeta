import accounts,{havenIdentity} from './haven-account.js'
export {HavenAccount} from './haven-account.js'
import {handleCharacter} from './haven-character.js'
export {HavenCharacter} from './haven-character.js'

const error=(status,error)=>Response.json({error},{status,headers:{'Cache-Control':'no-store'}})
export default {
  async fetch(request,env) {
    const url=new URL(request.url)
    if (url.pathname.startsWith('/haven/account/')) return accounts.fetch(request,env)
    if (!url.pathname.startsWith('/haven/character/')) return error(404,'not_found')
    if (request.method!=='POST') return error(405,'method')
    if (url.origin!==env.HAVEN_ORIGIN || request.headers.get('Origin')!==url.origin ||
        (request.headers.get('Sec-Fetch-Site')??'same-origin')!=='same-origin' ||
        request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()!=='application/json')
      return error(403,'forbidden')
    try {
      const identity=await havenIdentity(request,env)
      if (!identity) return error(401,'sign_in')
      return await handleCharacter(request,env,identity)
    } catch {return error(503,'unavailable')}
  }
}
