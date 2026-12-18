import {mkdirSync,existsSync,writeFileSync,renameSync,readdirSync,unlinkSync} from 'node:fs';
import {resolve} from 'node:path';
import {snapshot} from './workspace.mjs';
export function dailyBackup(s,dir=process.env.FLOW_DATA_DIR||'data',date=new Date()){const root=resolve(dir,'backups');mkdirSync(root,{recursive:true,mode:0o700});const f=date.toISOString().slice(0,10)+'.json',p=resolve(root,f);if(existsSync(p))return false;const tmp=p+'.tmp-'+process.pid;writeFileSync(tmp,JSON.stringify(snapshot(s)),{mode:0o600});renameSync(tmp,p);const entries=readdirSync(root).filter(x=>/^\d{4}-\d{2}-\d{2}\.json$/.test(x)).sort();for(const old of entries.slice(0,-14))unlinkSync(resolve(root,old));return true}
