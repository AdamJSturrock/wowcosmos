export const machinimaSortLabels = {
  newest: 'Newest uploads',
  oldest: 'Oldest uploads',
  views: 'Most viewed',
  title: 'Title A–Z',
};

function numericOrder(left, right, direction) {
  const first = left == null || left === '' ? NaN : Number(left);
  const second = right == null || right === '' ? NaN : Number(right);
  if (Number.isNaN(first)) return Number.isNaN(second) ? 0 : 1;
  if (Number.isNaN(second)) return -1;
  return direction * (first - second);
}

export function compareMachinima(left, right, sort, collator) {
  if (sort === 'views') {
    const views = numericOrder(left.viewCount, right.viewCount, -1);
    if (views) return views;
  }
  if (sort !== 'title') {
    const from = Date.parse(left.published || '');
    const to = Date.parse(right.published || '');
    const date = numericOrder(from, to, sort === 'oldest' ? 1 : -1);
    if (date) return date;
  }
  return collator.compare(left.title, right.title);
}
