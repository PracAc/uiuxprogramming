const form = document.querySelector('#plan-form');
const steps = [...document.querySelectorAll('.flow-step')];
const progressItems = [...document.querySelectorAll('.progress-item')];
const titleInput = document.querySelector('#presentation-title');
const titleError = document.querySelector('#title-error');
const titleCount = document.querySelector('#title-count');
const bodyInput = document.querySelector('#memo-body');
const bodyCount = document.querySelector('#body-count');
const durationRange = document.querySelector('#duration-range');
const durationOutput = document.querySelector('#duration-output');
const priorityOption = document.querySelector('#priority-option');
const priorityOptions = document.querySelector('#priority-options');
const planList = document.querySelector('#plan-list');
const emptyState = document.querySelector('#empty-state');
const planCount = document.querySelector('#plan-count');
const archiveStatus = document.querySelector('#archive-status');
const navLinks = document.querySelectorAll('.main-nav a');
const menuToggle = document.querySelector('#menu-toggle');
const mainNav = document.querySelector('#main-nav');
const filterButtons = document.querySelectorAll('.filter-button');
let currentFilter = 'all';
const memoSearch = document.querySelector('#memo-search');
const memoSearchClear = document.querySelector('#memo-search-clear');
const memoSort = document.querySelector('#memo-sort');



let plans = readPlans();
let currentStep = 1;
let isSubmitting = false;
const saveButton = document.querySelector('#save-plan');
const submitStatus = document.querySelector('#submit-status');

function savePlans() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(plans));
    return true;
  } catch {
    return false;
  }
}

