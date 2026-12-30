(() => {
  const find = selector => document.querySelector(selector);
  const story = find('.story'), poster = find('.poster');
  const buttons = [...story.querySelectorAll('.steps button')];
  const notes = story.querySelectorAll('.notes p');
  const images = story.querySelectorAll('.screens img');
  const arrows = story.querySelectorAll('.transport button');
  const demo = find('.demo');
  let current = -1;
  function show(i) {
    if (i === current) return;
    current = i;
    poster.dataset.slide = i;
    buttons.forEach((button,n) => {
      button.setAttribute('aria-pressed',n===i);
      notes[n].hidden = n!==i;
    });
    images.forEach((image,n)=>image.setAttribute('aria-hidden',i!==n+1));
    find('#count').textContent = '0'+(i+1)+' / 04';
    poster.style.setProperty('--step',i);
  }
  show(0);
  demo.hidden=false;
  story.classList.add('enhanced');
  buttons.forEach((b,i)=>b.addEventListener('click',()=>show(i)));
  arrows.forEach((b,n)=>b.addEventListener('click',()=>show((current+(n?1:3))%4)));
  let origin;
  poster.addEventListener('touchstart',e=>{origin=e.touches.length===1?e.touches[0]:null},{passive:true});
  poster.addEventListener('touchend',e=>{
    if(!origin)return;
    const dx=e.changedTouches[0].clientX-origin.clientX;
    const dy=e.changedTouches[0].clientY-origin.clientY;
    if(Math.abs(dx)>Math.max(48,Math.abs(dy)*1.4))show((current+(dx<0?1:3))%4);
    origin=null;
  },{passive:true});
  const dialog=find('#brief-demo'), form=dialog.querySelector('form');
  const fields=form.querySelectorAll('fieldset'), output=form.querySelector('output');
  let step;
  function display(n){
    step=n;
    fields.forEach((group,i)=>{group.hidden=group.disabled=n!==i});
    output.hidden=n!==3;
    find('.demo-status').textContent=n===3?'Вот что получилось':'Шаг '+(n+1)+' из 3';
    find('.next').textContent=['Далее →','Далее →','Посмотреть текст','Закрыть пример'][n];
    find('.back').disabled=!n;
    if(n===3){
      const value=name=>form.elements.namedItem(name).value.trim();
      const site=value('project').toLowerCase();
      const time=value('time');
      const deadline=time==='Пока не знаю'?'Срок пока не знаю.':'Планирую запуск '+time.toLowerCase()+'.';
      output.textContent='Здравствуйте! Я '+value('client')+'. Мне нужен '+site+'.\n'+
        'На сайте хочу показать '+value('idea').replace(/[.]$/, '')+'.\n'+deadline+'\nМой контакт — '+value('contact');
    }
    if(dialog.open)find('.next').focus({preventScroll:true});
  }
  demo.onclick=()=>{form.reset();display(0);dialog.showModal()};
  dialog.querySelector('.close').onclick=()=>dialog.close();
  find('.back').onclick=()=>display(step-1);
  form.onsubmit=e=>{
    e.preventDefault();
    if(step===3){dialog.close();return}
    const empty=[...fields[step].querySelectorAll('[required]')].find(el=>!el.value.trim());
    if(empty){empty.value='';empty.reportValidity();return}
    display(step+1);
  };

  document.querySelectorAll('[data-copy]').forEach(button=>{
    button.onclick=async()=>{
      const value=button.dataset.copy;
      try{
        await navigator.clipboard.writeText(value);
        find('#copied').textContent='В буфере обмена — '+value;
      }catch{
        find('#copied').textContent='Выделите и скопируйте — '+value;
        const range=document.createRange();
        range.selectNodeContents(find('#copied').lastChild);
        range.setStart(find('#copied').lastChild,find('#copied').textContent.length-value.length);
        const selection=getSelection();
        selection.removeAllRanges();selection.addRange(range);
      }
    };
  });
})();
