// Separate encrypted integration table in the existing SQLite database.
// Never include this table in workspace snapshots or expose its contents in API responses.
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,readFileSync,writeFileSync,chmodSync} from 'node:fs';
import {resolve} from 'node:path';
import {randomBytes,createCipheriv,createDecipheriv,createHmac} from 'node:crypto';
let db,dbPath;
function directory(){return resolve(/*turbopackIgnore: true*/ process.env.FLOW_DATA_DIR||'data')}
function open(){const dir=directory(),path=resolve(dir,'flow.sqlite');if(dbPath!==path){db?.close();mkdirSync(dir,{mode:0o700,recursive:true});chmodSync(dir,0o700);db=new DatabaseSync(path);chmodSync(path,0o600);db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS integrations_private (id TEXT PRIMARY KEY,payload BLOB NOT NULL)');dbPath=path}return db}
function key(){if(process.env.FLOW_INTEGRATION_MASTER_KEY){const master=Buffer.from(process.env.FLOW_INTEGRATION_MASTER_KEY,'base64url');if(master.length!==32||!process.env.FLOW_RECRUITER_ID)throw Error('Invalid integration encryption configuration');return createHmac('sha256',master).update('RecruitingFlow:'+process.env.FLOW_RECRUITER_ID).digest()}const dir=directory();mkdirSync(dir,{recursive:true,mode:0o700});const path=resolve(dir,'integrations.key');try{writeFileSync(path,randomBytes(32),{flag:'wx',mode:0o600})}catch(e){if(e.code!=='EEXIST')throw e}chmodSync(path,0o600);return readFileSync(path)}
function seal(id,value){const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key(),iv);c.setAAD(Buffer.from(id));const body=Buffer.concat([c.update(JSON.stringify(value)),c.final()]);return Buffer.concat([iv,c.getAuthTag(),body])}
function unseal(id,value){const b=Buffer.from(value),c=createDecipheriv('aes-256-gcm',key(),b.subarray(0,12));c.setAAD(Buffer.from(id));c.setAuthTag(b.subarray(12,28));return JSON.parse(Buffer.concat([c.update(b.subarray(28)),c.final()]).toString())}
export function getRecord(id){const row=open().prepare('SELECT payload FROM integrations_private WHERE id=?').get(id);return row?unseal(id,row.payload):null}
export function changeRecord(id,fn){const d=open();d.exec('BEGIN IMMEDIATE');try{const current=getRecord(id),next=fn(current);if(next===null)d.prepare('DELETE FROM integrations_private WHERE id=?').run(id);else if(next!==undefined)d.prepare('INSERT INTO integrations_private VALUES (?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload').run(id,seal(id,next));d.exec('COMMIT');return next}catch(e){d.exec('ROLLBACK');throw e}}
export function putRecord(id,value){return changeRecord(id,()=>value)}
export const connection=id=>getRecord('connection:'+id);
export const changeConnection=(id,fn)=>changeRecord('connection:'+id,fn);
export const setConnection=(id,v)=>putRecord('connection:'+id,v);
export const mailProvider=()=>getRecord('mail-provider')?.id||'outlook';
export function selectMailProvider(id){if(!['outlook','gmail'].includes(id))throw Error('Invalid mailbox provider');putRecord('mail-provider',{id})}
