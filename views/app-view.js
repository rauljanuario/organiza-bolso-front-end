import { date, escapeHtml, money } from '../utils/formatters.js';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

export class AppView {
  showToast(message, error = false) {
    const toast = $('#toast');
    toast.textContent = message;
    toast.className = `toast show${error ? ' error' : ''}`;
    window.setTimeout(() => { toast.className = 'toast'; }, 3500);
  }

  setAuthModal(visible) {
    $('#auth-modal').classList.toggle('hidden', !visible);
  }

  setAccountLogoutVisible(visible) {
    $('#logout-account').classList.toggle('hidden', !visible);
  }

  updateUser(user) {
    $('#user-name').textContent = user.name;
    $('#user-email').textContent = user.email;
    $('#greeting-text').textContent = this.getGreeting();
    $('#user-avatar').textContent = user.name.charAt(0).toUpperCase();
  }

  getGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) return 'Bom dia';
    if (hour < 18) return 'Boa tarde';
    return 'Boa noite';
  }

  updatePeriod(month) {
    $('#period-input').value = month;
  }

  updateCategories(categories) {
    $('#transaction-category').innerHTML = '<option value="">Sem categoria</option>' +
      categories.map((category) => `<option value="${category.id}">${escapeHtml(category.name)}</option>`).join('');
    $('#categories-list').innerHTML = categories.length
      ? categories.map((category) => `<div class="category-card"><span class="transaction-dot">${category.type === 'INCOME' ? '↗' : '↘'}</span><div><strong>${escapeHtml(category.name)}</strong><small>${category.type === 'INCOME' ? 'Entrada' : 'Despesa'}</small></div><button class="delete-button" data-delete-category="${category.id}" title="Excluir">×</button></div>`).join('')
      : '<div class="empty-state">Crie sua primeira categoria.</div>';
  }

  updateDashboard({ summary, categorySummary, transactions }, categories) {
    $('#balance-value').textContent = money(summary.balance);
    $('#income-value').textContent = money(summary.totalIncome);
    $('#expense-value').textContent = money(summary.totalExpense);
    this.renderChart(categorySummary);
    this.renderRecentTransactions(transactions, categories);
    this.renderTransactions(transactions, categories);
  }

  renderChart(categories) {
    const target = $('#category-chart');
    if (!categories.length) {
      target.innerHTML = '<div class="empty-state">Nenhuma despesa categorizada neste período.</div>';
      return;
    }
    const max = Math.max(...categories.map((category) => Number(category.total)), 1);
    target.innerHTML = categories.slice(0, 5).map((category) => `<div class="category-row"><span class="category-label">${escapeHtml(category.categoryName || 'Sem categoria')}</span><span class="bar-track"><span class="bar-fill" style="width:${Math.max(4, Number(category.total) / max * 100)}%"></span></span><strong class="category-total">${money(category.total)}</strong></div>`).join('');
  }

  isIncomeTransaction(transaction, categories) {
    const category = categories.find((item) => item.id === transaction.categoryId);
    return category ? category.type === 'INCOME' : Number(transaction.amount) >= 0;
  }

  transactionItem(transaction, categories) {
    const isIncome = this.isIncomeTransaction(transaction, categories);
    return `<div class="transaction-item"><span class="transaction-dot">${isIncome ? '↗' : '↘'}</span><div class="transaction-info"><strong>${escapeHtml(transaction.description)}</strong><small>${escapeHtml(transaction.categoryName || 'Sem categoria')} · ${date(transaction.transactionDate)}</small></div><strong class="transaction-amount ${isIncome ? 'amount-income' : 'amount-expense'}">${isIncome ? '+' : '-'}${money(Math.abs(transaction.amount))}</strong></div>`;
  }

  renderRecentTransactions(transactions, categories) {
    $('#recent-transactions').innerHTML = transactions.length
      ? transactions.slice(0, 4).map((transaction) => this.transactionItem(transaction, categories)).join('')
      : '<div class="empty-state">Nenhuma transação neste período.</div>';
  }

  renderTransactions(transactions, categories) {
    $('#transaction-count').textContent = `${transactions.length} ${transactions.length === 1 ? 'item' : 'itens'}`;
    $('#all-transactions').innerHTML = transactions.length
      ? `<table class="data-table"><thead><tr><th>Descrição</th><th>Data</th><th>Categoria</th><th>Valor</th><th></th></tr></thead><tbody>${transactions.map((transaction) => { const isIncome = this.isIncomeTransaction(transaction, categories); return `<tr><td><strong>${escapeHtml(transaction.description)}</strong></td><td>${date(transaction.transactionDate)}</td><td>${escapeHtml(transaction.categoryName || 'Sem categoria')}</td><td class="${isIncome ? 'amount-income' : 'amount-expense'}">${isIncome ? '+' : '-'}${money(Math.abs(transaction.amount))}</td><td><button class="delete-button" data-delete-transaction="${transaction.id}" title="Excluir">×</button></td></tr>`; }).join('')}</tbody></table>`
      : '<div class="empty-state">Nenhuma transação neste período.</div>';
  }

  updateImports(imports) {
    $('#imports-list').innerHTML = imports.length
      ? `<table class="data-table"><thead><tr><th>Arquivo</th><th>Formato</th><th>Status</th><th>Importado em</th><th>Transações</th><th></th></tr></thead><tbody>${imports.map((item) => `<tr><td><strong>${escapeHtml(item.fileName)}</strong></td><td>${item.format}</td><td><span class="pill">${item.status}</span></td><td>${date(item.importedAt)}</td><td>${item.transactionsImported}</td><td><button class="delete-button" data-delete-import="${item.id}" title="Desfazer importação">×</button></td></tr>`).join('')}</tbody></table>`
      : '<div class="empty-state">Nenhuma importação realizada.</div>';
  }

  navigate(view) {
    $$('.view').forEach((item) => item.classList.toggle('hidden', item.id !== `${view}-view`));
    $$('.nav-item[data-view]').forEach((item) => item.classList.toggle('active', item.dataset.view === view));
    $('.sidebar').classList.remove('open');
  }
}
