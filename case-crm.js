(() => {
  const cover = document.querySelector('.crm-cover');
  const example = document.getElementById('crm-example');
  if (!cover || !example) return;

  const logo = `<svg viewBox="0 0 40 40" aria-hidden="true">
    <rect width="40" height="40" rx="11" fill="#5253ed"/>
    <path d="M21 7 6 23v5h16v6h6v-6h5v-6h-5V12l-6 6v4h-7L29 7z" fill="white"/>
  </svg>`;
  const check = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"
    stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>`;

  const price = 180000;
  const advance = price / 2;
  const money = n => n.toLocaleString('ru-RU') + ' ₸';
  cover.innerHTML = `
    <div class="crm-board">
      <div class="crm-rail">
        ${logo}
        <svg viewBox="0 0 24 24"><path d="M3 6V4h7l3 3h8v13H3zM8 11v4m4-4v6m4-6v2"/></svg>
        <svg viewBox="0 0 24 24"><circle cx="10" cy="8" r="4"/><path d="M2 20c0-8 16-8 16 0M17 5q5 3 0 6m1 3q4 1 4 6"/></svg>
        <svg viewBox="0 0 24 24"><path d="m3 6 2 2 4-4m-6 12 2 2 4-4M13 7h8m-8 10h8"/></svg>
        <svg viewBox="0 0 24 24"><path d="M19 8V4H5a2 2 0 0 0 0 4h16v12H3V6m18 6h-6v4h6"/></svg>
      </div>
      <div class="crm-board-top"><b>Заказы</b><span>＋ Новый заказ</span></div>
      <div class="crm-lane">
        <b>В работе</b>
        <div class="crm-ticket">
          <div class="crm-hills"></div>
          Лендинг кофейни
          <span>${money(price)}</span>
        </div>
      </div>
      <div class="crm-lane">
        <b>На проверке</b>
        <div class="crm-ticket">
          <div class="crm-arch"></div>
          Витрина мебели
          <span>${money(240000)}</span>
        </div>
      </div>
    </div>
    <div class="crm-receipt">${check}<span>Получен аванс</span><b>+ ${money(advance)}</b></div>`;

  const steps = [
    ['Новые', 0, 'Кофейня заказала сайт и перевела половину суммы. Запишите аванс в карточку заказа.', 'Записать аванс'],
    ['В работе', advance, 'Аванс учтён. Первая версия сайта готова, пора показать её заказчику.', 'На проверку'],
    ['На проверке', advance, 'Клиент проверил меню и подтвердил запуск. Теперь можно закрыть работу.', 'Сдать сайт'],
    ['Завершены', advance, 'Сайт сдан. Клиент ещё должен половину суммы. Отметьте второй платёж после получения.', 'Записать остаток'],
    ['Завершены', price, 'Оплата получена полностью. В списке долгов этого заказа больше нет.', 'Пройти ещё раз'],
  ];
  example.innerHTML = `
    <div class="crm-panel">
      <div class="crm-brand">${logo} 4emtype <span>Демо</span></div>
      <div class="crm-hills"></div>
      <h3>Лендинг кофейни</h3>
      <div class="crm-steps" aria-hidden="true">
        ${steps.slice(0, 4).map(([name]) => '<span>' + name + '</span>').join('')}
      </div>
      <div class="crm-total">Сумма заказа <b>${money(price)}</b></div>
      <div class="crm-meter" aria-hidden="true"></div>
      <div class="crm-amounts"><div>Получено<b></b></div><div>К оплате<b></b></div></div>
      <div class="crm-caption" role="status" aria-atomic="true"><span></span><span></span></div>
      <div class="crm-actions">
        <button type="button">Назад</button>
        <button type="button"></button>
      </div>
    </div>
    <div class="crm-story">
      <div class="micro">React <b>/</b> Node.js <b>/</b> SQLite</div>
      <h2>Сайт сдан.<br>А оплата?</h2>
      <p>В команде легко упустить последний платёж. Разработчик переводит сайт в «Завершены», и по доске уже непонятно, с кем ещё нужно сверить расчёты.</p>
      <p>В 4emtype CRM я разделил эти статусы. Даже если разработчик закрыл заказ, долг клиента останется в «Финансах» до последнего платежа.</p>
      <p class="credits">Здесь можно пройти один заказ с вымышленными данными. Все действия остаются в этом окне.</p>
    </div>`;

  const [back, next] = example.querySelectorAll('button');
  const [paid, debt] = example.querySelectorAll('.crm-amounts b');
  const [status, caption] = example.querySelectorAll('.crm-caption span');
  const labels = example.querySelectorAll('.crm-steps span');
  let step = 0;
  function render() {
    const [stage, received, hint, action] = steps[step];
    for (const label of labels) label.classList.toggle('current', label.textContent === stage);
    paid.textContent = money(received);
    debt.textContent = money(price - received);
    example.style.setProperty('--crm-paid', received / price);
    status.textContent = stage + '. Получено ' + paid.textContent + '. К оплате ' + debt.textContent + '. ';
    caption.textContent = hint;
    if (step === 0 && document.activeElement === back) next.focus({preventScroll: true});
    back.disabled = step === 0;
    next.textContent = action;
  }
  back.onclick = () => { if (step) step--; render(); };
  next.onclick = () => { step = (step + 1) % steps.length; render(); };
  example.closest('dialog').addEventListener('close', () => { step = 0; render(); });
  render();
})();
