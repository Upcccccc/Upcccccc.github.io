/* Figures use local evaluation records. Keep the prose and tables readable without JS. */
(() => {
  const data = loopResults;
  const q = s => document.querySelector(s);
  const $ = (el,s) => el.querySelector(s);
  document.querySelectorAll('.enhanced,.controls,.key').forEach(el=>el.hidden=false);
  function buttons(parent, attr, choose) {
    const group = parent.querySelectorAll('button[data-'+attr+']');
    group.forEach(b=>b.onclick=()=>{
      group.forEach(t=>t.setAttribute('aria-pressed', t===b));
      choose(Number(b.dataset[attr]));
    });
  }
  const intro=q('#overview'),note=q('#overview-note'),initialNote=note.textContent;
  buttons(intro,'mode',full=>{
    intro.querySelectorAll('.score-row').forEach(row=>{
      const value=full?row.dataset.full:row.dataset.value;
      $(row,'.score-number').textContent=value;
      $(row,'.score-name span').textContent=(full?24:row.dataset.n)+' layers per pass';
      $(row,'.track i').style.left=((Number(value)-.758)/.012*100)+'%';
    });
    $(intro,'.spread').hidden=Boolean(full);
    note.textContent=full?'All three models now run every layer on every pass, for 96 calls per token.':initialNote;
  });
  function map(root, rows, original) {
    const body=$(root,'.map'), readout=$(root,'.readout');
    const first=original?5:1, last=original?20:24;
    body.style.setProperty('--cols',last-first+1);
    body.innerHTML='<div class="rowname">Layer'+[1,2,3,4].map(p=>'<span>Pass '+p+'</span>').join('')+'</div>';
    for (let layer=first;layer<=last;layer++) {
      const col=document.createElement('button');
      col.className='col';
      const outer=layer<=4||layer>=21;
      const passes=[];
      const cells=rows.map((a,i)=>{
        const used=outer||a.includes(layer);
        if (used) passes.push(i+1);
        let cls=outer?'outer':used?'kept':'';
        if (original && original[i].includes(layer)!==used) cls=used?'added':'removed';
        return '<i class="'+cls+'"></i>';
      });
      const label='Layer '+layer+' · '+(passes.length===4?'all four passes':passes.length===0?'skipped on all passes':(passes.length===1?'pass ':'passes ')+passes.join(', '));
      col.innerHTML=layer+cells.join('');
      col.setAttribute('aria-label',label);
      col.setAttribute('aria-pressed','false');
      function inspect(){
        body.querySelectorAll('.col').forEach(c=>c.setAttribute('aria-pressed',c===col));
        if(readout) readout.textContent=label;
        else $(root,'.map-note').textContent=label;
      }
      col.tabIndex=layer===7?0:-1;
      col.onclick=col.onfocus=col.onpointerenter=inspect;
      col.onkeydown=e=>{
        const next=e.key==='ArrowRight'?col.nextElementSibling:e.key==='ArrowLeft'?col.previousElementSibling:null;
        if(next?.matches('.col')){e.preventDefault();col.tabIndex=-1;next.tabIndex=0;next.focus();}
      };
      body.append(col);
    }
    if (readout) readout.textContent=rows[0].length+8+' layers per pass · '+(rows[0].length+8)*4+' calls · '+(new Set(rows.flat()).size+8)+' distinct layers';
    else $(root,'.map-note').textContent='Layer 7 · pass '+(1+rows.findIndex(a=>a.includes(7)));
  }
  const paths=q('#paths'), move=q('#move');
  let seed=42;
  function showPaths(){map(paths,data.maps[seed][$(paths,'select').value]);}
  buttons(paths,'seed',x=>{seed=x;showPaths();});
  $(paths,'select').onchange=showPaths;
  showPaths();
  $(move,'.key').insertAdjacentHTML('afterend','<div class="map-note readout" aria-live="polite"></div>');
  function showMove(n){
    map(move,data.swaps[n],data.swaps[0]);
    q('#moved-score').textContent=data.moveBpb[n]+' BPB';
  }
  buttons(move,'arr',showMove);
  $(move,'[data-arr="1"]').click();

  function shared(){
    const d=q('#shared select').value, match=q('#shared input').checked;
    const idx=match?[0,3,4]:[0,1,2];
    const calls=[];
    [42,43].forEach((s,c)=>{
      const t=data.long[s][d];
      calls.push(idx.map(i=>t[i]).join(' / '));
      idx.forEach((i,r)=>{
        const td=q('#shared tbody').rows[r].cells[c+1];
        (td.firstElementChild||td).textContent=data.scores[s][d][i].toFixed(6);
      });
    });
    q('#cost').textContent='At '+d+' layers per pass, full-attention calls in row order are '+calls[0]+' for seed 42 and '+calls[1]+' for seed 43.';
  }
  q('#shared select').onchange=q('#shared input').onchange=shared;

  const red='#b3472f', blue='#235990', green='#4a7867';
  const plots=[
    {id:'train',series:data.training,labels:['Random','Learned'],ticks:[2.53,2.55,2.57,2.59],range:[2.522,2.594],places:2},
    {id:'val',series:data.validation,labels:['Random','Learned'],ticks:[.768,.772,.776,.780],range:[.767,.780],places:3},
    {id:'sweep',series:[16,18,20,24].map(n=>[n,data.depth[42][n],data.depth[43][n]]),labels:['Seed 42','Seed 43'],ticks:[.7515,.752,.7525,.753,.7535,.754],range:[.75135,.75414],places:4}
  ];
  function plot({id,series,labels,ticks,range,places}){
    const host=q('#'+id), depth=id==='sweep', dots=id!=='train';
    host.classList.add('plot');
    const w=host.clientWidth,h=depth?276:225;
    const l=depth?60:46,r=22,b=h-44,t=13;
    const x=v=>l+(v-series[0][0])/(series.at(-1)[0]-series[0][0])*(w-l-r);
    const y=v=>b-(v-range[0])/(range[1]-range[0])*(b-t);
    const colors=depth?[red,blue]:[green,red];
    const line=(a,b,c,d,stroke,extra='')=>'<line x1="'+a+'" y1="'+b+'" x2="'+c+'" y2="'+d+'" stroke="'+stroke+'" '+extra+'/>';
    const txt=(a,b,v,align='middle')=>'<text x="'+a+'" y="'+b+'" text-anchor="'+align+'">'+v+'</text>';
    let svg='';
    for(const tick of ticks) svg+=line(l,y(tick),w-r,y(tick),'#dce3eb')+txt(l-8,y(tick)+4,tick.toFixed(places),'end');
    const xticks=depth?[16,18,20,24]:[2600,2700,2800,2900,3000];
    for(const tick of xticks) svg+=txt(x(tick),b+18,tick.toLocaleString('en-US'));
    svg+=txt((w+l-r)/2,h-3,depth?'Layers per pass · Learned':'Training step');
    if(depth){
      svg+=line(l,y(data.random),w-r,y(data.random),green,'stroke-dasharray="5 4" stroke-width="1.7"');
      svg+=txt(x(20),y(data.random)-8,'Random  '+data.random.toFixed(6));
    }
    colors.forEach((color,j)=>{
      const points=series.map(a=>x(a[0]).toFixed(2)+','+y(a[j+1]).toFixed(2));
      svg+='<polyline points="'+points.join(' ')+'" fill="none" stroke="'+color+'" stroke-width="2.05"/>';
      if(dots) points.forEach(p=>{
        const [a,b]=p.split(',');
        svg+='<circle cx="'+a+'" cy="'+b+'" r="'+(depth?4:3)+'" fill="'+color+'" stroke="white" stroke-width=".7"/>';
      });
    });
    const title=depth?'Validation BPB by inference depth':id==='train'?'Training loss':'Full-depth validation BPB';
    host.innerHTML='<svg role="group" tabindex="0" aria-label="'+title+'. Use left and right arrows to inspect points." viewBox="0 0 '+w+' '+h+'">'+svg+'<g visibility="hidden">'+line(0,t,0,b,'#8290a0','stroke-dasharray="2 3"')+'</g></svg><output hidden></output>';
    const g=$(host,'g'), tip=$(host,'output');
    let index=0;
    function show(i){
      index=Math.max(0,Math.min(i,series.length-1));
      const a=series[index],px=x(a[0]);
      g.setAttribute('visibility','visible');
      g.setAttribute('transform','translate('+px+',0)');
      tip.hidden=false;
      tip.textContent=(depth?a[0]+' layers · BPB':'Step '+a[0])+'\n'+labels.map((v,j)=>v+'  '+a[j+1].toFixed(6)).join('\n');
      tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,px>w/2?px-tip.offsetWidth-9:px+9))+'px';
      tip.style.top='6px';
    }
    const hide=()=>{tip.hidden=true;g.setAttribute('visibility','hidden');};
    const inspect=e=>{
      const px=e.clientX-host.getBoundingClientRect().left;
      show(series.reduce((best,v,j)=>Math.abs(x(v[0])-px)<Math.abs(x(series[best][0])-px)?j:best,0));
    };
    const s=$(host,'svg');
    s.onpointermove=s.onpointerdown=inspect;
    s.onpointerleave=s.onblur=hide;
    s.onfocus=()=>show(index);
    s.onkeydown=e=>{
      if(e.key==='Escape')hide();
      if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();show(index+(e.key==='ArrowRight'?1:-1));}
    };
  }
  plots.forEach(opts=>{
    const host=q('#'+opts.id);
    let width;
    new ResizeObserver(()=>{
      if(host.clientWidth!==width){width=host.clientWidth;plot(opts);}
    }).observe(host);
  });
})();