function showStep(number, moveFocus = true) {
  currentStep = number;
  steps.forEach(step => { step.hidden = Number(step.dataset.step) !== number; });
  progressItems.forEach((item, index) => {
    const isCurrent = index === number - 1;
    item.classList.toggle('is-current', isCurrent);
    item.classList.toggle('is-done', index < number - 1);
    if (isCurrent && number <= 3) item.setAttribute('aria-current', 'step');
    else item.removeAttribute('aria-current');
  });
  const heading = steps[number - 1].querySelector('h3');
  heading.tabIndex = -1;
  if (moveFocus) {
    heading.focus({ preventScroll: true });
    document.querySelector('#planner').scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  if(number <= 3){
    saveDraft();
  }
}

function validateTitle() {
  const title = titleInput.value.trim();
  if (!title) {
    titleError.textContent = '메모 제목을 입력해 주세요. 공백만으로는 저장할 수 없습니다.';
    titleInput.setAttribute('aria-invalid', 'true');
    titleInput.focus();
    return false;
  }
  if (title.length < 2) {
    titleError.textContent = '메모 제목은 2자 이상 입력해 주세요.';
    titleInput.setAttribute('aria-invalid', 'true');
    titleInput.focus();
    return false;
  }
  titleError.textContent = '';
  titleInput.removeAttribute('aria-invalid');
  return true;
}

function getFormValues() {
  return {
    title: titleInput.value.trim(),
    body: bodyInput.value.trim(),
    duration: durationValues[Number(durationRange.value)],
    priority: priorityOption.checked,
    priorityValue: form.querySelector('input[name="priority-value"]:checked').value
  };
}

const draftKey = "memo-plan-draft-v1";
const draftStatus = document.querySelector("#draft-status");
const draftDiscard = document.querySelector("#draft-discard");

function getDraftValues() {
  return {
    ...getFormValues(),
    title: titleInput.value,
    body: bodyInput.value,
    nickname: nickNameInput.value,
    step: currentStep
  };
}

function hasDraftInput(draft) {
  return Boolean(draft.title.trim() || draft.body.trim() || draft.nickname.trim() || draft.duration !== '10' || draft.priority || draft.step > 1);
}

function saveDraft() {
  if (currentStep > 3 || planner.hidden) return;
  const draft = getDraftValues();

  if (!hasDraftInput(draft)) {
    clearDraft();
    return;
  }

  try {
    sessionStorage.setItem(draftKey, JSON.stringify(draft));
    draftStatus.textContent = '작성 중인 메모를 임시 저장했습니다.';
    draftDiscard.hidden = false;
  } catch {
    draftStatus.textContent = '작성 중인 메모를 임시 저장하지 못했습니다. 새로고침시 작성내용이 사라질 수 있습니다.';
  }
}

form.addEventListener('input', saveDraft);
form.addEventListener('change', saveDraft);

function readDraft() {
  try {
    const draft = JSON.parse(sessionStorage.getItem(draftKey));
    return draft && typeof draft.title === 'string' ? draft : null;
  } catch {
    return null;
  }
}

function restoreDraft(moveFocus = true) {
  const draft = readDraft();
  if (!draft) return false;

  titleInput.value = draft.title.slice(0, 60);
  bodyInput.value = typeof draft.body === 'string' ? draft.body.slice(0, 2000) : '';
  bodyCount.textContent = `${bodyInput.value.length} / 2000자`;
  titleCount.textContent = `${titleInput.value.length} / 60자`;
  nickNameInput.value = String(draft.nickname || '').slice(0, 10);
  nickNameCount.textContent = `${nickNameInput.value.length} / 10`;

  const duration = durationValues.includes(draft.duration) ? draft.duration : '10';
  durationRange.value = String(durationValues.indexOf(duration));
  durationOutput.value = `${duration}일`;
  priorityOption.checked = draft.priority === true;
  const value = Object.prototype.hasOwnProperty.call(priorityNames, draft.priorityValue)
    ? draft.priorityValue : 'medium';
  form.elements.namedItem('priority-value').value = value;
  syncPriorityOptions();
  updateSummary();

  const validStep = Number.isInteger(draft.step) && draft.step >= 1 && draft.step <= 3;
  const step = validStep && titleInput.value.trim().length >= 2 ? draft.step : 1;
  agreeCheck.checked = true;
  handleAgreeChange();
  planner.hidden = false;
  showStep(step, moveFocus);
  draftStatus.textContent = `작성 중인 메모를 불러왔습니다. ${step}단계에서 이어서 작성할 수 있습니다.`;
  draftDiscard.hidden = false;
  return true;
}

function clearDraft() {
  try {
    sessionStorage.removeItem(draftKey);
    draftDiscard.hidden = true;
    draftStatus.textContent = '';
  } catch {
    draftStatus.textContent = '작성 중인 메모를 임시 저장한 내용을 삭제하지 못했습니다.';
  }
}

draftDiscard.addEventListener('click', () => {
  if (isSubmitting) return;
  clearDraft();
  form.reset();
  syncPriorityOptions();
  titleError.textContent = '';
  titleCount.textContent = '0 / 60자';
  bodyCount.textContent = '0 / 2000자';
  durationOutput.value = '10일';
  titleInput.removeAttribute('aria-invalid');
  updateSummary();
  showStep(1);
  draftStatus.textContent = '작성 중인 메모를 삭제하고 처음부터 작성할 수 있습니다.';
  titleInput.focus();
});

function priorityText(plan) {
  return plan.priority ? (priorityNames[plan.priorityValue] || '보통') : '설정 안 함';
}

function updateSummary() {
  const values = getFormValues();
  document.querySelector('#summary-title').textContent = values.title;
  document.querySelector('#summary-body').textContent = values.body || '작성하지 않음';
  document.querySelector('#summary-duration').textContent = `${values.duration}일`;
  document.querySelector('#summary-priority').textContent = priorityText(values);
}

bodyInput.addEventListener('input', () => {
  bodyCount.textContent = `${bodyInput.value.length} / 2000자`;
});

titleInput.addEventListener('input', () => {
  titleCount.textContent = `${titleInput.value.length} / 60자`;
  if (titleInput.getAttribute('aria-invalid') === 'true') validateTitle();
});

durationRange.addEventListener('input', () => {
  durationOutput.value = `${durationValues[Number(durationRange.value)]}일`;
});

function syncPriorityOptions() {
  const enabled = priorityOption.checked;
  priorityOptions.hidden = !enabled;
  priorityOptions.disabled = !enabled;
  priorityOption.setAttribute('aria-expanded', String(enabled));
}

priorityOption.addEventListener('change', syncPriorityOptions);
syncPriorityOptions();

form.addEventListener('submit', event => {
  event.preventDefault();
  if (currentStep === 1) document.querySelector('#info-next').click();
});

document.querySelector('#info-next').addEventListener('click', () => {
  if (validateTitle()) showStep(2);
});
document.querySelector('#option-prev').addEventListener('click', () => showStep(1));
document.querySelector('#option-next').addEventListener('click', () => {
  updateSummary();
  showStep(3);
});
document.querySelector('#edit-info').addEventListener('click', () => showStep(1));
document.querySelector('#edit-options').addEventListener('click', () => showStep(2));

function setSubmitState(state, message) {
  isSubmitting = state === 'loading';
  form.setAttribute('aria-busy', String(isSubmitting));
  saveButton.disabled = isSubmitting;
  draftDiscard.disabled = isSubmitting;
  saveButton.textContent = isSubmitting ? '저장하는 중…' : '메모 저장하기';
  submitStatus.textContent = message;
  submitStatus.classList.toggle('is-success', state === 'success');
  submitStatus.classList.toggle('has-error', state === 'error');
}

saveButton.addEventListener('click', () => {
  if (isSubmitting) return;
  if (!validateTitle()) {
    showStep(1);
    titleInput.focus();
    return;
  }
  setSubmitState('loading', '메모를 저장하고 있습니다.');
  requestAnimationFrame(() => {
    const plan = {
      id: typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
      ...getFormValues(),
      canceled: false,
      createdAt: new Date().toISOString()
    };
    plans.unshift(plan);
    const persisted = savePlans();
    if (!persisted) {
      plans.shift();
      setSubmitState('error', '메모를 저장하지 못했습니다. 브라우저 저장 공간을 확인해 주세요.');
      return;
    }
    clearDraft();
    currentFilter = 'active';
    memoSearch.value = '';


    setSubmitState('success', '메모 저장이 완료되었습니다.');
    renderPlans();
    archiveStatus.textContent = `‘${plan.title}’ 메모를 저장했습니다.`;
    document.querySelector('#complete-message').textContent = `‘${plan.title}’ 메모를 내 메모 목록에서 확인할 수 있습니다.`;
    showStep(4);
  });
});

document.querySelector('#restart-button').addEventListener('click', () => {
  clearDraft();
  form.reset();
  syncPriorityOptions();
  durationOutput.value = '10일';
  titleError.textContent = '';
  titleCount.textContent = '0 / 60자';
  bodyCount.textContent = '0 / 2000자';
  titleInput.removeAttribute('aria-invalid');
  setSubmitState('idle', '');
  showStep(1);
  titleInput.focus();
});
function createText(tag, className, content) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = content;
  return element;
}

