(() => {
  const links = document.querySelectorAll('[data-enquiry]');
  if (!links.length || !window.HTMLDialogElement?.prototype.showModal) return;

  const projects = [
    ['Сайт', 'создание сайта', 'Хочу показать меню кофейни и принимать заказы на самовывоз.'],
    ['3D-графика', '3D-графику', 'Нужна 3D-модель товара, которую можно вращать на странице.'],
    ['Telegram-бот', 'Telegram-бота', 'Хочу записывать клиентов на занятия и напоминать о встречах.'],
    ['Скрипт', 'автоматизацию', 'Хочу собирать заказы из трёх таблиц в один отчёт.'],
    ['CRM', 'разработку CRM', 'Хочу, чтобы команда видела заказы, сроки и платежи в одном окне.'],
    ['Другое', 'проект', 'Расскажите, что хотите сделать и для кого.'],
  ];
  const presets = { sites: 0, 'team-site': 0, metal: 1, 'bot-demo': 2, corruptionnet: 2, scripts: 3, crm: 4 };
  const telegram = 'https://t.me/qodesi';
  const dialog = document.createElement('dialog');
  dialog.className = 'enquiry';
  dialog.id = 'enquiry';
  dialog.setAttribute('aria-labelledby', 'enquiry-title');
  dialog.innerHTML = `
    <div class="eq-top">
      <h2 id="enquiry-title" tabindex="-1" autofocus>Обсудить проект</h2>
      <button type="button" class="eq-close" aria-label="Закрыть заявку">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M4 4l12 12M4 16 16 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
        </svg>
      </button>
    </div>
    <form autocomplete="off">
      <fieldset>
        <legend>Что вам нужно?</legend>
        <div class="eq-types">${projects.map(([label], index) => `
          <label><input type="radio" name="project" value="${index}" ${index === 0 ? 'checked' : ''}><span>${label}</span></label>
        `).join('')}</div>
      </fieldset>
      <label>Какую задачу нужно решить?
        <textarea name="goal" required rows="3" maxlength="600"></textarea>
      </label>
      <div class="eq-pair">
        <label>Срок <span>по желанию</span>
          <input type="text" name="deadline" maxlength="60" placeholder="За месяц">
        </label>
        <label>Бюджет <span>по желанию</span>
          <input type="text" name="budget" maxlength="60" placeholder="В любой валюте">
        </label>
      </div>
      <p class="eq-note">Перед отправкой вы сможете изменить текст.</p>
      <div class="eq-actions">
        <button type="submit" class="eq-main">Подготовить текст <span aria-hidden="true">→</span></button>
        <a class="eq-plain" href="${telegram}" target="_blank" rel="noopener noreferrer">Сразу в Telegram ↗</a>
      </div>
    </form>
    <div class="eq-review" hidden>
      <label>Сообщение для @qodesi
        <textarea class="eq-draft" required rows="7" maxlength="1500" autocomplete="off"></textarea>
      </label>
      <p class="eq-note">Telegram откроется с черновиком. Отправьте его сами, когда будете готовы.</p>
      <div class="eq-actions">
        <a class="eq-main" target="_blank" rel="noopener noreferrer">Открыть Telegram <span aria-hidden="true">↗</span></a>
        <button type="button" class="eq-copy">Скопировать</button>
      </div>
      <div class="eq-bottom">
        <button type="button" class="eq-plain">← К деталям</button>
        <span role="status"></span>
      </div>
    </div>`;
  document.body.append(dialog);

  const find = selector => dialog.querySelector(selector);
  const form = find('form');
  const { project, goal, deadline, budget } = form.elements;
  const review = find('.eq-review');
  const draft = find('.eq-draft');
  const status = find('[role="status"]');
  const send = review.querySelector('a');
  const note = form.querySelector('.eq-note');
  const initialNote = note.textContent;
  let opener, generated;

  function showReview(visible) {
    form.hidden = visible;
    review.hidden = !visible;
    const title = find('h2');
    title.textContent = visible ? 'Черновик заявки' : 'Обсудить проект';
    status.textContent = '';
    dialog.scrollTop = 0;
    title.focus({ preventScroll: true });
  }

  function compose() {
    return [
      'Здравствуйте, Хари! Хочу обсудить ' + projects[project.value][1] + '.',
      goal.value.trim(),
      deadline.value.trim() && 'Срок — ' + deadline.value.trim(),
      budget.value.trim() && 'Бюджет — ' + budget.value.trim(),
    ].filter(Boolean).join('\n');
  }

  function updateLink() {
    const text = draft.value.trim();
    status.textContent = '';
    draft.setCustomValidity(text ? '' : 'Добавьте текст сообщения.');
    send.href = text ? telegram + '?text=' + encodeURIComponent(text) : telegram;
  }

  form.oninput = () => {
    goal.placeholder = projects[project.value][2];
    goal.setCustomValidity(goal.value.trim() ? '' : 'Опишите задачу в нескольких словах.');
    note.textContent = generated && draft.value !== generated && compose() !== generated
      ? 'Новый текст заменит ваши правки в черновике.'
      : initialNote;
  };
  form.onsubmit = event => {
    event.preventDefault();
    const message = compose();
    if (message !== generated || !draft.value.trim()) draft.value = message;
    generated = message;
    updateLink();
    showReview(true);
  };
  draft.oninput = updateLink;
  send.onclick = event => {
    if (!draft.reportValidity()) event.preventDefault();
  };
  find('.eq-review .eq-plain').onclick = () => showReview(false);
  find('.eq-copy').onclick = async () => {
    if (!draft.reportValidity()) return;
    try {
      await navigator.clipboard.writeText(draft.value.trim());
      status.textContent = 'Текст скопирован';
    } catch {
      draft.focus();
      draft.select();
      status.textContent = 'Текст выделен. Выберите «Копировать».';
    }
  };

  for (const link of links) {
    link.setAttribute('aria-controls', dialog.id);
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const source = link.closest('dialog[open]');
      // A link inside a demo will be hidden after the demo closes.
      opener = source ? [...document.querySelectorAll('[data-open]')].find(el =>
        el.dataset.open === source.id && !el.closest('dialog')) : link;
      source?.close();
      const preset = presets[link.dataset.enquiry];
      if (preset !== undefined && Number(project.value) !== preset) {
        project.value = String(preset);
        form.oninput();
        showReview(false);
      }
      goal.placeholder = projects[project.value][2];
      status.textContent = '';
      dialog.showModal();
      dialog.scrollTop = 0;
    });
  }
  find('.eq-close').onclick = () => dialog.close();
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom)
      dialog.close();
  };
  dialog.onclose = () => {
    if (!dialog.open && !document.querySelector('dialog[open]')) {
      const target = opener?.getClientRects().length ? opener : document.querySelector('.menu');
      target?.focus({ preventScroll: true });
    }
  };
})();
