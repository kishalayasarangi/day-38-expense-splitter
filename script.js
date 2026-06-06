let people = [];
let expenses = [];

function addPerson() {
  const input = document.getElementById('personInput');
  const name = input.value.trim();
  if (!name) return;
  if (people.includes(name)) { alert(`${name} already added!`); return; }
  people.push(name);
  input.value = '';
  renderPeople();
  renderParticipants();
  updatePaidBySelect();
  renderAll();
}

function removePerson(name) {
  people = people.filter(p => p !== name);
  expenses = expenses.filter(e => e.paidBy !== name);
  renderPeople();
  renderParticipants();
  updatePaidBySelect();
  renderAll();
}

function renderPeople() {
  const list = document.getElementById('peopleList');
  if (people.length === 0) {
    list.innerHTML = '<p class="empty-hint">Add people to split expenses with</p>';
    return;
  }
  list.innerHTML = people.map(p => `
    <div class="person-tag">
      ${p}
      <button onclick="removePerson('${p}')">✕</button>
    </div>`).join('');
}

function renderParticipants() {
  const grid = document.getElementById('participantsGrid');
  if (people.length === 0) {
    grid.innerHTML = '<p class="empty-hint">Add people first</p>';
    return;
  }
  grid.innerHTML = people.map(p => `
    <label class="participant-check selected" id="pc-${p}"
           onclick="toggleParticipant('${p}', this)">
      <input type="checkbox" checked/>
      ${p}
    </label>`).join('');
}

function toggleParticipant(name, el) {
  el.classList.toggle('selected');
}

function getSelectedParticipants() {
  return people.filter(p => {
    const el = document.getElementById(`pc-${p}`);
    return el && el.classList.contains('selected');
  });
}

function updatePaidBySelect() {
  const sel = document.getElementById('paidBy');
  sel.innerHTML = people.length === 0
    ? '<option>Add people first</option>'
    : people.map(p => `<option value="${p}">${p}</option>`).join('');
}

function addExpense() {
  const desc = document.getElementById('expenseDesc').value.trim();
  const amount = parseFloat(document.getElementById('expenseAmount').value);
  const paidBy = document.getElementById('paidBy').value;
  const participants = getSelectedParticipants();

  if (!desc) { alert('Enter a description!'); return; }
  if (isNaN(amount) || amount <= 0) { alert('Enter a valid amount!'); return; }
  if (participants.length === 0) { alert('Select at least one participant!'); return; }
  if (people.length === 0) { alert('Add people first!'); return; }

  expenses.push({
    id: Date.now(),
    desc,
    amount,
    paidBy,
    participants: [...participants],
    perPerson: amount / participants.length
  });

  document.getElementById('expenseDesc').value = '';
  document.getElementById('expenseAmount').value = '';
  renderAll();
}

function deleteExpense(id) {
  expenses = expenses.filter(e => e.id !== id);
  renderAll();
}

function renderExpenses() {
  const list = document.getElementById('expensesList');
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  document.getElementById('totalExpense').textContent = `₹${total.toLocaleString()} total`;

  if (expenses.length === 0) {
    list.innerHTML = '<p class="empty-hint">No expenses yet</p>';
    return;
  }

  list.innerHTML = expenses.map(e => `
    <div class="expense-item">
      <div class="expense-info">
        <div class="expense-desc">${e.desc}</div>
        <div class="expense-meta">
          Paid by <strong>${e.paidBy}</strong> ·
          Split among ${e.participants.join(', ')} ·
          ₹${e.perPerson.toFixed(2)}/person
        </div>
      </div>
      <span class="expense-amount">₹${e.amount.toLocaleString()}</span>
      <button class="expense-delete" onclick="deleteExpense(${e.id})">✕</button>
    </div>`).join('');
}

function calculateBalances() {
  const balances = {};
  people.forEach(p => balances[p] = 0);

  expenses.forEach(e => {
    balances[e.paidBy] += e.amount;
    e.participants.forEach(p => {
      balances[p] -= e.perPerson;
    });
  });

  return balances;
}

function renderBalances() {
  const balances = calculateBalances();
  const list = document.getElementById('balancesList');

  if (people.length === 0) {
    list.innerHTML = '<p class="empty-hint">Add expenses to see balances</p>';
    return;
  }

  const maxAbs = Math.max(...Object.values(balances).map(Math.abs), 1);

  list.innerHTML = Object.entries(balances).map(([name, bal]) => {
    const cls = bal > 0.01 ? 'positive' : bal < -0.01 ? 'negative' : 'zero';
    const label = bal > 0.01 ? `gets back ₹${bal.toFixed(2)}`
                : bal < -0.01 ? `owes ₹${Math.abs(bal).toFixed(2)}`
                : 'settled up';
    const barWidth = Math.abs(bal) / maxAbs * 100;
    const barColor = bal > 0 ? '#10b981' : '#ef4444';

    return `
      <div class="balance-item">
        <span class="balance-name">${name}</span>
        <div class="balance-bar-wrap">
          <div class="balance-bar" style="width:${barWidth}%;background:${barColor};"></div>
        </div>
        <span class="balance-amount ${cls}">${label}</span>
      </div>`;
  }).join('');
}

function calculateSettlements() {
  const balances = calculateBalances();
  const creditors = [];
  const debtors = [];

  Object.entries(balances).forEach(([name, bal]) => {
    if (bal > 0.01) creditors.push({ name, amount: bal });
    else if (bal < -0.01) debtors.push({ name, amount: -bal });
  });

  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const settlements = [];

  while (creditors.length > 0 && debtors.length > 0) {
    const creditor = creditors[0];
    const debtor = debtors[0];
    const amount = Math.min(creditor.amount, debtor.amount);

    settlements.push({
      from: debtor.name,
      to: creditor.name,
      amount: parseFloat(amount.toFixed(2))
    });

    creditor.amount -= amount;
    debtor.amount -= amount;

    if (creditor.amount < 0.01) creditors.shift();
    if (debtor.amount < 0.01) debtors.shift();
  }

  return settlements;
}

function renderSettlements() {
  const settlements = calculateSettlements();
  const list = document.getElementById('settlementsList');

  if (settlements.length === 0) {
    list.innerHTML = expenses.length > 0
      ? '<div class="all-settled">🎉 Everyone is settled up!</div>'
      : '<p class="empty-hint">No settlements needed</p>';
    return;
  }

  list.innerHTML = settlements.map(s => `
    <div class="settlement-item">
      <span class="from">${s.from}</span>
      <span class="arrow">pays →</span>
      <span class="to">${s.to}</span>
      <span class="amt">₹${s.amount.toLocaleString()}</span>
    </div>`).join('');
}

function renderAll() {
  renderExpenses();
  renderBalances();
  renderSettlements();
}

document.getElementById('personInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') addPerson();
});

document.getElementById('expenseDesc').addEventListener('keydown', e => {
  if (e.key === 'Enter') addExpense();
});