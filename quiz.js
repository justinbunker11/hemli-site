(function(){
  // answer values: 0 = on top of it, 1 = slipping, 2 = overdue
  var Q=[
    {t:"When did you last change your HVAC air filter?",h:"Most filters need changing every 1 to 3 months.",
     a:["In the last 3 months","3 to 12 months ago","Over a year ago, or never"],
     n:"Air filter",why:"A clogged filter makes your system work harder and wear out sooner.",fix:"Change it every 1 to 3 months. Write the size on the filter frame."},
    {t:"When did you last test your smoke and CO alarms?",h:"Test monthly. Replace the whole alarm after 10 years.",
     a:["This month or last","Sometime this year","Can't remember"],
     n:"Smoke and CO alarms",why:"Alarms are the cheapest safety gear in the house, if they actually work.",fix:"Press the test button on each one. Check the date printed on the back."},
    {t:"Do you know where your main water shutoff is, and does it turn?",h:"When a pipe bursts, you have about a minute.",
     a:["Yes, and I've tried it","I know where it is","No idea"],
     n:"Main water shutoff",why:"A valve that has never moved can seize up right when you need it.",fix:"Find it, turn it off and on once a year, and tag it so anyone can spot it."},
    {t:"When was your water heater last flushed?",h:"Once a year clears out the sediment.",
     a:["In the last year","1 to 3 years ago","Never, or I don't know"],
     n:"Water heater flush",why:"Sediment cuts efficiency and shortens the life of the tank.",fix:"Drain a few gallons from the bottom valve into a bucket once a year."},
    {t:"When did you last clean your gutters?",h:"Twice a year is the usual advice, spring and fall.",
     a:["This year","Last year","Over a year ago, or never"],
     n:"Gutters",why:"Clogged gutters push water toward the roof edge and the foundation.",fix:"Clear them in late spring and again after the leaves drop."},
    {t:"When was your dryer vent last cleaned?",h:"The lint trap isn't enough. The duct behind it needs cleaning too.",
     a:["In the last year","1 to 2 years ago","Never, or I don't know"],
     n:"Dryer vent",why:"Lint buildup in the duct is a leading cause of dryer fires.",fix:"Disconnect the duct and clear it once a year, or hire someone to do it."},
    {t:"When did a pro last service your furnace or AC?",h:"A yearly tune-up is the standard recommendation.",
     a:["In the last year","1 to 2 years ago","Never, or I don't own it yet"],
     n:"Furnace and AC service",why:"Small problems are cheap to catch in a tune-up and expensive in January.",fix:"Book a tune-up each fall for heat and each spring for cooling."},
    {t:"When was your car's last oil change?",h:"Many cars go 5,000 to 7,500 miles. Check your manual.",
     a:["Within the last 6 months","6 to 12 months ago","Over a year ago, or I don't know"],
     n:"Car oil change",why:"Old oil breaks down and stops protecting the engine.",fix:"Put the next one on your calendar when you leave the shop."}
  ];
  var $=function(id){return document.getElementById(id)};
  var ans=[],i=0;
  function show(id){["start","ask","done"].forEach(function(s){$(s).classList.toggle("on",s===id)});window.scrollTo(0,0);var h=$(id).querySelector("h1,h2");if(h){h.setAttribute("tabindex","-1");h.focus({preventScroll:true})}}
  function render(){
    var q=Q[i];
    $("q").textContent=q.t;$("hint").textContent=q.h;
    $("count").textContent="Question "+(i+1)+" of "+Q.length;
    $("fill").style.width=(i/Q.length*100)+"%";
    $("ask").querySelector(".bar").setAttribute("aria-valuenow",i);
    $("back").style.visibility=i?"visible":"hidden";
    var box=$("opts");box.textContent="";
    q.a.forEach(function(label,v){
      var b=document.createElement("button");b.type="button";b.className="opt"+(ans[i]===v?" picked":"");b.textContent=label;
      b.addEventListener("click",function(){ans[i]=v;b.classList.add("picked");setTimeout(next,180)});
      box.appendChild(b);
    });
    var c=$("card");c.classList.remove("swap");void c.offsetWidth;c.classList.add("swap");
  }
  function next(){ if(i<Q.length-1){i++;render()}else finish() }
  function finish(){
    var late=0;ans.forEach(function(v){if(v===2)late++});
    show("done");
    var num=$("num");num.classList.toggle("good",late<=1);
    var reduce=window.matchMedia("(prefers-reduced-motion:reduce)").matches;
    if(reduce||!late){num.textContent=late}else{var n=0;var t=setInterval(function(){n++;num.textContent=n;if(n>=late)clearInterval(t)},90)}
    var v,s;
    if(late<=1){v="Nice. You're ahead of most people.";s=late?"One chore has slipped. Fix it this weekend and you're set.":"Nothing is overdue. The trick now is keeping it that way all year."}
    else if(late<=4){v="A few things have slipped.";s="That's normal. Nobody is handed a schedule when they get the keys. Start with the red ones below."}
    else{v="It's been a while.";s="That's more common than you'd think, and none of it is hard. Pick the first red one and do it today."}
    $("verdict").textContent=v;$("sum").textContent=s;
    var ul=$("rows");ul.textContent="";
    var order=Q.map(function(q,k){return k}).sort(function(a,b){return ans[b]-ans[a]});
    order.forEach(function(k,idx){
      var q=Q[k],st=["ok","soon","late"][ans[k]];
      var li=document.createElement("li");li.className=st;li.style.setProperty("--i",idx);
      var d=document.createElement("i");d.className="dot";
      var w=document.createElement("div");
      var b=document.createElement("b");b.textContent=q.n+(ans[k]===2?": overdue":ans[k]===1?": due soon":": on track");
      var sp=document.createElement("span");sp.textContent=ans[k]===0?q.why:q.fix;
      w.appendChild(b);w.appendChild(sp);li.appendChild(d);li.appendChild(w);ul.appendChild(li);
    });
    try{history.replaceState(null,"","?s="+late)}catch(e){}
  }
  $("begin").addEventListener("click",function(){ans=[];i=0;show("ask");render()});
  $("back").addEventListener("click",function(){if(i>0){i--;render()}});
  $("again").addEventListener("click",function(){ans=[];i=0;try{history.replaceState(null,"","quiz.html")}catch(e){}$("shared").textContent="";show("start")});
  $("share").addEventListener("click",function(){
    var late=ans.filter(function(v){return v===2}).length;
    var url="https://hemliapp.com/quiz.html?s="+late;
    var text="My house has "+late+" of 8 chores overdue. How about yours?";
    if(navigator.share){navigator.share({title:"How overdue is your house?",text:text,url:url}).catch(function(){})}
    else if(navigator.clipboard){navigator.clipboard.writeText(text+" "+url).then(function(){$("shared").textContent="Link copied. Paste it in a text."},function(){$("shared").textContent=url})}
    else{$("shared").textContent=url}
  });
  var m=/[?&]s=(\d)\b/.exec(location.search);
  if(m&&+m[1]<=8){var f=$("friend");f.hidden=false;f.textContent="A friend has "+m[1]+" of 8 chores overdue. How many does your house have?"}
})();
