import crypto from 'node:crypto';
import readline from 'node:readline/promises';
import {stdin as input,stdout as output} from 'node:process';
const rl=readline.createInterface({input,output});
const password=await rl.question('Choose a strong admin password (input is hidden only in terminal history, not echoed by this script): ',{hideEchoBack:true});
rl.close();
if(password.length<14) { console.error('Use at least 14 characters.'); process.exit(1); }
const salt=crypto.randomBytes(16).toString('hex');
const hash=crypto.scryptSync(password,salt,64).toString('hex');
console.log(`scrypt$${salt}$${hash}`);
