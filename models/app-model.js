const API_URL = ['localhost', '127.0.0.1'].includes(window.location.hostname)
  ? 'http://localhost:8080'
  : 'https://organiza-bolso.onrender.com';

export class AppModel {
  constructor() {
    this.onUnauthorized = null;
    this.state = {
      apiUrl: API_URL,
      token: localStorage.getItem('organizaBolsoToken'),
      user: null,
      categories: [],
      month: new Date().toISOString().slice(0, 7),
      transactions: []
    };
  }

  periodParams() {
    const [year, month] = this.state.month.split('-');
    return `month=${Number(month)}&year=${year}`;
  }

  async request(path, options = {}) {
    const headers = {
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(options.headers || {})
    };
    if (this.state.token) headers.Authorization = `Bearer ${this.state.token}`;
    const response = await fetch(`${this.state.apiUrl.replace(/\/$/, '')}${path}`, {
      ...options,
      headers,
      cache: 'no-store'
    });
    if (response.status === 401) {
      this.logout(false);
      if (this.onUnauthorized) this.onUnauthorized();
      throw new Error('Sua sessão expirou. Entre novamente.');
    }
    if (!response.ok) {
      let message = `Não foi possível concluir a operação (${response.status}).`;
      try {
        const body = await response.json();
        message = body.message || body.error || message;
      } catch (_) {
        /* resposta sem JSON */
      }
      throw new Error(message);
    }
    return response.status === 204 ? null : response.json();
  }

  logout() {
    this.state.token = null;
    this.state.user = null;
    localStorage.removeItem('organizaBolsoToken');
  }

  async loadUser() {
    this.state.user = await this.request('/api/users/me');
    return this.state.user;
  }

  async loadCategories() {
    this.state.categories = await this.request('/api/categories');
    return this.state.categories;
  }

  async loadDashboard() {
    const [summary, categorySummary, transactions] = await Promise.all([
      this.request(`/api/dashboard/summary?${this.periodParams()}`),
      this.request(`/api/dashboard/categories?${this.periodParams()}&type=EXPENSE`),
      this.request('/api/transactions/all')
    ]);
    this.state.transactions = transactions;
    return {
      summary: this.resolveSummary(summary, transactions),
      categorySummary: this.resolveCategorySummary(categorySummary, transactions),
      transactions
    };
  }

  resolveSummary(summary, transactions) {
    const periodTransactions = this.getPeriodTransactions(transactions);
    if (!periodTransactions.length) {
      return summary;
    }

    const totals = periodTransactions.reduce((result, transaction) => {
      const amount = Math.abs(Number(transaction.amount) || 0);
      const category = this.state.categories.find((item) => item.id === transaction.categoryId);
      const income = category ? category.type === 'INCOME' : Number(transaction.amount) >= 0;
      if (income) {
        result.totalIncome += amount;
      } else {
        result.totalExpense += amount;
      }
      return result;
    }, { totalIncome: 0, totalExpense: 0 });

    return {
      totalIncome: totals.totalIncome,
      totalExpense: totals.totalExpense,
      balance: totals.totalIncome - totals.totalExpense
    };
  }

  resolveCategorySummary(categorySummary, transactions) {
    const periodTransactions = this.getPeriodTransactions(transactions);
    const apiCategories = Array.isArray(categorySummary) ? categorySummary : [];
    if (!periodTransactions.length) {
      return apiCategories;
    }

    const categories = new Map();
    periodTransactions.forEach((transaction) => {
      const category = this.state.categories.find((item) => item.id === transaction.categoryId);
      const isExpense = category
        ? category.type === 'EXPENSE'
        : Number(transaction.amount) < 0;
      if (!isExpense) return;

      const categoryId = transaction.categoryId || 'uncategorized';
      const current = categories.get(categoryId) || {
        categoryId: transaction.categoryId,
        categoryName: transaction.categoryName || category?.name || 'Sem categoria',
        total: 0
      };
      current.total += Math.abs(Number(transaction.amount) || 0);
      categories.set(categoryId, current);
    });

    return [...categories.values()];
  }

  getPeriodTransactions(transactions) {
    return transactions.filter((transaction) => {
      if (!transaction.transactionDate) return false;
      const parsedDate = new Date(transaction.transactionDate);
      if (Number.isNaN(parsedDate.getTime())) return false;
      return parsedDate.toISOString().slice(0, 7) === this.state.month;
    });
  }

  async loadImports() {
    return this.request('/api/imports');
  }

  async selectLatestTransactionMonth() {
    const transactions = await this.request('/api/transactions/all');
    if (!transactions.length) return;
    const latest = transactions.reduce((current, transaction) => (
      new Date(transaction.transactionDate) > new Date(current.transactionDate) ? transaction : current
    ));
    this.state.month = latest.transactionDate.slice(0, 7);
  }

  async ensurePeriodHasTransactions() {
    const transactions = await this.request('/api/transactions/all');
    if (!transactions.length || this.getPeriodTransactions(transactions).length) return;

    const latest = transactions.reduce((current, transaction) => (
      new Date(transaction.transactionDate) > new Date(current.transactionDate) ? transaction : current
    ));
    this.state.month = latest.transactionDate.slice(0, 7);
  }

}
