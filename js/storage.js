const Store={get(k,d){try{const v=localStorage.getItem('dh_'+k);return v?JSON.parse(v):d}catch(e){return d}},
set(k,v){try{localStorage.setItem('dh_'+k,JSON.stringify(v));return true}catch(e){return false}}};
