import { DurableObject } from 'cloudflare:workers'
import {
  generateAuthenticationOptions, generateRegistrationOptions,
  verifyAuthenticationResponse, verifyRegistrationResponse,
} from '@simplewebauthn/server'
import {
  COSEALG, decodeAttestationObject, decodeClientDataJSON, isoBase64URL,
} from '@simplewebauthn/server/helpers'

// Passkeys own account identity. Names, lobby codes, character choices and
// submitted scores have no role in authentication. One discoverable key per
// account for now. The account ID is independent of the key ID and its handle.
const SESSION_SECONDS=7*24*60*60
const CEREMONY_SECONDS=120
const MAX_BYTES=16384
const ALGORITHMS=[COSEALG.ES256,COSEALG.RS256]
const SESSION='havenSession'
const FLOW='havenCeremony'
const API='/haven/account/'
const routes=new Set(['session','signout','register/options','login/options','register/verify','login/verify'])
const encoder=new TextEncoder()

function reply(body,status=200,cookies=[]) {
  const headers=new Headers({
    'Cache-Control':'no-store, private',
    'X-Content-Type-Options':'nosniff',
    'Cross-Origin-Resource-Policy':'same-origin',
    'Referrer-Policy':'no-referrer',
  })
  for (const value of cookies) headers.append('Set-Cookie',value)
  if (status===405) headers.set('Allow','POST')
  if (status===429) headers.set('Retry-After','60')
  return Response.json(body,{status,headers})
}
const error=(code,status=400)=>reply({error:code},status)
const failed=()=>error('verification_failed',401)

function site(request,env) {
  const url=new URL(request.url)
  if (url.origin!==env.HAVEN_ORIGIN || request.headers.get('Origin')!==url.origin ||
      (request.headers.get('Sec-Fetch-Site')??'same-origin')!=='same-origin') return
  const dev=url.protocol==='http:' && url.hostname==='localhost'
  if (!dev && url.protocol!=='https:') return
  return {dev,origin:url.origin,rpID:url.hostname}
}

function setCookie(site,name,value='',age=0) {
  const path=site.dev?(name===FLOW?API:'/haven/'):'/'
  const key=site.dev?name:'__Host-'+name
  return `${key}=${value}; Path=${path}; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`
}

function getCookie(request,site,name) {
  const prefix=(site.dev?name:'__Host-'+name)+'='
  const entries=(request.headers.get('Cookie')??'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(prefix))
  if (entries.length!==1) return null
  const token=entries[0].slice(prefix.length)
  return /^[0-9a-f]{64}$/.test(token)?token:null
}

async function readJson(request) {
  const mime=request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()
  if (!request.body || mime!=='application/json' || Number(request.headers.get('Content-Length'))>MAX_BYTES) return
  const reader=request.body.getReader()
  const bytes=new Uint8Array(MAX_BYTES)
  let at=0
  try {
    for (;;) {
      const {value,done}=await reader.read()
      if (done) break
      if (at+value.length>MAX_BYTES) { await reader.cancel();return }
      bytes.set(value,at)
      at+=value.length
    }
    const value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,at)))
    if (value && typeof value==='object' && !Array.isArray(value)) return value
  } catch { return }
}

const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
const digest=async text=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(text))))
// A routing byte and 248 random bits. Each session is stored as a digest
// alongside the owning credential, so signing out everywhere is one SQL write.
const token=shard=>shard+hex(crypto.getRandomValues(new Uint8Array(31)))
const ledger=(env,shard)=>env.HAVEN_ACCOUNTS.getByName(env.HAVEN_ORIGIN+'|identity-v1|'+shard)

async function session(request,env,site,operation='read') {
  const raw=getCookie(request,site,SESSION)
  if (!raw) return null
  const hash=await digest(raw)
  return ledger(env,raw.slice(0,2)).session(hash,operation)
}

// Use at the point of service authorization. The browser never supplies
// an authoritative account ID, even when it displays one in the interface.
export async function havenIdentity(request,env) {
  const current=site(request,env)
  if (!current || request.method!=='POST') return null
  const row=await session(request,env,current)
  return row?.account??null
}

