// Course data straight from index.html: {C, RD, GL, RQ, WT, CN, ROWS}
const fs = require('fs');
const path = require('path');
module.exports = function load(file = path.join(__dirname, '..', 'index.html')) {
  const html = fs.readFileSync(file, 'utf8');
  const s = html.match(/<script>\n\{\n([\s\S]*?\nconst ROWS=\{\};[^\n]*)/)[1];
  return eval(s + ';({C,RD,GL,RQ,WT,CN,ROWS})');
};