function updateCurrentNav () {
  const currentHash = window.location.hash;

  navLinks.forEach((link) => {
    const current = currentHash
    ? link.getAttribute('href') === currentHash
    : link === navLinks[0];

    link.classList.toggle('is-current', current);

    if(current){
      link.setAttribute('aria-current', 'page');
    }else{
      link.removeAttribute('aria-current');
    }
  });
  const currentLink = document.querySelector('.main-nav a[aria-current="page"]');
  const pageName = currentLink ? currentLink.textContent.trim() : '홈';
  document.title = `${pageName} | MindStore`;
}

window.addEventListener('hashchange', updateCurrentNav);
updateCurrentNav();

menuToggle.addEventListener('click',() => {
  const isOpen = mainNav.classList.toggle('is-open');
  menuToggle.textContent = isOpen ? "메뉴 닫기" : "메뉴 열기";
  menuToggle.setAttribute('aria-expanded', String(isOpen));
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !mainNav.classList.contains('is-open')) return;
  mainNav.classList.remove('is-open');
  menuToggle.textContent = '메뉴 열기';
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.focus();
});

navLinks.forEach((link) => {
  link.addEventListener('click', () => {
    mainNav.classList.remove('is-open');
    menuToggle.textContent = '메뉴 열기';
    menuToggle.setAttribute('aria-expanded', 'false');
    const destination = document.getElementById(link.hash.slice(1));
    if (destination && !destination.hidden) {
      requestAnimationFrame(() => destination.scrollIntoView({ block: 'start' }));
    }
  });
});

function getVisiblePlans() {
  const keyword = memoSearch.value.trim().toLowerCase();
  const filtered = plans.filter((plan) => {
    const matchesStatus = currentFilter === 'all' ||
      (currentFilter === 'canceled' ? plan.canceled : !plan.canceled);
    return matchesStatus && plan.title.toLowerCase().includes(keyword);
  });
  return sortPlans(filtered, memoSort.value);
}

