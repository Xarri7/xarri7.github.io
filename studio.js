(() => {
  const root = document.querySelector('.studio');
  const menu = document.querySelector('.menu');
  const header = document.querySelector('header');
  function toggleMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    header.classList.toggle('expanded',open);
  }
  menu.hidden = false;
  header.classList.add('js-menu');
  menu.onclick = () => toggleMenu(!header.classList.contains('expanded'));
  document.addEventListener('click',e=>{
    if (!menu.contains(e.target)) toggleMenu(false);
  });
  document.addEventListener('keydown',e=>{
    if (e.key === 'Escape' && header.classList.contains('expanded')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  header.addEventListener('focusout', e=>{
    if (e.relatedTarget && !header.contains(e.relatedTarget)) toggleMenu(false);
  });
  const clock = document.querySelector('.location time');
  const local = new Intl.DateTimeFormat('ru-RU',{timeZone:'Asia/Almaty',hour:'2-digit',minute:'2-digit'});
  const tick = () => { clock.textContent = local.format(new Date()); };
  tick();
  setInterval(tick,15000);

  function openSheet(id) {
    const panel=document.getElementById(id);
    if (!panel?.matches('dialog.sheet') || panel.open) return;
    panel.showModal();
    panel.scrollTop=0;
  }
  document.querySelectorAll('[data-open]').forEach(link=>{
    link.setAttribute('aria-haspopup','dialog');
    link.addEventListener('click',event=>{
      if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return;
      event.preventDefault();
      openSheet(link.dataset.open);
    });
  });
  root.querySelectorAll('dialog').forEach(panel=>{
    panel.querySelector('.dismiss')?.addEventListener('click',()=>panel.close());
    panel.addEventListener('click',event=>{
      if(event.target !== panel)return;
      const r=panel.getBoundingClientRect();
      if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)panel.close();
    });
    panel.addEventListener('close',()=>{
      if(location.hash==='#'+panel.id && location.protocol!=='file:'){
        history.replaceState(null,'',location.pathname+location.search);
      }
    });
  });
  root.querySelector('a[href="#top"]').addEventListener('click',e=>e.currentTarget.closest('dialog').close());
  const followHash=()=>openSheet(location.hash.slice(1));
  window.addEventListener('hashchange',followHash);
  followHash();

  const device = root.querySelector('.devices');
  const shots = Array.from(device.querySelectorAll('img'));
  const sizes = Array.from(device.querySelectorAll('button'));
  device.querySelector('.switch').hidden = false;
  sizes.forEach((button, index) => button.addEventListener('click', () => {
    sizes.forEach((item, i) => {
      item.setAttribute('aria-pressed', i === index);
      shots[i].hidden = i !== index;
    });
    const shot = shots[index];
    device.querySelector('#resolution').textContent = shot.getAttribute('width') + ' × ' + shot.getAttribute('height');
  }));

  // Short, local walkthrough. Only fictional, predefined answers are possible.
  const chat = root.querySelector('.chat');
  const responses = root.querySelector('.responses');
  const prompts = [
    [chat.textContent.trim(), ['Просили деньги', 'Требовали подарок']],
    ['Где это произошло?', ['В офисе', 'По телефону']],
    ['Есть ли материалы?', ['Есть переписка', 'Нет материалов']]
  ];
  const answers = [];
  function bubble(text, className = '') {
    const item = document.createElement('p');
    item.className = className;
    item.textContent = text;
    chat.append(item);
  }
  function choice(label, action, secondary = false) {
    const button = document.createElement('button');
    button.type = 'button';
    if (secondary) button.className = 'secondary';
    button.textContent = label;
    button.onclick = () => {
      action();
      renderChat();
      responses.querySelector('button').focus({preventScroll:true});
    };
    responses.append(button);
  }
  function renderChat() {
    chat.replaceChildren();
    responses.replaceChildren();
    const step = answers.length;
    if (step === prompts.length) {
      bubble('Черновик обращения');
      bubble(answers.join('. '), 'draft');
      choice('Начать заново', () => { answers.length = 0; });
    } else {
      if (step) bubble(answers[step - 1], 'reply');
      bubble(prompts[step][0]);
      for (const answer of prompts[step][1]) choice(answer, () => answers.push(answer));
    }
    if (step) choice('Назад', () => answers.pop(), true);
    responses.hidden = false;
  }
  renderChat();

  const batches = [
    [[101, 12000], [102, 8000], [103, 17000]],
    [[103, 17000], [104, 9000], [105, 15000]]
  ];
  const sheets = root.querySelector('.sheets');
  const result = root.querySelector('.result');
  const actions = root.querySelector('.report-actions');
  const download = actions.querySelector('a');
  const toggle = actions.querySelector('button');
  const money = value => value.toLocaleString('ru-RU') + ' ₸';
  function sheet(label, rows, duplicate) {
    const table = document.createElement('table');
    table.createCaption().textContent = label;
    for (const [id, value] of rows) {
      const row = table.insertRow();
      row.insertCell().textContent = '#' + id;
      row.insertCell().textContent = money(value);
      if (duplicate.has(id)) row.className = 'duplicate';
    }
    sheets.append(table);
  }
  function report(merged) {
    const orders = new Map();
    const duplicates = new Set();
    for (const batch of batches) {
      for (const [id, value] of batch) {
        if (orders.has(id)) duplicates.add(id);
        orders.set(id, value);
      }
    }
    sheets.replaceChildren();
    if (merged) {
      sheet('Без повторов', orders, new Set());
      const total = Array.from(orders.values()).reduce((a, b) => a + b, 0);
      result.textContent = orders.size + ' заказов на ' + money(total) + ' · Убрал повтор №' + [...duplicates].join(', ');
      const csv = ['Заказ;Сумма (KZT)', ...Array.from(orders, row => row.join(';'))].join('\r\n');
      download.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent('\uFEFF' + csv);
    } else {
      batches.forEach((batch, index) => sheet('Файл 0' + (index + 1), batch, duplicates));
      result.textContent = 'Заказ №' + [...duplicates].join(', ') + ' попал в обе таблицы';
    }
    toggle.textContent = merged ? 'К исходным данным' : 'Объединить таблицы';
    download.hidden = !merged;
    actions.hidden = false;
  }
  toggle.onclick = () => report(download.hidden);
  report(false);
})();
