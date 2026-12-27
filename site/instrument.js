/* Kinetic objects — self-contained WebGL2, with a Canvas 2D wireframe fallback. */
(() => {
  'use strict'
  const panel = document.getElementById('instrument')
  if (!panel || panel.querySelector('canvas')) return

  const models = JSON.parse(document.getElementById('models').textContent)
  const works = [
    {key:'model', name:'模型结构'},
    {key:'wave', name:'波面', en:'Wave field', control:'振幅', min:0, max:2, step:.01, value:1, yaw:-.28, pitch:.45},
    {key:'lorenz', name:'洛伦兹', en:'Lorenz attractor', control:'参数 ρ', min:25, max:47, step:.1, value:28, yaw:.63, pitch:-.11}
  ]
  const icon = d => '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="'+d+'"/></svg>'
  const play = '<svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="currentColor"><path d="M6 3 L21 12 6 21Z"/></svg>'
  const pause = '<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M5 3 H10 V21 H5 Z M14 3 H19 V21 H14 Z"/></svg>'
  panel.innerHTML = `
    <div class="ins-tools">
      <div class="ins-selector" role="group" aria-label="切换作品">
        ${works.map((w,i) => '<button type="button" aria-pressed="false"><span>0'+(i+1)+'</span>'+w.name+'</button>').join('')}
      </div>
      <label class="ins-param"><span></span><input type="range" aria-label="参数"><output></output></label>
    </div>
    <div id="network"></div>
    <div class="ins-stage">
      <canvas tabindex="0" role="img" aria-describedby="ins-instructions"></canvas>
      <span id="ins-instructions">可拖动或使用方向键旋转，空格键切换播放。</span>
      <span class="ins-caption" aria-live="polite"></span>
      <button type="button" class="ins-save" title="导出 PNG" aria-label="导出 PNG">${icon('M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4')} PNG</button>
      <span class="ins-help">${icon('M3 12h18m-4-4 4 4-4 4M7 8l-4 4 4 4')} 拖动旋转</span>
      <div class="ins-transport">
        <button type="button" class="ins-reset" title="复位" aria-label="复位">${icon('M4 5v5h5M4.5 10a8 8 0 1 1 .7 6')}</button>
        <button type="button" class="ins-play"></button>
      </div>
    </div>`
  const $ = s => panel.querySelector(s)
  const buttons = [...panel.querySelectorAll('.ins-selector button')]
  const slider = $('input'), toggle = $('.ins-play'), stage = $('.ins-stage')
  const network=$('#network')
  buttons[0].hidden=!models.length
  if(!models.length)buttons.slice(1).forEach((b,i)=>b.querySelector('span').textContent='0'+(i+1))
  let canvas = $('canvas')
  const {cos, sin, exp} = Math
  const clamp = (x,min,max) => Math.max(min,Math.min(max,x))
  let index, yaw, pitch, time, amount, work, path, surface
  let gl, ctx, program, vertexBuffer, elementBuffer, uniforms
  let dirty = true, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches
  let visible = true, pointer = null, frame = 0, last = 0

  function mesh(m,n,fn) {
    const vertices = new Float32Array((m+1)*(n+1)*8)
    const triangles = new Uint16Array(m*n*6)
    let offset = 0, k = 0
    for (let i=0;i<=m;i++) for (let j=0;j<=n;j++) {
      const a = i*(n+1)+j
      vertices.set(fn(i/m,j/n), offset)
      offset += 8
      if (i<m && j<n) {
        triangles.set([a,a+1,a+n+1, a+n+1,a+1,a+n+2],k)
        k += 6
      }
    }
    return {vertices,triangles,m,n}
  }
  function wave() {
    return mesh(180,160,(u,v)=>[(u-.5)*6.4,0,(v-.5)*5,0,1,0,u,v])
  }
  function height(x,z) {
    const a=x+.72*sin(1.3*z+time*.72)
    return amount*(.24*sin(2.7*a+.72*time+z)+.17*cos(z*3-time+a)
      +1.18*exp(-.64*(a*a+(z+.48)*(z+.48)))-.24+.14*cos(a*4+z*2-time*.55))
  }
  function lorenz(rho) {
    const count=46000
    const p = new Float32Array(count*8)
    let x=.1, y=0, z=10, minZ=1e4, maxZ=0, radius=0
    // Midpoint integration with a fixed time step, after the initial transient.
    const dt=.004, b=8/3
    for (let i=-1800;i<count;i++) {
      const a=x+.5*dt*10*(y-x), c=y+.5*dt*(x*(rho-z)-y), d=z+.5*dt*(x*y-b*z)
      x+=dt*10*(c-a)
      y+=dt*(a*(rho-d)-c)
      z+=dt*(a*c-b*d)
      minZ=i<0?minZ:Math.min(minZ,z)
      maxZ=i<0?maxZ:Math.max(maxZ,z)
      if (i>=0) p.set([x,z,y,0,0,0,i/count,0],i*8)
    }
    const center=(minZ+maxZ)/2
    for (let i=0;i<count*8;i+=8) {
      p[i+1]-=center
      radius=Math.max(radius,Math.hypot(p[i],p[i+1],p[i+2]))
    }
    for (let i=0;i<count*8;i+=8) for (let j=0;j<3;j++) p[i+j]*=3.88/radius
    return p
  }

  const vsrc = `#version 300 es
    precision highp float;
    layout(location=0) in vec3 point;
    layout(location=1) in vec3 radial;
    layout(location=2) in vec2 uv;
    uniform highp int mode;
    uniform float amount, tick;
    uniform vec2 range;
    uniform mat3 view;
    out vec3 normal, pos;
    out vec2 tex;
    float surface(float x, float z) {
      float a=x+.72*sin(1.3*z+tick*.72);
      return amount*(.24*sin(2.7*a+.72*tick+z)+.17*cos(z*3.-tick+a)
        +1.18*exp(-.64*(a*a+(z+.48)*(z+.48)))-.24+.14*cos(a*4.+z*2.-tick*.55));
    }
    void main(){
      vec3 p=point;
      vec3 n=radial;
      if (mode==1) {
        p.y=surface(p.x,p.z);
        n=normalize(vec3(p.y-surface(p.x+.015,p.z),.015,p.y-surface(p.x,p.z+.015)));
      }
      pos=view*p;
      tex=uv;
      normal=view*n;
      gl_Position=vec4(pos.xy*range,-pos.z*.1,1.);
    }`
  const fsrc = `#version 300 es
    precision highp float;
    uniform highp int mode;
    uniform float tick;
    in vec3 normal, pos;
    in vec2 tex;
    out vec4 color;
    float grain() {
      vec3 p=fract(gl_FragCoord.xyx*.1031);
      p+=dot(p,p.yzx+33.33);
      return fract((p.x+p.y)*p.z);
    }
    void main(){
      if(mode==2){
        float trail=exp(-fract(tick*.03+.38-tex.x)*240.);
        vec3 tint=mix(vec3(.49,.73,.90),vec3(1.,.94,.81),smoothstep(-2.,2.,pos.z));
        color=vec4(mix(tint,vec3(1.,.25,.02),smoothstep(.0,.25,trail)),.18+.74*trail);
        return;
      }
      vec3 n=normalize(normal);
      vec3 rgb;
      {
        float f=tex.y*84.;
        float line=1.-smoothstep(.0,max(fwidth(f)*1.45,.07),abs(fract(f+.5)-.5));
        float light=clamp(.54+.58*dot(n,normalize(vec3(-.44,.83,.42))),.24,1.);
        vec3 copper=mix(vec3(.91,.13,.018),vec3(1.,.80,.54),smoothstep(-.45,1.5,pos.y));
        rgb=vec3(.055,.046,.041)+light*(.036+line*1.22)*copper;
      }
      color=vec4(rgb+(grain()-.5)*.025,1.);
    }`

  function setupGL() {
    gl=canvas.getContext('webgl2',{alpha:false,antialias:true})
    if (!gl) return false
    const shader=(type,source)=>{
      const sh=gl.createShader(type)
      gl.shaderSource(sh,source)
      gl.compileShader(sh)
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh))
      return sh
    }
    program=gl.createProgram()
    gl.attachShader(program,shader(gl.VERTEX_SHADER,vsrc))
    gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fsrc))
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    uniforms=Object.fromEntries(['mode','amount','tick','range','view'].map(k=>[k,gl.getUniformLocation(program,k)]))
    vertexBuffer=gl.createBuffer()
    elementBuffer=gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elementBuffer)
    for (const [i,size,offset] of [[0,3,0],[1,3,12],[2,2,24]]) {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i,size,gl.FLOAT,false,32,offset)
    }
    gl.clearColor(.063,.064,.064,1)
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
    return true
  }
  function geometry(){
    if (index===2) path=lorenz(amount)
    else surface=wave()
    if (!gl) return
    gl.bufferData(gl.ARRAY_BUFFER,index===2?path:surface.vertices,gl.STATIC_DRAW)
    if (index!==2) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,surface.triangles,gl.STATIC_DRAW)
  }
  function fallback(view,scale) {
    const [a,b,c,d,e,f,g,h,i]=view, w=canvas.width, H=canvas.height
    ctx.fillStyle='#101010'
    ctx.fillRect(0,0,w,H)
    ctx.lineWidth=Math.max(1,scale*.009)
    const at=(x,y,z)=>[w/2+scale*(a*x+d*y+g*z),H/2-scale*(b*x+e*y+h*z),c*x+f*y+i*z]
    if (index===2) {
      ctx.strokeStyle='rgba(182,212,233,.26)'
      for(let j=0;j<path.length;j+=1600) {
        ctx.beginPath()
        for (let k=j;k<Math.min(path.length,j+1608);k+=8) {
          const [x,y]=at(path[k],path[k+1],path[k+2])
          ctx.lineTo(x,y)
        }
        ctx.stroke()
      }
      return
    }
    const curves=[], {vertices:p,m,n}=surface
    for (let row=0;row<=n;row+=2) {
      let depth=0, curve=new Path2D()
      for(let col=0;col<=m;col++) {
        const j=8*(col*(n+1)+row)
        const [x,y,z]=at(p[j],height(p[j],p[j+2]),p[j+2])
        depth+=z
        curve.lineTo(x,y)
      }
      curves.push({curve,depth,row})
    }
    for(const {curve,depth,row} of curves.sort((a,b)=>a.depth-b.depth)){
      ctx.strokeStyle='#fa6d35'
      ctx.stroke(curve)
    }
  }
  function draw() {
    if(dirty){geometry();dirty=false}
    const w=canvas.width,h=canvas.height
    const cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch)
    const view=[cy,sy*sp,-sy*cp,0,cp,sp,sy,-cy*sp,cy*cp]
    const scale=Math.min(w*(w<h ? .118 : .123), h*(w<h ? .102 : .134))
    if(!gl) return fallback(view,scale)
    gl.viewport(0,0,w,h)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.uniformMatrix3fv(uniforms.view,false,view)
    gl.uniform2f(uniforms.range,2*scale/w,2*scale/h)
    gl.uniform1i(uniforms.mode,index)
    gl.uniform1f(uniforms.tick,time)
    gl.uniform1f(uniforms.amount,amount)
    if(index===2){
      gl.disable(gl.DEPTH_TEST)
      gl.enable(gl.BLEND)
      gl.drawArrays(gl.LINE_STRIP,0,path.length/8)
    } else {
      gl.enable(gl.DEPTH_TEST)
      gl.disable(gl.BLEND)
      gl.drawElements(gl.TRIANGLES,surface.triangles.length,gl.UNSIGNED_SHORT,0)
    }
  }
  function tick(now) {
    frame=0
    if(!index || !visible || document.hidden) return
    if(playing && !pointer && last && now-last < 28) return schedule()
    if(playing && !pointer && last) {
      const dt=clamp((now-last)/1000,0,.085)
      time+=dt
      if(index===2) yaw+=dt*.062
    }
    draw()
    last=now
    if(playing && !pointer) schedule()
  }
  function schedule(){
    if(index && !frame && visible && !document.hidden) frame=requestAnimationFrame(tick)
  }
  function setPlay(on){
    playing=on
    toggle.innerHTML=on?pause:play
    toggle.title=on?'暂停':'播放'
    toggle.setAttribute('aria-label',toggle.title)
    last=0
    schedule()
  }
  function update(){
    amount=Number(slider.value)
    $('output').value=amount.toFixed(index===2?1:2)
    slider.style.setProperty('--fill',100*(amount-work.min)/(work.max-work.min)+'%')
    if(index===2) dirty=true
    schedule()
  }
  function select(i) {
    if(i<0) i=0
    if(!models.length && !i) i=1
    if(index!==i) dirty=true
    index=i
    work=works[i]
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===index?'true':'false'))
    stage.hidden = !i
    $('.ins-param').hidden = !i
    network.hidden = !!i
    if (!i) {
      const selected = models.find(m=>location.hash==='#model-'+m.slug) || models[0]
      window.showArchitecture(network, models, selected)
      return
    }
    resize()
    $('.ins-caption').textContent=work.en
    canvas.setAttribute('aria-label',work.name+'，交互式三维图形')
    $('.ins-param span').textContent=work.control
    slider.setAttribute('aria-label',work.control)
    Object.assign(slider,{min:work.min,max:work.max,step:work.step,value:work.value})
    yaw=work.yaw
    pitch=work.pitch
    time=last=0
    update()
  }
  function resize(){
    const ratio=Math.min(window.devicePixelRatio||1,1.85)
    const w=Math.round(stage.clientWidth*ratio),h=Math.round(stage.clientHeight*ratio)
    if (canvas.width!==w||canvas.height!==h) {
      canvas.width=w
      canvas.height=h
      schedule()
    }
  }
  function save(){
    draw()
    canvas.toBlob(blob=>{
      if(!blob) return
      const a=document.createElement('a')
      a.href=URL.createObjectURL(blob)
      a.download='wenxing-lin-'+work.key+'.png'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    })
  }
  try {
    setupGL()
  } catch(error) {
    console.warn(error)
    const old=canvas
    canvas=old.cloneNode()
    old.replaceWith(canvas)
    gl=null
  }
  if (!gl) ctx=canvas.getContext('2d',{alpha:false})
  canvas.addEventListener('webglcontextlost',e=>e.preventDefault())
  canvas.addEventListener('webglcontextrestored',()=>{setupGL();dirty=true;schedule()})
  const hashIndex=()=>location.hash.startsWith('#model-') ? 0 : works.findIndex(w=>location.hash==='#'+w.key)
  buttons.forEach((button,i)=>button.addEventListener('click',()=>{
    try { history.replaceState(history.state,'','#'+works[i].key) } catch {}
    select(i)
  }))
  window.addEventListener('hashchange',()=>{if(hashIndex()>=0) select(hashIndex())})
  slider.addEventListener('input',update)
  toggle.addEventListener('click',()=>setPlay(!playing))
  $('.ins-reset').addEventListener('click',()=>select(index))
  $('.ins-save').addEventListener('click',save)
  canvas.addEventListener('pointerdown',e=>{
    if(pointer || e.button!==0) return
    pointer=e
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove',e=>{
    if(pointer?.pointerId!==e.pointerId) return
    yaw+=(e.clientX-pointer.clientX)*.012
    pitch=clamp(pitch+(e.clientY-pointer.clientY)*.012,-1.55,1.55)
    pointer=e
    schedule()
  })
  canvas.addEventListener('lostpointercapture',()=>{
    pointer=null
    last=0
    schedule()
  })
  canvas.addEventListener('keydown',e=>{
    if(e.key.startsWith('Arrow')){
      e.preventDefault()
      yaw+=e.key==='ArrowRight' ? .1 : e.key==='ArrowLeft' ? -.1 : 0
      pitch=clamp(pitch+(e.key==='ArrowDown' ? .1 : e.key==='ArrowUp' ? -.1 : 0),-1.55,1.55)
      schedule()
    } else if(e.code==='Space'){
      e.preventDefault()
      setPlay(!playing)
    }
  })
  select(hashIndex())
  setPlay(playing)
  new ResizeObserver(resize).observe(stage)
  new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting
    last=0
    schedule()
  }).observe(panel)
  document.addEventListener('visibilitychange',()=>{last=0;schedule()})
  resize()
})()