async function consume(request,env,site) {
  const raw=getCookie(request,site,FLOW)
  if (!raw) return
  const hash=await digest(raw)
  return ledger(env,raw.slice(0,2)).consume(hash)
}

async function options(request,env,current,kind,body) {
  let displayName
  if (kind==='register') {
    displayName=typeof body.displayName==='string'?body.displayName.normalize('NFC').trim():''
    if (!displayName || [...displayName].length>32 || /[\p{Cc}\p{Cf}\p{Cs}]/u.test(displayName) ||
        !/[^\s\p{M}]/u.test(displayName)) return error('invalid_name')
  }
  // The local proxy cannot supply an arbitrary upstream identity. At a future
  // edge deployment only the trusted Cloudflare client address is appropriate.
  const address=current.dev?'localhost':request.headers.get('CF-Connecting-IP')
  if (!address) return error('forbidden',403)
  const key=await digest(address)
  const shard=key.slice(0,2)
  const db=ledger(env,shard)
  if (!await db.allow(key)) return error('rate_limited',429)
  const auth={rpID:current.rpID,timeout:CEREMONY_SECONDS*1000}
  const pending={kind,displayName}
  let options
  if (kind==='register') {
    pending.id=crypto.randomUUID()
    options=await generateRegistrationOptions({
      ...auth,rpName:'Rhythm Haven',userName:displayName+' · '+pending.id.slice(0,8),
      userDisplayName:displayName,attestationType:'none',supportedAlgorithmIDs:ALGORITHMS,
      authenticatorSelection:{residentKey:'required',userVerification:'required'},
    })
    pending.handle=options.user.id
  } else options=await generateAuthenticationOptions({...auth,userVerification:'required'})
  pending.challenge=options.challenge
  await consume(request,env,current)
  const flow=token(shard)
  await db.begin(await digest(flow),pending)
  return reply({options},200,[setCookie(current,FLOW,flow,CEREMONY_SECONDS)])
}

async function verify(request,env,current,kind,{credential}) {
  const pending=await consume(request,env,current)
  if (pending?.kind!==kind) return error('ceremony_expired',401)
  const {id,response}=credential??{}
  if (typeof id!=='string' || !/^[A-Za-z0-9_-]{1,1364}$/.test(id) ||
      !response || typeof response.clientDataJSON!=='string' ||
      (kind==='register' && (typeof response.attestationObject!=='string' ||
        credential.clientExtensionResults?.credProps?.rk===false))) return failed()
  const shard=(await digest(id)).slice(0,2)
  const db=ledger(env,shard)
  const expected={
    response:credential,expectedChallenge:pending.challenge,expectedRPID:current.rpID,
    expectedOrigin:current.origin,requireUserVerification:true,
  }
  let verified
  const saved=kind==='login'?await db.credential(id):null
  try {
    if (decodeClientDataJSON(response.clientDataJSON).crossOrigin) return failed()
    if (kind==='register') {
      // The game never requests hardware identification or external PKI lookups.
      const attestation=decodeAttestationObject(isoBase64URL.toBuffer(response.attestationObject))
      if (attestation.get('fmt')!=='none') return failed()
      const result=await verifyRegistrationResponse({
        ...expected,requireUserPresence:true,supportedAlgorithmIDs:ALGORITHMS,
      })
      if (!result.verified || result.registrationInfo.credential.id!==id) return failed()
      const {credential:passkey,credentialDeviceType,credentialBackedUp}=result.registrationInfo
      verified={
        id,accountId:pending.id,displayName:pending.displayName,handle:pending.handle,
        publicKey:isoBase64URL.fromBuffer(passkey.publicKey),counter:passkey.counter,
        device:credentialDeviceType,backedUp:credentialBackedUp,
      }
    } else {
      if (!saved || response.userHandle!==saved.handle) return failed()
      const result=await verifyAuthenticationResponse({
        ...expected,credential:{id,counter:saved.counter,publicKey:isoBase64URL.toBuffer(saved.publicKey)},
      })
      if (!result.verified || result.authenticationInfo.credentialDeviceType!==saved.device) return failed()
      verified={id,counter:result.authenticationInfo.newCounter,backedUp:result.authenticationInfo.credentialBackedUp}
    }
  } catch { return failed() }
  const raw=token(shard)
  const issued=await db.issue(verified,await digest(raw),pending.expiresAt)
  if (!issued) return failed()
  if (issued.conflict) return error('already_registered',409)
  return reply(issued,200,[setCookie(current,SESSION,raw,SESSION_SECONDS),setCookie(current,FLOW)])
}