function createPlanCard(plan) {
  const card = document.createElement('li');
  card.className = `plan-card${plan.canceled ? ' is-canceled' : ''}`;

  const top = document.createElement('div');
  top.className = 'plan-card-top';
  top.append(createText('span', 'plan-state', plan.canceled ? '취소됨' : '저장됨'));

  if (plan.createdAt) {
    const date = new Date(plan.createdAt);
    if (!Number.isNaN(date.getTime())) {
      const dateText = new Intl.DateTimeFormat('ko-KR', {
        year: 'numeric', month: 'long', day: 'numeric'
      }).format(date);
      const dateElement = createText('time', 'plan-date', dateText);
      dateElement.dateTime = plan.createdAt;
      top.append(dateElement);
    }
  }

  card.append(top);
  card.append(createText('span', 'plan-card-icon', '↗'));
  card.lastElementChild.setAttribute('aria-hidden', 'true');
  card.append(createText('h3', 'plan-title', plan.title));
  card.append(createText('p', 'plan-meta', `${plan.duration}일 · 중요도 ${priorityText(plan)}`));
  const days = daysRemaining(plan);
  card.append(createText('span', `dday-badge${days !== null && days <= 0 && !plan.canceled ? ' is-due' : ''}`, ddayText(plan)));
  if (plan.body) card.append(createText('p', 'memo-preview', plan.body));

  const actions = document.createElement('div');
  actions.className = 'plan-actions';

  const options = [
    { action: 'open', text: '내용 보기', style: 'button button-secondary' },
    { action: 'edit', text: '수정', style: 'button button-secondary' },
    { action: 'toggle', text: plan.canceled ? '취소 되돌리기' : '메모 취소', style: 'button button-text' },
    { action: 'delete', text: '삭제', style: 'button delete-button' }
  ];

  options.forEach(option => {
    const button = createText('button', option.style, option.text);
    button.type = 'button';
    button.dataset.action = option.action;
    button.dataset.id = plan.id;
    button.setAttribute('aria-label', `${plan.title} ${option.text}`);
    actions.append(button);
  });

  card.append(actions);
  return card;
}

function renderPlans() {
  memoSearchClear.disabled = memoSearch.value.length === 0;
  filterButtons.forEach((item) => {
    const selected = item.dataset.filter === currentFilter;
    item.classList.toggle('is-active', selected);
    item.setAttribute('aria-pressed', String(selected));
  });

  const visiblePlans = getVisiblePlans();
  planList.replaceChildren();
  emptyState.hidden = visiblePlans.length !== 0;
  planList.hidden = visiblePlans.length === 0;

  const emptyTitle = emptyState.querySelector('h3');
  const emptyDescription = emptyState.querySelector('p');
  const emptyAction = emptyState.querySelector('a');

  if (visiblePlans.length === 0) {
    const searching = Boolean(memoSearch.value.trim());
    const filtered = currentFilter !== 'all';
    emptyTitle.textContent = searching ? '검색 결과가 없습니다.' : filtered ? '선택한 상태에 메모가 없습니다.' : '아직 저장한 메모가 없습니다.';
    emptyDescription.textContent = searching ? '다른 검색어를 입력하거나 검색을 초기화해 주세요.' : filtered ? '다른 상태를 선택해 주세요.' : '첫 메모를 작성하면 이곳에서 볼 수 있습니다.';
    emptyAction.hidden = false;
    emptyAction.textContent = searching ? '검색 초기화' : filtered ? '전체 보기' : '메모 만들러 가기';
    emptyAction.href = searching || filtered ? '#archive' : '#event-practice';
  }

  planCount.textContent = String(visiblePlans.length);
  planCount.setAttribute('aria-label', `현재 조건에 표시된 메모 ${visiblePlans.length}개`);
  visiblePlans.forEach(plan => planList.append(createPlanCard(plan)));
}

function updateSearchResults() {
  renderPlans();
  const count = getVisiblePlans().length;
  const filterName = [...filterButtons].find(button => button.dataset.filter === currentFilter).textContent.trim();
  archiveStatus.textContent = memoSearch.value.trim()
    ? `검색 결과 ${count}개가 표시됩니다.`
    : count > 0
      ? `${filterName} 메모 ${count}개가 표시됩니다.`
      : `${filterName} 메모가 없습니다. 다른 조건을 선택해 보세요.`;
}

