import {provision} from './accounts.mjs';
const [email,role='recruiter']=process.argv.slice(2);try{const account=provision(email,role);console.log('Recruiter account created. Deliver the generated password privately; it will not be stored in plaintext.');console.log(JSON.stringify(account,null,2))}catch(e){console.error(e.message);process.exitCode=1}
