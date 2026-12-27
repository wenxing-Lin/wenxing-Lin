// Two synthetic annotation sequences. No game data is read by this component.
(() => {
  const root = document.getElementById('sequence');
  if (!root) return;
  root.innerHTML = `
  <div class="seq-control"><strong>连段标注</strong><div role="group" aria-label="切换手写示例">
     <button type="button">样本一</button><button type="button">样本二</button>
  </div></div>
  <div class="seq-timeline" aria-label="三个标注区间"></div>
  <div class="seq-key"><span>G　格挡反馈</span><span>A　出手</span><span>R　恢复</span></div>
  <output aria-live="polite"></output>`;
  const buttons = root.querySelectorAll('button');
  const groups = root.querySelector('.seq-timeline');
  function render(i){
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
    const entries = i===0 ? [3,3,3] : [2,4,3];
    groups.replaceChildren();
    let count = 0;
    for (const n of entries) {
      const segment = document.createElement('div');
      const exact = n===3;
      if (exact) count++;
      segment.className = exact ? 'is-match' : 'is-other';
      const letters = 'G'+'A'.repeat(n)+'R';
      segment.innerHTML = '<div>'+Array.from(letters,ch=>'<b>'+ch+'</b>').join('')+'</div>'+
        '<span>'+n+' 次出手</span>';
      groups.append(segment);
    }
    root.querySelector('output').textContent = '出手 '+entries.reduce((a,b)=>a+b,0)+' 次　·　完整三连 '+count+' 套';
  }
  buttons.forEach((button,i)=>button.onclick=()=>render(i));
  render(0);
})();
