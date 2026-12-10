const storageKey = 'mindstore-memos';
const durationValues = ['5', '10', '15'];
const priorityNames = { low: '낮음', medium: '보통', high: '높음' };

function readPlans(strict = false) {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (!Array.isArray(stored)) throw new Error('Invalid memo data');
    return stored.filter(plan => plan && (typeof plan.id === 'string' || typeof plan.id === 'number') && typeof plan.title === 'string')
      .map(plan => ({
        id: String(plan.id),
        title: plan.title.slice(0, 100),
        body: typeof plan.body === 'string' ? plan.body.slice(0, 2000) : '',
        duration: durationValues.includes(String(plan.duration)) ? String(plan.duration) : '10',
        priority: plan.priority === true,
        priorityValue: Object.prototype.hasOwnProperty.call(priorityNames, plan.priorityValue) ? plan.priorityValue : 'medium',
        createdAt: typeof plan.createdAt === 'string' ? plan.createdAt : '',
        canceled: plan.canceled === true || plan.cancelled === true
      }));
  } catch (error) {
    if (strict) throw error;
    return [];
  }
}

function dayNumber(date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}

function daysRemaining(plan, now = new Date()) {
  const created = new Date(plan.createdAt);
  if (!plan.createdAt || Number.isNaN(created.getTime())) return null;
  return dayNumber(created) + Number(plan.duration) - dayNumber(now);
}

function ddayText(plan, now = new Date()) {
  if (plan.canceled) return '취소됨';
  const days = daysRemaining(plan, now);
  if (days === null) return '기한 확인 불가';
  if (days === 0) return 'D-Day';
  return days > 0 ? `D-${days}` : `D+${-days} (기한 초과)`;
}

function sortPlans(items, mode, now = new Date()) {
  const timestamp = plan => Date.parse(plan.createdAt) || 0;
  const priority = plan => plan.priority ? ({ high: 3, medium: 2, low: 1 }[plan.priorityValue] || 0) : 0;
  const deadline = plan => plan.canceled ? Infinity : daysRemaining(plan, now) ?? Infinity;
  const latest = (a, b) => timestamp(b) - timestamp(a);
  return [...items].sort((a, b) => {
    if (mode === 'oldest') return (timestamp(a) || Infinity) - (timestamp(b) || Infinity) || 0;
    if (mode === 'priority') return priority(b) - priority(a) || latest(a, b);
    if (mode === 'deadline') return deadline(a) - deadline(b) || latest(a, b);
    return latest(a, b);
  });
}
