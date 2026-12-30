(() => {
  const venue = document.body.className;
  const food = venue === 'tavola';
  const barber = venue === 'srez';
  const offers = {
    tavola: [
      ['Буррата', 'Томаты, базилик, масло первого отжима', 3600, 'Закуски'],
      ['Брускетта', 'Печёный перец, рикотта, фокачча', 2100, 'Закуски'],
      ['Ригатони', 'Томаты, страчателла, пармезан', 4200, 'Паста'],
      ['Тальятелле', 'Белые грибы, шалфей, сливочное масло', 4900, 'Паста'],
      ['Тирамису', 'Эспрессо, маскарпоне, какао', 2300, 'Десерты'],
      ['Панна-котта', 'Ваниль, кислая вишня', 1900, 'Десерты'],
    ],
    srez: [
      ['Стрижка', '45 минут · мытьё и укладка', 6000],
      ['Оформление бороды', '30 минут · форма и контур', 3500],
      ['Стрижка + борода', '75 минут · полный образ', 8500],
      ['Стрижка машинкой', '30 минут · одна длина', 3500],
    ],
    lumi: [
      ['Консультация', 'Осмотр и обсуждение плана лечения', 3500],
      ['Детский приём', 'Знакомство с врачом и кабинетом', 4000],
      ['Гигиена', 'Профессиональная чистка', 18000],
      ['Ортодонтия', 'Консультация по коррекции прикуса', 5500],
    ],
  }[venue];
  const $ = s => document.querySelector(s);
  const form = $('#booking');
  const {service, master, date, guests} = form.elements;
  const dialog = $('dialog');
  const money = n => new Intl.NumberFormat('ru-RU').format(n) + ' ₸';
  const price = value => (venue === 'lumi' ? 'от ' : '') + money(value);
  const count = offers.map(() => 0);
  function total() {
    return count.reduce((sum, n, i) => sum + n * offers[i][2], 0);
  }
  function updateMenu() {
    count.forEach((n, i) => {
      const row = $('#items').children[i];
      row.querySelector('output').textContent = n;
      row.querySelector('button').disabled = n === 0;
      row.querySelector('button:last-child').disabled = n >= 20;
    });
    $('#total').textContent = total() ? 'Ваш ужин · ' + money(total()) : 'Нажмите «+», чтобы посчитать стоимость ужина.';
  }
  offers.forEach(([title, desc, value], i) => {
    const row = document.createElement('article');
    row.innerHTML = '<div><h3>' + title + '</h3><p>' + desc + '</p></div><b>' + price(value) + '</b>';
    if (food) {
      row.innerHTML += '<div class="counter"><button aria-label="Убрать ' + title + '">−</button><output></output><button aria-label="Добавить ' + title + '">+</button></div>';
      row.querySelectorAll('button').forEach((btn, n) => {
        btn.onclick = () => { count[i] += n ? 1 : -1; updateMenu(); };
      });
    } else {
      service.add(new Option(title + ' · ' + price(value), title));
      const link = document.createElement('a');
      link.href = '#book';
      link.textContent = barber ? '↘' : 'Выбрать ↗';
      link.setAttribute('aria-label', 'Выбрать услугу «' + title + '»');
      link.onclick = () => { service.selectedIndex = i; times(); };
      row.append(link);
    }
    $('#items').append(row);
  });
  if (food) {
    updateMenu();
    const filters = $('.filters');
    for (const name of ['Всё', ...new Set(offers.map(o => o[3]))]) {
      const btn = document.createElement('button');
      btn.textContent = name;
      btn.setAttribute('aria-pressed', name === 'Всё');
      btn.onclick = () => {
        for (const b of filters.children) b.setAttribute('aria-pressed', btn === b);
        offers.forEach((o, i) => $('#items').children[i].hidden = name !== 'Всё' && name !== o[3]);
      };
      filters.append(btn);
    }
  }
  // Start tomorrow in the venue's time zone so no expired slots appear.
  const format = new Intl.DateTimeFormat('ru-RU', {
    timeZone:'Asia/Almaty', weekday:'short', month:'long', day:'numeric',
  });
  const now = Date.now();
  for (let i = 1; i <= 14; i++) date.add(new Option(format.format(now + i * 86400000)));
  function times() {
    const options = food ? ['16:00','17:30','18:00','19:30','20:30','21:00'] :
      barber ? ['10:00','11:30','13:00','15:30','17:00','19:00'] : ['09:00','10:30','12:00','14:00','15:30','17:00'];
    const busy = (date.selectedIndex + (master?.selectedIndex || 0) + (service?.selectedIndex || 0) + 2) % options.length;
    $('.times').replaceChildren();
    options.forEach((time, i) => {
      const label = document.createElement('label');
      label.innerHTML = '<input type="radio" name="slot" value="' + time + '" required><span>' + time + '</span>';
      label.firstChild.disabled = i === busy;
      label.firstChild.checked = i === (busy === 0 ? 1 : 0);
      $('.times').append(label);
    });
  }
  times();
  date.onchange = times;
  if (master) master.onchange = times;
  if (service) service.onchange = times;
  form.onsubmit = e => {
    e.preventDefault();
    const lines = [date.value + ' · ' + form.elements.slot.value];
    if (food) {
      lines.push('Гостей — ' + guests.value);
      count.forEach((n, i) => { if (n) lines.push(offers[i][0] + ' × ' + n); });
      if (total()) lines.push('Сумма по меню — ' + money(total()));
    } else {
      lines.push(service.selectedOptions[0].textContent);
      if (master) lines.push('Мастер — ' + master.value, offers[service.selectedIndex][1]);
    }
    $('dialog output').textContent = lines.join('\n');
    dialog.showModal();
  };
  $('#edit').onclick = () => dialog.close();
  $('#reset').onclick = () => {
    dialog.close();
    form.reset();
    if (service) service.selectedIndex = 0;
    times();
    if (food) { count.fill(0); updateMenu(); $('.filters button').click(); }
    location.hash = 'menu';
  };
})();