memoSearch.addEventListener('input', updateSearchResults);
memoSort.addEventListener('change', updateSearchResults);
memoSearchClear.addEventListener('click', () => {
  memoSearch.value = '';
  updateSearchResults();
  memoSearch.focus();
});

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    currentFilter = button.dataset.filter;
    updateSearchResults();
  });
});

emptyState.querySelector('a').addEventListener('click', (event) => {
  if (memoSearch.value.trim()) {
    event.preventDefault();
    memoSearchClear.click();
    return;
  }
  if (currentFilter === 'all') return;
  event.preventDefault();
  const allButton = document.querySelector('[data-filter="all"]');
  allButton.click();
  allButton.focus();
});

const planDialog = document.querySelector('#plan-dialog');
document.querySelector('#dialog-close').addEventListener('click', () => planDialog.close());
document.querySelector('#dialog-done').addEventListener('click', () => planDialog.close());

planList.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (!button || !planList.contains(button)) return;
  const plan = plans.find(item => item.id === button.dataset.id);
  if (!plan) return;

  if (button.dataset.action === 'open') {
    document.querySelector('#dialog-title').textContent = plan.title;
    document.querySelector('#dialog-status').textContent = plan.canceled ? '취소된 메모입니다.' : '저장된 메모입니다.';
    document.querySelector('#dialog-body').textContent = plan.body || '작성하지 않음';
    document.querySelector('#dialog-dday').textContent = ddayText(plan);
    document.querySelector('#dialog-duration').textContent = `${plan.duration}일`;
    document.querySelector('#dialog-priority').textContent = priorityText(plan);
    planDialog.showModal();
    return;
  }

  if (button.dataset.action === 'edit') {
    try {
      sessionStorage.setItem('mindstore-edit-view', JSON.stringify({ filter: currentFilter, search: memoSearch.value, sort: memoSort.value }));
    } catch {}
    window.location.href = `edit.html?id=${encodeURIComponent(plan.id)}`;
    return;
  }

  if (button.dataset.action === 'toggle') {
    plan.canceled = !plan.canceled;
    const persisted = savePlans();
    if (!persisted) {
      plan.canceled = !plan.canceled;
      archiveStatus.textContent = '메모 상태를 저장하지 못했습니다. 기존 상태를 유지합니다. 다시 시도해 주세요.';
      return;
    }
    renderPlans();
    archiveStatus.textContent = `‘${plan.title}’ 메모를 ${plan.canceled ? '취소했습니다' : '복구했습니다'}.`;
    const nextButton = [...planList.querySelectorAll('button[data-action="toggle"]')].find(item => item.dataset.id === plan.id);
    const selectedFilter = document.querySelector('.filter-button[aria-pressed="true"]');
    (nextButton || selectedFilter)?.focus();
    return;
  }

  if (button.dataset.action === 'delete') {
    if (!window.confirm(`‘${plan.title}’ 메모를 삭제하시겠습니까?`)) return;
    const previousPlans = plans;
    plans = plans.filter(item => item.id !== plan.id);
    const persisted = savePlans();
    if (!persisted) {
      plans = previousPlans;
      archiveStatus.textContent = '메모를 삭제하지 못했습니다. 기존 메모를 유지합니다. 다시 시도해 주세요.';
      return;
    }
    renderPlans();
    archiveStatus.textContent = '메모가 삭제되었습니다.';
    const selectedFilter = document.querySelector('.filter-button[aria-pressed="true"]');
    selectedFilter?.focus();
  }
});

const tabs = [...document.querySelectorAll('.tab')];
const panels = [...document.querySelectorAll('.panel')];
tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    tabs.forEach(item => {
      const active = item === tab;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-selected', String(active));
      item.tabIndex = active ? 0 : -1;
    });
    panels.forEach(panel => {
      const active = panel.id === tab.dataset.target;
      panel.classList.toggle('is-active', active);
      panel.hidden = !active;
    });
  });
  tab.addEventListener('keydown', event => {
    const index = tabs.indexOf(tab);
    let next;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    else return;
    event.preventDefault();
    tabs[next].click();
    tabs[next].focus();
  });
});

const themeButton = document.querySelector('#themeButton');
function applyTheme(dark) {
  document.body.classList.toggle('dark', dark);
  themeButton.textContent = dark ? '라이트 모드' : '다크 모드';
  themeButton.setAttribute('aria-pressed', String(dark));
}

