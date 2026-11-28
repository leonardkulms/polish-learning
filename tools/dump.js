const fs=require('fs');const h=fs.readFileSync('index.html','utf8');
const s=h.match(/<script>\n\{\n([\s\S]*?)\nconst ROWS=\{\};/)[1];
const C=eval(s+';C');console.log(JSON.stringify(C));
