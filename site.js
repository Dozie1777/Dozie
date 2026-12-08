const nav=document.querySelector('nav');
const menu=document.querySelector('#menu');
const closeMenu=()=>{menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open navigation');nav.classList.remove('open')};
menu.addEventListener('click',()=>{
 if(nav.classList.contains('open')) closeMenu();
 else {menu.setAttribute('aria-expanded','true');menu.setAttribute('aria-label','Close navigation');nav.classList.add('open')}
});
document.addEventListener('click',e=>{if(!menu.contains(e.target))closeMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape' && nav.classList.contains('open')){closeMenu();menu.focus()}});
const links=[...nav.querySelectorAll('a')];
const items=links.map(link=>document.querySelector(link.hash === '#contact' ? '#book' : link.hash));
function active(){
 let index=0;
 items.forEach((el,i)=>{if(el.getBoundingClientRect().top<Math.max(120,window.innerHeight*.34))index=i});
 if(window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-3)index=links.length-1;
 links.forEach((el,i)=>{if(i===index)el.setAttribute('aria-current','location');else el.removeAttribute('aria-current')});
}
window.addEventListener('scroll',active,{passive:true});window.addEventListener('resize',()=>{if(innerWidth>900)closeMenu();active()});active();
const mailStatus=document.getElementById('status');
let mailTimer;
for(const button of document.querySelectorAll('.copy-mail')){
 button.addEventListener('click',async()=>{
  const row=button.closest('.emailrow');
  const email=row.querySelector('a');
  const label=row.querySelector('span').textContent;
  clearTimeout(mailTimer);
  try{
   await navigator.clipboard.writeText(email.textContent);
   mailStatus.textContent=label+' email copied.';
  }catch{
   const range=document.createRange();range.selectNodeContents(email);
   const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
   mailStatus.textContent='Address selected. Use Copy to save it.';
  }
  mailTimer=setTimeout(()=>mailStatus.textContent='',3500);
 });
}
const dialog=document.querySelector('dialog');
document.querySelectorAll('[data-project]').forEach(b=>b.addEventListener('click',()=>{
 const content=document.querySelector('#case-content');
 content.replaceChildren(document.getElementById(b.dataset.project).content.cloneNode(true));
 content.querySelector('h2').id='case-title';
 dialog.showModal();dialog.scrollTop=0;
}));
document.querySelector('#dismiss').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});

// Keep the page readable without JavaScript. Animate only as each item arrives.
function enableScrollMotion() {
  if (!('IntersectionObserver' in window)) return;
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  const images = [
    '.portrait', '.about-photo', '.media-banner',
    '.skills li', '.editorial-photo', '.press-portrait'
  ].join(', ');
  const copy = [
    '.identity', '.actions', '.portfolio', '.media-list', '.intro h2', '.intro p', '.projects h2',
    '.editorial h2', '.jobs article', '.invitation-copy', '.invitation-action', 'footer h2', '.emailrow'
  ].join(', ');
  const elements = document.querySelectorAll(images + ', ' + copy);
  const enter = new IntersectionObserver(entries => {
    if (!motion.matches) return;
    for (const {target, isIntersecting} of entries) {
      if (isIntersecting) target.classList.add('in-view');
    }
  });
  // Re-arm only after a full exit, so small scroll reversals never cause flicker.
  const leave = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) target.classList.remove('in-view');
    }
  }, {rootMargin: '120px 0px'});

  function syncMotion() {
    enter.disconnect();
    leave.disconnect();
    for (const el of elements) {
      el.classList.remove('in-view');
      if (!motion.matches) continue;
      el.dataset.entrance = el.matches(images) ? 'pop' : 'rise';
      enter.observe(el);
      leave.observe(el);
    }
  }
  syncMotion();
  motion.addEventListener?.('change', syncMotion);
}
enableScrollMotion();

// Keep the hit area and name still while the mark completes a single turn.
const allowSpin = matchMedia('(prefers-reduced-motion: no-preference)');
for (const skill of document.querySelectorAll('.skills li')) {
  const logo = skill.querySelector('img');
  function spin() {
    if (allowSpin.matches) skill.classList.add('spinning');
  }
  function settle() { skill.classList.remove('spinning'); }
  skill.addEventListener('pointerenter', e => {
    if (e.pointerType !== 'touch') spin();
  });
  skill.addEventListener('pointerup', e => {
    if (e.pointerType === 'touch') spin();
  });
  skill.addEventListener('pointermove', e => {
    if (!allowSpin.matches || e.pointerType === 'touch') return;
    const {left, width} = skill.getBoundingClientRect();
    logo.style.setProperty('--lean', ((e.clientX-left)/width - .5)*16 + 'deg');
  });
  skill.addEventListener('pointerleave', () => logo.style.removeProperty('--lean'));
  logo.addEventListener('animationend', settle);
  logo.addEventListener('animationcancel', settle);
}

