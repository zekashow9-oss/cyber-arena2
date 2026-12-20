const cart = new Map();
const list = document.querySelector('#cart-list');
const form = document.querySelector('#booking-form');
const status = document.querySelector('#status');
let tariffs = [];
const rub = n => `${n.toLocaleString('ru-RU')} ₽`;
function updateCart(id, quantity) {
  if (quantity <= 0) cart.delete(id);
  else cart.set(id, Math.min(20, quantity));
  render();
}
function render() {
  list.replaceChildren();
  let total = 0, hours = 0, count = 0;
  for (const [id, quantity] of cart) {
    const tariff = tariffs.find(t => t.id === id);
    total += tariff.price * quantity; hours += tariff.hours * quantity; count += quantity;
    const row = document.createElement('div'); row.className = 'cart-row';
    const label = document.createElement('strong'); label.textContent = `${tariff.name} — ${rub(tariff.price * quantity)}`;
    const controls = document.createElement('div'); controls.className = 'cart-controls';
    const minus = document.createElement('button'); minus.type = 'button'; minus.textContent = '−'; minus.setAttribute('aria-label',`Уменьшить ${tariff.name}`);
    minus.onclick = () => updateCart(id, quantity - 1);
    const amount = document.createElement('span'); amount.textContent = quantity;
    const plus = document.createElement('button'); plus.type = 'button'; plus.textContent = '+'; plus.setAttribute('aria-label',`Увеличить ${tariff.name}`); plus.disabled = quantity >= 20;
    plus.onclick = () => updateCart(id, quantity + 1);
    const remove = document.createElement('button'); remove.type = 'button'; remove.textContent = 'Удалить'; remove.onclick = () => updateCart(id, 0);
    controls.append(minus, amount, plus, remove); row.append(label,controls); list.append(row);
  }
  if (!cart.size) list.textContent = 'Тарифы пока не выбраны.';
  document.querySelector('#total').textContent = rub(total);
  document.querySelector('#hours').textContent = `Игровое время: ${hours} ч`;
  document.querySelector('#cart-count').textContent = count;
}
fetch('/tariffs.json').then(response => {if (!response.ok) throw Error(); return response.json();}).then(data => {
  tariffs = data;
  document.querySelectorAll('[data-tariff]').forEach(button => button.addEventListener('click', () => {
    const id = Number(button.dataset.tariff); updateCart(id, (cart.get(id) || 0) + 1);
  }));
  render();
}).catch(() => {status.textContent = 'Каталог недоступен. Запустите локальный сервер.';});
form.addEventListener('submit', async e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  data.items = [...cart].map(([tariff_id, quantity]) => ({tariff_id, quantity}));
  if (!cart.size) {status.textContent = 'Добавьте хотя бы один тариф.'; return;}
  try {
    const response = await fetch('/api/bookings', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)});
    const result = await response.json();
    if (!response.ok) {status.textContent = result.error; return;}
    status.textContent = `Заявка ${result.booking_id} проверена. Итого ${rub(result.total)} за ${result.hours} ч. Учебный ответ, данные не сохранены.`;
    form.reset(); cart.clear(); render();
  } catch {status.textContent = 'Сервер недоступен. Проверьте запуск приложения.';}
});
