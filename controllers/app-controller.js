export class AppController {
  constructor(model, view) {
    this.model = model;
    this.view = view;
    this.model.onUnauthorized = () => this.view.setAuthModal(true);
  }

  async init() {
    this.bindEvents();
    this.view.updatePeriod(this.model.state.month);
    if (!this.model.state.token) {
      this.view.setAccountLogoutVisible(false);
      this.view.setAuthModal(true);
      return;
    }
    try {
      this.view.setAuthModal(false);
      await this.model.loadUser();
      this.view.updateUser(this.model.state.user);
      await this.model.ensurePeriodHasTransactions();
      this.view.updatePeriod(this.model.state.month);
      await this.refreshData();
    } catch (_) {
      this.logout(false);
    }
  }

  async refreshData() {
    try {
      await this.model.loadCategories();
      this.view.updateCategories(this.model.state.categories);
      const [dashboard, imports] = await Promise.all([
        this.model.loadDashboard(),
        this.model.loadImports()
      ]);
      this.view.updateDashboard(dashboard, this.model.state.categories);
      this.view.updateImports(imports);
    } catch (error) {
      this.view.showToast(error.message, true);
    }
  }

  navigate(view) {
    this.view.navigate(view);
    if (view === 'imports') {
      this.model.loadImports()
        .then((imports) => this.view.updateImports(imports))
        .catch((error) => this.view.showToast(error.message, true));
    }
  }

  logout(showMessage = true) {
    if (!showMessage) {
      this.model.logout();
      this.view.setAccountLogoutVisible(false);
    } else {
      this.view.setAccountLogoutVisible(true);
    }
    this.view.setAuthModal(true);
  }

  logoutAccount() {
    this.model.logout();
    window.location.reload();
  }

  bindEvents() {
    document.querySelectorAll('.nav-item[data-view], [data-view="transactions"]').forEach((button) => button.addEventListener('click', () => this.navigate(button.dataset.view)));
    document.querySelector('#mobile-menu').addEventListener('click', () => document.querySelector('.sidebar').classList.toggle('open'));
    document.querySelector('#refresh-button').addEventListener('click', () => this.refreshData());
    document.querySelector('#period-input').addEventListener('change', (event) => {
      this.model.state.month = event.target.value;
      this.refreshData();
    });
    document.querySelector('#logout-button').addEventListener('click', () => this.logout());
    document.querySelector('#show-transaction-form').addEventListener('click', () => document.querySelector('#transaction-form').classList.remove('hidden'));
    document.querySelector('#close-transaction-form').addEventListener('click', () => document.querySelector('#transaction-form').classList.add('hidden'));
    document.querySelector('#show-category-form').addEventListener('click', () => document.querySelector('#category-form').classList.remove('hidden'));
    document.querySelector('#close-category-form').addEventListener('click', () => document.querySelector('#category-form').classList.add('hidden'));
    document.querySelector('#toggle-auth').addEventListener('click', () => this.toggleAuth());
    document.querySelector('#logout-account').addEventListener('click', () => this.logoutAccount());
    document.querySelector('#auth-modal').addEventListener('click', (event) => {
      if (event.target === event.currentTarget && this.model.state.token) {
        this.view.setAuthModal(false);
      }
    });
    document.querySelector('#auth-form').addEventListener('submit', (event) => this.handleAuth(event));
    document.querySelector('#transaction-form').addEventListener('submit', (event) => this.handleTransaction(event));
    document.querySelector('#category-form').addEventListener('submit', (event) => this.handleCategory(event));
    document.querySelector('#import-form').addEventListener('submit', (event) => this.handleImport(event));
    this.bindImportEvents();
    document.addEventListener('click', (event) => this.handleDelete(event));
  }

  bindImportEvents() {
    const importForm = document.querySelector('#import-form');
    const importFile = document.querySelector('#import-file');
    document.querySelector('#select-import-file').addEventListener('click', () => importFile.click());
    importFile.addEventListener('change', () => importForm.requestSubmit());
  }

  toggleAuth() {
    document.querySelector('#register-name-field').classList.toggle('hidden');
    const registering = !document.querySelector('#register-name-field').classList.contains('hidden');
    document.querySelector('#auth-title').textContent = registering ? 'Crie sua conta' : 'Bem-vindo de volta';
    document.querySelector('#auth-subtitle').textContent = registering ? 'Comece a organizar seu dinheiro hoje.' : 'Entre para acompanhar sua vida financeira.';
    document.querySelector('#auth-submit').textContent = registering ? 'Criar minha conta' : 'Entrar na conta';
    document.querySelector('#toggle-auth').textContent = registering ? 'Já tenho uma conta' : 'Ainda não tenho uma conta';
  }

  async handleAuth(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const registering = !document.querySelector('#register-name-field').classList.contains('hidden');
    try {
      const result = await this.model.request(`/api/auth/${registering ? 'register' : 'login'}`, { method: 'POST', body: JSON.stringify(Object.fromEntries(form)) });
      this.model.state.token = result.token;
      localStorage.setItem('organizaBolsoToken', this.model.state.token);
      this.view.setAccountLogoutVisible(false);
      this.view.setAuthModal(false);
      const user = await this.model.loadUser();
      this.view.updateUser(user);
      await this.refreshData();
      this.view.showToast(registering ? 'Conta criada com sucesso!' : 'Login realizado com sucesso!');
    } catch (error) {
      this.view.showToast(error.message, true);
    }
  }

  async handleTransaction(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    data.amount = Number(data.amount);
    data.categoryId = data.categoryId ? Number(data.categoryId) : null;
    try {
      await this.model.request('/api/transactions', { method: 'POST', body: JSON.stringify(data) });
      form.reset();
      form.classList.add('hidden');
      await this.refreshData();
      this.view.showToast('Transação adicionada.');
    } catch (error) {
      this.view.showToast(error.message, true);
    }
  }

  async handleCategory(event) {
    event.preventDefault();
    const form = event.currentTarget;
    try {
      await this.model.request('/api/categories', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      form.reset();
      form.classList.add('hidden');
      await this.refreshData();
      this.view.showToast('Categoria criada.');
    } catch (error) {
      this.view.showToast(error.message, true);
    }
  }

  async handleImport(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const file = document.querySelector('#import-file').files[0];
    if (!file) {
      this.view.showToast('Selecione ou arraste um arquivo para importar.', true);
      return;
    }
    const form = new FormData();
    form.append('file', file);
    try {
      await this.model.request('/api/imports', { method: 'POST', body: form });
      formElement.reset();
      await this.model.selectLatestTransactionMonth();
      this.view.updatePeriod(this.model.state.month);
      await this.refreshData();
      this.navigate('dashboard');
      this.view.showToast('Arquivo importado com sucesso.');
    } catch (error) {
      this.view.showToast(error.message, true);
    }
  }

  async handleDelete(event) {
    const transactionId = event.target.dataset.deleteTransaction;
    const categoryId = event.target.dataset.deleteCategory;
    const importId = event.target.dataset.deleteImport;
    const target = transactionId ? `/api/transactions/${transactionId}` : categoryId ? `/api/categories/${categoryId}` : importId ? `/api/imports/${importId}` : null;
    if (!target) return;
    try {
      await this.model.request(target, { method: 'DELETE' });
      await this.refreshData();
      this.view.showToast('Item removido.');
    } catch (error) {
      this.view.showToast(error.message, true);
    }
  }
}