// Wrap the original items beyond the edge, keeping links, IDs and dialogs unique.
function startFlow(row, heading, label, speed) {
  const cards = Array.from(row.children);
  const controls = document.createElement('div');
  controls.className = 'flow-controls';
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', label + ' controls');
  const icons = {
    Previous: '<path d="M14.5 5 8 12l6.5 7"/>',
    Pause: '<path d="M9 6v12m6-12v12" stroke-width="3"/>',
    Play: '<path d="M8 5v14l11-7z" fill="currentColor"/>',
    Next: '<path d="m9.5 5 6.5 7-6.5 7"/>'
  };
  function setIcon(button, name) {
    const title = name + ' ' + label;
    button.title = title;
    button.setAttribute('aria-label', title);
    button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24">' + icons[name] + '</svg>';
  }
  const [prev, toggle, next] = ['Previous', 'Pause', 'Next'].map(name => {
    const b = document.createElement('button');
    b.type = 'button';
    setIcon(b, name);
    controls.append(b);
    return b;
  });
  heading.append(controls);
  row.classList.add('flow-row');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let position = 0, pitch = 0, frame = 0, last = 0, seen = false;
  let paused = false, hover = false, keyboard = false, drag = null, step = null;
  const count = cards.length;
  const mod = x => ((x % count) + count) % count;
  function paint() {
    const offset = mod(position);
    cards.forEach((card,i) => {
      const slot = mod(i - offset + 1) - 1;
      card.style.transform = 'translate3d(' + ((slot-i)*pitch).toFixed(3) + 'px,0,0)';
    });
  }
  function measure() {
    if (!motion.matches) {
      cards.forEach(card => card.style.removeProperty('transform'));
      return;
    }
    // Measure fractional spacing too, to avoid a one-pixel hitch at the seam.
    const size = getComputedStyle(cards[0]);
    pitch = parseFloat(size.width) + (parseFloat(getComputedStyle(row).columnGap) || 0);
    paint();
  }
  function animate(now) {
    frame = 0;
    if (step) {
      const t = Math.min(1, Math.max(0, now-step.start)/380);
      position = step.from + (step.to-step.from)*(1-Math.pow(1-t,3));
      if (t===1) step = null;
    } else if (last) {
      position = mod(position + speed*Math.min(60, now-last)/(1000*pitch));
    }
    last = now;
    paint();
    update();
  }
  function update() {
    const run = seen && motion.matches && !document.hidden && !dialog.open && !drag &&
      (step || (!paused && !hover && !keyboard));
    if (run && !frame) frame = requestAnimationFrame(animate);
    if (!run) {
      cancelAnimationFrame(frame);
      frame = last = 0;
    }
  }
  function pause(value) {
    paused = value;
    setIcon(toggle, paused ? 'Play' : 'Pause');
    update();
  }
  function go(to) {
    step = {from:position, to, start:performance.now()};
    update();
  }
  prev.onclick = () => go(Math.ceil((step?.to ?? position) - .025)-1);
  next.onclick = () => go(Math.floor((step?.to ?? position) + .025)+1);
  toggle.onclick = () => {
    pause(!paused);
    if (paused && !step) go(Math.round(position));
  };
  row.addEventListener('pointermove', e => {
    if (e.pointerType==='mouse' && !hover) { hover=true; update(); }
    if (!drag || e.pointerId!==drag.id) return;
    const dx = e.clientX-drag.x;
    if (!drag.moved && Math.abs(dx)<7) return;
    drag.moved = true;
    row.setPointerCapture(e.pointerId);
    position = drag.position - dx/pitch;
    paint();
  });
  row.addEventListener('pointerleave', () => { hover=false; update(); });
  row.addEventListener('dragstart', e => { if (motion.matches) e.preventDefault(); });
  row.addEventListener('pointerdown', e => {
    if (!motion.matches || e.button!==0 || !e.isPrimary) return;
    step = null;
    drag = {id:e.pointerId, x:e.clientX, position, moved:false};
    update();
  });
  function release(e) {
    if (!drag || drag.id!==e.pointerId) return;
    const {moved, position:origin}=drag;
    drag=null;
    if (moved) {
      const delta = position-origin;
      const target = Math.abs(delta)>.12 && Math.abs(delta)<.5 ?
        (delta>0 ? Math.floor(origin)+1 : Math.ceil(origin)-1) : Math.round(position);
      go(target);
    } else update();
  }
  window.addEventListener('pointerup',release);
  window.addEventListener('pointercancel',release);
  row.addEventListener('focusin', e => {
    if (!motion.matches || !e.target.matches(':focus-visible')) return;
    const index=cards.findIndex(item=>item.contains(e.target));
    if (index<0) return;
    keyboard=true;
    step=null;
    const slot=mod(index-position+1)-1;
    if (slot<0 || (slot+1)*pitch>row.clientWidth+1) position=index;
    paint();
    update();
  });
  row.addEventListener('focusout',e=>{
    if (!row.contains(e.relatedTarget)) { keyboard=false; update(); }
  });
  function revealTarget() {
    if (!motion.matches || !location.hash) return;
    const index=cards.findIndex(item=>item.id && '#'+item.id===location.hash);
    if (index<0) return;
    position=index;
    step=null;
    paint();
    pause(true);
  }
  window.addEventListener('hashchange',revealTarget);
  document.addEventListener('visibilitychange',update);
  new MutationObserver(update).observe(dialog,{attributes:true,attributeFilter:['open']});
  new ResizeObserver(measure).observe(row);
  new IntersectionObserver(([entry])=>{seen=entry.isIntersecting;update()}).observe(row);
  motion.addEventListener?.('change',()=>{
    step=drag=null;
    keyboard=hover=false;
    measure();
    update();
  });
  measure();
  revealTarget();
}
if ('ResizeObserver' in window && 'IntersectionObserver' in window) {
  startFlow(document.querySelector('.portfolio'),document.querySelector('.flow-heading'),'projects',34);
  startFlow(document.querySelector('.media-list'),document.querySelector('.media-banner'),'media',-30);
}

