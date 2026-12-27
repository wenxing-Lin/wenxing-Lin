// Rendered from project metadata, no remote graph library or model files required.
(() => {
  'use strict'
  const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
  const accent = '#ff905d', silver='#aac9da'
  function resnet({input,classes,slug}) {
    const side = stride => Math.ceil(input / stride)
    const size = (c, s) => c+' × '+side(s)+'²'
    const stages=[
      {name:'输入',shape:size(3,1),detail:slug==='labels'?'训练时随机裁剪，测试时中心裁剪。三个颜色通道分别归一化。':'输入示例为三通道 RGB 图像，尺寸不含批次维度。',steps:['RGB',input+' × '+input]},
      {name:'Stem',shape:size(64,4),detail:'7 × 7 卷积和 3 × 3 最大池化分别使用步幅 2，逐步降低空间分辨率。',steps:['7×7 / 2','BN','ReLU','MaxPool / 2']}
    ]
    for(let i=0;i<4;i++){
      const n=2**i, channels=64*n
      stages.push({name:'Layer '+(i+1), shape:size(channels,4*n),residual:true,down:i>0,
        detail:i ? '第一个残差块把特征图从 '+side(2*n)+' × '+side(2*n)+' 缩至 '+side(4*n)+' × '+side(4*n)+'，捷径分支用 1 × 1 卷积匹配尺寸。第二个块保持尺寸。' :
          '两个残差块都保留空间尺寸。捷径分支直接传递输入，与第二次卷积归一化后的结果逐元素相加。'})
    }
    stages.push({name:'AvgPool',shape:'512 × 1²',detail:'自适应平均池化把每个通道的空间信息汇总成一个数，展开后得到 512 维特征。',steps:['512 × '+side(32)+'²','AvgPool','Flatten','512']})
    stages.push({name:'FC',shape:classes+' 类',detail:'将预训练模型的分类头替换为 Linear(512, '+classes+')。含偏置共 '+(classes*513).toLocaleString('en-US')+' 个参数，输出每类的原始分数。',steps:['512','Linear',''+classes+' logits']})
    return stages
  }
  // Axonometric slices indicate relative resolution and channel depth.
  function stack(i, count, on, resnetClasses) {
    const c=on?accent:silver
    const h=resnetClasses?[92,77,77,62,48,38,23,20][i]:80-46*i/(count-1)
    let layers=resnetClasses?[3,4,4,6,8,11,12,5][i]:3+Math.round(i/(count-1)*7)
    if(resnetClasses&&i===7) {
      const dots=Math.min(9,resnetClasses)
      return Array.from({length:dots},(_,k)=>'<circle cx="0" cy="'+(k-(dots-1)/2)*10+'" r="3.4" fill="'+c+'" opacity="'+(.48+k*.12)+'"/>').join('')
    }
    let parts=''
    const gap=resnetClasses&&i===0?7:4
    for(let j=0;j<layers;j++){
      const x=(j-(layers-1)/2)*gap
      const opacity=.25+.72*(j+1)/layers
      const face=j===layers-1
      parts+='<g transform="translate('+x+' 0) skewY(-23) scale(.52 1)" stroke="'+c+'" opacity="'+opacity+'">'+
        '<rect x="'+(-h/2)+'" y="'+(-h/2)+'" width="'+h+'" height="'+h+'" fill="'+(on?'#61341f':'#213543')+'" fill-opacity=".55" stroke-width="1.35"/>'
      if(face){
        const n=Math.max(3,Math.floor(h/8))
        for(let k=1;k<n;k++){
          const d=h*(k/n-.5)
          parts+='<path d="M'+d+' '+(-h/2)+'v'+h+' M'+(-h/2)+' '+d+'h'+h+'" opacity=".38" stroke-width=".7"/>'
        }
      }
      parts+='</g>'
    }
    return parts
  }
  function label(x,y,text,size,fill='#d2dde2',bold=400) {
    return '<text text-anchor="middle" x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="'+bold+'" fill="'+fill+'">'+esc(text)+'</text>'
  }
  function svgFor(stages, active, w, resnetClasses, exporting=false){
    const length=t=>Array.from(t).reduce((a,c)=>a+(c.charCodeAt(0)>255?2:1),0)
    const longest=Math.max(...stages.flatMap(s=>[length(s.name),length(s.shape)]))
    const desired=w>=820 ? 8 : w>=390 ? 4 : 2
    const cols=Math.max(1,Math.min(desired,Math.floor(w/(longest*7.2+12))))
    const rowH=cols===8?208:cols<=3?120:147
    const width=Math.max(w,260), n=stages.length, rows=Math.ceil(n/cols)
    const step=width/Math.min(cols,n), height=rowH*rows
    const scale=Math.min(1,rowH/222,step/100)
    let paths=''
    for (const [i,s] of stages.entries()){
      const j=i%cols, x=(j+.5)*step, y=Math.floor(i/cols)*rowH
      const on=active===i
      const pos=rowH*(rowH < 150 ? .305 : .37)
      const font=cols<=3?11.8:13
      const cx=step/2
      if(j>0)paths+='<path d="M'+(x-cx-8)+' '+(y+pos)+'h16m-4-4 4 4-4 4" stroke="#60747f" fill="none"/>'
      const attrs = exporting?'':'role="button" data-index="'+i+'" aria-pressed="'+on+'" tabindex="'+(on?0:-1)+'" aria-label="'+esc(s.name+' · '+s.shape)+'"'
      paths+='<g transform="translate('+x+' '+y+')" '+attrs+'>'+
        '<rect class="hit" x="'+(-cx+2)+'" y="0" width="'+(step-4)+'" height="'+rowH+'" fill="transparent"/>'+
        '<g transform="translate(0 '+pos+') scale('+scale+')">'+stack(i,n,on,resnetClasses)+'</g>'+
        label(0,rowH-39,s.name,font+1,on?accent:'#e1e7ea',600)+label(0,rowH-18,s.shape,font,on?'#ffc4a5':'#9faeb9')+
        (on?'<path stroke="'+accent+'" stroke-width="2" d="M-20 '+(rowH-4)+'h40"/>':'')+'</g>'
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'" font-family="Consolas,monospace" role="group" aria-label="网络各阶段和输出尺寸">'+paths+'</svg>'
  }
  function flow(s){
    if(!s.residual) return s.steps?'<div class="fw-steps">'+s.steps.map(item=>'<span>'+esc(item)+'</span>').join('<i>→</i>')+'</div>':''
    const bypass=s.down?'1×1 / 2 + BN':'Identity'
    return '<div class="fw-residual"><div class="fw-bridge"><span>'+bypass+'</span></div><div class="fw-steps">'+
      '<b>x</b><i>→</i><span>3×3'+(s.down?' / 2':'')+' · BN · ReLU</span><i>→</i><span>3×3 · BN</span><i>→</i><b>⊕</b><i>→</i><b>ReLU</b></div></div>'
  }
  let observer
  window.showArchitecture = (el, models, model)=>{
    observer?.disconnect()
    const standard=model.kind==='resnet18'
    const stages=standard ? resnet(model) : model.stages
    let active=standard?3:0
    const menu = models.length<2 ? '' : '<select aria-label="选择模型">'+models.map(m=>
      '<option value="'+esc(m.slug)+'" '+(model.slug===m.slug?'selected':'')+'>'+esc(m.title+' · '+m.task)+'</option>').join('')+'</select>'
    el.innerHTML=menu+`
      <section class="fw-panel">
        <div class="fw-top"><div><h2></h2><p></p></div><button class="fw-save" title="导出模型总览图" type="button">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg> SVG</button></div>
        <div class="fw-plot"></div>
        <div class="fw-detail" aria-live="polite"></div>
      </section>
      <div class="fw-under"><span>点选阶段查看详情，图形为示意</span><div></div></div>`
    const $=s=>el.querySelector(s), plot=$('.fw-plot')
    $('.fw-top h2').textContent=model.title
    $('.fw-top p').textContent=model.task+(standard?'　/　C × H × W':'')
    const links=[['projects.html#'+model.slug,'项目']]
    if(model.source)links.push([model.source,'源码 ↗'])
    if(standard)links.push(['https://github.com/pytorch/vision/blob/main/torchvision/models/resnet.py','Torchvision ↗'])
    for (const [href,name] of links){
      const a=document.createElement('a')
      a.href=href;a.textContent=name;$('.fw-under div').append(a)
    }
    function draw(focus=false){
      if(!plot.clientWidth)return
      plot.innerHTML=svgFor(stages,active,plot.clientWidth,standard ? model.classes : 0)
      const s=stages[active]
      $('.fw-detail').innerHTML='<div><strong>'+esc(s.name)+(s.residual?' · BasicBlock × 2':'')+'</strong>'+
        '<p>'+esc(s.detail)+'</p></div>'+ (s.residual?'<div class="fw-block"><small>第一个残差块</small>'+flow(s)+'</div>':flow(s))
      if(focus)plot.querySelector('[tabindex="0"]').focus({preventScroll:true})
    }
    plot.onclick=e=>{
      const g=e.target.closest('[data-index]')
      if(g){active=Number(g.dataset.index);draw()}
    }
    plot.onkeydown=e=>{
      if(!['ArrowRight','ArrowDown','ArrowLeft','ArrowUp','Home','End','Enter',' '].includes(e.key))return
      e.preventDefault()
      if(e.key==='Home')active=0
      else if(e.key==='End')active=stages.length-1
      else if(e.key.startsWith('Arrow'))active=(active+stages.length+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1))%stages.length
      draw(true)
    }
    if(menu)$('select').onchange=e=>{ location.hash='model-'+e.target.value }
    $('.fw-save').onclick=()=>{
      const chart=svgFor(stages,active,960,standard ? model.classes : 0,true)
      const h=Number(chart.match(/height="(\d+)"/)[1])+106
      const out='<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="'+h+'" font-family="Arial,sans-serif"><rect width="100%" height="100%" fill="#11191f"/>'+
        label(500,44,model.title+' · '+model.task,23)+ '<g transform="translate(20 72)">'+chart+'</g></svg>'
      const a=document.createElement('a')
      a.href=URL.createObjectURL(new Blob([out],{type:'image/svg+xml;charset=utf-8'}))
      a.download=model.slug+'-architecture.svg';a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),10000)
    }
    let width=0
    observer=new ResizeObserver(()=>{if(width!==plot.clientWidth){width=plot.clientWidth;draw()}})
    observer.observe(plot)
    draw()
  }
})()
