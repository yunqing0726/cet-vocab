/* node tools/build-frequency.js /private/verified-occurrences.json frequency_data.js 2026 */
'use strict';
const fs=require('node:fs'),{compile}=require('../vocab_upgrade.js');
const [input,output,year]=process.argv.slice(2);
if(!input||!output||!/^\d{4}$/.test(year||''))throw Error('Usage: node tools/build-frequency.js input.json output.js YYYY');
const data=compile(JSON.parse(fs.readFileSync(input,'utf8')),Number(year));
fs.writeFileSync(output,'/* Public aggregate vocabulary evidence; no raw exam text. */\nwindow.CET_FREQUENCY='+JSON.stringify(data,null,2)+';\n');
console.log(JSON.stringify({samples:data.papers.length,words:Object.keys(data.words).length,fullPapers:data.papers.filter(p=>p.scope==='full-paper').length}));