// Email requests stay on the visitor's device until they send the draft.
const bookLink = document.querySelector('#book-link');
const booking = document.querySelector('#booking');
const requestForm = document.querySelector('#booking-form');
const {day, hour, topic, note} = requestForm.elements;
const bookingStatus = document.querySelector('#booking-status');
const bookingText = document.querySelector('#booking-text');
const recipient = bookLink.href.split('?')[0];
const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
if (booking.showModal) {
  bookLink.setAttribute('aria-haspopup','dialog');
  bookLink.setAttribute('aria-controls','booking');
  bookLink.addEventListener('click', event => {
    event.preventDefault();
    const now = new Date();
    day.min = new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
    document.querySelector('#local-zone').textContent = 'Your time zone · ' + localZone.replaceAll('_',' ');
    booking.showModal();
    booking.scrollTop = 0;
  });
}
document.querySelector('#close-booking').onclick = () => booking.close();
booking.addEventListener('click',e => { if (e.target===booking) booking.close(); });
function clearRequestStatus() {
  hour.setCustomValidity('');
  bookingStatus.textContent = '';
  bookingText.hidden = true;
  bookingText.value = '';
}
requestForm.addEventListener('input', clearRequestStatus);
booking.addEventListener('close', clearRequestStatus);
requestForm.addEventListener('submit',async event=>{
  event.preventDefault();
  clearRequestStatus();
  const start = new Date(day.value+'T'+hour.value);
  if (!(start > new Date()) || start.getHours()!==Number(hour.value.slice(0,2))) {
    hour.setCustomValidity('Please choose a valid time in the future.');
    hour.reportValidity();
    return;
  }
  const format = zone => start.toLocaleString('en-GB',{
    dateStyle:'full',timeStyle:'short',timeZone:zone
  });
  const subject = 'Appointment request – '+topic.value;
  const body = [
    'Hi Chidozie,','',
    topic.value === 'Something else' ? 'I’d like to request an appointment.' : 'I’d like to book a conversation about '+topic.value.toLowerCase()+'.',
    '', 'My preferred time is '+format(localZone)+' ('+localZone+').',
    ...(localZone==='Europe/London' ? [] : ['London time is '+format('Europe/London')+'.']),
    ...(note.value.trim() ? ['',note.value.trim()] : []),
    '', 'Would that time work for you?', '', 'Thank you'
  ].join('\r\n');
  if (event.submitter?.id==='copy-request') {
    try {
      await navigator.clipboard.writeText(body);
      bookingStatus.textContent='Request copied. Paste it into an email to the address below.';
    } catch {
      bookingText.value=body;
      bookingText.hidden=false;
      bookingText.select();
      bookingStatus.textContent='Copy the message below and paste it into an email.';
    }
    return;
  }
  bookingStatus.textContent='Send the draft in your email app. If it didn’t open, use Copy request.';
  location.href=recipient+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
});