try { applyTheme(sessionStorage.getItem('mindstore-theme') === 'dark'); } catch {}
themeButton.addEventListener('click', () => {
  const dark = !document.body.classList.contains('dark');
  applyTheme(dark);
  try { sessionStorage.setItem('mindstore-theme', dark ? 'dark' : 'light'); } catch {}
});

const nickNameInput = document.querySelector('#nickName');
const nickNameCount = document.querySelector('#nickNameCount');
nickNameInput.addEventListener('input', () => {
  nickNameCount.textContent = `${nickNameInput.value.length} / 10`;
  saveDraft();
});

const agreeCheck = document.querySelector('#agreeCheck');
const agreeMessage = document.querySelector('#agreeMessage');
const startServiceButton = document.querySelector('#startServiceButton');
const recordingDialog = document.querySelector('#recording-dialog');
const planner = document.querySelector('#planner');

function handleAgreeChange() {
  const agreed = agreeCheck.checked;
  startServiceButton.disabled = !agreed;
  startServiceButton.classList.toggle('disabled', !agreed);
  agreeMessage.classList.toggle('is-ready', agreed);
  agreeMessage.textContent = agreed ? '메모 작성을 시작할 수 있습니다.' : '안내 확인 후 서비스를 이용할 수 있습니다.';
}

agreeCheck.addEventListener('change', handleAgreeChange);
startServiceButton.addEventListener('click', () => {
  if (agreeCheck.checked) recordingDialog.showModal();
});
document.querySelector('#recording-close').addEventListener('click', () => {
  recordingDialog.close();
  agreeCheck.checked = false;
  handleAgreeChange();
});
document.querySelector('#recording-confirm').addEventListener('click', () => {
  if (!agreeCheck.checked) return;
  recordingDialog.close();
  planner.hidden = false;
  if (!restoreDraft()) showStep(1);
});

const subscribeForm = document.querySelector('#subscribeForm');
const emailInput = document.querySelector('#email');
const subscribeButton = document.querySelector('#subscribeButton');
const subscribeMessage = document.querySelector('#subscribeMessage');
subscribeForm.addEventListener('submit', event => {
  event.preventDefault();
  if (!emailInput.checkValidity()) {
    subscribeMessage.textContent = '올바른 이메일을 입력해 주세요.';
    subscribeMessage.classList.remove('is-success');
    emailInput.focus();
    return;
  }
  subscribeMessage.textContent = `${emailInput.value.trim()}로 신청이 완료되었습니다. (화면 실습용)`;
  subscribeMessage.classList.add('is-success');
  subscribeButton.textContent = '신청 완료';
  subscribeButton.disabled = true;
});

function restoreArchiveView() {
  const params = new URLSearchParams(window.location.search);
  if (!params.has('editReturn')) return false;
  const id = params.get('id');
  const saved = params.get('editReturn') === 'saved';
  try {
    const view = JSON.parse(sessionStorage.getItem('mindstore-edit-view') || 'null');
    sessionStorage.removeItem('mindstore-edit-view');
    if (view) {
      if (['all', 'active', 'canceled'].includes(view.filter)) currentFilter = view.filter;
      if (typeof view.search === 'string') memoSearch.value = view.search;
      if (['newest', 'oldest', 'deadline', 'priority'].includes(view.sort)) memoSort.value = view.sort;
    }
  } catch {}
  if (saved && !getVisiblePlans().some(plan => plan.id === id)) {
    memoSearch.value = '';
    currentFilter = 'all';
  }
  renderPlans();
  archiveStatus.textContent = saved ? '메모가 수정되었습니다.' : '메모 수정을 취소했습니다.';
  history.replaceState(null, '', 'index.html#archive');
  requestAnimationFrame(() => {
    document.querySelector('#archive').scrollIntoView({ block: 'start' });
    const button = [...planList.querySelectorAll('button[data-action="edit"]')].find(item => item.dataset.id === id);
    (button || memoSearch).focus({ preventScroll: true });
  });
  return true;
}

handleAgreeChange();
renderPlans();
const returned = restoreArchiveView();
restoreDraft(!returned && window.location.hash !== '#archive');
window.addEventListener('pageshow', event => {
  if (event.persisted) {
    plans = readPlans();
    renderPlans();
  }
});
window.addEventListener('storage', event => {
  if (event.key === storageKey || event.key === null) {
    plans = readPlans();
    renderPlans();
  }
});
