const id = new URLSearchParams(window.location.search).get('id');
const form = document.querySelector('#memo-edit-form');
const titleInput = document.querySelector('#edit-memo-title');
const bodyInput = document.querySelector('#edit-memo-body');
const durationInput = document.querySelector('#edit-memo-duration');
const priorityInput = document.querySelector('#edit-memo-priority');
const error = document.querySelector('#edit-memo-error');
const bodyCount = document.querySelector('#edit-body-count');
const loadError = document.querySelector('#edit-load-error');
let original = null;

function returnUrl(result) {
  return `index.html?editReturn=${result}&id=${encodeURIComponent(id || '')}#archive`;
}

function updatePreview() {
  bodyCount.textContent = `${bodyInput.value.length} / 2000자`;
  if (original) document.querySelector('#edit-dday').textContent = `생성일 기준 · ${ddayText({ ...original, duration: durationInput.value })}`;
}

try { document.body.classList.toggle('dark', sessionStorage.getItem('mindstore-theme') === 'dark'); } catch {}
document.querySelector('#edit-back').href = returnUrl('canceled');
document.querySelector('#memo-edit-cancel').href = returnUrl('canceled');
try {
  original = readPlans(true).find(plan => plan.id === id);
  if (!original) throw new Error('Missing memo');
  titleInput.value = original.title;
  bodyInput.value = original.body;
  durationInput.value = original.duration;
  priorityInput.value = original.priority ? original.priorityValue : 'none';
  updatePreview();
  form.hidden = false;
} catch {
  loadError.textContent = '수정할 메모를 불러오지 못했습니다. 내 메모 목록에서 다시 선택해 주세요.';
}

bodyInput.addEventListener('input', updatePreview);
durationInput.addEventListener('change', updatePreview);
titleInput.addEventListener('input', () => {
  if (titleInput.value.trim().length >= 2 && titleInput.hasAttribute('aria-invalid')) {
    titleInput.removeAttribute('aria-invalid');
    error.textContent = '';
  }
});

form.addEventListener('submit', event => {
  event.preventDefault();
  if (!original) return;
  const title = titleInput.value.trim();
  if (title.length < 2) {
    error.textContent = '메모 제목은 2자 이상 입력해 주세요.';
    titleInput.setAttribute('aria-invalid', 'true');
    titleInput.focus();
    return;
  }
  titleInput.removeAttribute('aria-invalid');
  try {
    const current = readPlans(true);
    const index = current.findIndex(plan => plan.id === id);
    if (index === -1) {
      error.textContent = '다른 화면에서 삭제된 메모입니다. 목록으로 돌아가 주세요.';
      return;
    }
    const existing = current[index];
    if (['title', 'body', 'duration', 'priority', 'priorityValue'].some(key => existing[key] !== original[key])) {
      error.textContent = '다른 화면에서 메모가 수정되었습니다. 입력 내용을 복사한 후 목록에서 다시 열어 주세요.';
      return;
    }
    current[index] = { ...existing, title, body: bodyInput.value.trim(), duration: durationInput.value, priority: priorityInput.value !== 'none', priorityValue: priorityInput.value === 'none' ? 'medium' : priorityInput.value };
    localStorage.setItem(storageKey, JSON.stringify(current));
    window.location.href = returnUrl('saved');
  } catch {
    error.textContent = '수정 내용을 저장하지 못했습니다. 입력한 내용은 유지됩니다. 다시 시도해 주세요.';
  }
});