export default {
  async fetch(request,env) {
    const url=new URL(request.url)
    const route=url.pathname.slice(API.length)
    if (!url.pathname.startsWith(API) || !routes.has(route) || url.search) return error('not_found',404)
    if (request.method!=='POST') return error('method',405)
    const current=site(request,env)
    if (!current) return error('forbidden',403)
    const body=await readJson(request)
    if (!body) return error('invalid_request')
    try {
      if (route==='signout') {
        if (body.all!==undefined && typeof body.all!=='boolean') return error('invalid_request')
        await consume(request,env,current)
        await session(request,env,current,body.all?'all':'one')
        return reply({account:null},200,[setCookie(current,SESSION),setCookie(current,FLOW)])
      }
      const active=await session(request,env,current)
      if (route==='session') return reply(active??{account:null})
      if (active) return error('already_signed_in',409)
      const [kind,action]=route.split('/')
      if (action==='options') return await options(request,env,current,kind,body)
      return await verify(request,env,current,kind,body)
    } catch {
      // Keep identifiers, cookies and WebAuthn assertions out of diagnostics.
      return error('unavailable',503)
    }
  }
}

// Credential IDs are unique in their deterministic shard. Credential state,
// signature-counter updates and all sessions for that account share one DO.
export class HavenAccount extends DurableObject {
  constructor(ctx,env) {
    super(ctx,env)
    this.sql=ctx.storage.sql
    ctx.blockConcurrencyWhile(async()=>ctx.storage.transactionSync(()=>{
      this.sql.exec('CREATE TABLE IF NOT EXISTS schema_versions(version INTEGER PRIMARY KEY)')
      const {version}=this.sql.exec('SELECT COALESCE(MAX(version),0) AS version FROM schema_versions').one()
      if (version>1) throw Error('Unsupported identity schema')
      if (!version) this.sql.exec(`
        CREATE TABLE IF NOT EXISTS passkeys (
          id TEXT PRIMARY KEY, accountId TEXT UNIQUE NOT NULL, displayName TEXT NOT NULL,
          handle TEXT NOT NULL, publicKey TEXT NOT NULL, counter INTEGER NOT NULL,
          device TEXT NOT NULL, backedUp INTEGER NOT NULL, createdAt INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS sessions (
          hash TEXT PRIMARY KEY, accountId TEXT NOT NULL REFERENCES passkeys(accountId),
          expiresAt INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS active_user ON sessions(accountId,expiresAt);
        CREATE INDEX IF NOT EXISTS expired_sessions ON sessions(expiresAt);
        CREATE TABLE IF NOT EXISTS pending (
          hash TEXT PRIMARY KEY, expiresAt INTEGER NOT NULL, body TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS expired_flows ON pending(expiresAt);
        CREATE TABLE IF NOT EXISTS throttle (
          key TEXT PRIMARY KEY, expiresAt INTEGER NOT NULL, count INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS expired_windows ON throttle(expiresAt);
        INSERT INTO schema_versions VALUES(1);
      `)
    }))
  }

