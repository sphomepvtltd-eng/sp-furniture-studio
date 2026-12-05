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
const M = require('../js/engine.js').MATS();
const s1 = B.spec('Kitchen base 18 mm MDF, PU painted'); ok(s1 && s1.t === 18 && s1.board === 'MDF' && /PU/.test(s1.finish), 'spec read');
ok(B.matchMat(s1, M).id === 'm5' && B.matchMat(s1, M).exact, 'PU MDF matched to stock');
const s2 = B.spec('Wardrobe 18mm MR plywood carcass with laminate white finish'); const m2 = B.matchMat(s2, M); ok(m2 && m2.id === 'm3' && !m2.exact, 'MR ply laminate is a near match only');
ok(B.matchMat(B.spec('TV unit 16mm particle board'), M) === null, 'particle board not in stock');
ok(B.spec('Plain table') === null, 'no spec');
ok(B.propose(B.rowsFromText('1.3 Wardrobe 1800W x 2100H x 600D in 18mm MDF melamine white nos 2'))[0].W === 1800, 'suffix sizes with spec');
console.log(fails ? `${fails} failed` : 'BOQ checks passed'); process.exit(fails ? 1 : 0);
