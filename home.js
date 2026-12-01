(function(){
  var root=document.documentElement;
  var still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* opening scene, once per visit */
  function ready(){root.classList.add('ready');}
  var intro=document.getElementById('intro');
  if(root.classList.contains('intro')&&intro){
    try{sessionStorage.setItem('hemliIntro','1');}catch(e){}
    var done=false;
    var finish=function(){if(done)return;done=true;intro.classList.add('out');setTimeout(ready,250);setTimeout(function(){root.classList.remove('intro');},1000);};
    setTimeout(finish,1500);
    intro.addEventListener('click',finish);
    document.addEventListener('keydown',finish,{once:true});
  }else{
    requestAnimationFrame(function(){requestAnimationFrame(ready);});
  }

  /* tap-to-try demo */
  var demo=document.getElementById('demo');
  if(demo){
    var tasks=demo.querySelectorAll('.task'),dial=document.getElementById('dial'),pct=document.getElementById('pct'),msg=document.getElementById('msg'),burst=document.getElementById('burst');
    var shown=0,celebrated=false;
    var live=function(){return Array.prototype.filter.call(tasks,function(t){return t.offsetParent!==null;});};
    var target=function(){var v=live(),d=v.filter(function(t){return t.classList.contains('done');}).length;return d===v.length?100:Math.round(Math.min(96,70+d*(28/v.length)));};
    var paint=function(v){v=Math.round(v);pct.textContent=v+'%';msg.textContent=v>=98?'All caught up. Nice work.':'A few things need you this week.';dial.style.background='conic-gradient(#EEAC28 0 '+v+'%,rgba(255,255,255,.22) 0)';};
    var animate=function(){var t=target();(function step(){if(shown===t){if(t>=98&&!celebrated){celebrated=true;confetti();}if(t<98)celebrated=false;return;}shown+=shown<t?1:-1;paint(shown);requestAnimationFrame(step);})();};
    var confetti=function(){
      if(still||!burst)return;
      var colors=['#EEAC28','#145749','#78BE96','#5B8FB9','#A8442A'];
      for(var i=0;i<28;i++){var p=document.createElement('i');var a=Math.random()*Math.PI*2,r=90+Math.random()*130;
        p.style.background=colors[i%colors.length];p.style.setProperty('--x',Math.cos(a)*r+'px');p.style.setProperty('--y',Math.sin(a)*r-40+'px');p.style.setProperty('--r',(Math.random()*720-360)+'deg');
        burst.appendChild(p);setTimeout(function(el){return function(){el.remove();};}(p),1200);}
      if(navigator.vibrate)try{navigator.vibrate(18);}catch(e){}
    };
    tasks.forEach(function(b){
      b.dataset.when=b.querySelector('.when').textContent;
      b.addEventListener('click',function(){
        var on=!b.classList.contains('done');
        b.classList.toggle('done',on);b.setAttribute('aria-pressed',on);
        b.querySelector('.when').textContent=on?'Done':(b.dataset.when==='Done'?'This month':b.dataset.when);
        if(on){b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop');}
        animate();
      });
    });
    shown=target();paint(shown);
    /* count the ring up from 0 when the page opens */
    if(!still){var goal=shown;shown=0;paint(0);setTimeout(function(){(function up(){if(shown>=goal)return;shown++;paint(shown);setTimeout(up,14);})();},root.classList.contains('intro')?1900:500);}
  }

  /* parallax: pointer tilt + scroll */
  var stage=document.getElementById('stage');
  if(stage&&!still){
    var fine=matchMedia('(hover:hover) and (pointer:fine)').matches,tick=false,sy=0;
    if(fine){
      window.addEventListener('pointermove',function(e){
        var x=e.clientX/innerWidth*2-1,y=e.clientY/innerHeight*2-1;
        stage.style.setProperty('--px',x.toFixed(3));stage.style.setProperty('--py',y.toFixed(3));
      },{passive:true});
    }
    window.addEventListener('scroll',function(){
      if(tick)return;tick=true;
      requestAnimationFrame(function(){sy=Math.min(window.scrollY,900);stage.style.setProperty('--sy',sy.toFixed(0));tick=false;});
    },{passive:true});
  }

  /* snow for the freeze chapter */
  var snow=document.querySelector('.snow');
  if(snow&&!still){
    for(var i=0;i<46;i++){var f=document.createElement('i'),s=2+Math.random()*5;
      f.style.cssText='left:'+(Math.random()*100)+'%;width:'+s+'px;height:'+s+'px;opacity:'+(.35+Math.random()*.6)+';animation-duration:'+(7+Math.random()*9)+'s;animation-delay:-'+(Math.random()*14)+'s;--dx:'+(Math.random()*80-40)+'px';
      snow.appendChild(f);}
  }

  /* scroll reveals */
  var els=document.querySelectorAll('.reveal');
  if('IntersectionObserver' in window&&!still){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){var t=e.target;t.classList.add('in');io.unobserve(t);setTimeout(function(){t.style.transitionDelay='';},1400);}});},{threshold:.2,rootMargin:'0px 0px -8% 0px'});
    els.forEach(function(el){
      var sib=el.parentElement?Array.prototype.indexOf.call(el.parentElement.children,el):0;
      if(el.classList.contains('card'))el.style.transitionDelay=(sib%3)*90+'ms';
      io.observe(el);
    });
  }else{els.forEach(function(el){el.classList.add('in');});}
})();
