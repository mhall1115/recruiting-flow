import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,chmodSync} from 'node:fs';
import {resolve} from 'node:path';
import {emptyWorkspace} from './workspace.mjs';
import {apply} from './domain.mjs';
let db;
function open(){if(!db){const dir=resolve(/*turbopackIgnore: true*/ process.env.FLOW_DATA_DIR||'data');mkdirSync(dir,{recursive:true,mode:0o700});chmodSync(dir,0o700);db=new DatabaseSync(resolve(dir,'flow.sqlite'));chmodSync(resolve(dir,'flow.sqlite'),0o600);db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS workspace (id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL)');db.prepare('INSERT OR IGNORE INTO workspace VALUES (1,?)').run(JSON.stringify(emptyWorkspace()))}return db}
export function read(){return JSON.parse(open().prepare('SELECT payload FROM workspace WHERE id=1').get().payload)}
export function transact(action){const d=open();d.exec('BEGIN IMMEDIATE');try{const out=apply(read(),action);d.prepare('UPDATE workspace SET payload=? WHERE id=1').run(JSON.stringify(out.state));d.exec('COMMIT');return out}catch(e){d.exec('ROLLBACK');throw e}}
export function mutate(fn){const d=open();d.exec('BEGIN IMMEDIATE');try{const s=read();const result=fn(s);d.prepare('UPDATE workspace SET payload=? WHERE id=1').run(JSON.stringify(s));d.exec('COMMIT');return {state:s,result}}catch(e){d.exec('ROLLBACK');throw e}}
