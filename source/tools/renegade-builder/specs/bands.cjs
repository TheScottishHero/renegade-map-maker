const fs=require('fs');
const moves=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const bands=[-12,-6,-3,1];
const out=moves.map((m,i)=>({node:m.node,x:m.x,y:m.y,z:bands[i%4]}));
fs.writeFileSync(process.argv[3],JSON.stringify(out)); console.log('bands', bands.join(' '), 'count', out.length);
