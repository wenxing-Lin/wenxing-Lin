(() => {
  const root = document.documentElement;
  const os = matchMedia('(prefers-color-scheme: dark)');
  const read = key => {try{return localStorage.getItem('wl-'+key)}catch{return null}};
  const save = (key,v) => {try{localStorage.setItem('wl-'+key,v)}catch{}};
  const query = new URLSearchParams(location.search);
  let theme = query.get('theme') || read('theme') || 'paper';
  if (!['paper','night','pine','auto'].includes(theme)) theme = 'paper';
  let serif = (query.get('serif') || read('serif')) === '1';
  function apply(){
    root.dataset.theme = theme==='auto' ? (os.matches?'night':'paper') : theme;
    root.classList.toggle('reading',serif);
    document.querySelectorAll('[data-color]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.color===theme));
    if(location.protocol==='file:'){
      for(const a of document.querySelectorAll('a[href*=".html"]')){
        if(!a.getAttribute('href').startsWith('https:') && a.protocol==='file:'){
          const dest = new URL(a.href);
          dest.searchParams.delete('theme');dest.searchParams.delete('serif');
          if(theme!=='paper')dest.searchParams.set('theme',theme);
          if(serif)dest.searchParams.set('serif','1');
          a.setAttribute('href',dest.pathname.split('/').pop()+dest.search+dest.hash);
        }
      }
    }
  }
  os.addEventListener('change',apply);
  apply();
  document.addEventListener('DOMContentLoaded',()=>{
    const btn = document.querySelector('#toggle'), menu = document.querySelector('#themes');
    apply();
    const show = open=>{menu.hidden=!open;btn.setAttribute('aria-expanded',open)};
    btn.onclick = ()=>show(menu.hidden);
    document.addEventListener('click',e=>{if(!btn.parentNode.contains(e.target))show(false)});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){show(false);btn.focus()}});
    btn.parentNode.addEventListener('focusout',e=>{if(e.relatedTarget&&!btn.parentNode.contains(e.relatedTarget))show(false)});
    menu.querySelectorAll('button').forEach(el=>el.onclick=()=>{theme=el.dataset.color;save('theme',theme);apply()});
    const toggle = menu.querySelector('input');
    toggle.checked=serif;
    toggle.onchange=()=>{serif=toggle.checked;save('serif',serif?'1':'0');apply()};
  });
})();
