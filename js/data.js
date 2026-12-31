'use strict';
const G = window.G = {};
G.rupee = n => (n < 0 ? '-₹' : '₹') + Math.abs(Math.round(n)).toLocaleString('en-IN');

// id, name, Hindi, purchase price, default selling price (MRP), colour, shape, minimum shop level, needs fridge
G.PRODUCTS = [
  ['parle','Parle-G','पारले-जी',8,10,'#e8b923','packet',0],
  ['maggi','Maggi','मैगी',12,14,'#f4d000','packet',0],
  ['kurkure','Kurkure','कुरकुरे',8,10,'#ef6c00','bag',0],
  ['lays','Lays','लेज़',16,20,'#fbc02d','bag',0],
  ['dairymilk','Dairy Milk','डेयरी मिल्क',32,40,'#4a1a7a','bar',0],
  ['biscuit','Biscuits','बिस्कुट',24,30,'#b5651d','packet',0],
  ['bread','Bread','ब्रेड',32,40,'#d9a066','box',0],
  ['soap','Soap','साबुन',28,36,'#26a69a','bar',0],
  ['atta','Atta 1kg','आटा',46,58,'#c8a165','sack',0],
  ['dal','Dal 1kg','दाल',95,118,'#e0932f','sack',0],
  ['amul','Amul Milk','अमूल दूध',29,34,'#1e88e5','carton',0,true],
  ['mother','Mother Dairy Milk','मदर डेयरी',28,33,'#3949ab','carton',0,true],
  ['coke','Coca-Cola','कोका-कोला',32,40,'#c62828','bottle',0,true],
  ['pepsi','Pepsi','पेप्सी',31,40,'#1565c0','bottle',0,true],
  ['rice','Rice 1kg','चावल',60,78,'#eee8d5','sack',1],
  ['oil','Cooking Oil 1L','तेल',132,158,'#f9a825','bottle',1],
  ['eggs','Eggs (6)','अंडे',36,48,'#bcaaa4','box',1],
  ['shampoo','Shampoo','शैम्पू',72,98,'#8e24aa','bottle',1],
  ['fruits','Fruits 1kg','फल',68,100,'#d84315','fruit',1],
  ['veg','Vegetables 1kg','सब्ज़ी',30,48,'#43a047','fruit',1]
].map(a => ({id:a[0],name:a[1],hi:a[2],cost:a[3],mrp:a[4],color:a[5],shape:a[6],level:a[7],cold:!!a[8]}));
G.P = Object.fromEntries(G.PRODUCTS.map(p => [p.id, p]));

G.LEVELS = [
  {name:'Kirana Shop', w:8,  d:7,  units:5,  cost:0,      rent:60,   crowd:4},
  {name:'General Store', w:11, d:9,  units:9,  cost:5000,   rent:250,  crowd:6},
  {name:'Mini Mart', w:14, d:11, units:15, cost:25000,  rent:900,  crowd:9},
  {name:'Supermarket', w:18, d:14, units:24, cost:100000, rent:2500, crowd:13},
  {name:"Bharat Mega Mart", w:22, d:16, units:34, cost:400000, rent:7000, crowd:18}
];
G.CAP = 10;               // units per shelf slot
G.WAGE = {cashier:200, stocker:150};

G.fresh = () => ({
  v:1, money:1000, day:1, time:9*60, income:0, expense:0, rep:20, served:0, todayServed:0, lifetime:0,
  level:0, pos:false, soundbox:false, decor:false, cashier:false, stocker:0, loan:0,
  godown:{biscuit:2, soap:2}, orders:[], cartons:[],
  prices:Object.fromEntries(G.PRODUCTS.map(p => [p.id, p.mrp])),
  units:[
    {type:'shelf', slots:[['parle',8],['maggi',6],['kurkure',6],['lays',4],['biscuit',4],['bread',3]].map(([pid,qty])=>({pid,qty}))},
    {type:'shelf', slots:[['atta',3],['soap',3],['dairymilk',3],[null,0],[null,0],[null,0]].map(([pid,qty])=>({pid,qty}))}
  ]
});

G.settings = {quality:'medium', sound:true};
G.store = {
  get(k){ try { return JSON.parse(localStorage.getItem(k)); } catch(e) { return null; } },
  set(k,v){ try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch(e) { return false; } },
  del(k){ try { localStorage.removeItem(k); } catch(e) {} }
};
G.KEY = 'apnaMartSave_v1';
