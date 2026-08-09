/* =====================================================
   Roberto Martínez Ilustrador — Core App Logic
   app.js · Autenticación, storage, estado global
   ===================================================== */

const APP = {
  // ── Usuarios predefinidos ──────────────────────────
  defaultUsers: [
    {
      id: 'admin-001',
      role: 'admin',
      name: 'Roberto Martínez',
      email: 'roberto@rmilustrador.com',
      password: 'admin1234',
      avatar: null,
      bio: 'Ilustrador digital con 6 años de experiencia',
      social: {
        instagram: 'https://www.instagram.com/robertomartinezilustrador03/',
        twitter: 'https://x.com/abyssdigitalcat',
        pinterest: 'https://pin.it/12OpmbyIB',
        behance: 'https://www.behance.net/gallery/250764463/Portafolio-profesional'
      }
    }
  ],

  // ── Inicializar ────────────────────────────────────
  init() {
    try {
      const users = this.getUsers();
      if (!users.length) {
        localStorage.setItem('rm_users', JSON.stringify(this.defaultUsers));
      }
      // Force portfolio refresh with images
      localStorage.setItem('rm_portfolio', JSON.stringify(this.defaultPortfolio()));
      if (!localStorage.getItem('rm_commissions')) {
        localStorage.setItem('rm_commissions', JSON.stringify(this.defaultCommissions()));
      }
      if (!localStorage.getItem('rm_site_config')) {
        localStorage.setItem('rm_site_config', JSON.stringify({
          siteName: 'Roberto Martínez Ilustrador',
          logoText: 'RM',
          logoImage: null,
          heroTitle: 'Bienvenido a Roberto Martínez Ilustrador',
          heroSubtitle: 'Comisiones personalizadas de ilustración digital',
          primaryColor: '#F5C842',
          isOpen: true,
          slotsAvailable: 4,
          slotsTotal: 6
        }));
      }
      if (!localStorage.getItem('rm_notifications')) {
        localStorage.setItem('rm_notifications', JSON.stringify([]));
      }
      if (!localStorage.getItem('rm_messages')) {
        localStorage.setItem('rm_messages', JSON.stringify([]));
      }
      if (!localStorage.getItem('rm_orders')) {
        localStorage.setItem('rm_orders', JSON.stringify([]));
      }
    } catch (e) {
      console.error('Error initializing app:', e);
    }
  },

  // ── Auth ───────────────────────────────────────────
  getCurrentUser() {
    const s = localStorage.getItem('rm_session');
    return s ? JSON.parse(s) : null;
  },

  login(email, password) {
    const users = this.getUsers();
    const user = users.find(u => u.email === email && u.password === password);
    if (!user) return { ok: false, error: 'Correo o contraseña incorrectos' };
    const session = { ...user };
    delete session.password;
    try {
      localStorage.setItem('rm_session', JSON.stringify(session));
    } catch (e) {
      return { ok: false, error: 'Error al guardar la sesión. Inténtalo de nuevo.' };
    }
    return { ok: true, user: session };
  },

  register(name, email, password) {
    const users = this.getUsers();
    if (users.find(u => u.email === email)) return { ok: false, error: 'Este correo ya está registrado' };
    const newUser = {
      id: 'user-' + Date.now(),
      role: 'client',
      name, email, password,
      avatar: null,
      bio: '',
      social: {}
    };
    users.push(newUser);
    try {
      localStorage.setItem('rm_users', JSON.stringify(users));
    } catch (e) {
      return { ok: false, error: 'Error al guardar el usuario. Inténtalo de nuevo.' };
    }
    const session = { ...newUser };
    delete session.password;
    try {
      localStorage.setItem('rm_session', JSON.stringify(session));
    } catch (e) {
      return { ok: false, error: 'Error al iniciar sesión. Inténtalo de nuevo.' };
    }
    this.addNotification(newUser.id, '¡Bienvenido!', 'Tu cuenta ha sido creada exitosamente.', 'success');
    return { ok: true, user: session };
  },

  logout() {
    localStorage.removeItem('rm_session');
    window.location.href = 'index (1).html';
  },

  updateUser(updates) {
    const session = this.getCurrentUser();
    if (!session) return;
    const users = this.getUsers();
    const idx = users.findIndex(u => u.id === session.id);
    if (idx === -1) return;
    Object.assign(users[idx], updates);
    try {
      localStorage.setItem('rm_users', JSON.stringify(users));
    } catch (e) {
      this.toast('Error al actualizar el perfil.', 'error');
      return;
    }
    const newSession = { ...users[idx] };
    delete newSession.password;
    try {
      localStorage.setItem('rm_session', JSON.stringify(newSession));
    } catch (e) {
      this.toast('Error al guardar la sesión.', 'error');
      return;
    }
    return newSession;
  },

  requireAuth(redirectIfAdmin = false) {
    const user = this.getCurrentUser();
    if (!user) { window.location.href = 'index (1).html'; return null; }
    if (redirectIfAdmin && user.role !== 'admin') {
      window.location.href = 'dashboard.html';
      return null;
    }
    return user;
  },

  requireAdmin() {
    const user = this.getCurrentUser();
    if (!user || user.role !== 'admin') {
      window.location.href = user ? 'dashboard.html' : 'index (1).html';
      return null;
    }
    return user;
  },

  // ── Users storage ──────────────────────────────────
  getUsers() {
    return JSON.parse(localStorage.getItem('rm_users') || '[]');
  },

  // ── Portfolio ──────────────────────────────────────
  getPortfolio() {
    return JSON.parse(localStorage.getItem('rm_portfolio') || '[]');
  },

  savePortfolio(items) {
    localStorage.setItem('rm_portfolio', JSON.stringify(items));
  },

  addPortfolioItem(item) {
    const portfolio = this.getPortfolio();
    const newItem = {
      id: 'port-' + Date.now(),
      createdAt: new Date().toISOString(),
      ...item
    };
    portfolio.unshift(newItem);
    this.savePortfolio(portfolio);
    return newItem;
  },

  deletePortfolioItem(id) {
    const portfolio = this.getPortfolio().filter(p => p.id !== id);
    this.savePortfolio(portfolio);
  },

  // ── Commissions config ─────────────────────────────
  getCommissions() {
    return JSON.parse(localStorage.getItem('rm_commissions') || '[]');
  },

  saveCommissions(items) {
    localStorage.setItem('rm_commissions', JSON.stringify(items));
  },

  // ── Cart ───────────────────────────────────────────
  getCart() {
    const user = this.getCurrentUser();
    if (!user) return [];
    return JSON.parse(localStorage.getItem('rm_cart_' + user.id) || '[]');
  },

  addToCart(item) {
    const user = this.getCurrentUser();
    if (!user) return;
    const cart = this.getCart();
    cart.push({ ...item, cartId: 'ci-' + Date.now() });
    localStorage.setItem('rm_cart_' + user.id, JSON.stringify(cart));
  },

  removeFromCart(cartId) {
    const user = this.getCurrentUser();
    if (!user) return;
    const cart = this.getCart().filter(i => i.cartId !== cartId);
    localStorage.setItem('rm_cart_' + user.id, JSON.stringify(cart));
  },

  clearCart() {
    const user = this.getCurrentUser();
    if (!user) return;
    localStorage.removeItem('rm_cart_' + user.id);
  },

  getCartTotal() {
    return this.getCart().reduce((sum, i) => sum + i.price, 0);
  },

  // ── Orders ─────────────────────────────────────────
  getOrders() {
    return JSON.parse(localStorage.getItem('rm_orders') || '[]');
  },

  getMyOrders() {
    const user = this.getCurrentUser();
    if (!user) return [];
    return this.getOrders().filter(o => o.userId === user.id);
  },

  createOrder(orderData) {
    const orders = this.getOrders();
    const user = this.getCurrentUser();
    const order = {
      id: 'ORD-' + String(Date.now()).slice(-6),
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      createdAt: new Date().toISOString(),
      status: 'pending',
      statusLabel: 'Pendiente de confirmación',
      items: this.getCart(),
      total: this.getCartTotal(),
      ...orderData
    };
    orders.push(order);
    localStorage.setItem('rm_orders', JSON.stringify(orders));
    this.clearCart();
    this.addNotification(user.id, '¡Pedido recibido! 🎉', `Tu pedido ${order.id} ha sido recibido. Roberto comenzará pronto.`, 'success');
    this.addNotification('admin-001', 'Nuevo pedido', `${user.name} realizó el pedido ${order.id} por ${this.formatPrice(order.total)}.`, 'info');
    return order;
  },

  updateOrderStatus(orderId, status, statusLabel) {
    const orders = this.getOrders();
    const idx = orders.findIndex(o => o.id === orderId);
    if (idx === -1) return;
    orders[idx].status = status;
    orders[idx].statusLabel = statusLabel;
    localStorage.setItem('rm_orders', JSON.stringify(orders));
    this.addNotification(orders[idx].userId, 'Actualización de pedido', `Tu pedido ${orderId} ahora está: ${statusLabel}`, 'info');
  },

  // ── Notifications ──────────────────────────────────
  getNotifications() {
    const user = this.getCurrentUser();
    if (!user) return [];
    return JSON.parse(localStorage.getItem('rm_notifications') || '[]')
      .filter(n => n.userId === user.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  getAllNotifications() {
    return JSON.parse(localStorage.getItem('rm_notifications') || '[]');
  },

  addNotification(userId, title, message, type = 'info') {
    const all = this.getAllNotifications();
    all.push({
      id: 'notif-' + Date.now() + Math.random(),
      userId, title, message, type,
      read: false,
      createdAt: new Date().toISOString()
    });
    localStorage.setItem('rm_notifications', JSON.stringify(all));
  },

  markAllRead() {
    const user = this.getCurrentUser();
    if (!user) return;
    const all = this.getAllNotifications().map(n => {
      if (n.userId === user.id) n.read = true;
      return n;
    });
    localStorage.setItem('rm_notifications', JSON.stringify(all));
  },

  getUnreadCount() {
    const user = this.getCurrentUser();
    if (!user) return 0;
    return this.getAllNotifications().filter(n => n.userId === user.id && !n.read).length;
  },

  // ── Contact messages ───────────────────────────────
  getMessages() {
    return JSON.parse(localStorage.getItem('rm_messages') || '[]');
  },

  sendMessage(data) {
    const messages = this.getMessages();
    const msg = {
      id: 'msg-' + Date.now(),
      createdAt: new Date().toISOString(),
      read: false,
      replied: false,
      ...data
    };
    messages.push(msg);
    localStorage.setItem('rm_messages', JSON.stringify(messages));
    this.addNotification('admin-001', 'Nuevo mensaje de contacto', `${data.name} envió un mensaje: "${data.subject}"`, 'info');
    return msg;
  },

  markMessageRead(id) {
    const messages = this.getMessages().map(m => {
      if (m.id === id) m.read = true;
      return m;
    });
    localStorage.setItem('rm_messages', JSON.stringify(messages));
  },

  // ── Site config ────────────────────────────────────
  getConfig() {
    return JSON.parse(localStorage.getItem('rm_site_config') || '{}');
  },

  saveConfig(updates) {
    const config = this.getConfig();
    Object.assign(config, updates);
    localStorage.setItem('rm_site_config', JSON.stringify(config));
    return config;
  },

  // ── Default data ───────────────────────────────────
  defaultPortfolio() {
    return [
      { id: 'p1', title: 'Personaje fantástico', category: 'full-color', tags: ['personaje', 'full-color'], image: 'img/personaje_fantasia.jpg', bgColor: '#f0e8f5', description: 'Diseño de personaje con magia y elementos de fantasía', price: 600, createdAt: '2025-01-10T00:00:00Z' },
      { id: 'p2', title: 'Retrato detallado', category: 'retrato', tags: ['retrato', 'full-color'], image: 'img/retrato.jpg', bgColor: '#e8f0f5', description: 'Retrato de alta fidelidad con técnica semi-realista', price: 500, createdAt: '2025-01-15T00:00:00Z' },
      { id: 'p3', title: 'OC estilo anime', category: 'sketch', tags: ['sketch', 'personaje'], image: 'img/oc_anime.png', bgColor: '#f5f0d0', description: 'Personaje original con estética anime', price: 280, createdAt: '2025-02-01T00:00:00Z' },
      { id: 'p4', title: 'Escena de batalla', category: 'escena', tags: ['escena', 'full-color'], image: 'img/pelea.jpg', bgColor: '#f5f0e8', description: 'Escena épica con múltiples personajes', price: 1200, createdAt: '2025-02-10T00:00:00Z' },
      { id: 'p5', title: 'Pack de stickers chibi', category: 'stickers', tags: ['stickers', 'chibi'], image: 'img/stickers.png', bgColor: '#e8f5e8', description: 'Pack de 5 stickers en estilo chibi con fondo transparente', price: 200, createdAt: '2025-03-01T00:00:00Z' },
      { id: 'p6', title: 'Portada de libro', category: 'escena', tags: ['escena', 'full-color'], image: 'img/portada_libro.jpg', bgColor: '#f5e8e8', description: 'Ilustración para portada de novela de fantasía', price: 900, createdAt: '2025-03-15T00:00:00Z' }
    ];
  },

  defaultCommissions() {
    return [
      { id: 'c1', name: 'Sketch', description: 'Boceto a lápiz digital sin color. Ideal para conceptos rápidos y experimentar ideas.', price: 150, deliveryDays: '3–5', revisions: 2, bgColor: '#F5F4F0', active: true },
      { id: 'c2', name: 'Medio cuerpo', description: 'Busto a cintura con detalles y color base. Opción más popular entre clientes.', price: 280, deliveryDays: '5–7', revisions: 2, bgColor: '#FDF3C8', active: true },
      { id: 'c3', name: 'Cuerpo completo', description: 'Personaje completo con fondo y efectos de luz. Gran detalle visual.', price: 450, deliveryDays: '7–10', revisions: 2, bgColor: '#E8F4F8', active: true },
      { id: 'c4', name: 'Full color', description: 'Color vibrante, sombras y luces profesionales. Incluye fondo detallado.', price: 600, deliveryDays: '7–10', revisions: 2, bgColor: '#F5EDE8', active: true },
      { id: 'c5', name: 'Ilustración detallada', description: 'Escena compleja con múltiples personajes o elementos. Arte premium.', price: 1200, deliveryDays: '10–14', revisions: 3, bgColor: '#EDE8F5', active: true },
      { id: 'c6', name: 'Pack stickers', description: '5 stickers en estilo chibi con fondo transparente. PNG de alta resolución.', price: 200, deliveryDays: '4–6', revisions: 2, bgColor: '#E8F5E8', active: true }
    ];
  },

  // ── Helpers ────────────────────────────────────────
  formatPrice(value) {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      maximumFractionDigits: 0
    }).format(Number(value || 0));
  },

  formatDate(iso) {
    if (!iso) return '';
    return new Date(iso).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
  },

  timeAgo(iso) {
    const diff = Date.now() - new Date(iso);
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Ahora mismo';
    if (mins < 60) return `Hace ${mins} min`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `Hace ${hrs} h`;
    const days = Math.floor(hrs / 24);
    return `Hace ${days} día${days > 1 ? 's' : ''}`;
  },

  fileToBase64(file) {
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.onerror = rej;
      r.readAsDataURL(file);
    });
  },

  renderSidebar(activeItem) {
    const user = this.getCurrentUser();
    const config = this.getConfig();
    const cartCount = this.getCart().length;
    const isAdmin = user && user.role === 'admin';

    // Avatar initials or image
    const avatarHtml = user && user.avatar
      ? `<img src="${user.avatar}" alt="Avatar" />`
      : `<span>${user ? user.name.substring(0, 2).toUpperCase() : 'RM'}</span>`;

    return `
      <aside class="sidebar" id="sidebar">
        <!-- User Profile Section -->
        <div class="sidebar-profile">
          <div class="profile-avatar" onclick="window.location='cuenta.html'" title="Ver perfil">
            ${avatarHtml}
          </div>
          <div class="profile-info">
            <div class="profile-name">${user ? user.name : 'Roberto Martínez'}</div>
            <div class="profile-title">Ilustrador</div>
          </div>
        </div>

        <!-- Navigation Menu -->
        <nav>
          <a href="dashboard.html" class="nav-item ${activeItem === 'inicio' ? 'active' : ''}" title="Ir a inicio">
            <svg class="nav-icon" viewBox="0 0 24 24" fill="currentColor">
              <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>
            </svg>
            <span class="nav-label">Inicio</span>
          </a>

          <a href="portafolio.html" class="nav-item ${activeItem === 'portafolio' ? 'active' : ''}" title="Ver portafolio">
            <svg class="nav-icon" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/>
            </svg>
            <span class="nav-label">Portafolio</span>
          </a>

          <a href="comisiones.html" class="nav-item ${activeItem === 'comisiones' ? 'active' : ''}" title="Ver comisiones">
            <svg class="nav-icon" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
            </svg>
            <span class="nav-label">Comisiones</span>
          </a>

          <a href="carrito.html" class="nav-item ${activeItem === 'carrito' ? 'active' : ''}" title="Ver carrito">
            <svg class="nav-icon" viewBox="0 0 24 24" fill="currentColor">
              <path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49c.08-.14.12-.31.12-.48 0-.55-.45-1-1-1H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z"/>
            </svg>
            <span class="nav-label">Carrito</span>
            ${cartCount > 0 ? `<span class="nav-badge">${cartCount}</span>` : ''}
          </a>

          <a href="contacto.html" class="nav-item ${activeItem === 'contacto' ? 'active' : ''}" title="Contactar">
            <svg class="nav-icon" viewBox="0 0 24 24" fill="currentColor">
              <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>
            </svg>
            <span class="nav-label">Contacto</span>
          </a>

          <a href="terminos.html" class="nav-item ${activeItem === 'terminos' ? 'active' : ''}" title="Ver términos y condiciones">
            <svg class="nav-icon" viewBox="0 0 24 24" fill="currentColor">
              <path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>
            </svg>
            <span class="nav-label">Legal</span>
          </a>

          ${isAdmin ? `
            <div class="nav-divider"></div>
            <a href="admin.html" class="nav-item nav-admin ${activeItem === 'admin' ? 'active' : ''}" title="Panel de administración">
              <svg class="nav-icon" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.62l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.09-.47 0-.59.22L2.74 8.87c-.12.21-.08.48.1.62l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.62l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.48-.1-.62l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/>
              </svg>
              <span class="nav-label">Admin</span>
            </a>
          ` : ''}
        </nav>

        <!-- CTA Button -->
        <div class="sidebar-cta">
          <a href="comisiones.html">
            <button class="btn-cta" title="Ir a comisiones">+ Hacer pedido</button>
          </a>
        </div>
      </aside>`;
  },

  renderHeader(title = '') {
    const user = this.getCurrentUser();
    const unread = this.getUnreadCount();
    const config = this.getConfig();
    const avatarHtml = user && user.avatar
      ? `<img src="${user.avatar}" style="width:36px;height:36px;border-radius:50%;object-fit:cover;cursor:pointer;" onclick="window.location='cuenta.html'" />`
      : `<div class="avatar" onclick="window.location='cuenta.html'" style="cursor:pointer;">${user ? user.name.substring(0,2).toUpperCase() : 'RM'}</div>`;

    const cartCount = this.getCart().length;
    const cartHref = cartCount > 0 ? 'pago.html' : 'carrito.html';

    return `
      <header class="top-header">
        <button class="hamburger-btn" onclick="APP.toggleSidebar()" aria-label="Menú">
          <div class="ham-line"></div><div class="ham-line"></div><div class="ham-line"></div>
        </button>
        <a href="dashboard.html" class="site-logo" title="Roberto Martínez Ilustrador" style="display:flex;align-items:center;margin-left:8px;margin-right:12px;">
          <img src="img/logo marcapersonal.png" alt="Roberto Martínez Ilustrador" style="height:36px;display:block;object-fit:contain;" />
        </a>
        <div class="search-bar" onclick="document.getElementById('search-input').focus()">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color:var(--rm-hint);flex-shrink:0;"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
          <input type="text" id="search-input" placeholder="Buscar ilustraciones..." style="background:none;border:none;outline:none;font-size:13px;color:var(--rm-text);flex:1;font-family:inherit;" />
        </div>
        <div class="header-actions">
          <a href="notificaciones.html" style="position:relative;text-decoration:none;">
            <div class="bell">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
              ${unread > 0 ? `<div class="bell-dot">${unread > 9 ? '9+' : unread}</div>` : ''}
            </div>
          </a>
          <a href="${cartHref}" class="header-cart" title="${cartCount > 0 ? 'Ir al pago' : 'Ver carrito'}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3h2l2.4 10.2a1 1 0 0 0 1 .8h8.4a1 1 0 0 0 1-.8L16 6H7"/><circle cx="10" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/></svg>
            ${cartCount > 0 ? `<span class="header-cart-count">${cartCount}</span>` : ''}
          </a>
          ${avatarHtml}
          <button onclick="APP.logout()" class="btn-logout" title="Cerrar sesión">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          </button>
        </div>
      </header>`;
  },

  toggleSidebar() {
    const sb = document.getElementById('sidebar');
    if (sb) sb.classList.toggle('open');
  },

  toast(msg, type = 'success') {
    const t = document.createElement('div');
    t.className = 'toast toast-' + type;
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.classList.add('show'), 10);
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 3000);
  }
};

APP.init();
