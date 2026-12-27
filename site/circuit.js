// 5.系统相图/wenjie.m, Matlab_Chaos @ eac8ee4. Independent RK4 illustration.
(() => {
  'use strict';
  const root = document.querySelector('#circuit');
  if (!root) return;

  root.innerHTML = `
  <style>
    #circuit {
      --cp: var(--paper,#fff); --ci: var(--ink,#20262d);
      --cm: var(--muted,#626e7c); --cl: var(--line,#dce1e6);
      --ca: var(--accent,#e35322);
      --mono-c: "SFMono-Regular","Cascadia Mono",Consolas,monospace;
      --wash-c: color-mix(in srgb,var(--ci) 4%,var(--cp));
      color:var(--ci); background:var(--cp); font-size:14px;line-height:1.6;
      border:1px solid var(--cl); border-radius:16px; margin:28px auto;
      max-width:700px; min-width:0; box-sizing:border-box; container-type:inline-size;
    }
    #circuit * {box-sizing:border-box}
    #circuit .ct-head,#circuit .ct-mode,#circuit .ct-row,#circuit .ct-end,
    #circuit .ct-desc {display:flex;align-items:center;gap:10px}
    #circuit .ct-head {justify-content:space-between;padding:14px 17px}
    #circuit .ct-desc {font-size:15px; line-height:1.4; font-weight:600;gap:8px}
    #circuit .ct-desc svg {color:var(--ca);width:22px;height:22px}
    #circuit .ct-mode {gap:2px;background:var(--wash-c);border-radius:9px;padding:3px}
    #circuit button {
      appearance:none;cursor:pointer;color:var(--cm);background:transparent;
      padding:5px 11px;border:1px solid transparent;font:500 13px/20px system-ui;
      white-space:nowrap;border-radius:7px;min-width:0;min-height:0;margin:0;
    }
    #circuit button:hover {color:var(--ci)}
    #circuit button[aria-pressed=true] {
      color:var(--ci);background:var(--cp);border-color:var(--cl);
      box-shadow:0 1px 3px #0000000a;
    }
    #circuit :focus-visible {outline:2px solid var(--ca);outline-offset:2px}
    #circuit .ct-stage {
      border-block:1px solid var(--cl);
      background:radial-gradient(color-mix(in srgb,var(--cm) 13%,transparent) .7px,transparent .9px) center / 14px 14px;
    }
    #circuit canvas {display:block;width:100%;height:clamp(250px,55cqw,350px)}
    #circuit canvas[tabindex="0"] {touch-action:none;cursor:grab}
    #circuit canvas[tabindex="0"]:active {cursor:grabbing}
    #circuit .ct-hint {font-size:12px;line-height:1.6;text-align:center;color:var(--cm);padding:2px 8px 12px}
    #circuit .ct-row {padding:16px 18px 8px;gap:16px}
    #circuit label {font-size:13px;white-space:nowrap}
    #circuit output {font:600 14px var(--mono-c);color:var(--ca);margin-left:6px}
    #circuit input {appearance:none;flex:1; min-width:0; height:32px; padding:0; margin:0; accent-color:var(--ca);cursor:ew-resize;
      background:linear-gradient(to right,var(--ca) var(--pos,53.5%),var(--cl) 0) center / 100% 4px no-repeat}
    #circuit input::-webkit-slider-thumb {appearance:none;width:15px;height:15px;background:var(--ca);border-radius:50%;box-shadow:0 0 0 2px var(--cp)}
    #circuit input::-moz-range-thumb {width:15px;height:15px;background:var(--ca);border:2px solid var(--cp);border-radius:50%}
    #circuit .ct-reset {border-color:var(--cl);color:var(--ci)}
    #circuit .ct-reset:hover {background:var(--wash-c)}
    #circuit .ct-end {font:12px/1.8 var(--mono-c);color:var(--cm);justify-content:space-between;padding:0 18px 12px}
    #circuit details {color:var(--cm);font:inherit;padding:0 18px 14px;border:0;margin:0;font-size:13px;line-height:1.75}
    #circuit summary {cursor:pointer;user-select:none;width:fit-content}
    #circuit details[open] summary {margin-bottom:8px;color:var(--ci)}
    #circuit details a {color:inherit;text-decoration:underline;text-underline-offset:3px}
    @container (max-width:430px) {
      #circuit .ct-head {padding:10px 12px;gap:4px}
      #circuit .ct-desc {font-size:14px;gap:6px}
      #circuit button {font-size:12px;padding-inline:7px}
      #circuit .ct-row {padding-inline:13px;gap:9px;flex-wrap:wrap;justify-content:space-between}
      #circuit input {order:3;flex-basis:100%}
      #circuit .ct-end,#circuit details {padding-inline:13px}
      #circuit .ct-end {font-size:11px}
    }
    @container (max-width:292px) {
      #circuit .ct-desc svg {display:none}
      #circuit .ct-head {flex-wrap:wrap}
    }
  </style>
  <div class="ct-head">
    <div class="ct-desc">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
        <path d="M2 12h4l3-8 5 16 3-8h5" stroke-linejoin="round" stroke-linecap="round"/>
      </svg>电路相图
    </div>
    <div class="ct-mode" role="group" aria-label="选择投影">
      <button type="button" aria-pressed="true">三维轨迹</button>
      <button type="button" aria-pressed="false">二维投影</button>
    </div>
  </div>
  <div class="ct-stage">
    <canvas tabindex="0" aria-describedby="circuit-hint"></canvas>
    <div class="ct-hint" id="circuit-hint"></div>
  </div>
  <div class="ct-row">
    <label for="circuit-l">电感 L <output for="circuit-l">0.050</output></label>
    <input id="circuit-l" type="range" min="0.027" max="0.070" step="0.001" value="0.050">
    <button type="button" class="ct-reset">回到 0.035</button>
  </div>
  <div class="ct-end"><span>C = 0.13</span><span>t ∈ [4.99, 200]</span><span>RK4</span></div>
  <details><summary>参数与计算方法</summary>
    使用 <a href="https://github.com/wenxing-Lin/Matlab_Chaos/blob/eac8ee4ec42e0c5df1c4f6279aaee35c68679dea/5.系统相图/wenjie.m">wenjie.m</a>
    的三条方程，按状态向量的列序标为 y₁、y₂、y₃。初值为 (0.1, 0.1, 0.2)，
    源码中 L = 0.035，这里先展示 L = 0.050。浏览器用四阶龙格–库塔法从 t = 0 积分，
    步长 0.0025，每 0.01 取样，从第 500 点开始绘制。各轴独立缩放。与 MATLAB 的
    ode45 求解器存在数值差异，长时间轨迹可能分离。仅用于观察形态，不能据此判定混沌。
  </details>`;

  const pick = s => root.querySelector(s);
  const canvas = pick('canvas'), ctx = canvas.getContext('2d');
  const slider = pick('input'), hint = pick('.ct-hint');
  const buttons = Array.from(root.querySelectorAll('.ct-mode button'));
  const points = new Float64Array(19502 * 3);
  const initialAzimuth = -0.30, initialElevation = -0.16;
  let flat = false, azimuth = initialAzimuth, elevation = initialElevation, drag = null;
  let frame = 0, lastL;

  function simulate(L) {
    const dt = 0.0025;
    let a = 0.1, b = 0.1, x = 0.2, j = 0;
    const k1 = [], k2 = [], k3 = [], k4 = [];
    function rhs(a,b,x,k) {
      k[0] = -((1.3*x*x - x - 1.3)*a + b)/0.13;
      k[1] = a/L;
      k[2] = 2*x - 1.9*x*x*x + 1.7*a - 2*x*a;
    }
    for (let i = 1; i <= 80000; i++) {
      rhs(a,b,x,k1);
      rhs(a + dt*k1[0]/2, b + dt*k1[1]/2, x + dt*k1[2]/2, k2);
      rhs(a + dt*k2[0]/2, b + dt*k2[1]/2, x + dt*k2[2]/2, k3);
      rhs(a + dt*k3[0], b + dt*k3[1], x + dt*k3[2], k4);
      a += dt*(k1[0] + 2*k2[0] + 2*k3[0] + k4[0])/6;
      b += dt*(k1[1] + 2*k2[1] + 2*k3[1] + k4[1])/6;
      x += dt*(k1[2] + 2*k2[2] + 2*k3[2] + k4[2])/6;
      if (i >= 499*4 && i%4 === 0) {
        points[j++] = a;
        points[j++] = b;
        points[j++] = x;
      }
    }
  }

  function draw() {
    frame = 0;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(devicePixelRatio || 1, 2.5);
    if (lastL !== slider.value) {
      simulate(+slider.value);
      lastL = slider.value;
    }
    canvas.width = Math.round(w*scale);
    canvas.height = Math.round(h*scale);
    ctx.scale(scale,scale);
    const theme = getComputedStyle(root), color = key => theme.getPropertyValue('--c'+key).trim();
    ctx.font = '12px Consolas,monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const ca = Math.cos(azimuth), sa = Math.sin(azimuth);
    const ce = Math.cos(elevation), se = Math.sin(elevation);
    const sw = 0.86*(Math.abs(ca) + Math.abs(sa));
    const sh = sw*Math.abs(se) + 0.66*ce;
    const unit = Math.min((w-65)/(2*sw), (h-44)/(2*sh));
    const left = 40, wide = w-62, high = h-59;
    function project(u,v,z) {
      if (flat) return [left + (u+1)*wide/2, 21 + (1-z)*high/2];
      return [w/2 + unit*0.86*(ca*u + sa*v),
              h/2 + unit*(0.86*se*(sa*u - ca*v) - 0.66*ce*z)];
    }
    function line(p,q) {
      ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(...q); ctx.stroke();
    }
    ctx.strokeStyle = color('m');
    ctx.fillStyle = color('m');
    ctx.lineWidth = 1;
    for (let n=0; n<=5; n++) {
      const f = -1 + n*0.4;
      ctx.globalAlpha = n===0 || n===5 ? 0.34 : 0.14;
      if (flat) {
        const u = (n*10-22.5)/27.5, z = (n-2)*0.4;
        line(project(u,0,-1),project(u,0,1));
        if (n<5) line(project(-1,0,z),project(1,0,z));
        ctx.globalAlpha = 1;
        ctx.fillText(String(-30+n*10),project(u,0,-1)[0],h-24);
        if (n<5) ctx.fillText((1+n*0.5).toFixed(1),20,project(-1,0,z)[1]);
      } else {
        line(project(f,-1,-1),project(f,1,-1));
        line(project(-1,f,-1),project(1,f,-1));
      }
    }
    if (!flat) {
      for (const u of [-1,1]) for (const v of [-1,1]) {
        ctx.globalAlpha = 0.24;
        line(project(u,v,-1),project(u,v,1));
        if (elevation < 0) {
          line(project(u,-1,1),project(u,1,1));
          line(project(-1,v,1),project(1,v,1));
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = color('i');
    if (flat) {
      ctx.fillText('y₁',left+wide/2,h-9);
      ctx.fillText('y₃',20,15);
    } else {
      const labels = [];
      for (const [u,v,z,name] of [[1,0,0,'y₁'],[0,1,0,'y₂'],[0,0,1,'y₃']]) {
        const [px,py] = project(u,v,z), x=(px-w/2)/unit, y=(py-h/2)/unit;
        ctx.strokeStyle = color('m');
        line([43,42],[43+x*25,42+y*25]);
        const scale = Math.max(38,24/Math.max(0.05,Math.hypot(x,y)));
        let tx = 43+x*scale, ty = 42+y*scale;
        if (Math.hypot(x,y)<0.05) {tx=43;ty=61}
        for (const [lx,ly] of labels) {
          if (Math.abs(tx-lx)<16 && Math.abs(ty-ly)<13) ty += ty>=ly?14:-14;
        }
        labels.push([tx,ty]);
        ctx.fillText(name,tx,ty);
      }
    }
    ctx.beginPath();
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = color('a');
    ctx.lineJoin = 'round';
    for (let i=0; i<points.length; i+=3) {
      const p = project((points[i]+7.5)/27.5,(points[i+1]-15)/50,(points[i+2]-2)/1.25);
      if (!i) ctx.moveTo(...p);
      else ctx.lineTo(...p);
      if (i>0 && i%240===0) {
        ctx.globalAlpha = 0.14;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(...p);
      }
    }
    ctx.globalAlpha = 0.95;
    ctx.lineWidth = 1.75;
    ctx.stroke();
  }
  function schedule() {if (!frame) frame=requestAnimationFrame(draw)}
  function show(projected) {
    flat = projected;
    buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(Boolean(i)===flat)));
    canvas.tabIndex = flat ? -1 : 0;
    canvas.setAttribute('aria-label',flat?'状态 y₁、y₃ 的二维相图':'状态 y₁、y₂、y₃ 的三维相图');
    hint.textContent = flat?'沿 y₂ 轴投影，保留第一和第三个状态':'拖动或用方向键旋转视角';
    schedule();
  }
  buttons.forEach((btn,i)=>btn.addEventListener('click',()=>show(i===1)));
  function update() {
    pick('output').value = Number(slider.value).toFixed(3);
    slider.style.setProperty('--pos',((+slider.value-0.027)/0.043*100)+'%');
    schedule();
  }
  slider.addEventListener('input',update);
  pick('.ct-reset').addEventListener('click',()=>{
    slider.value='0.035'; azimuth=initialAzimuth; elevation=initialElevation; update();
  });
  function rotate(dx,dy) {
    azimuth += dx;
    elevation = Math.max(-1.4,Math.min(1.4,elevation+dy));
    schedule();
  }
  canvas.addEventListener('pointerdown',event=>{
    if (flat || !event.isPrimary || event.button!==0) return;
    drag = event;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove',event=>{
    if (flat || !drag || drag.pointerId!==event.pointerId) return;
    rotate((event.clientX-drag.clientX)*0.009,(event.clientY-drag.clientY)*0.009);
    drag=event;
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null});
  canvas.addEventListener('keydown',event=>{
    const delta = {ArrowLeft:[-0.12,0],ArrowRight:[0.12,0],ArrowUp:[0,-0.12],ArrowDown:[0,0.12]}[event.key];
    if (!flat && delta) {event.preventDefault();rotate(...delta)}
  });
  new ResizeObserver(schedule).observe(canvas);
  const themeChanges = new MutationObserver(schedule);
  for (const el of [document.documentElement, document.body]) themeChanges.observe(el,{attributes:true});
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change',schedule);
  const selectedL = +new URLSearchParams(location.search).get('L');
  if (selectedL >= 0.027 && selectedL <= 0.070) {
    slider.value = selectedL;
    update();
    show(true);
  } else {
    show(false);
  }
})();
