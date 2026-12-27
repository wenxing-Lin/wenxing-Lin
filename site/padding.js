// Coordinate check for a centered, 640 x 640 letterbox input.
(() => {
  const panel=document.getElementById('padding');
  if(!panel)return;
  panel.innerHTML=`
    <div class="pad-controls"><label>原图尺寸
      <select><option>1280 × 720</option><option>720 × 1280</option><option>1024 × 768</option><option>640 × 640</option></select></label>
      <button>还原示例</button>
    </div>
    <div class="pad-body">
    <svg viewBox="0 0 640 640" role="img" aria-label="补边后的 640 像素正方形，浅色阴影区域为补边">
      <defs><pattern id="hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="2" y1="0" x2="2" y2="12" stroke="var(--line)" stroke-width="4"/></pattern></defs>
      <rect width="640" height="640" fill="url(#hatch)"/>
      <rect class="picture" fill="var(--paper)" stroke="var(--muted)" stroke-width="2"/>
      <path class="guide" fill="none" stroke="var(--muted)" stroke-dasharray="6 7" stroke-width="2"/>
      <rect class="demo" fill="var(--accent)" fill-opacity=".08" stroke="var(--accent)" stroke-width="4"/>
      <circle r="9" fill="var(--accent)"/>
    </svg>
    <div><p>拖动滑块，移动检测框左上角。</p>
      <label>x<input type="range" step="1" aria-label="横坐标"></label>
      <label>y<input type="range" step="1" aria-label="纵坐标"></label>
      <dl aria-live="polite"></dl>
    </div></div>`;
  const find=s=>panel.querySelector(s);
  const [x,y]=panel.querySelectorAll('input');
  const source=find('select');
  function attrs(selector,attrs){
    for(const [key,value] of Object.entries(attrs))find(selector).setAttribute(key,value);
  }
  let s,l,t,w,h;
  function draw(){
    const u=+x.value,v=+y.value;
    attrs('circle',{cx:u,cy:v});
    attrs('.demo',{x:u,y:v});
    attrs('.guide',{d:'M0 '+v+'H'+u+'V0'});
    const val=n=>Number(n.toFixed(2));
    const data=[['缩放比例',s],['左、上补边',l+', '+t],['模型坐标','('+u+', '+v+')'],['原图坐标','('+val((u-l)/s)+', '+val((v-t)/s)+')']];
    find('dl').innerHTML=data.map(([k,val])=>'<dt>'+k+'</dt><dd>'+val+'</dd>').join('');
  }
  function setup(){
    const [a,b]=source.value.split(' × ').map(Number);
    s=640/Math.max(a,b);w=a*s;h=b*s;l=(640-w)/2;t=(640-h)/2;
    attrs('.picture',{x:l,y:t,width:w,height:h});
    attrs('.demo',{width:160,height:112});
    x.min=l;x.max=l+w-160;y.min=t;y.max=t+h-112;
    x.value=l+100;y.value=t+50;draw();
  }
  source.onchange=setup;
  find('button').onclick=()=>{source.selectedIndex=0;setup()};
  x.oninput=y.oninput=draw;
  setup();
})();
