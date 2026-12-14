
function setup(){
const nav=document.querySelector('nav'),menu=document.querySelector('#menu');
function toggle(show){nav.classList.toggle('open',show);menu.setAttribute('aria-expanded',show)}
menu.onclick=()=>toggle(!nav.classList.contains('open'));nav.onclick=()=>toggle(false);document.onkeydown=e=>{if(e.key==='Escape')toggle(false)};
const boxes=[...document.querySelectorAll('.check input')];
function update(){const n=boxes.filter(b=>b.checked).length;document.querySelector('progress').value=n;document.querySelector('#count').textContent=n+' of 6 prepared'}
if(boxes.length){boxes.forEach(b=>b.onchange=update);update()}
const form=document.querySelector('form');if(!form)return;
const sel=form.elements.namedItem('type'),review=document.querySelector('#review'),draft=document.querySelector('#draft');
const type=new URLSearchParams(location.search||location.hash.split('?')[1]).get('type');
if([...sel.options].some(o=>o.value===type))sel.value=type;

const direct=document.querySelector('#direct'),status=document.querySelector('#status');
direct.hidden=location.protocol==='file:';
form.oninput=()=>{review.hidden=true;status.textContent='';direct.disabled=false};
direct.onclick=async()=>{
  if(!form.reportValidity())return;
  const body=JSON.stringify(Object.fromEntries(new FormData(form)));
  direct.disabled=true;
  status.textContent='Sending...';
  const controls=[...form.elements].filter(el=>el!==direct);
  controls.forEach(el=>el.disabled=true);
  try {
    const result=await fetch('/api/quotes',{method:'POST',headers:{'Content-Type':'application/json'},body});
    if(result.status===201)status.textContent='Thank you. Your quote request has been saved.';
    else {
      status.textContent=result.status===400?'Check the phone number and field lengths.':'Unable to send directly. Please use your email app.';
      direct.disabled=false;
    }
  } catch {
    status.textContent='Delivery unconfirmed. Please call us to check.';
    direct.disabled=false;
  } finally { controls.forEach(el=>el.disabled=false) }
};
form.onsubmit=e=>{e.preventDefault();const f=new FormData(form),kind=sel.selectedOptions[0].text;
draft.textContent=['Hello Reliable Contractors,','I would like to discuss the following project.',kind,'Location: '+f.get('site'),'Budget (UGX): '+(f.get('budget')||'To discuss'),'Preferred start: '+(f.get('start')||'Flexible'),f.get('details'),f.get('client'),f.get('phone')].join('\n');
document.querySelector('#send').href='mailto:frankkalibbala08@gmail.com?subject='+encodeURIComponent(kind+' enquiry in '+f.get('site'))+'&body='+encodeURIComponent(draft.textContent);
review.hidden=false;review.scrollIntoView({block:'nearest'})}
}
setup()
for(const gallery of document.querySelectorAll('.gallery')){
  const slides=[
    ['courtyard','Courtyard apartments','Planted walkways lead from a shared garden to private terraces. Deep balconies shade the rooms and give each home an outdoor living space.','residential','Residential construction','Brick apartments around a tropical courtyard'],
    ['office','A corner office building','Tall bronze fins shade the glass frontage. At street level, a double-height lobby gives visitors a clear view of the entrance from either approach.','commercial','Commercial construction','Glazed corner lobby with bronze sun screens'],
    ['kitchen','A garden kitchen','Timber cabinets and a stone island bring the cooking and dining areas together. Sliding doors extend the room into a sheltered garden.','renovations','Renovations and extensions','Sunlit kitchen with timber cabinets and a stone island'],
    ['house','A hillside home','Deep roof overhangs protect the upper terrace. Below, broad openings connect the family rooms to a shaded veranda on the lawn.','residential','Residential construction','Two-storey home with a deep terrace and lawn']
  ]
  let position=0, start
  const [prev,next]=gallery.querySelectorAll('button')
  function step(delta){
    position=(position+delta+slides.length)%slides.length
    const [photo,title,description,page,label,alt]=slides[position]
    const img=gallery.querySelector('img'),link=gallery.querySelector('a')
    img.src=photo+'.webp'
    img.alt=alt
    gallery.querySelector('h2').textContent=title
    gallery.querySelector('p').textContent=description
    link.href=page+'.html'
    link.firstChild.nodeValue=label+' '
    gallery.querySelector('.controls span').textContent='0'+(position+1)+' / 04'
  }
  prev.onclick=()=>step(-1)
  next.onclick=()=>step(1)
  gallery.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
  }
  const scene=gallery.querySelector('.scene')
  scene.onpointerdown=e=>{start=e.clientX;scene.setPointerCapture(e.pointerId)}
  scene.onpointerup=e=>{if(Math.abs(e.clientX-start)>48)step(e.clientX<start?1:-1)}
  scene.ondragstart=()=>false
}
