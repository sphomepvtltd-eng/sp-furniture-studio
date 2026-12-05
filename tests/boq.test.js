/* BOQ reader tests: node tests/boq.test.js */
const B = require('../js/boq.js');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } };
const text = `1.1 Bedroom wardrobe 1800 x 600 x 2400 mm, melamine finish  nos 2
1.2 Kitchen base cabinet with granite top   Lm 3.6
1.3 Kitchen wall cabinets 600mm deep 3000 mm long  Lm 3
1.4 3 seater sofa, fabric upholstered  nos 1
1.5 Office table 1500 x 750 mm with MS steel legs  nos 4
1.6 Ceiling painting with emulsion  sqft 1200
1.7 Pantry cupboard W 600 D 560 H 2100  nos 1
1.8 TV console 6' x 1.5'  nos 1
1.9 Queen bed 5' x 6.5' steel frame  nos 2`;
const P = B.propose(B.rowsFromText(text));
const by = r => P.find(p => p.ref === r);
ok(by('1.1').type === 'wardrobe' && by('1.1').W === 1800 && by('1.1').D === 600 && by('1.1').H === 2400 && by('1.1').qty === 2, 'wardrobe 3D size and qty ' + JSON.stringify(by('1.1')));
ok(by('1.2').type === 'base' && by('1.2').W === 3600 && by('1.2').qty === 1, 'base by running metre ' + JSON.stringify(by('1.2')));
ok(by('1.3').type === 'wall' && by('1.3').W === 3000, 'wall cabinets length ' + JSON.stringify(by('1.3')));
ok(by('1.4').type === 'up_sofa' && by('1.4').seats === 3, 'sofa seats');
ok(by('1.5').type === 'st_table' && by('1.5').W === 1500 && by('1.5').D === 750 && by('1.5').qty === 4, 'table ' + JSON.stringify(by('1.5')));
ok(by('1.6').type === 'skip' && !by('1.6').on, 'painting skipped');
ok(by('1.7').type === 'pantry' && by('1.7').W === 600 && by('1.7').D === 560 && by('1.7').H === 2100, 'labelled sizes ' + JSON.stringify(by('1.7')));
ok(by('1.8').type === 'tv' && Math.abs(by('1.8').W - 1829) < 2 && Math.abs(by('1.8').D - 457) < 2, 'feet sizes ' + JSON.stringify(by('1.8')));
ok(by('1.9').type === 'st_bed' && Math.abs(by('1.9').W - 1524) < 2 && by('1.9').qty === 2, 'bed feet ' + JSON.stringify(by('1.9')));
const csv = 'Item No,Description,Unit,Qty,Rate\n1,Kitchen pantry cupboard 900x600x2100,nos,1,\n2,Floor tiling,sqft,500,\n';
const T = B.propose(B.rowsFromTable(B.parseCSV(csv)));
ok(T.length === 2 && T[0].type === 'pantry' && T[0].W === 900 && T[0].H === 2100 && T[1].type === 'skip', 'csv table ' + JSON.stringify(T));
console.log(fails ? `${fails} failed` : 'BOQ checks passed'); process.exit(fails ? 1 : 0);
