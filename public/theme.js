/* Themes: each sets the page's colour tokens. [light, dark] pairs follow the phone's mode unless Light or Dark is picked. */
window.HT_THEMES=[
 {id:'sunset',name:'Sunset pop',band:['#3b0a6b','#2a0750'],band2:['#5a1a9a','#4a1585'],acc:'#ff4d8d',on:'#ffffff',acc2:['#d61f69','#ff7aa8'],sun:'#ffb703',bg:['#faf5ff','#0f0a1a'],card:['#ffffff','#1a1229'],ink:['#1e1033','#f1eaf9'],mut:['#6e5f86','#a796c0'],line:['#ebe1f5','#2e2342'],soft:['#f6f0fc','#140e21']},
 {id:'lime',name:'Electric lime',band:['#111418','#0b0d10'],band2:['#262d35','#1f262d'],acc:'#c6f432',on:'#111418',acc2:['#4d7c0f','#c6f432'],sun:'#38bdf8',bg:['#f3f6ee','#0c0f0c'],card:['#ffffff','#171b17'],ink:['#111418','#eef3e6'],mut:['#5f6a5a','#9aa592'],line:['#e1e7d7','#283026'],soft:['#f2f5ec','#111511']},
 {id:'mango',name:'Ocean mango',band:['#1e3a8a','#172c6b'],band2:['#2b4fb3','#22408f'],acc:'#ff9f1c',on:'#1e1300',acc2:['#c2410c','#ffb44d'],sun:'#2ec4b6',bg:['#eef4ff','#0a0f1f'],card:['#ffffff','#141b30'],ink:['#0f1b3d','#e8eeff'],mut:['#5b6788','#97a3c4'],line:['#dbe4f7','#253050'],soft:['#f1f5ff','#0f162b']},
 {id:'berry',name:'Berry punch',band:['#831843','#62102f'],band2:['#a21f56','#831843'],acc:'#2dd4bf',on:'#062b26',acc2:['#0f766e','#5eead4'],sun:'#fbbf24',bg:['#fff1f5','#16080e'],card:['#ffffff','#22101a'],ink:['#3a0a1e','#fbe7ef'],mut:['#8a5a6c','#c39aab'],line:['#f5dbe5','#3a1f2c'],soft:['#fff5f8','#1b0b13']},
 {id:'bubble',name:'Bubblegum',band:['#ec4899','#9d174d'],band2:['#f472b6','#be185d'],acc:'#7c3aed',on:'#ffffff',acc2:['#7c3aed','#c4b5fd'],sun:'#22d3ee',bg:['#fdf2f8','#14070f'],card:['#ffffff','#21101b'],ink:['#3b0d2a','#fde7f3'],mut:['#8b5d78','#c99db5'],line:['#f8d9ea','#3a1d2e'],soft:['#fef6fa','#1a0a14']},
 {id:'midnight',name:'Midnight aqua',band:['#0b1026','#060914'],band2:['#1a2247','#141b3a'],acc:'#22d3ee',on:'#04222a',acc2:['#0e7490','#67e8f9'],sun:'#f472b6',bg:['#eef1fb','#070a16'],card:['#ffffff','#111630'],ink:['#0b1026','#e6eaff'],mut:['#5a6385','#9aa3c7'],line:['#dde2f3','#232a4a'],soft:['#f2f4fc','#0c1024']},
 {id:'forest',name:'Fresh forest',band:['#14532d','#0e3d21'],band2:['#1c6e3c','#165a31'],acc:'#facc15',on:'#2a2000',acc2:['#15803d','#86efac'],sun:'#fb7185',bg:['#f0fdf4','#08130c'],card:['#ffffff','#112017'],ink:['#0f2a1a','#e3f6ea'],mut:['#5a7565','#98b8a5'],line:['#d6eedd','#213b2b'],soft:['#f3fcf6','#0c1a11']},
 {id:'teal',name:'Classic teal',band:['#0b4a50','#08363a'],band2:['#0f5e65','#0b4a4f'],acc:'#ff6b4a',on:'#ffffff',acc2:['#e2492a','#ff8a6e'],sun:'#f2a900',bg:['#edf3f2','#081211'],card:['#ffffff','#122120'],ink:['#0f201f','#e5efed'],mut:['#566a68','#8ea4a1'],line:['#dbe6e4','#223533'],soft:['#f1f6f5','#0d1a19']}];
window.htApplyTheme=function(id,mode){
  const t=HT_THEMES.find(x=>x.id===id)||HT_THEMES[0],r=document.documentElement,ld=v=>Array.isArray(v)?`light-dark(${v[0]},${v[1]})`:v;
  for(const k of['band','band2','acc','on','acc2','sun','bg','card','ink','mut','line','soft'])r.style.setProperty('--'+k,ld(t[k]));
  if(mode==='light'||mode==='dark')r.setAttribute('data-theme',mode);else r.removeAttribute('data-theme');
  const dark=mode==='dark'||(mode!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=t.band[dark?1:0];
};
try{const s=JSON.parse(localStorage.getItem('ht2027-look')||'{}');htApplyTheme(s.theme,s.mode)}catch(e){htApplyTheme()}