  // Reads enforce expiry immediately. Cleanup can be delayed by a restart
  // without extending a challenge or session. One wakeup serves each shard.
  async #schedule(when) {
    const due=await this.ctx.storage.getAlarm()
    if (due===null || due>when) await this.ctx.storage.setAlarm(when)
  }

  async alarm() {
    const now=Date.now()
    this.sql.exec('DELETE FROM pending WHERE expiresAt<=?',now)
    this.sql.exec('DELETE FROM throttle WHERE expiresAt<=?',now)
    this.sql.exec('DELETE FROM sessions WHERE expiresAt<=?',now)
    const {next}=this.sql.exec(`SELECT MIN(expiry) AS next FROM (
      SELECT MIN(expiresAt) AS expiry FROM pending
      UNION ALL SELECT MIN(expiresAt) FROM throttle
      UNION ALL SELECT MIN(expiresAt) FROM sessions
    )`).one()
    if (next!==null) await this.#schedule(next+30000)
  }

  allow(key) {
    const now=Date.now()
    this.sql.exec('DELETE FROM throttle WHERE expiresAt<=?',now)
    const row=this.sql.exec('SELECT count FROM throttle WHERE key=?',key).toArray()[0]
    if (row?.count>=30) return false
    this.sql.exec(`INSERT INTO throttle(key, expiresAt, count) VALUES (?, ?, 1)
      ON CONFLICT(key) DO UPDATE SET count=count+1`,key,now+60000)
    return true
  }

  async begin(hash,body) {
    const now=Date.now()
    this.sql.exec('DELETE FROM pending WHERE expiresAt<=?',now)
    const expiresAt=now+CEREMONY_SECONDS*1000
    this.sql.exec('INSERT INTO pending(hash,expiresAt,body) VALUES(?,?,?)',
      hash,expiresAt,JSON.stringify(body))
    await this.#schedule(expiresAt+30000)
  }

  consume(hash) {
    const row=this.sql.exec('SELECT body,expiresAt FROM pending WHERE hash=?',hash).toArray()[0]
    if (!row) return null
    this.sql.exec('DELETE FROM pending WHERE hash=?',hash)
    return row.expiresAt>Date.now()?{...JSON.parse(row.body),expiresAt:row.expiresAt}:null
  }

  credential(id) {
    return this.sql.exec('SELECT publicKey,counter,device,handle FROM passkeys WHERE id=?',id).toArray()[0]??null
  }

  async issue(verified,hash,deadline) {
    const now=Date.now()
    if (deadline<=now) return null
    const {id,counter,accountId,displayName,publicKey,handle,device,backedUp}=verified
    const result=this.ctx.storage.transactionSync(()=>{
      if (accountId) {
        const inserted=this.sql.exec(`INSERT INTO passkeys
          (id,accountId,displayName,handle,publicKey,counter,device,backedUp,createdAt)
          VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING`,
          id,accountId,displayName,handle,publicKey,counter,device,Number(backedUp),now)
        if (!inserted.rowsWritten) return {conflict:true}
      } else {
        // Another tab may have completed a newer signature while verification
        // was in flight. Authenticators with no counter consistently return 0.
        const updated=this.sql.exec(`UPDATE passkeys SET counter=?,backedUp=?
          WHERE id=? AND (counter<? OR (counter=0 AND ?=0))`,counter,Number(backedUp),id,counter,counter)
        if (!updated.rowsWritten) return null
      }
      const account=this.sql.exec('SELECT accountId AS id,displayName FROM passkeys WHERE id=?',id).one()
      const expiresAt=now+SESSION_SECONDS*1000
      this.sql.exec('DELETE FROM sessions WHERE expiresAt<=?',now)
      this.sql.exec(`DELETE FROM sessions WHERE hash IN (
        SELECT hash FROM sessions WHERE accountId=? ORDER BY expiresAt DESC LIMIT -1 OFFSET 7
      )`,account.id)
      this.sql.exec('INSERT INTO sessions(hash,accountId,expiresAt) VALUES(?,?,?)',hash,account.id,expiresAt)
      return {account,expiresAt}
    })
    if (result?.expiresAt) await this.#schedule(result.expiresAt+30000)
    return result
  }

  session(hash,operation) {
    const now=Date.now()
    const row=this.sql.exec(`SELECT p.accountId AS id,p.displayName,s.expiresAt FROM sessions s
      JOIN passkeys p ON p.accountId=s.accountId WHERE hash=? AND expiresAt>?`,hash,now).toArray()[0]
    if (!row) return null
    if (operation==='all') this.sql.exec('DELETE FROM sessions WHERE accountId=?',row.id)
    if (operation==='one') this.sql.exec('DELETE FROM sessions WHERE hash=?',hash)
    const {id,displayName,expiresAt}=row
    return {account:{id,displayName},expiresAt}
  }
}
