const DEF={theme:'light',fs:16,reduce:false,hc:false};
const Theme={apply(){const s={...DEF,...Store.get('settings',{})};
document.documentElement.dataset.theme=s.theme;document.documentElement.style.setProperty('--fs',s.fs+'px');
document.body.classList.toggle('reduce',s.reduce);document.body.classList.toggle('hc',s.hc);document.body.dataset.hc=s.theme;return s},
save(p){Store.set('settings',{...DEF,...Store.get('settings',{}),...p});this.apply()}};
