# Rhythm Haven · Keeper accounts

## Play on this computer

Run `npm run haven` from the repository root and open [Rhythm Haven on localhost](http://localhost:5173/?localRooms). Create or join a room, choose Rhythm Haven and open the account panel. Register a nickname and a passkey, then choose a keeper name and outfit. The portrait can be edited later through **Character**. To return, choose **Sign in with a passkey**. A nickname can be shared by multiple people. Choosing the saved passkey selects the account.

The [WebAuthn relying party rules](https://www.w3.org/TR/webauthn-3/#relying-party-identifier) require a domain. Use `localhost` for passkeys. The old `127.0.0.1` address and builds opened from disk retain guest play. The browser also needs a compatible authenticator and support for the JSON credential helpers. The game never asks for a password or receives the authenticator's private key.

**Keep the passkey and the development database.** Each account has one discoverable credential. Losing access to it can strand the character. There is no recovery or second-key enrollment yet. Sign-out revokes the current session. **On all devices** revokes every active session for that account. A passkey itself remains registered. The game stores no email address, contact list or payment data.

The [public game](https://geekiie.github.io/super-saiyan-gogeta/) accepts guests. The passkey register is local to development. A guest can choose a character name without changing the lobby nickname used to retrieve the browser save. Signing out restores that guest’s appearance. The room sends the selected six-digit look with travel updates. Account identifiers and private song libraries stay separate.

## Development boundary

[The local host](../../tools/haven/accountHost.js) bundles the [service](../../server/haven-service.js) in a dedicated Miniflare Worker. The [local HTTP handler](../../tools/dev.js) forwards requests to the service on the page origin. The Worker binds `HAVEN_ORIGIN` to that exact localhost origin including the configured port. Origin changes select a different identity namespace. Keep the port stable when returning to local saves.

Local SQLite data lives under `.wrangler/state/haven-accounts`, which Git ignores. The other games keep their existing Workers and room behavior. The character and account bindings are separate SQLite Durable Object classes. Local account service requests can reach their bindings but the host rejects outbound fetches.

The [account endpoint](../../server/haven-account.js) accepts same-origin JSON POSTs up to 16 KiB with no query parameters. Include the browser's same-origin cookies. Each response is private and noncacheable. The endpoint returns machine-readable errors and omits submitted data from diagnostics.

| Relative to `/haven/account/` | JSON body | Successful response |
| --- | --- | --- |
| `register/options` | `{displayName}` | `{options}` with a random user handle and discoverable credential required |
| `login/options` | `{}` | `{options}` without a username lookup |
| `register/verify` or `login/verify` | `{credential}` from `PublicKeyCredential.toJSON()` | `{account:{id,displayName},expiresAt}` with epoch milliseconds |
| `session` | `{}` | Current account and expiry or `{account:null}` |
| `signout` | `{}` or `{all:true}` | `{account:null}` |

The account name is NFC-normalized and trimmed, spans 1–32 Unicode code points, excludes control, format and surrogate characters, and must include a visible base. The server assigns a random UUID separately from the display name, passkey handle, lobby player and keeper ID. Authenticated character requests resolve the current account on every request via `havenIdentity`. The expected `accountId` in the body protects against a second tab switching accounts midway through a request. The authenticated ID selects the keeper store. Character changes and replay validation are defined in [the character service](../../server/haven-character.js).

## Persistence and verification

- [SimpleWebAuthn server](https://simplewebauthn.dev/docs/packages/server) validates registration and sign-in with exact origin and relying party ID, user presence and user verification. This endpoint accepts ES256 and RS256 passkeys and requests anonymous attestation. Login also checks the discoverable user handle, registered credential, signature counter and device class. The game requests no hardware-identifying attestation or metadata service.
- Registration and sign-in share a browser-bound, one-use challenge with a two-minute lifetime. Beginning a second request invalidates the previous browser transaction. Start again if a second tab has taken over. The local service accepts up to 30 new ceremonies in a minute across all local clients. It returns HTTP 429 above that limit.
- Cookie values contain a routing byte and 31 random bytes. The server stores digests, never raw bearer values. Secure, HttpOnly, SameSite=Strict cookies are host-only. The localhost paths are `/haven/account/` for the challenge and `/haven/` for the session. Cookie and server expiry are both seven days for each session, with a limit of eight active sessions per account. No passkey or session token enters room messages, URL fragments or local storage.
- The credential ID deterministically selects one of 256 logical shards per site. Each shard enforces credential uniqueness and groups the owning account and its sessions. The [SQLite transaction API](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/#transactions) guards the signature-counter update and new session together. An authenticator consistently returning zero can use independent one-use challenges. Revocation across devices is a single SQL statement.
- The schema has an explicit version table. A newer unsupported version fails closed. Expiry is checked during reads. A per-shard [alarm](https://developers.cloudflare.com/durable-objects/api/alarms/) removes expired challenges, request counts and session digests. Cleanup can run late without extending access. A restarted Worker still consults the persisted expiry.

## Verification

From PowerShell in the repository root run the following.

```powershell
$env:HAVEN_BROWSER_ACCOUNTS = '1'
node --test server/haven-account.test.js
node tools/haven/lookRegister.js
```

[The integration test](../../server/haven-account.test.js) starts temporary local Workers and Chrome with isolated virtual authenticators. It checks origin handling, bounded input, expiry, a simultaneous verification race, equal names in independent accounts, cross-account isolation, character persistence, local Worker restarts, individual and global sign-out, and a fresh login after expiry. It advances the recorded session expiry in the disposable SQLite database to avoid waiting a week. It never reads the development database or real passkeys. The browser test also runs with `HAVEN_BROWSER_RECORDS=1`. The remaining test groups run with plain `npm test`.

In the separate timed cleanup check, a registration was left unfinished for 158 seconds. Submitting the old transaction to the Worker returned HTTP 401 with `ceremony_expired`. After shutdown the test database had no pending transactions or throttle records. The combined account, character and passport suite passed 13 checks with `HAVEN_BROWSER_PASSPORT=1` and `HAVEN_BROWSER_ACCOUNTS=1`. These runs used software authenticators on loopback.

The [outfitter check](../../tools/haven/lookRegister.js) uses a disposable localhost Worker and two clean Chrome profiles with a virtual passkey. The first profile created and edited a keeper, discarded an edit, and signed out to the original guest. The second profile restored the saved portrait and revision 3 without an extra write. This measures appearance persistence. Full journal synchronization remains separate.

## What the journal restores

The [chapter binding](../../game/haven/chapters.js) selects a separate local book for each keeper ID. Existing nickname keys belong to guests. A verified personal rescue or full-combo clear follows the returning keeper. For older records, an SS+ mastery proves both conditions occurred in one performance. A full combo recorded as the best attempt is insufficient because the hart might have escaped. Team rescue can advance the local narrative without granting personal credit. These story flags never authorize competitive rewards.

A live install saves the latest accepted character revision even when the story flags stay the same. A reply to a replaced view cannot replace the new book. An attempt begun while the register is reconnecting can use its previous account ID as an expectation. The Worker still verifies the session on both requests. No identity data crosses the game socket.

## Before production

Establish a dedicated first-party HTTPS origin and its own storage namespace. Keep passkey registration, sign-in and gameplay behind that origin. Block cross-origin framing, review the live update trust boundary, harden request throttling and audit retention and deletion procedures. Treat the development machine and its other localhost services as trusted. Cookies do not isolate ports. Do not allow arbitrary third-party content on this identity origin.

Recovery, additional credentials, key replacement, account deletion, shared-world socket identity, device testing, restore drills and production security review remain open. A successfully verified passkey identifies a returning account. It does not establish that a submitted replay was performed by a human.
