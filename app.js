(() => {
  const app = document.querySelector("#app");
  const toast = document.querySelector("#toast");
  const storageKey = "emcol.supabase.settings";
  const state = {
    client: null,
    session: null,
    activeModule: "ppe",
    items: [],
    movements: [],
    supplyItems: [],
    supplyMovements: [],
    employees: [],
    vacations: [],
    vehicles: [],
    fuelings: [],
    withdrawals: [],
    timePunches: [],
    latestTimePunches: [],
    selectedWithdrawalEmployeeId: "",
    selectedClockEmployeeId: "",
    quickWithdrawalType: "ppe",
    quickWithdrawalSearch: "",
    mobileView: "withdrawal",
    timeClockDate: "",
    timePunchSearch: "",
    timeClockReady: false,
    timeClockError: "",
    clockSaving: false,
    search: "",
    filter: "all",
    equipmentTypeFilter: "all",
    loadedModules: new Set(),
    loadToken: 0
  };

  const icons = {
    mark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3 19 6v5c0 4.7-3 8-7 10-4-2-7-5.3-7-10V6l7-3Z"/><path d="m9 12 2 2 4-4"/></svg>',
    box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 8 9 5 9-5M3 8v9l9 5 9-5V8M12 13v9"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M10.3 4.5 2.7 18a2 2 0 0 0 1.8 3h15a2 2 0 0 0 1.8-3L13.7 4.5a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/></svg>',
    swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M16 3 20 7l-4 4M4 7h16M8 21l-4-4 4-4m12 4H4"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="m16 16 4 4"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14m-7-7h14"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m15 5 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z"/></svg>',
    people: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5.5a3 3 0 0 1 0 5.8M18 14a5 5 0 0 1 3 4.5v1"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 4h3m-3 3h7"/></svg>',
    car: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m5 11 1.5-5h11L19 11l2 2v6h-2v-2H5v2H3v-6l2-2Z"/><path d="M5 11h14M6 14h.01M18 14h.01"/></svg>',
    fuel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M3 21h14M7 7h6v5H7zM16 9h2l2 2v6a2 2 0 0 0 4 0v-5l-2-2"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
  };

  function brand() {
    return `<div class="brand"><span class="brand-mark">${icons.mark}</span><span>emcol<span style="color:#9bc9a6">.</span></span></div>`;
  }

  function showToast(message, isError = false) {
    toast.textContent = message;
    toast.classList.toggle("error", isError);
    toast.classList.add("show");
    window.clearTimeout(showToast.timeout);
    showToast.timeout = window.setTimeout(() => toast.classList.remove("show"), 3600);
  }

  function escapeHtml(value = "") {
    return String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  function getSettings() {
    try {
      return JSON.parse(localStorage.getItem(storageKey) || "null");
    } catch (error) {
      console.error("Não foi possível ler a configuração salva.", error);
      return null;
    }
  }

  async function getSharedSettings() {
    if (window.location.protocol === "file:") return null;
    const response = await fetch("/api/config", { cache: "no-store" });
    if (response.status === 404 || response.status === 503) return null;
    if (!response.ok) throw new Error(`Configuração central indisponível (${response.status}).`);
    const config = await response.json();
    if (!config || typeof config.url !== "string" || typeof config.key !== "string" || !config.url || !config.key) {
      throw new Error("A configuração central do Supabase está incompleta.");
    }
    return config;
  }

  function renderSetup(message = "") {
    app.innerHTML = `
      <section class="center-screen">
        <div class="setup-card">
          ${brand()}
          <h1>Conecte seu espaço de trabalho</h1>
          <p>Informe a URL do projeto Supabase e a chave pública (publishable/anon). Quando configuradas no Vercel, elas serão carregadas automaticamente em todos os dispositivos.</p>
          ${message ? `<p class="helper-text" role="alert">${escapeHtml(message)}</p>` : ""}
          <form id="setup-form">
            <div class="form-field">
              <label for="project-url">URL do projeto</label>
              <input id="project-url" name="url" type="url" placeholder="https://seu-projeto.supabase.co" required>
            </div>
            <div class="form-field">
              <label for="public-key">Chave pública do projeto</label>
              <input id="public-key" name="key" type="password" autocomplete="off" placeholder="sb_publishable_..." required>
            </div>
            <p class="helper-text">Não use a chave secreta/service_role no navegador. Configure o banco seguindo o arquivo README.md.</p>
            <div class="form-actions"><button class="button button-primary" type="submit">Conectar ao Supabase</button></div>
          </form>
        </div>
      </section>`;

    app.querySelector("#setup-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const url = String(data.get("url") || "").trim().replace(/\/+$/, "");
      const key = String(data.get("key") || "").trim();
      try {
        const parsed = new URL(url);
        if (parsed.protocol !== "https:" || !parsed.hostname.endsWith(".supabase.co")) {
          throw new Error("Informe a URL HTTPS do seu projeto Supabase.");
        }
      } catch {
        showToast("Informe uma URL HTTPS válida do Supabase.", true);
        return;
      }
      if (!key) {
        showToast("Informe a chave pública do projeto.", true);
        return;
      }
      try {
        localStorage.setItem(storageKey, JSON.stringify({ url, key }));
      } catch (error) {
        console.error("Não foi possível salvar a configuração do Supabase.", error);
        showToast("Não foi possível salvar a conexão neste navegador.", true);
        return;
      }
      connect({ url, key });
    });
  }

  function renderLogin(message = "") {
    app.innerHTML = `
      <section class="auth-wrap">
        <div class="auth-story">
          ${brand()}
          <div class="story-copy">
            <span class="eyebrow">Segurança em cada entrega</span>
            <h1>Proteção bem cuidada começa com controle.</h1>
            <p>Organize os equipamentos, acompanhe o estoque e mantenha cada movimentação visível para a equipe.</p>
          </div>
          <div class="story-foot">Controle de equipamentos de proteção individual</div>
        </div>
        <div class="auth-panel">
          <div class="auth-card">
            <h2>Bem-vindo de volta</h2>
            <p>Entre com seu usuário da equipe Emcol para acessar o controle de EPIs e EPCs.</p>
            ${message ? `<div class="helper-text" role="alert" style="color:var(--red);margin:-15px 0 16px">${escapeHtml(message)}</div>` : ""}
            <form id="login-form">
              <div class="form-field">
                <label for="email">E-mail</label>
                <input id="email" name="email" type="email" autocomplete="username" placeholder="voce@empresa.com.br" required>
              </div>
              <div class="form-field" style="margin-top:15px">
                <label for="password">Senha</label>
                <input id="password" name="password" type="password" autocomplete="current-password" placeholder="Sua senha" required>
              </div>
              <button id="login-button" class="button button-primary" style="width:100%;margin-top:22px;padding:12px" type="submit">Entrar</button>
            </form>
            <div class="auth-foot">Acesso liberado pelo administrador do sistema.</div>
          </div>
        </div>
      </section>`;

    app.querySelector("#login-form").addEventListener("submit", async (event) => {
      event.preventDefault();
      const button = app.querySelector("#login-button");
      button.disabled = true;
      button.textContent = "Entrando...";
      const form = new FormData(event.currentTarget);
      const { error } = await state.client.auth.signInWithPassword({
        email: String(form.get("email")).trim(),
        password: String(form.get("password"))
      });
      if (error) {
        renderLogin("Não foi possível entrar. Confira o e-mail e a senha e tente novamente.");
        console.error("Falha na autenticação:", error.message);
      }
    });

  }

  function formatDate(value) {
    return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(value));
  }

  function getStockStatus(item) {
    if (Number(item.current_stock) === 0) return { text: "Sem estoque", className: "badge-out" };
    if (Number(item.current_stock) <= Number(item.minimum_stock)) return { text: "Estoque baixo", className: "badge-low" };
    return { text: "Disponível", className: "badge-ok" };
  }

  function initials(text) {
    return text.split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase();
  }

  function filteredItems() {
    const needle = state.search.toLocaleLowerCase("pt-BR");
    return state.items.filter((item) => {
      const searchMatch = !needle || [item.name, item.category, item.ca_number, item.size, item.equipment_type].some((value) =>
        String(value || "").toLocaleLowerCase("pt-BR").includes(needle));
      const low = Number(item.current_stock) <= Number(item.minimum_stock);
      const typeMatch = state.equipmentTypeFilter === "all" || item.equipment_type === state.equipmentTypeFilter;
      return searchMatch && typeMatch && (state.filter === "all" || (state.filter === "low" && low) || (state.filter === "available" && !low));
    });
  }

  function renderItemRows() {
    const items = filteredItems();
    if (!items.length) {
      const text = state.items.length ? "Nenhum equipamento corresponde à busca." : "Nenhum EPI ou EPC cadastrado.";
      return `<tr><td class="table-empty" colspan="7"><strong>${text}</strong>${state.items.length ? "Tente outro termo ou filtro." : "Use o botão “Novo equipamento” para começar."}</td></tr>`;
    }
    return items.map((item) => {
      const status = getStockStatus(item);
      return `<tr>
        <td data-label="Equipamento"><div class="item-name"><span class="item-icon">${escapeHtml(initials(item.name))}</span><div><strong>${escapeHtml(item.name)}</strong><span>${escapeHtml(item.size || "Tamanho não informado")}</span></div></div></td>
        <td data-label="Tipo"><span class="badge ${item.equipment_type === "epc" ? "badge-low" : "badge-ok"}">${item.equipment_type === "epc" ? "EPC" : "EPI"}</span></td>
        <td data-label="Categoria" class="category-tag">${escapeHtml(item.category || "Sem categoria")}</td>
        <td data-label="CA">${escapeHtml(item.ca_number || "—")}</td>
        <td data-label="Quantidade" class="stock">${Number(item.current_stock)} <small>un.</small></td>
        <td data-label="Situação"><span class="badge ${status.className}">${status.text}</span></td>
        <td data-label="Ações"><div class="row-actions">
          <button class="button button-primary row-action-button" type="button" data-action="withdraw" data-id="${item.id}" aria-label="Retirar ${escapeHtml(item.name)}" ${Number(item.current_stock) <= 0 ? "disabled" : ""}>Retirar</button>
          <button class="icon-button" type="button" data-action="movement" data-id="${item.id}" aria-label="Registrar movimentação de ${escapeHtml(item.name)}" title="Registrar movimentação">${icons.swap}</button>
          <button class="icon-button" type="button" data-action="edit" data-id="${item.id}" aria-label="Editar ${escapeHtml(item.name)}" title="Editar equipamento">${icons.edit}</button>
        </div></td>
      </tr>`;
    }).join("");
  }

  function renderActivity() {
    if (!state.movements.length) {
      return '<div class="table-empty"><strong>Nenhuma movimentação ainda</strong>As entradas e entregas aparecerão aqui.</div>';
    }
    return state.movements.slice(0, 5).map((movement) => {
      const isEntry = movement.movement_type === "entry";
      const recipientName = movement.employees?.full_name || movement.employee_name;
      const recipient = recipientName ? ` · ${escapeHtml(recipientName)}` : "";
      const equipmentType = movement.ppe_items?.equipment_type === "epc" ? "EPC" : "EPI";
      return `<div class="activity-row">
        <span class="activity-icon ${isEntry ? "in" : "out"}">${isEntry ? "+" : "−"}</span>
        <div class="activity-info"><strong>${equipmentType} · ${escapeHtml(movement.ppe_items?.name || "Equipamento")}</strong><span>${isEntry ? "Entrada" : "Retirada"}${recipient} · ${formatDate(movement.created_at)}</span></div>
        <span class="activity-qty">${isEntry ? "+" : "−"}${Number(movement.quantity)}</span>
      </div>`;
    }).join("");
  }

  function renderAlerts() {
    const alerts = state.items.filter((item) => Number(item.current_stock) <= Number(item.minimum_stock));
    if (!alerts.length) {
      return '<div class="table-empty"><strong>Estoque em dia</strong>Nenhum equipamento precisa de reposição agora.</div>';
    }
    return alerts.slice(0, 5).map((item) => `<div class="alert-row">
      <span class="alert-marker"></span>
      <div><strong>${item.equipment_type === "epc" ? "EPC" : "EPI"} · ${escapeHtml(item.name)}</strong><span>Mínimo: ${Number(item.minimum_stock)} un.</span></div>
      <em>${Number(item.current_stock) === 0 ? "Sem estoque" : `${Number(item.current_stock)} un.`}</em>
    </div>`).join("");
  }

  const moduleDetails = {
    ppe: { title: "Estoque de EPIs e EPCs", description: "Controle equipamentos individuais e coletivos e acompanhe cada retirada." },
    supplies: { title: "Materiais e consumíveis", description: "Controle itens de uso diário, como sabão, açúcar, papel e materiais de limpeza." },
    employees: { title: "Funcionários", description: "Cadastre a equipe e vincule retiradas de EPIs e EPCs e períodos de férias." },
    vacations: { title: "Férias", description: "Registre a programação e acompanhe o status dos períodos." },
    vehicles: { title: "Veículos", description: "Mantenha os veículos e a quilometragem atualizados." },
    fuelings: { title: "Abastecimentos", description: "Registre litros, valores e quilometragem de cada abastecimento." },
    withdrawals: { title: "Retiradas por funcionário", description: "Consulte o histórico de EPIs e EPCs entregues para cada funcionário." },
    timeclock: { title: "Controle de ponto", description: "Consulte as marcações de jornada registradas pela equipe." }
  };

  function displayDate(value) {
    if (!value) return "—";
    return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(new Date(`${value}T00:00:00`));
  }

  function statusBadge(status, labels) {
    const styles = {
      active: "badge-ok",
      approved: "badge-ok",
      taken: "badge-ok",
      planned: "badge-low",
      maintenance: "badge-low",
      inactive: "badge-out",
      cancelled: "badge-out"
    };
    return `<span class="badge ${styles[status] || "badge-low"}">${escapeHtml(labels[status] || status)}</span>`;
  }

  function renderModuleRows() {
    const needle = state.search.toLocaleLowerCase("pt-BR");
    const matches = (values) => !needle || values.some((value) =>
      String(value || "").toLocaleLowerCase("pt-BR").includes(needle));

    if (state.activeModule === "employees") {
      const rows = state.employees.filter((employee) =>
        matches([employee.full_name, employee.employee_number, employee.position, employee.department]));
      if (!rows.length) return `<tr><td class="table-empty" colspan="6"><strong>${state.employees.length ? "Nenhum funcionário encontrado." : "Nenhum funcionário cadastrado."}</strong>${state.employees.length ? "Ajuste a busca." : "Cadastre a equipe para vincular retiradas de equipamentos e férias."}</td></tr>`;
      return rows.map((employee) => `<tr>
        <td data-label="Funcionário"><div class="item-name"><span class="item-icon">${escapeHtml(initials(employee.full_name))}</span><div><strong>${escapeHtml(employee.full_name)}</strong><span>${escapeHtml(employee.employee_number || "Matrícula não informada")}</span></div></div></td>
        <td data-label="Cargo">${escapeHtml(employee.position || "—")}</td>
        <td data-label="Setor">${escapeHtml(employee.department || "—")}</td>
        <td data-label="Admissão">${displayDate(employee.admission_date)}</td>
        <td data-label="Situação">${statusBadge(employee.status, { active: "Ativo", inactive: "Inativo" })}</td>
        <td data-label="Ações"><div class="row-actions"><button class="icon-button" type="button" data-action="edit-employee" data-id="${employee.id}" aria-label="Editar ${escapeHtml(employee.full_name)}" title="Editar funcionário">${icons.edit}</button></div></td>
      </tr>`).join("");
    }

    if (state.activeModule === "vacations") {
      const rows = state.vacations.filter((vacation) =>
        matches([vacation.employees?.full_name, vacation.status, vacation.notes]));
      if (!rows.length) return `<tr><td class="table-empty" colspan="6"><strong>${state.vacations.length ? "Nenhum período encontrado." : "Nenhum período de férias cadastrado."}</strong>${state.vacations.length ? "Ajuste a busca." : "Cadastre funcionários antes de programar férias."}</td></tr>`;
      return rows.map((vacation) => {
        const days = Math.floor((Date.parse(`${vacation.end_date}T00:00:00Z`) - Date.parse(`${vacation.start_date}T00:00:00Z`)) / 86400000) + 1;
        return `<tr>
          <td data-label="Funcionário"><div class="item-name"><span class="item-icon">${escapeHtml(initials(vacation.employees?.full_name || "?"))}</span><div><strong>${escapeHtml(vacation.employees?.full_name || "Funcionário")}</strong><span>${escapeHtml(vacation.notes || "Sem observações")}</span></div></div></td>
          <td data-label="Período">${displayDate(vacation.start_date)} – ${displayDate(vacation.end_date)}</td>
          <td data-label="Duração">${days} ${days === 1 ? "dia" : "dias"}</td>
          <td data-label="Situação">${statusBadge(vacation.status, { planned: "Programada", approved: "Aprovada", taken: "Concluída", cancelled: "Cancelada" })}</td>
          <td data-label="Cadastro">${displayDate(vacation.created_at?.slice(0, 10))}</td>
          <td data-label="Ações"><div class="row-actions"><button class="icon-button" type="button" data-action="edit-vacation" data-id="${vacation.id}" aria-label="Editar férias de ${escapeHtml(vacation.employees?.full_name || "funcionário")}" title="Editar férias">${icons.edit}</button></div></td>
        </tr>`;
      }).join("");
    }

    if (state.activeModule === "vehicles") {
      const rows = state.vehicles.filter((vehicle) =>
        matches([vehicle.plate, vehicle.make, vehicle.model, vehicle.status]));
      if (!rows.length) return `<tr><td class="table-empty" colspan="6"><strong>${state.vehicles.length ? "Nenhum veículo encontrado." : "Nenhum veículo cadastrado."}</strong>${state.vehicles.length ? "Ajuste a busca." : "Cadastre veículos para registrar abastecimentos."}</td></tr>`;
      return rows.map((vehicle) => `<tr>
        <td data-label="Veículo"><div class="item-name"><span class="item-icon">${icons.car}</span><div><strong>${escapeHtml(vehicle.plate)}</strong><span>${escapeHtml([vehicle.make, vehicle.model].filter(Boolean).join(" ") || "Modelo não informado")}</span></div></div></td>
        <td data-label="Ano">${escapeHtml(vehicle.model_year || "—")}</td>
        <td data-label="Quilometragem">${Number(vehicle.current_odometer).toLocaleString("pt-BR")} km</td>
        <td data-label="Situação">${statusBadge(vehicle.status, { active: "Ativo", maintenance: "Em manutenção", inactive: "Inativo" })}</td>
        <td data-label="Cadastro">${displayDate(vehicle.created_at?.slice(0, 10))}</td>
        <td data-label="Ações"><div class="row-actions"><button class="icon-button" type="button" data-action="edit-vehicle" data-id="${vehicle.id}" aria-label="Editar ${escapeHtml(vehicle.plate)}" title="Editar veículo">${icons.edit}</button></div></td>
      </tr>`).join("");
    }

    const rows = state.fuelings.filter((fueling) =>
      matches([fueling.vehicles?.plate, fueling.vehicles?.model, fueling.fuel_type, fueling.station]));
    if (!rows.length) return `<tr><td class="table-empty" colspan="7"><strong>${state.fuelings.length ? "Nenhum abastecimento encontrado." : "Nenhum abastecimento registrado."}</strong>${state.fuelings.length ? "Ajuste a busca." : "Cadastre um veículo e registre o primeiro abastecimento."}</td></tr>`;
    const fuelLabels = { diesel: "Diesel", gasoline: "Gasolina", ethanol: "Etanol", other: "Outro" };
    return rows.map((fueling) => `<tr>
      <td data-label="Data">${new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(fueling.fueled_at))}</td>
      <td data-label="Veículo"><strong>${escapeHtml(fueling.vehicles?.plate || "Veículo")}</strong><div class="helper-text">${escapeHtml(fueling.vehicles?.model || "")}</div></td>
      <td data-label="Quilometragem">${Number(fueling.odometer).toLocaleString("pt-BR")} km</td>
      <td data-label="Combustível">${fuelLabels[fueling.fuel_type] || "Outro"}</td>
      <td data-label="Litros">${Number(fueling.liters).toLocaleString("pt-BR", { minimumFractionDigits: 2 })} L</td>
      <td data-label="Total">R$ ${Number(fueling.total_cost).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</td>
      <td data-label="Posto">${escapeHtml(fueling.station || "—")}</td>
    </tr>`).join("");
  }

  function renderPpePage() {
    const lowCount = state.items.filter((item) => Number(item.current_stock) <= Number(item.minimum_stock)).length;
    const totalUnits = state.items.reduce((sum, item) => sum + Number(item.current_stock), 0);
    return `
      <div class="page">
        <div class="page-heading">
          <div><h1>Estoque de EPIs e EPCs</h1><p>Controle equipamentos individuais e coletivos e acompanhe cada retirada.</p></div>
          <button id="new-item" class="button button-primary" type="button">${icons.plus} Novo equipamento</button>
        </div>
        <div class="stats-grid">
          <article class="stat-card"><div class="stat-top"><span>Equipamentos cadastrados</span><span class="stat-icon">${icons.box}</span></div><strong class="stat-value">${state.items.length}</strong><div class="stat-foot">EPIs e EPCs ativos</div></article>
          <article class="stat-card"><div class="stat-top"><span>Unidades em estoque</span><span class="stat-icon">${icons.swap}</span></div><strong class="stat-value">${totalUnits.toLocaleString("pt-BR")}</strong><div class="stat-foot">Somatório de todos os itens</div></article>
          <article class="stat-card"><div class="stat-top"><span>Precisam de reposição</span><span class="stat-icon amber">${icons.alert}</span></div><strong class="stat-value">${lowCount}</strong><div class="stat-foot">No limite mínimo ou abaixo dele</div></article>
          <article class="stat-card"><div class="stat-top"><span>Movimentações recentes</span><span class="stat-icon">${icons.swap}</span></div><strong class="stat-value">${state.movements.length}</strong><div class="stat-foot">Registros mais recentes</div></article>
        </div>
        <section class="content-card">
          <div class="card-heading">
            <div><h2>Equipamentos cadastrados</h2><p>Consulte os níveis de estoque e registre entradas e entregas.</p></div>
            <div class="filters">
              <label class="search-box">${icons.search}<input id="search" type="search" placeholder="Buscar equipamento..." value="${escapeHtml(state.search)}" aria-label="Buscar equipamento"></label>
              <select id="filter" aria-label="Filtrar por disponibilidade">
                <option value="all" ${state.filter === "all" ? "selected" : ""}>Todos</option>
                <option value="low" ${state.filter === "low" ? "selected" : ""}>Estoque baixo</option>
                <option value="available" ${state.filter === "available" ? "selected" : ""}>Disponíveis</option>
              </select>
              <select id="equipment-type-filter" aria-label="Filtrar por tipo">
                <option value="all" ${state.equipmentTypeFilter === "all" ? "selected" : ""}>EPI e EPC</option>
                <option value="epi" ${state.equipmentTypeFilter === "epi" ? "selected" : ""}>EPIs</option>
                <option value="epc" ${state.equipmentTypeFilter === "epc" ? "selected" : ""}>EPCs</option>
              </select>
            </div>
          </div>
          <div class="table-wrap"><table>
            <thead><tr><th>Equipamento</th><th>Tipo</th><th>Categoria</th><th>CA</th><th>Quantidade</th><th>Situação</th><th></th></tr></thead>
            <tbody id="items-body">${renderItemRows()}</tbody>
          </table></div>
          <div class="table-footer">${filteredItems().length} ${filteredItems().length === 1 ? "item exibido" : "itens exibidos"}</div>
        </section>
        <div class="dashboard-lower">
          <section class="content-card"><div class="card-heading"><div><h2>Movimentações recentes</h2><p>Entradas e saídas registradas pela equipe.</p></div></div><div class="activity-list">${renderActivity()}</div></section>
          <section class="content-card"><div class="card-heading"><div><h2>Atenção ao estoque</h2><p>Itens no mínimo ou abaixo do nível definido.</p></div></div><div class="alert-list">${renderAlerts()}</div></section>
        </div>
      </div>`;
  }

  function formatQuantity(value) {
    return Number(value).toLocaleString("pt-BR", { maximumFractionDigits: 3 });
  }

  function filteredSupplyItems() {
    const needle = state.search.toLocaleLowerCase("pt-BR");
    return state.supplyItems.filter((item) => {
      const searchMatch = !needle || [item.name, item.category, item.unit].some((value) =>
        String(value || "").toLocaleLowerCase("pt-BR").includes(needle));
      const low = Number(item.current_stock) <= Number(item.minimum_stock);
      return searchMatch && (state.filter === "all" || (state.filter === "low" && low) || (state.filter === "available" && !low));
    });
  }

  function renderSupplyRows() {
    const items = filteredSupplyItems();
    if (!items.length) {
      const text = state.supplyItems.length ? "Nenhum material corresponde à busca." : "Nenhum material cadastrado.";
      return `<tr><td class="table-empty" colspan="7"><strong>${text}</strong>${state.supplyItems.length ? "Tente outro termo ou filtro." : "Cadastre itens de consumo como sabão, açúcar ou papel."}</td></tr>`;
    }
    return items.map((item) => {
      const status = getStockStatus(item);
      return `<tr>
        <td data-label="Material"><div class="item-name"><span class="item-icon">${escapeHtml(initials(item.name))}</span><div><strong>${escapeHtml(item.name)}</strong></div></div></td>
        <td data-label="Categoria">${escapeHtml(item.category || "—")}</td>
        <td data-label="Unidade">${escapeHtml(item.unit)}</td>
        <td data-label="Estoque" class="stock">${formatQuantity(item.current_stock)} <small>${escapeHtml(item.unit)}</small></td>
        <td data-label="Mínimo">${formatQuantity(item.minimum_stock)} <small>${escapeHtml(item.unit)}</small></td>
        <td data-label="Situação"><span class="badge ${status.className}">${status.text}</span></td>
        <td data-label="Ações"><div class="row-actions">
          <button class="button button-secondary row-action-button" type="button" data-action="supply-entry" data-id="${item.id}" aria-label="Adicionar ${escapeHtml(item.name)} ao estoque">Entrada</button>
          <button class="button button-primary row-action-button" type="button" data-action="supply-exit" data-id="${item.id}" aria-label="Retirar ${escapeHtml(item.name)} do estoque" ${Number(item.current_stock) <= 0 ? "disabled" : ""}>Retirar</button>
          <button class="icon-button" type="button" data-action="supply-edit" data-id="${item.id}" aria-label="Editar ${escapeHtml(item.name)}" title="Editar material">${icons.edit}</button>
        </div></td>
      </tr>`;
    }).join("");
  }

  function updateSupplyTableFooter() {
    const count = filteredSupplyItems().length;
    app.querySelector(".table-footer").textContent = `${count} ${count === 1 ? "material exibido" : "materiais exibidos"}`;
  }

  function renderSuppliesPage() {
    const lowItems = state.supplyItems.filter((item) => Number(item.current_stock) <= Number(item.minimum_stock));
    const activities = state.supplyMovements.length
      ? state.supplyMovements.slice(0, 5).map((movement) => {
        const isEntry = movement.movement_type === "entry";
        const item = movement.supply_items;
        return `<div class="activity-row">
          <span class="activity-icon ${isEntry ? "in" : "out"}">${isEntry ? "+" : "−"}</span>
          <div class="activity-info"><strong>${escapeHtml(item?.name || "Material")}</strong><span>${isEntry ? "Entrada" : "Retirada"} · ${formatDate(movement.created_at)}${movement.notes ? ` · ${escapeHtml(movement.notes)}` : ""}</span></div>
          <span class="activity-qty">${isEntry ? "+" : "−"}${formatQuantity(movement.quantity)} ${escapeHtml(item?.unit || "")}</span>
        </div>`;
      }).join("")
      : '<div class="table-empty"><strong>Nenhuma movimentação ainda</strong>As entradas e retiradas aparecerão aqui.</div>';
    const alerts = lowItems.length
      ? lowItems.slice(0, 5).map((item) => `<div class="alert-row">
          <span class="alert-marker"></span>
          <div><strong>${escapeHtml(item.name)}</strong><span>Mínimo: ${formatQuantity(item.minimum_stock)} ${escapeHtml(item.unit)}</span></div>
          <em>${formatQuantity(item.current_stock)} ${escapeHtml(item.unit)}</em>
        </div>`).join("")
      : '<div class="table-empty"><strong>Estoque em dia</strong>Nenhum material precisa de reposição.</div>';
    return `
      <div class="page">
        <div class="page-heading">
          <div><h1>Materiais e consumíveis</h1><p>Controle itens de uso diário, como sabão, açúcar, papel e materiais de limpeza.</p></div>
          <button id="new-supply-item" class="button button-primary" type="button">${icons.plus} Novo material</button>
        </div>
        <div class="stats-grid module-stats">
          <article class="stat-card"><div class="stat-top"><span>Materiais cadastrados</span><span class="stat-icon">${icons.box}</span></div><strong class="stat-value">${state.supplyItems.length}</strong><div class="stat-foot">Itens de consumo</div></article>
          <article class="stat-card"><div class="stat-top"><span>Precisam de reposição</span><span class="stat-icon amber">${icons.alert}</span></div><strong class="stat-value">${lowItems.length}</strong><div class="stat-foot">No limite mínimo ou abaixo dele</div></article>
          <article class="stat-card"><div class="stat-top"><span>Movimentações recentes</span><span class="stat-icon">${icons.swap}</span></div><strong class="stat-value">${state.supplyMovements.length}</strong><div class="stat-foot">Registros mais recentes</div></article>
        </div>
        <section class="content-card">
          <div class="card-heading">
            <div><h2>Estoque de materiais</h2><p>Registre compras, consumo e níveis mínimos por unidade.</p></div>
            <div class="filters">
              <label class="search-box">${icons.search}<input id="supply-search" type="search" placeholder="Buscar material..." value="${escapeHtml(state.search)}" aria-label="Buscar materiais"></label>
              <select id="supply-filter" aria-label="Filtrar por disponibilidade">
                <option value="all" ${state.filter === "all" ? "selected" : ""}>Todos</option>
                <option value="low" ${state.filter === "low" ? "selected" : ""}>Estoque baixo</option>
                <option value="available" ${state.filter === "available" ? "selected" : ""}>Disponíveis</option>
              </select>
            </div>
          </div>
          <div class="table-wrap"><table>
            <thead><tr><th>Material</th><th>Categoria</th><th>Unidade</th><th>Estoque</th><th>Mínimo</th><th>Situação</th><th>Ações</th></tr></thead>
            <tbody id="supply-items-body">${renderSupplyRows()}</tbody>
          </table></div>
          <div class="table-footer">${filteredSupplyItems().length} ${filteredSupplyItems().length === 1 ? "material exibido" : "materiais exibidos"}</div>
        </section>
        <div class="dashboard-lower">
          <section class="content-card"><div class="card-heading"><div><h2>Movimentações recentes</h2><p>Entradas e consumo de materiais.</p></div></div><div class="activity-list">${activities}</div></section>
          <section class="content-card"><div class="card-heading"><div><h2>Atenção ao estoque</h2><p>Materiais no mínimo ou abaixo do nível definido.</p></div></div><div class="alert-list">${alerts}</div></section>
        </div>
      </div>`;
  }

  function renderRecordsPage() {
    const title = moduleDetails[state.activeModule];
    const columns = {
      employees: ["Funcionário", "Cargo", "Setor", "Admissão", "Situação", ""],
      vacations: ["Funcionário", "Período", "Duração", "Situação", "Cadastro", ""],
      vehicles: ["Veículo", "Ano", "Quilometragem", "Situação", "Cadastro", ""],
      fuelings: ["Data", "Veículo", "Quilometragem", "Combustível", "Litros", "Total", "Posto"]
    }[state.activeModule];
    const count = {
      employees: state.employees.length,
      vacations: state.vacations.length,
      vehicles: state.vehicles.length,
      fuelings: state.fuelings.length
    }[state.activeModule];
    const actionLabels = {
      employees: "Novo funcionário",
      vacations: "Programar férias",
      vehicles: "Novo veículo",
      fuelings: "Registrar abastecimento"
    };
    const recordLabels = {
      employees: "Funcionários",
      vacations: "Períodos de férias",
      vehicles: "Veículos",
      fuelings: "Abastecimentos"
    };
    const activeCount = state.activeModule === "employees"
      ? state.employees.filter((employee) => employee.status === "active").length
      : state.activeModule === "vehicles"
        ? state.vehicles.filter((vehicle) => vehicle.status === "active").length
        : null;
    const totalFuelingCost = state.activeModule === "fuelings"
      ? state.fuelings.reduce((sum, fueling) => sum + Number(fueling.total_cost), 0)
      : null;
    return `
      <div class="page">
        <div class="page-heading">
          <div><h1>${title.title}</h1><p>${title.description}</p></div>
          <div class="page-actions">
            ${state.activeModule === "employees" ? '<button id="import-employees" class="button button-secondary" type="button">Importar CSV</button>' : ""}
            <button id="new-record" class="button button-primary" type="button">${icons.plus} ${actionLabels[state.activeModule]}</button>
          </div>
        </div>
        <div class="stats-grid module-stats">
          <article class="stat-card"><div class="stat-top"><span>${recordLabels[state.activeModule]} registrados</span><span class="stat-icon">${icons[({ employees: "people", vacations: "calendar", vehicles: "car", fuelings: "fuel" })[state.activeModule]]}</span></div><strong class="stat-value">${count}</strong><div class="stat-foot">Registros no banco compartilhado</div></article>
          ${activeCount === null ? "" : `<article class="stat-card"><div class="stat-top"><span>${state.activeModule === "employees" ? "Funcionários ativos" : "Veículos ativos"}</span><span class="stat-icon">${icons[ state.activeModule === "employees" ? "people" : "car" ]}</span></div><strong class="stat-value">${activeCount}</strong><div class="stat-foot">Disponíveis para uso</div></article>`}
          ${totalFuelingCost === null ? "" : `<article class="stat-card"><div class="stat-top"><span>Total registrado</span><span class="stat-icon amber">${icons.fuel}</span></div><strong class="stat-value">R$ ${totalFuelingCost.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</strong><div class="stat-foot">Soma dos abastecimentos carregados</div></article>`}
          ${state.activeModule === "vacations" ? `<article class="stat-card"><div class="stat-top"><span>Programadas</span><span class="stat-icon amber">${icons.calendar}</span></div><strong class="stat-value">${state.vacations.filter((vacation) => vacation.status === "planned" || vacation.status === "approved").length}</strong><div class="stat-foot">Programadas ou aprovadas</div></article>` : ""}
        </div>
        <section class="content-card">
          <div class="card-heading">
            <div><h2>${recordLabels[state.activeModule]} cadastrados</h2><p>Cadastros compartilhados com os usuários autorizados.</p></div>
            <label class="search-box">${icons.search}<input id="record-search" type="search" placeholder="Buscar..." value="${escapeHtml(state.search)}" aria-label="Buscar registros"></label>
          </div>
          <div class="table-wrap"><table>
            <thead><tr>${columns.map((column) => `<th>${column}</th>`).join("")}</tr></thead>
            <tbody id="records-body">${renderModuleRows()}</tbody>
          </table></div>
          <div class="table-footer">${count} ${count === 1 ? "registro" : "registros"}</div>
        </section>
      </div>`;
  }

  function filteredWithdrawals() {
    const needle = state.search.toLocaleLowerCase("pt-BR");
    return state.withdrawals.filter((movement) => {
      const employeeName = movement.employees?.full_name || movement.employee_name || "Não vinculado";
      const itemName = movement.ppe_items?.name || "Equipamento";
      const equipmentLabel = movement.ppe_items?.equipment_type === "epc" ? "EPC" : "EPI";
      return [employeeName, itemName, equipmentLabel, movement.notes].some((value) =>
        String(value || "").toLocaleLowerCase("pt-BR").includes(needle));
    });
  }

  function renderWithdrawalRows() {
    const rows = filteredWithdrawals();
    if (!rows.length) {
      return `<tr><td class="table-empty" colspan="6"><strong>${state.withdrawals.length ? "Nenhuma retirada encontrada." : "Nenhuma retirada registrada."}</strong>${state.withdrawals.length ? "Ajuste a busca." : "As saídas vinculadas a funcionários aparecerão aqui."}</td></tr>`;
    }
    return rows.map((movement) => {
      const employeeName = movement.employees?.full_name || movement.employee_name || "Não vinculado";
      const equipmentType = movement.ppe_items?.equipment_type === "epc" ? "EPC" : "EPI";
      return `<tr>
        <td data-label="Funcionário"><div class="item-name"><span class="item-icon">${escapeHtml(initials(employeeName))}</span><div><strong>${escapeHtml(employeeName)}</strong><span>${movement.employee_id || movement.employee_name ? "Funcionário" : "Sem vínculo"}</span></div></div></td>
        <td data-label="Tipo"><span class="badge ${equipmentType === "EPC" ? "badge-low" : "badge-ok"}">${equipmentType}</span></td>
        <td data-label="Equipamento">${escapeHtml(movement.ppe_items?.name || "Equipamento")}</td>
        <td data-label="Quantidade" class="stock">${Number(movement.quantity)} <small>un.</small></td>
        <td data-label="Data">${formatDate(movement.created_at)}</td>
        <td data-label="Observação">${escapeHtml(movement.notes || "—")}</td>
      </tr>`;
    }).join("");
  }

  function renderWithdrawalsPage() {
    const rows = filteredWithdrawals();
    const units = state.withdrawals.reduce((sum, movement) => sum + Number(movement.quantity), 0);
    const employees = new Set(state.withdrawals
      .map((movement) => movement.employees?.full_name || movement.employee_name)
      .filter(Boolean));
    return `
      <div class="page">
        <div class="page-heading">
          <div><h1>Retiradas por funcionário</h1><p>Histórico de saídas de EPIs e EPCs vinculadas aos funcionários.</p></div>
        </div>
        <div class="stats-grid module-stats">
          <article class="stat-card"><div class="stat-top"><span>Retiradas registradas</span><span class="stat-icon">${icons.swap}</span></div><strong class="stat-value">${state.withdrawals.length}</strong><div class="stat-foot">Registros de saída no histórico</div></article>
          <article class="stat-card"><div class="stat-top"><span>Unidades retiradas</span><span class="stat-icon amber">${icons.box}</span></div><strong class="stat-value">${units.toLocaleString("pt-BR")}</strong><div class="stat-foot">Quantidade total de itens</div></article>
          <article class="stat-card"><div class="stat-top"><span>Funcionários identificados</span><span class="stat-icon">${icons.people}</span></div><strong class="stat-value">${employees.size}</strong><div class="stat-foot">Com retirada registrada</div></article>
        </div>
        <section class="content-card">
          <div class="card-heading">
            <div><h2>Histórico de retiradas</h2><p>Novas saídas exigem a identificação do funcionário.</p></div>
            <label class="search-box">${icons.search}<input id="withdrawal-search" type="search" placeholder="Buscar por funcionário ou equipamento..." value="${escapeHtml(state.search)}" aria-label="Buscar retiradas"></label>
          </div>
          <div class="table-wrap"><table>
            <thead><tr><th>Funcionário</th><th>Tipo</th><th>Equipamento</th><th>Quantidade</th><th>Data</th><th>Observação</th></tr></thead>
            <tbody id="withdrawals-body">${renderWithdrawalRows()}</tbody>
          </table></div>
          <div class="table-footer">${rows.length} ${rows.length === 1 ? "retirada exibida" : "retiradas exibidas"}</div>
        </section>
      </div>`;
  }

  const timePunchLabels = {
    clock_in: "Entrada",
    break_start: "Início do intervalo",
    break_end: "Fim do intervalo",
    clock_out: "Saída"
  };

  function localDateKey(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  function formatDateTime(value) {
    return value
      ? new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(value))
      : "—";
  }

  function filteredTimePunches() {
    const needle = state.timePunchSearch.toLocaleLowerCase("pt-BR");
    return state.timePunches.filter((punch) => {
      const employeeName = punch.employees?.full_name || "Funcionário";
      return localDateKey(punch.punched_at) === state.timeClockDate
        && (!needle || employeeName.toLocaleLowerCase("pt-BR").includes(needle));
    });
  }

  function renderTimePunchRows() {
    const rows = filteredTimePunches();
    if (!rows.length) {
      return `<tr><td class="table-empty" colspan="3"><strong>${state.timePunches.length ? "Nenhuma marcação para os filtros escolhidos." : "Nenhuma marcação de ponto registrada."}</strong>${state.timePunches.length ? "Altere a data ou a busca." : "As marcações feitas pelo celular aparecerão aqui."}</td></tr>`;
    }
    return rows.map((punch) => `<tr>
      <td data-label="Funcionário"><div class="item-name"><span class="item-icon">${escapeHtml(initials(punch.employees?.full_name || "?"))}</span><div><strong>${escapeHtml(punch.employees?.full_name || "Funcionário")}</strong><span>Registro de jornada</span></div></div></td>
      <td data-label="Marcação"><span class="badge ${punch.punch_type === "clock_out" ? "badge-low" : "badge-ok"}">${escapeHtml(timePunchLabels[punch.punch_type] || punch.punch_type)}</span></td>
      <td data-label="Data e hora">${formatDateTime(punch.punched_at)}</td>
    </tr>`).join("");
  }

  function renderTimeClockPage() {
    if (!state.timeClockDate) state.timeClockDate = localDateInputValue();
    const dayPunches = state.timePunches.filter((punch) => localDateKey(punch.punched_at) === state.timeClockDate);
    const employeeCount = new Set(dayPunches.map((punch) => punch.employee_id)).size;
    const latestPunch = dayPunches[0];
    const rows = filteredTimePunches();
    return `
      <div class="page">
        <div class="page-heading">
          <div><h1>Controle de ponto</h1><p>Consulte as marcações de jornada registradas pela equipe.</p></div>
        </div>
        <div class="stats-grid module-stats">
          <article class="stat-card"><div class="stat-top"><span>Marcações na data</span><span class="stat-icon">${icons.clock}</span></div><strong class="stat-value">${dayPunches.length}</strong><div class="stat-foot">Registros do dia selecionado</div></article>
          <article class="stat-card"><div class="stat-top"><span>Funcionários identificados</span><span class="stat-icon">${icons.people}</span></div><strong class="stat-value">${employeeCount}</strong><div class="stat-foot">Com marcação nessa data</div></article>
          <article class="stat-card"><div class="stat-top"><span>Última marcação</span><span class="stat-icon amber">${icons.clock}</span></div><strong class="stat-value stat-value-small">${latestPunch ? formatDateTime(latestPunch.punched_at) : "—"}</strong><div class="stat-foot">${latestPunch ? escapeHtml(latestPunch.employees?.full_name || "Funcionário") : "Nenhuma marcação na data"}</div></article>
        </div>
        <section class="content-card">
          <div class="card-heading">
            <div><h2>Histórico de marcações</h2><p>O horário é registrado pelo banco de dados.</p></div>
            <div class="filters timeclock-filters">
              <input id="time-punch-date" type="date" value="${escapeHtml(state.timeClockDate)}" aria-label="Filtrar por data">
              <label class="search-box">${icons.search}<input id="time-punch-search" type="search" placeholder="Buscar funcionário..." value="${escapeHtml(state.timePunchSearch)}" aria-label="Buscar funcionário"></label>
            </div>
          </div>
          <div class="table-wrap"><table>
            <thead><tr><th>Funcionário</th><th>Marcação</th><th>Data e hora</th></tr></thead>
            <tbody id="time-punches-body">${renderTimePunchRows()}</tbody>
          </table></div>
          <div class="table-footer">${rows.length} ${rows.length === 1 ? "marcação exibida" : "marcações exibidas"} · Nesta versão não há edição nem cálculo de horas extras.</div>
        </section>
      </div>`;
  }

  function isMobileLayout() {
    return window.matchMedia("(max-width: 760px)").matches;
  }

  function renderModuleLoadingPage() {
    const { title, description } = moduleDetails[state.activeModule];
    return `
      <div class="page">
        <div class="page-heading"><div><h1>${title}</h1><p>${description}</p></div></div>
        <div class="module-loading"><span class="loader"></span><span>Carregando dados...</span></div>
      </div>`;
  }

  function renderQuickWithdrawalItems() {
    const needle = state.quickWithdrawalSearch.toLocaleLowerCase("pt-BR");
    const isSupply = state.quickWithdrawalType === "supplies";
    const sourceItems = isSupply ? state.supplyItems : state.items;
    const availableItems = sourceItems.filter((item) => Number(item.current_stock) > 0 && (
      !needle || [item.name, item.category, item.equipment_type].some((value) =>
        String(value || "").toLocaleLowerCase("pt-BR").includes(needle))
    ));
    if (!availableItems.length) {
      const message = sourceItems.some((item) => Number(item.current_stock) > 0)
        ? `Nenhum ${isSupply ? "material" : "equipamento"} encontrado para essa busca.`
        : `Não há ${isSupply ? "materiais" : "equipamentos"} com saldo disponível.`;
      return `<div class="quick-empty"><strong>${message}</strong><span>Fale com o responsável pelo estoque se precisar de reposição.</span></div>`;
    }
    return availableItems.map((item) => {
      const itemType = isSupply ? item.unit : item.equipment_type === "epc" ? "EPC" : "EPI";
      const defaultQuantity = isSupply ? Math.min(Number(item.current_stock), 1) : 1;
      return `<article class="quick-item-card">
        <div class="quick-item-top">
          <div class="quick-item-name"><strong>${escapeHtml(item.name)}</strong><span>${escapeHtml(item.category || "Equipamento")}</span></div>
          <span class="quick-equipment-type ${itemType === "EPC" ? "epc" : ""}">${escapeHtml(itemType)}</span>
        </div>
        <div class="quick-item-bottom">
          <span class="quick-item-stock">Disponível: <strong>${isSupply ? formatQuantity(item.current_stock) : Number(item.current_stock)} ${escapeHtml(isSupply ? item.unit : "un.")}</strong></span>
          <div class="quick-item-controls">
            <label>Quantidade<input type="number" min="${isSupply ? "0.001" : "1"}" max="${Number(item.current_stock)}" step="${isSupply ? "0.001" : "1"}" value="${defaultQuantity}" required aria-label="Quantidade de ${escapeHtml(item.name)}"></label>
            <button class="button button-primary quick-withdraw-button" type="button" data-id="${item.id}" data-kind="${isSupply ? "supplies" : "ppe"}" aria-label="Retirar ${escapeHtml(item.name)}" ${!isSupply && !state.selectedWithdrawalEmployeeId ? "disabled" : ""}>Retirar</button>
          </div>
        </div>
      </article>`;
    }).join("");
  }

  function renderMobileHeader() {
    return `<header class="quick-mobile-header">
      ${brand()}
      <div class="quick-mobile-header-actions">
        <nav class="quick-mobile-nav" aria-label="Módulo móvel">
          <button class="quick-mobile-nav-button ${state.mobileView === "withdrawal" ? "active" : ""}" type="button" data-mobile-view="withdrawal" aria-current="${state.mobileView === "withdrawal" ? "page" : "false"}">Retirada</button>
          <button class="quick-mobile-nav-button ${state.mobileView === "clock" ? "active" : ""}" type="button" data-mobile-view="clock" aria-current="${state.mobileView === "clock" ? "page" : "false"}">Ponto</button>
        </nav>
        <button id="quick-signout" class="button button-plain" type="button">Sair</button>
      </div>
    </header>`;
  }

  function attachMobileHeaderListeners() {
    app.querySelector("#quick-signout").addEventListener("click", async () => {
      const { error } = await state.client.auth.signOut();
      if (error) {
        showToast("Não foi possível encerrar a sessão. Tente novamente.", true);
        console.error("Falha ao encerrar sessão:", error.message);
      }
    });
    app.querySelectorAll("[data-mobile-view]").forEach((button) => {
      button.addEventListener("click", () => {
        if (state.mobileView === button.dataset.mobileView) return;
        state.mobileView = button.dataset.mobileView;
        renderDashboard();
      });
    });
  }

  function renderMobileWithdrawalPage() {
    const activeEmployees = state.employees.filter((employee) => employee.status === "active");
    if (!activeEmployees.some((employee) => employee.id === state.selectedWithdrawalEmployeeId)) {
      state.selectedWithdrawalEmployeeId = "";
    }
    const employeeOptions = activeEmployees.map((employee) =>
      `<option value="${employee.id}" ${state.selectedWithdrawalEmployeeId === employee.id ? "selected" : ""}>${escapeHtml(employee.full_name)}</option>`
    ).join("");
    const isSupply = state.quickWithdrawalType === "supplies";
    app.innerHTML = `
      <div class="quick-mobile-shell">
        ${renderMobileHeader()}
        <main class="quick-mobile-main">
          <section class="quick-intro">
            <span class="quick-eyebrow">Estoque Emcol</span>
            <h1>Retirada rápida</h1>
            <p>Escolha o que está retirando e confirme a quantidade.</p>
          </section>
          <section class="quick-type-section">
            <label class="quick-section-label">1. Tipo de retirada</label>
            <div class="quick-type-switch" role="group" aria-label="Tipo de retirada">
              <button class="quick-type-button ${!isSupply ? "active" : ""}" type="button" data-quick-type="ppe" aria-pressed="${!isSupply}">EPI / EPC</button>
              <button class="quick-type-button ${isSupply ? "active" : ""}" type="button" data-quick-type="supplies" aria-pressed="${isSupply}">Materiais</button>
            </div>
          </section>
          ${isSupply ? "" : `<section class="quick-employee-card">
            <label for="quick-employee"><strong>2.</strong> Funcionário</label>
            <select id="quick-employee" ${activeEmployees.length ? "" : "disabled"} required>
              <option value="">${activeEmployees.length ? "Selecione seu nome" : "Nenhum funcionário ativo cadastrado"}</option>
              ${employeeOptions}
            </select>
            ${activeEmployees.length ? '<span class="quick-hint">A retirada ficará vinculada ao funcionário selecionado.</span>' : '<span class="quick-hint">Peça ao responsável para cadastrar ou ativar seu funcionário.</span>'}
          </section>`}
          <section class="quick-equipment-section">
            <div class="quick-list-heading"><div><span class="quick-step">${isSupply ? "2." : "3."}</span><h2>Escolha ${isSupply ? "o material" : "o equipamento"}</h2></div><p>Somente itens com saldo disponível.</p></div>
            <label class="quick-search">${icons.search}<input id="quick-item-search" type="search" placeholder="${isSupply ? "Buscar material..." : "Buscar EPI ou EPC..."}" value="${escapeHtml(state.quickWithdrawalSearch)}" aria-label="${isSupply ? "Buscar material" : "Buscar EPI ou EPC"}"></label>
            <div id="quick-items-list" class="quick-items-list">${renderQuickWithdrawalItems()}</div>
          </section>
        </main>
        <footer class="quick-mobile-footer">Emcol · Controle de retirada</footer>
      </div>`;

    attachMobileHeaderListeners();
    app.querySelectorAll("[data-quick-type]").forEach((button) => {
      button.addEventListener("click", () => {
        state.quickWithdrawalType = button.dataset.quickType;
        state.quickWithdrawalSearch = "";
        renderMobileWithdrawalPage();
      });
    });
    const employeeSelect = app.querySelector("#quick-employee");
    employeeSelect?.addEventListener("change", () => {
      state.selectedWithdrawalEmployeeId = employeeSelect.value;
      app.querySelectorAll(".quick-withdraw-button[data-kind='ppe']").forEach((button) => {
        button.disabled = !state.selectedWithdrawalEmployeeId;
      });
    });
    app.querySelector("#quick-item-search").addEventListener("input", (event) => {
      state.quickWithdrawalSearch = event.target.value;
      app.querySelector("#quick-items-list").innerHTML = renderQuickWithdrawalItems();
    });
    app.querySelector("#quick-items-list").addEventListener("click", async (event) => {
      const button = event.target.closest(".quick-withdraw-button");
      if (!button || button.disabled) return;
      const isSupply = button.dataset.kind === "supplies";
      const item = (isSupply ? state.supplyItems : state.items).find((candidate) => candidate.id === button.dataset.id);
      if (!item) return;
      const quantityInput = button.closest(".quick-item-card").querySelector('input[type="number"]');
      quantityInput.setCustomValidity("");
      const quantity = Number(quantityInput.value);
      const quantityInvalid = !quantityInput.reportValidity()
        || quantity <= 0
        || quantity > Number(item.current_stock)
        || (!isSupply && !Number.isInteger(quantity));
      if (quantityInvalid) {
        quantityInput.setCustomValidity(`Informe uma quantidade válida de até ${isSupply ? formatQuantity(item.current_stock) : Number(item.current_stock)} ${isSupply ? item.unit : "un."}.`);
        quantityInput.reportValidity();
        return;
      }
      if (!isSupply && !state.selectedWithdrawalEmployeeId) {
        app.querySelector("#quick-employee")?.reportValidity();
        return;
      }
      button.disabled = true;
      button.textContent = "Registrando...";
      const { error } = isSupply
        ? await state.client.rpc("record_supply_movement", {
          p_item_id: item.id,
          p_movement_type: "exit",
          p_quantity: quantity,
          p_notes: null
        })
        : await state.client.rpc("record_ppe_movement", {
          p_item_id: item.id,
          p_movement_type: "exit",
          p_quantity: quantity,
          p_employee_id: state.selectedWithdrawalEmployeeId,
          p_notes: null
        });
      if (error) {
        button.disabled = false;
        button.textContent = "Retirar";
        showToast(error.message.includes("insufficient_stock")
          ? "Saldo insuficiente para essa retirada."
          : error.message.includes("employee_not_active")
            ? "Funcionário inativo. Selecione um funcionário ativo."
            : "Não foi possível registrar a retirada. Tente novamente.", true);
        console.error("Falha na retirada rápida:", error.message);
        return;
      }
      const employeeName = isSupply ? "" : ` para ${employeeSelect.selectedOptions[0].text}`;
      showToast(`Retirada registrada${employeeName}.`);
      await loadDashboard();
    });
  }

  function getNextTimePunchTypes(lastType) {
    if (!lastType || lastType === "clock_out") return ["clock_in"];
    if (lastType === "clock_in") return ["break_start", "clock_out"];
    if (lastType === "break_start") return ["break_end"];
    if (lastType === "break_end") return ["break_start", "clock_out"];
    return [];
  }

  function renderMobileTimeClockPage() {
    const activeEmployees = state.employees.filter((employee) => employee.status === "active");
    if (!activeEmployees.some((employee) => employee.id === state.selectedClockEmployeeId)) {
      state.selectedClockEmployeeId = "";
    }
    const employeeOptions = activeEmployees.map((employee) =>
      `<option value="${employee.id}" ${state.selectedClockEmployeeId === employee.id ? "selected" : ""}>${escapeHtml(employee.full_name)}</option>`
    ).join("");
    const lastPunch = state.latestTimePunches.find((punch) => punch.employee_id === state.selectedClockEmployeeId);
    const nextPunchTypes = state.timeClockReady ? getNextTimePunchTypes(lastPunch?.punch_type) : [];
    const punchButtons = nextPunchTypes.map((type) =>
      `<button class="button ${type === "clock_out" ? "button-secondary" : "button-primary"} clock-action-button" type="button" data-punch-type="${type}" ${state.clockSaving ? "disabled" : ""}>${escapeHtml(timePunchLabels[type])}</button>`
    ).join("");
    const lastPunchDescription = lastPunch
      ? `${escapeHtml(timePunchLabels[lastPunch.punch_type] || lastPunch.punch_type)} · ${formatDateTime(lastPunch.punched_at)}`
      : "Nenhuma marcação anterior";
    const currentStatus = !lastPunch || lastPunch.punch_type === "clock_out"
      ? "Jornada encerrada"
      : lastPunch.punch_type === "break_start"
        ? "Em intervalo"
        : "Jornada em andamento";
    const clockError = state.timeClockError
      ? `<div class="quick-empty clock-error"><strong>Não foi possível preparar o ponto.</strong><span>Execute a versão atualizada de schema.sql no SQL Editor do Supabase e tente novamente.<br><small>${escapeHtml(state.timeClockError)}</small></span><button id="retry-clock" class="button button-secondary" type="button">Tentar novamente</button></div>`
      : "";
    app.innerHTML = `
      <div class="quick-mobile-shell">
        ${renderMobileHeader()}
        <main class="quick-mobile-main">
          <section class="quick-intro">
            <span class="quick-eyebrow">Equipe Emcol</span>
            <h1>Controle de ponto</h1>
            <p>Registre entrada, intervalos e saída pelo celular.</p>
          </section>
          ${clockError}
          ${state.timeClockReady ? `<section class="quick-employee-card clock-employee-card">
            <label for="clock-employee"><strong>1.</strong> Funcionário</label>
            <select id="clock-employee" ${activeEmployees.length ? "" : "disabled"} required>
              <option value="">${activeEmployees.length ? "Selecione seu nome" : "Nenhum funcionário ativo cadastrado"}</option>
              ${employeeOptions}
            </select>
            ${activeEmployees.length ? '<span class="quick-hint">A identificação é feita pela seleção do funcionário, não por login individual.</span>' : '<span class="quick-hint">Peça ao responsável para cadastrar ou ativar seu funcionário.</span>'}
          </section>
          ${!activeEmployees.length
            ? '<div class="quick-empty"><strong>Nenhum funcionário ativo cadastrado.</strong><span>Peça ao responsável para cadastrar ou ativar o funcionário antes de registrar o ponto.</span></div>'
            : state.selectedClockEmployeeId ? `<section class="clock-status-card">
            <span class="quick-eyebrow">Situação atual</span>
            <strong>${currentStatus}</strong>
            <span>Última marcação: ${lastPunchDescription}</span>
          </section>
          <section class="clock-actions">
            <span class="quick-section-label">2. Registrar marcação</span>
            <div class="clock-action-list">${punchButtons}</div>
          </section>` : '<div class="quick-empty"><strong>Selecione seu nome para continuar.</strong><span>O horário será registrado pelo servidor após confirmar a marcação.</span></div>'}` : ""}
        </main>
        <footer class="quick-mobile-footer">Emcol · O horário é registrado pelo banco de dados.</footer>
      </div>`;

    attachMobileHeaderListeners();
    app.querySelector("#retry-clock")?.addEventListener("click", () => void loadDashboard());
    app.querySelector("#clock-employee")?.addEventListener("change", (event) => {
      state.selectedClockEmployeeId = event.target.value;
      renderMobileTimeClockPage();
    });
    app.querySelectorAll("[data-punch-type]").forEach((button) => {
      button.addEventListener("click", async () => {
        if (state.clockSaving || !state.selectedClockEmployeeId) return;
        state.clockSaving = true;
        button.disabled = true;
        button.textContent = "Registrando...";
        const { error } = await state.client.rpc("record_time_punch", {
          p_employee_id: state.selectedClockEmployeeId,
          p_punch_type: button.dataset.punchType
        });
        if (error) {
          state.clockSaving = false;
          showToast(error.message.includes("invalid_time_punch")
            ? "Essa marcação não corresponde à próxima etapa da jornada."
            : error.message.includes("employee_not_active")
              ? "Funcionário inativo. Selecione um funcionário ativo."
              : "Não foi possível registrar o ponto. Tente novamente.", true);
          console.error("Falha ao registrar ponto:", error.message);
          renderMobileTimeClockPage();
          return;
        }
        const { data: latestPunches, error: refreshError } = await state.client.rpc("get_latest_time_punches");
        state.clockSaving = false;
        if (refreshError) {
          state.timeClockReady = false;
          state.timeClockError = refreshError.message;
          showToast("Ponto registrado, mas não foi possível atualizar a situação.", true);
          console.error("Falha ao atualizar o estado do ponto:", refreshError.message);
        } else {
          state.latestTimePunches = latestPunches || [];
          showToast(`${timePunchLabels[button.dataset.punchType]} registrada.`);
        }
        renderMobileTimeClockPage();
      });
    });
  }

  function renderDashboard() {
    if (isMobileLayout()) {
      if (state.mobileView === "clock") renderMobileTimeClockPage();
      else renderMobileWithdrawalPage();
      return;
    }
    const user = state.session.user;
    const modules = [
      ["ppe", icons.box, "EPIs e EPCs"],
      ["supplies", icons.box, "Materiais"],
      ["employees", icons.people, "Funcionários"],
      ["vacations", icons.calendar, "Férias"],
      ["vehicles", icons.car, "Veículos"],
      ["fuelings", icons.fuel, "Abastecimentos"],
      ["withdrawals", icons.swap, "Retiradas por funcionário"],
      ["timeclock", icons.clock, "Controle de ponto"]
    ];
    const content = !state.loadedModules.has(state.activeModule)
      ? renderModuleLoadingPage()
      : state.activeModule === "ppe"
        ? renderPpePage()
        : state.activeModule === "supplies"
          ? renderSuppliesPage()
          : state.activeModule === "withdrawals"
            ? renderWithdrawalsPage()
            : state.activeModule === "timeclock"
              ? renderTimeClockPage()
            : renderRecordsPage();
    app.innerHTML = `
      <div class="app-shell">
        <aside id="sidebar" class="sidebar">
          ${brand()}
          <div class="nav-label">Gestão</div>
          ${modules.map(([id, icon, label]) => `<button class="nav-link ${state.activeModule === id ? "active" : ""}" type="button" data-module="${id}" ${state.activeModule === id ? 'aria-current="page"' : ""}>${icon}<span>${label}</span></button>`).join("")}
          <div class="sidebar-bottom">
            <div class="user-chip"><span class="avatar">${escapeHtml(initials(user.email))}</span><div class="user-copy"><strong>${escapeHtml(user.email)}</strong><span>Usuário autenticado</span></div></div>
            <button id="signout" class="nav-link" type="button" style="margin-top:8px">Sair da conta</button>
          </div>
        </aside>
        <button id="mobile-nav-backdrop" class="mobile-nav-backdrop" type="button" aria-label="Fechar navegação"></button>
        <section class="main-area">
          <header class="topbar">
            <div class="crumb"><button id="mobile-nav-toggle" class="mobile-menu" type="button" aria-label="Abrir navegação" aria-controls="sidebar" aria-expanded="false">☰</button><span class="online-dot"></span><strong>Emcol</strong><span> / </span><span class="crumb-current">${moduleDetails[state.activeModule].title}</span></div>
            <div class="topbar-right"><span>Dados compartilhados com a equipe</span><span>·</span><span>${new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(new Date())}</span></div>
          </header>
          ${content}
        </section>
      </div>`;

    app.querySelector("#signout").addEventListener("click", async () => {
      const { error } = await state.client.auth.signOut();
      if (error) showToast("Não foi possível encerrar a sessão. Tente novamente.", true);
    });
    const sidebar = app.querySelector("#sidebar");
    const mobileNavButton = app.querySelector("#mobile-nav-toggle");
    const mobileNavBackdrop = app.querySelector("#mobile-nav-backdrop");
    const setMobileNavOpen = (isOpen) => {
      sidebar.classList.toggle("mobile-open", isOpen);
      mobileNavBackdrop.classList.toggle("visible", isOpen);
      mobileNavButton.setAttribute("aria-expanded", String(isOpen));
      mobileNavButton.setAttribute("aria-label", isOpen ? "Fechar navegação" : "Abrir navegação");
    };
    app.querySelectorAll("button[data-module]").forEach((button) => {
      button.addEventListener("click", () => {
        setMobileNavOpen(false);
        const nextModule = button.dataset.module;
        if (state.activeModule === nextModule) return;
        state.activeModule = nextModule;
        state.search = "";
        state.filter = "all";
        state.equipmentTypeFilter = "all";
        renderDashboard();
        void loadDashboard();
      });
    });
    mobileNavButton.addEventListener("click", () => setMobileNavOpen(!sidebar.classList.contains("mobile-open")));
    mobileNavBackdrop.addEventListener("click", () => setMobileNavOpen(false));

    if (!state.loadedModules.has(state.activeModule)) return;

    if (state.activeModule === "ppe") {
      app.querySelector("#new-item").addEventListener("click", () => openItemModal());
      app.querySelector("#search").addEventListener("input", (event) => {
        state.search = event.target.value;
        app.querySelector("#items-body").innerHTML = renderItemRows();
        app.querySelector(".table-footer").textContent = `${filteredItems().length} ${filteredItems().length === 1 ? "item exibido" : "itens exibidos"}`;
      });
      app.querySelector("#filter").addEventListener("change", (event) => {
        state.filter = event.target.value;
        app.querySelector("#items-body").innerHTML = renderItemRows();
        app.querySelector(".table-footer").textContent = `${filteredItems().length} ${filteredItems().length === 1 ? "item exibido" : "itens exibidos"}`;
      });
      app.querySelector("#equipment-type-filter").addEventListener("change", (event) => {
        state.equipmentTypeFilter = event.target.value;
        app.querySelector("#items-body").innerHTML = renderItemRows();
        app.querySelector(".table-footer").textContent = `${filteredItems().length} ${filteredItems().length === 1 ? "item exibido" : "itens exibidos"}`;
      });
      app.querySelector("#items-body").addEventListener("click", (event) => {
        const button = event.target.closest("button[data-action]");
        if (!button) return;
        const item = state.items.find((candidate) => candidate.id === button.dataset.id);
        if (!item) return;
        if (button.dataset.action === "edit") openItemModal(item);
        if (button.dataset.action === "movement") openMovementModal(item);
        if (button.dataset.action === "withdraw") openMovementModal(item, "exit");
      });
    } else if (state.activeModule === "supplies") {
      app.querySelector("#new-supply-item").addEventListener("click", () => openSupplyItemModal());
      app.querySelector("#supply-search").addEventListener("input", (event) => {
        state.search = event.target.value;
        app.querySelector("#supply-items-body").innerHTML = renderSupplyRows();
        updateSupplyTableFooter();
      });
      app.querySelector("#supply-filter").addEventListener("change", (event) => {
        state.filter = event.target.value;
        app.querySelector("#supply-items-body").innerHTML = renderSupplyRows();
        updateSupplyTableFooter();
      });
      app.querySelector("#supply-items-body").addEventListener("click", (event) => {
        const button = event.target.closest("button[data-action]");
        if (!button) return;
        const item = state.supplyItems.find((candidate) => candidate.id === button.dataset.id);
        if (!item) return;
        if (button.dataset.action === "supply-edit") openSupplyItemModal(item);
        if (button.dataset.action === "supply-entry") openSupplyMovementModal(item, "entry");
        if (button.dataset.action === "supply-exit") openSupplyMovementModal(item, "exit");
      });
    } else if (state.activeModule === "withdrawals") {
      app.querySelector("#withdrawal-search").addEventListener("input", (event) => {
        state.search = event.target.value;
        app.querySelector("#withdrawals-body").innerHTML = renderWithdrawalRows();
      });
    } else if (state.activeModule === "timeclock") {
      app.querySelector("#time-punch-date").addEventListener("change", (event) => {
        state.timeClockDate = event.target.value;
        renderDashboard();
      });
      app.querySelector("#time-punch-search").addEventListener("input", (event) => {
        state.timePunchSearch = event.target.value;
        app.querySelector("#time-punches-body").innerHTML = renderTimePunchRows();
        const rows = filteredTimePunches();
        app.querySelector(".table-footer").textContent = `${rows.length} ${rows.length === 1 ? "marcação exibida" : "marcações exibidas"} · Nesta versão não há edição nem cálculo de horas extras.`;
      });
    } else {
      if (state.activeModule === "employees") {
        app.querySelector("#import-employees").addEventListener("click", openEmployeeImportModal);
      }
      app.querySelector("#new-record").addEventListener("click", openNewRecordModal);
      app.querySelector("#record-search").addEventListener("input", (event) => {
        state.search = event.target.value;
        app.querySelector("#records-body").innerHTML = renderModuleRows();
      });
      app.querySelector("#records-body").addEventListener("click", (event) => {
        const button = event.target.closest("button[data-action]");
        if (!button) return;
        const records = {
          employees: state.employees,
          vacations: state.vacations,
          vehicles: state.vehicles
        }[state.activeModule] || [];
        const record = records.find((candidate) => candidate.id === button.dataset.id);
        if (!record) return;
        if (button.dataset.action === "edit-employee") openEmployeeModal(record);
        if (button.dataset.action === "edit-vacation") openVacationModal(record);
        if (button.dataset.action === "edit-vehicle") openVehicleModal(record);
      });
    }
  }

  function closeModal() {
    app.querySelector(".modal-backdrop")?.remove();
  }

  function showModal(title, subtitle, body) {
    app.insertAdjacentHTML("beforeend", `
      <div class="modal-backdrop" role="presentation">
        <section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <header class="modal-head"><div><h2 id="modal-title">${title}</h2><p>${subtitle}</p></div><button class="close-button" type="button" aria-label="Fechar">&times;</button></header>
          <div class="modal-body">${body}</div>
        </section>
      </div>`);
    const backdrop = app.querySelector(".modal-backdrop");
    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop || event.target.closest(".close-button")) closeModal();
    });
    backdrop.querySelector("input, select, textarea")?.focus();
    document.addEventListener("keydown", handleEscape, { once: true });
  }

  function handleEscape(event) {
    if (event.key === "Escape") closeModal();
    else document.addEventListener("keydown", handleEscape, { once: true });
  }

  function openItemModal(item = null) {
    const editing = Boolean(item);
    showModal(editing ? "Editar equipamento" : "Cadastrar novo equipamento", editing ? "Atualize as informações do EPI ou EPC." : "Escolha o tipo e adicione o equipamento ao estoque.", `
      <form id="item-form">
        <div class="form-grid">
          <div class="form-field full"><label for="item-name">Nome do equipamento</label><input id="item-name" name="name" maxlength="120" required value="${escapeHtml(item?.name || "")}" placeholder="Ex.: Luva de proteção ou cone de sinalização"></div>
          <div class="form-field full"><label for="equipment-type">Tipo</label><select id="equipment-type" name="equipment_type"><option value="epi" ${!item || item.equipment_type !== "epc" ? "selected" : ""}>EPI — Equipamento de Proteção Individual</option><option value="epc" ${item?.equipment_type === "epc" ? "selected" : ""}>EPC — Equipamento de Proteção Coletiva</option></select></div>
          <div class="form-field"><label for="category">Categoria <span>opcional</span></label><input id="category" name="category" maxlength="60" value="${escapeHtml(item?.category || "")}" placeholder="Ex.: Proteção das mãos"></div>
          <div class="form-field"><label for="size">Tamanho <span>opcional</span></label><input id="size" name="size" maxlength="40" value="${escapeHtml(item?.size || "")}" placeholder="Ex.: M, G ou único"></div>
          <div class="form-field"><label for="ca-number">Certificado de Aprovação (CA) <span>opcional</span></label><input id="ca-number" name="ca_number" maxlength="40" value="${escapeHtml(item?.ca_number || "")}" placeholder="Ex.: 12345"></div>
          <div class="form-field"><label for="minimum-stock">Estoque mínimo</label><input id="minimum-stock" name="minimum_stock" type="number" min="0" step="1" required value="${Number(item?.minimum_stock || 0)}"></div>
          ${editing ? "" : '<div class="form-field"><label for="current-stock">Estoque inicial</label><input id="current-stock" name="current_stock" type="number" min="0" step="1" required value="0"></div>'}
        </div>
        <div class="form-actions"><button class="button button-secondary" type="button" data-dismiss>Cancelar</button><button class="button button-primary" type="submit">${editing ? "Salvar alterações" : "Cadastrar equipamento"}</button></div>
      </form>`);

    app.querySelector("[data-dismiss]").addEventListener("click", closeModal);
    app.querySelector("#item-form").addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      const data = new FormData(form);
      const payload = {
        name: String(data.get("name")).trim(),
        equipment_type: data.get("equipment_type"),
        category: String(data.get("category") || "").trim() || null,
        size: String(data.get("size") || "").trim() || null,
        ca_number: String(data.get("ca_number") || "").trim() || null,
        minimum_stock: Number(data.get("minimum_stock"))
      };
      if (editing) {
        const { error } = await state.client.from("ppe_items").update(payload).eq("id", item.id);
        if (error) {
          submit.disabled = false;
          showToast("Não foi possível atualizar o equipamento. Tente novamente.", true);
          console.error("Falha ao atualizar equipamento:", error.message);
          return;
        }
      } else {
        const { error } = await state.client.rpc("create_ppe_item", {
          p_name: payload.name,
          p_equipment_type: payload.equipment_type,
          p_category: payload.category,
          p_size: payload.size,
          p_ca_number: payload.ca_number,
          p_minimum_stock: payload.minimum_stock,
          p_initial_stock: Number(data.get("current_stock"))
        });
        if (error) {
          submit.disabled = false;
          showToast("Não foi possível cadastrar o equipamento. Confira os dados e tente novamente.", true);
          console.error("Falha ao cadastrar equipamento:", error.message);
          return;
        }
      }
      closeModal();
      showToast(editing ? "Equipamento atualizado." : "Equipamento cadastrado.");
      await loadDashboard();
    });
  }

  function openMovementModal(item, initialType = "entry") {
    const employeeOptions = state.employees
      .filter((employee) => employee.status === "active")
      .map((employee) => `<option value="${employee.id}">${escapeHtml(employee.full_name)}</option>`)
      .join("");
    showModal(initialType === "exit" ? "Registrar retirada" : "Registrar movimentação", escapeHtml(item.name), `
      <form id="movement-form">
        <div class="form-grid">
          <div class="form-field"><label for="movement-type">Tipo</label><select id="movement-type" name="movement_type"><option value="entry" ${initialType === "entry" ? "selected" : ""}>Entrada de estoque</option><option value="exit" ${initialType === "exit" ? "selected" : ""}>Saída / entrega</option></select></div>
          <div class="form-field"><label for="quantity">Quantidade</label><input id="quantity" name="quantity" type="number" min="1" step="1" required value="1"></div>
          <div class="form-field full"><label id="employee-label" for="employee">Funcionário <span>obrigatório na retirada</span></label><select id="employee" name="employee_id"><option value="">Selecione o funcionário</option>${employeeOptions}</select></div>
          <div class="form-field full"><label for="notes">Observação <span>opcional</span></label><textarea id="notes" name="notes" maxlength="500" placeholder="Ex.: entrega para nova admissão"></textarea></div>
        </div>
        <p class="helper-text">Saldo atual: <strong>${Number(item.current_stock)} un.</strong>. A saída não pode ser maior que o saldo disponível.</p>
        <div class="form-actions"><button class="button button-secondary" type="button" data-dismiss>Cancelar</button><button id="movement-submit" class="button button-primary" type="submit">${initialType === "exit" ? "Registrar retirada" : "Registrar movimentação"}</button></div>
      </form>`);
    app.querySelector("[data-dismiss]").addEventListener("click", closeModal);
    const movementType = app.querySelector("#movement-type");
    const employeeSelect = app.querySelector("#employee");
    const updateMovementForm = () => {
      const isExit = movementType.value === "exit";
      employeeSelect.required = isExit;
      app.querySelector("#employee-label").innerHTML = `Funcionário <span>${isExit ? "obrigatório na retirada" : "opcional na entrada"}</span>`;
      app.querySelector("#movement-submit").textContent = isExit ? "Registrar retirada" : "Registrar entrada";
    };
    movementType.addEventListener("change", updateMovementForm);
    updateMovementForm();
    app.querySelector("#movement-form").addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      const data = new FormData(form);
      const { error } = await state.client.rpc("record_ppe_movement", {
        p_item_id: item.id,
        p_movement_type: data.get("movement_type"),
        p_quantity: Number(data.get("quantity")),
        p_employee_id: String(data.get("employee_id") || "") || null,
        p_notes: String(data.get("notes") || "").trim() || null
      });
      if (error) {
        submit.disabled = false;
        const message = error.message.includes("insufficient_stock")
          ? "Saldo insuficiente para registrar essa saída."
          : error.message.includes("employee_required")
            ? "Selecione o funcionário que está retirando o equipamento."
            : error.message.includes("employee_not_active")
              ? "O funcionário selecionado não está ativo."
              : "Não foi possível registrar a movimentação. Tente novamente.";
        showToast(message, true);
        console.error("Falha ao registrar movimentação:", error.message);
        return;
      }
      closeModal();
      showToast("Movimentação registrada com sucesso.");
      await loadDashboard();
    });
  }

  function openSupplyItemModal(item = null) {
    const editing = Boolean(item);
    const units = ["un", "kg", "g", "L", "mL", "pacote", "caixa", "saco", "fardo"];
    const selectedUnit = item?.unit || "un";
    if (!units.includes(selectedUnit)) units.push(selectedUnit);
    const unitOptions = units.map((unit) =>
      `<option value="${escapeHtml(unit)}" ${unit === selectedUnit ? "selected" : ""}>${escapeHtml(unit)}</option>`
    ).join("");
    showModal(
      editing ? "Editar material" : "Cadastrar material",
      editing ? "Atualize os dados e o estoque mínimo. O saldo muda pelas movimentações." : "Cadastre produtos de consumo, limpeza e escritório.",
      `
      <form id="supply-item-form">
        <div class="form-grid">
          <div class="form-field full"><label for="supply-name">Nome do material</label><input id="supply-name" name="name" maxlength="120" required value="${escapeHtml(item?.name || "")}" placeholder="Ex.: Sabão em pó ou açúcar"></div>
          <div class="form-field"><label for="supply-category">Categoria <span>opcional</span></label><input id="supply-category" name="category" maxlength="60" value="${escapeHtml(item?.category || "")}" placeholder="Ex.: Limpeza ou copa"></div>
          <div class="form-field"><label for="supply-unit">Unidade de controle</label><select id="supply-unit" name="unit" required>${unitOptions}</select></div>
          <div class="form-field"><label for="supply-minimum">Estoque mínimo</label><input id="supply-minimum" name="minimum_stock" type="number" min="0" step="0.001" required value="${Number(item?.minimum_stock || 0)}"></div>
          ${editing ? "" : '<div class="form-field"><label for="supply-initial">Estoque inicial</label><input id="supply-initial" name="initial_stock" type="number" min="0" step="0.001" required value="0"></div>'}
        </div>
        <div class="form-actions"><button class="button button-secondary" type="button" data-dismiss>Cancelar</button><button class="button button-primary" type="submit">${editing ? "Salvar alterações" : "Cadastrar material"}</button></div>
      </form>`
    );
    app.querySelector("[data-dismiss]").addEventListener("click", closeModal);
    app.querySelector("#supply-item-form").addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      const data = new FormData(form);
      const payload = {
        name: String(data.get("name")).trim(),
        category: String(data.get("category") || "").trim() || null,
        unit: data.get("unit"),
        minimum_stock: Number(data.get("minimum_stock"))
      };
      const result = editing
        ? await state.client.from("supply_items").update(payload).eq("id", item.id)
        : await state.client.rpc("create_supply_item", {
          p_name: payload.name,
          p_category: payload.category,
          p_unit: payload.unit,
          p_minimum_stock: payload.minimum_stock,
          p_initial_stock: Number(data.get("initial_stock"))
        });
      if (result.error) {
        submit.disabled = false;
        showToast("Não foi possível salvar o material. Confira os dados e tente novamente.", true);
        console.error("Falha ao salvar material:", result.error.message);
        return;
      }
      closeModal();
      showToast(editing ? "Material atualizado." : "Material cadastrado.");
      await loadDashboard();
    });
  }

  function openSupplyMovementModal(item, movementType) {
    const isEntry = movementType === "entry";
    const defaultQuantity = isEntry ? 1 : Math.min(Number(item.current_stock), 1);
    showModal(
      isEntry ? "Adicionar ao estoque" : "Retirar material",
      `${escapeHtml(item.name)} · Saldo: ${formatQuantity(item.current_stock)} ${escapeHtml(item.unit)}`,
      `
      <form id="supply-movement-form">
        <div class="form-grid">
          <div class="form-field full"><label for="supply-quantity">Quantidade (${escapeHtml(item.unit)})</label><input id="supply-quantity" name="quantity" type="number" min="0.001" step="0.001" ${isEntry ? "" : `max="${Number(item.current_stock)}"`} required value="${defaultQuantity}"></div>
          <div class="form-field full"><label for="supply-notes">Observação <span>opcional</span></label><textarea id="supply-notes" name="notes" maxlength="500" placeholder="${isEntry ? "Ex.: compra de material" : "Ex.: consumo do setor"}"></textarea></div>
        </div>
        <p class="helper-text">${isEntry ? "A quantidade será somada ao saldo atual." : `O saldo após a retirada não pode ficar negativo. Disponível: ${formatQuantity(item.current_stock)} ${escapeHtml(item.unit)}.`}</p>
        <div class="form-actions"><button class="button button-secondary" type="button" data-dismiss>Cancelar</button><button class="button button-primary" type="submit">${isEntry ? "Registrar entrada" : "Registrar retirada"}</button></div>
      </form>`
    );
    app.querySelector("[data-dismiss]").addEventListener("click", closeModal);
    app.querySelector("#supply-movement-form").addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      const data = new FormData(form);
      const { error } = await state.client.rpc("record_supply_movement", {
        p_item_id: item.id,
        p_movement_type: movementType,
        p_quantity: Number(data.get("quantity")),
        p_notes: String(data.get("notes") || "").trim() || null
      });
      if (error) {
        submit.disabled = false;
        showToast(error.message.includes("insufficient_stock")
          ? "Estoque insuficiente para essa retirada."
          : "Não foi possível registrar a movimentação. Confira os dados.", true);
        console.error("Falha ao registrar movimentação de material:", error.message);
        return;
      }
      closeModal();
      showToast(isEntry ? "Entrada registrada." : "Retirada registrada.");
      await loadDashboard();
    });
  }

  function openNewRecordModal() {
    if (state.activeModule === "employees") openEmployeeModal();
    if (state.activeModule === "vacations") openVacationModal();
    if (state.activeModule === "vehicles") openVehicleModal();
    if (state.activeModule === "fuelings") openFuelingModal();
  }

  function detectCsvDelimiter(text) {
    const header = String(text).replace(/^\uFEFF/, "").split(/\r?\n/).find((line) => line.trim()) || "";
    const counts = { ";": 0, ",": 0, "\t": 0 };
    let quoted = false;
    for (let index = 0; index < header.length; index += 1) {
      const character = header[index];
      if (character === '"' && header[index + 1] === '"' && quoted) {
        index += 1;
      } else if (character === '"') {
        quoted = !quoted;
      } else if (!quoted && Object.prototype.hasOwnProperty.call(counts, character)) {
        counts[character] += 1;
      }
    }
    return Object.entries(counts).sort((first, second) => second[1] - first[1])[0][0];
  }

  function parseCsvRows(text, delimiter) {
    const source = String(text).replace(/^\uFEFF/, "");
    const rows = [];
    let row = [];
    let cell = "";
    let quoted = false;
    for (let index = 0; index < source.length; index += 1) {
      const character = source[index];
      if (quoted) {
        if (character === '"' && source[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else if (character === '"') {
          quoted = false;
        } else {
          cell += character;
        }
      } else if (character === '"' && cell.length === 0) {
        quoted = true;
      } else if (character === delimiter) {
        row.push(cell);
        cell = "";
      } else if (character === "\n" || character === "\r") {
        if (character === "\r" && source[index + 1] === "\n") index += 1;
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
      } else {
        cell += character;
      }
    }
    if (quoted) throw new Error("O arquivo contém aspas sem fechamento.");
    if (cell.length || row.length) {
      row.push(cell);
      rows.push(row);
    }
    return rows;
  }

  function normalizeCsvHeader(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("pt-BR")
      .replace(/[^a-z0-9]/g, "");
  }

  function parseCsvAdmissionDate(value) {
    const text = String(value || "").trim();
    if (!text) return null;
    let parts;
    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
      parts = text.split("-").map(Number);
    } else if (/^\d{2}\/\d{2}\/\d{4}$/.test(text)) {
      const [day, month, year] = text.split("/").map(Number);
      parts = [year, month, day];
    } else {
      return false;
    }
    const [year, month, day] = parts;
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return false;
    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  function parseEmployeeCsv(text) {
    const rows = parseCsvRows(text, detectCsvDelimiter(text)).filter((row) => row.some((value) => String(value).trim()));
    if (rows.length < 2) throw new Error("O CSV deve conter um cabeçalho e pelo menos uma linha de funcionário.");
    if (rows.length > 1001) throw new Error("O arquivo pode conter no máximo 1.000 funcionários por importação.");
    const fields = {
      nome: "full_name",
      nomecompleto: "full_name",
      name: "full_name",
      fullname: "full_name",
      matricula: "employee_number",
      registro: "employee_number",
      employeenumber: "employee_number",
      cargo: "position",
      funcao: "position",
      position: "position",
      setor: "department",
      departamento: "department",
      department: "department",
      admissao: "admission_date",
      dataadmissao: "admission_date",
      admissiondate: "admission_date",
      status: "status",
      situacao: "status"
    };
    const columns = rows[0].map((header) => fields[normalizeCsvHeader(header)] || null);
    if (!columns.includes("full_name")) {
      throw new Error("Não encontrei a coluna obrigatória Nome. Use o modelo CSV para conferir os cabeçalhos.");
    }

    const existingNumbers = new Set(state.employees
      .map((employee) => String(employee.employee_number || "").trim().toLocaleLowerCase("pt-BR"))
      .filter(Boolean));
    const seenNumbers = new Set();
    const employees = [];
    const errors = [];
    rows.slice(1).forEach((row, index) => {
      const raw = {};
      columns.forEach((field, columnIndex) => {
        if (field && raw[field] === undefined) raw[field] = String(row[columnIndex] || "").trim();
      });
      const rowNumber = index + 2;
      const name = raw.full_name || "";
      const number = raw.employee_number || "";
      const rowErrors = [];
      if (!name) rowErrors.push("nome obrigatório");
      if (name.length > 160) rowErrors.push("nome excede 160 caracteres");
      if (number.length > 40) rowErrors.push("matrícula excede 40 caracteres");
      if (number) {
        const key = number.toLocaleLowerCase("pt-BR");
        if (existingNumbers.has(key)) rowErrors.push("matrícula já cadastrada");
        else if (seenNumbers.has(key)) rowErrors.push("matrícula duplicada no arquivo");
        seenNumbers.add(key);
      }
      for (const [field, label, maxLength] of [
        ["position", "cargo", 100],
        ["department", "setor", 100]
      ]) {
        if ((raw[field] || "").length > maxLength) rowErrors.push(`${label} excede ${maxLength} caracteres`);
      }
      const admissionDate = parseCsvAdmissionDate(raw.admission_date);
      if (admissionDate === false) rowErrors.push("data de admissão inválida (use DD/MM/AAAA ou AAAA-MM-DD)");
      const rawStatus = (raw.status || "ativo")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase("pt-BR");
      const status = ["ativo", "ativa", "active"].includes(rawStatus)
        ? "active"
        : ["inativo", "inativa", "inactive"].includes(rawStatus)
          ? "inactive"
          : null;
      if (!status) rowErrors.push("situação inválida (use ativo ou inativo)");
      if (rowErrors.length) {
        errors.push(`Linha ${rowNumber}: ${rowErrors.join(", ")}.`);
        return;
      }
      employees.push({
        full_name: name,
        employee_number: number || null,
        position: raw.position || null,
        department: raw.department || null,
        admission_date: admissionDate,
        status
      });
    });
    return { employees, errors };
  }

  function renderEmployeeImportPreview(result) {
    const errorList = result.errors.length
      ? `<ul class="import-errors">${result.errors.slice(0, 12).map((error) => `<li>${escapeHtml(error)}</li>`).join("")}</ul>${result.errors.length > 12 ? `<p class="helper-text">E mais ${result.errors.length - 12} linha(s) com erro.</p>` : ""}`
      : "";
    const employeeList = result.employees.length
      ? `<ul class="import-sample">${result.employees.slice(0, 5).map((employee) => `<li><strong>${escapeHtml(employee.full_name)}</strong><span>${escapeHtml(employee.employee_number || "Sem matrícula")}</span></li>`).join("")}</ul>`
      : '<p class="helper-text">Nenhum funcionário válido para importar.</p>';
    return `<p><strong>${result.employees.length}</strong> válido(s) para importar · <strong>${result.errors.length}</strong> com erro (serão ignorados).</p><div class="import-preview-heading">Prévia dos válidos</div>${employeeList}${errorList}`;
  }

  function downloadEmployeeCsvTemplate() {
    const content = "\uFEFFnome;matricula;cargo;setor;data_admissao;status\r\nExemplo Funcionário;001;Auxiliar;Operação;15/01/2024;ativo\r\n";
    const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "modelo-funcionarios.csv";
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function openEmployeeImportModal() {
    let pendingEmployees = [];
    let fileReadToken = 0;
    showModal("Importar funcionários", "Envie um CSV com prévia e validação por linha.", `
      <form id="employee-import-form">
        <div class="form-grid">
          <div class="form-field full"><label for="employee-csv-file">Arquivo CSV</label><input id="employee-csv-file" type="file" accept=".csv,text/csv" required><span class="helper-text">Até 2 MB e 1.000 funcionários. Aceita vírgula ou ponto e vírgula como separador.</span></div>
          <div class="form-field full"><button id="download-employee-template" class="button button-secondary" type="button">Baixar modelo CSV</button></div>
          <div id="employee-import-preview" class="employee-import-preview full" aria-live="polite">Selecione um arquivo para conferir a prévia.</div>
        </div>
        <div class="form-actions"><button class="button button-secondary" type="button" data-dismiss>Cancelar</button><button id="employee-import-submit" class="button button-primary" type="submit" disabled>Importar válidos</button></div>
      </form>`);
    app.querySelector("[data-dismiss]").addEventListener("click", closeModal);
    app.querySelector("#download-employee-template").addEventListener("click", downloadEmployeeCsvTemplate);
    const fileInput = app.querySelector("#employee-csv-file");
    const preview = app.querySelector("#employee-import-preview");
    const submit = app.querySelector("#employee-import-submit");
    fileInput.addEventListener("change", async () => {
      const readToken = ++fileReadToken;
      const file = fileInput.files?.[0];
      pendingEmployees = [];
      submit.disabled = true;
      if (!file) {
        preview.textContent = "Selecione um arquivo para conferir a prévia.";
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        preview.textContent = "O arquivo excede o limite de 2 MB.";
        return;
      }
      try {
        const result = parseEmployeeCsv(await file.text());
        if (readToken !== fileReadToken) return;
        pendingEmployees = result.employees;
        preview.innerHTML = renderEmployeeImportPreview(result);
        submit.disabled = pendingEmployees.length === 0;
        submit.textContent = `Importar ${pendingEmployees.length} válido(s)`;
      } catch (error) {
        if (readToken !== fileReadToken) return;
        preview.textContent = error.message || "Não foi possível ler esse arquivo CSV.";
        console.error("Falha ao validar CSV de funcionários:", error);
      }
    });
    app.querySelector("#employee-import-form").addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!pendingEmployees.length) return;
      submit.disabled = true;
      submit.textContent = "Importando...";
      const { error } = await state.client.from("employees").insert(pendingEmployees);
      if (error) {
        submit.disabled = false;
        submit.textContent = `Importar ${pendingEmployees.length} válido(s)`;
        showToast(error.code === "23505"
          ? "Uma matrícula do arquivo já foi cadastrada. Atualize a lista e tente novamente."
          : "Não foi possível importar os funcionários. Confira os dados e tente novamente.", true);
        console.error("Falha ao importar funcionários:", error.message);
        return;
      }
      const importedCount = pendingEmployees.length;
      closeModal();
      showToast(`${importedCount} funcionário(s) importado(s).`);
      await loadDashboard();
    });
  }

  function openEmployeeModal(employee = null) {
    const editing = Boolean(employee);
    showModal(editing ? "Editar funcionário" : "Cadastrar funcionário",
      "Dados básicos da equipe. Registros inativos permanecem no histórico.", `
      <form id="employee-form">
        <div class="form-grid">
          <div class="form-field full"><label for="employee-name">Nome completo</label><input id="employee-name" name="full_name" maxlength="160" required value="${escapeHtml(employee?.full_name || "")}" placeholder="Nome do funcionário"></div>
          <div class="form-field"><label for="employee-number">Matrícula <span>opcional</span></label><input id="employee-number" name="employee_number" maxlength="40" value="${escapeHtml(employee?.employee_number || "")}"></div>
          <div class="form-field"><label for="employee-position">Cargo <span>opcional</span></label><input id="employee-position" name="position" maxlength="100" value="${escapeHtml(employee?.position || "")}"></div>
          <div class="form-field"><label for="employee-department">Setor <span>opcional</span></label><input id="employee-department" name="department" maxlength="100" value="${escapeHtml(employee?.department || "")}"></div>
          <div class="form-field"><label for="admission-date">Data de admissão <span>opcional</span></label><input id="admission-date" name="admission_date" type="date" value="${employee?.admission_date || ""}"></div>
          ${editing ? `<div class="form-field full"><label for="employee-status">Situação</label><select id="employee-status" name="status"><option value="active" ${employee.status === "active" ? "selected" : ""}>Ativo</option><option value="inactive" ${employee.status === "inactive" ? "selected" : ""}>Inativo</option></select></div>` : ""}
        </div>
        <div class="form-actions"><button class="button button-secondary" type="button" data-dismiss>Cancelar</button><button class="button button-primary" type="submit">${editing ? "Salvar alterações" : "Cadastrar funcionário"}</button></div>
      </form>`);
    app.querySelector("[data-dismiss]").addEventListener("click", closeModal);
    app.querySelector("#employee-form").addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      const data = new FormData(form);
      const payload = {
        full_name: String(data.get("full_name")).trim(),
        employee_number: String(data.get("employee_number") || "").trim() || null,
        position: String(data.get("position") || "").trim() || null,
        department: String(data.get("department") || "").trim() || null,
        admission_date: String(data.get("admission_date") || "") || null
      };
      const result = editing
        ? await state.client.from("employees").update({ ...payload, status: data.get("status") }).eq("id", employee.id)
        : await state.client.from("employees").insert(payload);
      if (result.error) {
        submit.disabled = false;
        showToast("Não foi possível salvar o funcionário. Verifique se a matrícula já está em uso.", true);
        console.error("Falha ao salvar funcionário:", result.error.message);
        return;
      }
      closeModal();
      showToast(editing ? "Funcionário atualizado." : "Funcionário cadastrado.");
      await loadDashboard();
    });
  }

  function openVacationModal(vacation = null) {
    const editing = Boolean(vacation);
    const selectableEmployees = state.employees
      .filter((employee) => employee.status === "active" || employee.id === vacation?.employee_id)
      .map((employee) =>
        `<option value="${employee.id}" ${employee.id === vacation?.employee_id ? "selected" : ""}>${escapeHtml(employee.full_name)}${employee.status === "inactive" ? " (inativo)" : ""}</option>`
      ).join("");
    showModal(editing ? "Editar período de férias" : "Programar férias",
      "Registre as datas e o status. A duração é calculada em dias corridos.", `
      <form id="vacation-form">
        <div class="form-grid">
          <div class="form-field full"><label for="vacation-employee">Funcionário</label><select id="vacation-employee" name="employee_id" required ${selectableEmployees ? "" : "disabled"}>${selectableEmployees || '<option value="">Cadastre um funcionário primeiro</option>'}</select></div>
          <div class="form-field"><label for="vacation-start">Data inicial</label><input id="vacation-start" name="start_date" type="date" required value="${vacation?.start_date || ""}"></div>
          <div class="form-field"><label for="vacation-end">Data final</label><input id="vacation-end" name="end_date" type="date" required value="${vacation?.end_date || ""}"></div>
          <div class="form-field"><label for="vacation-status">Status</label><select id="vacation-status" name="status"><option value="planned" ${!vacation || vacation.status === "planned" ? "selected" : ""}>Programada</option><option value="approved" ${vacation?.status === "approved" ? "selected" : ""}>Aprovada</option><option value="taken" ${vacation?.status === "taken" ? "selected" : ""}>Concluída</option><option value="cancelled" ${vacation?.status === "cancelled" ? "selected" : ""}>Cancelada</option></select></div>
          <div class="form-field full"><label for="vacation-notes">Observações <span>opcional</span></label><textarea id="vacation-notes" name="notes" maxlength="500" placeholder="Observações sobre o período">${escapeHtml(vacation?.notes || "")}</textarea></div>
        </div>
        ${selectableEmployees ? "" : '<p class="helper-text">Cadastre pelo menos um funcionário ativo antes de programar férias.</p>'}
        <div class="form-actions"><button class="button button-secondary" type="button" data-dismiss>Cancelar</button><button class="button button-primary" type="submit" ${selectableEmployees ? "" : "disabled"}>${editing ? "Salvar alterações" : "Salvar programação"}</button></div>
      </form>`);
    app.querySelector("[data-dismiss]").addEventListener("click", closeModal);
    app.querySelector("#vacation-form").addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      const data = new FormData(form);
      const payload = {
        employee_id: data.get("employee_id"),
        start_date: data.get("start_date"),
        end_date: data.get("end_date"),
        status: data.get("status"),
        notes: String(data.get("notes") || "").trim() || null
      };
      const result = editing
        ? await state.client.from("vacations").update(payload).eq("id", vacation.id)
        : await state.client.from("vacations").insert(payload);
      if (result.error) {
        submit.disabled = false;
        showToast("Não foi possível salvar as férias. Confira se a data final é posterior à inicial.", true);
        console.error("Falha ao salvar férias:", result.error.message);
        return;
      }
      closeModal();
      showToast(editing ? "Período de férias atualizado." : "Férias programadas.");
      await loadDashboard();
    });
  }

  function openVehicleModal(vehicle = null) {
    const editing = Boolean(vehicle);
    showModal(editing ? "Editar veículo" : "Cadastrar veículo",
      editing ? "A quilometragem é atualizada pelos abastecimentos." : "Informe os dados do veículo e a quilometragem atual.", `
      <form id="vehicle-form">
        <div class="form-grid">
          <div class="form-field"><label for="vehicle-plate">Placa</label><input id="vehicle-plate" name="plate" maxlength="12" required value="${escapeHtml(vehicle?.plate || "")}" placeholder="ABC1D23" style="text-transform:uppercase"></div>
          <div class="form-field"><label for="vehicle-make">Marca <span>opcional</span></label><input id="vehicle-make" name="make" maxlength="60" value="${escapeHtml(vehicle?.make || "")}" placeholder="Ex.: Ford"></div>
          <div class="form-field"><label for="vehicle-model">Modelo</label><input id="vehicle-model" name="model" maxlength="80" required value="${escapeHtml(vehicle?.model || "")}" placeholder="Ex.: Ranger"></div>
          <div class="form-field"><label for="vehicle-year">Ano <span>opcional</span></label><input id="vehicle-year" name="model_year" type="number" min="1950" max="2100" step="1" value="${vehicle?.model_year || ""}"></div>
          ${editing
            ? `<div class="form-field"><label for="vehicle-status">Situação</label><select id="vehicle-status" name="status"><option value="active" ${vehicle.status === "active" ? "selected" : ""}>Ativo</option><option value="maintenance" ${vehicle.status === "maintenance" ? "selected" : ""}>Em manutenção</option><option value="inactive" ${vehicle.status === "inactive" ? "selected" : ""}>Inativo</option></select></div><div class="form-field"><label>Quilometragem atual</label><input value="${Number(vehicle.current_odometer).toLocaleString("pt-BR")} km" disabled></div>`
            : '<div class="form-field full"><label for="initial-odometer">Quilometragem atual</label><input id="initial-odometer" name="initial_odometer" type="number" min="0" step="1" required value="0"></div>'}
        </div>
        <div class="form-actions"><button class="button button-secondary" type="button" data-dismiss>Cancelar</button><button class="button button-primary" type="submit">${editing ? "Salvar alterações" : "Cadastrar veículo"}</button></div>
      </form>`);
    app.querySelector("[data-dismiss]").addEventListener("click", closeModal);
    app.querySelector("#vehicle-form").addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      const data = new FormData(form);
      const payload = {
        plate: String(data.get("plate")).trim().toUpperCase(),
        make: String(data.get("make") || "").trim() || null,
        model: String(data.get("model")).trim(),
        model_year: String(data.get("model_year") || "") ? Number(data.get("model_year")) : null
      };
      const result = editing
        ? await state.client.from("vehicles").update({ ...payload, status: data.get("status") }).eq("id", vehicle.id)
        : await state.client.rpc("create_vehicle", {
          p_plate: payload.plate,
          p_make: payload.make,
          p_model: payload.model,
          p_model_year: payload.model_year,
          p_initial_odometer: Number(data.get("initial_odometer"))
        });
      if (result.error) {
        submit.disabled = false;
        showToast("Não foi possível salvar o veículo. Confira se a placa já está cadastrada.", true);
        console.error("Falha ao salvar veículo:", result.error.message);
        return;
      }
      closeModal();
      showToast(editing ? "Veículo atualizado." : "Veículo cadastrado.");
      await loadDashboard();
    });
  }

  function localDateInputValue() {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 10);
  }

  function openFuelingModal() {
    const activeVehicles = state.vehicles.filter((vehicle) => vehicle.status === "active");
    const options = activeVehicles.map((vehicle) =>
      `<option value="${vehicle.id}">${escapeHtml(vehicle.plate)} · ${escapeHtml(vehicle.model)} (${Number(vehicle.current_odometer).toLocaleString("pt-BR")} km)</option>`
    ).join("");
    showModal("Registrar abastecimento", "O hodômetro não pode ser menor que a quilometragem atual do veículo.", `
      <form id="fueling-form">
        <div class="form-grid">
          <div class="form-field full"><label for="fueling-vehicle">Veículo</label><select id="fueling-vehicle" name="vehicle_id" required ${activeVehicles.length ? "" : "disabled"}>${options || '<option value="">Cadastre um veículo ativo primeiro</option>'}</select></div>
          <div class="form-field"><label for="fueling-date">Data</label><input id="fueling-date" name="fueled_at" type="date" required value="${localDateInputValue()}"></div>
          <div class="form-field"><label for="fueling-odometer">Hodômetro (km)</label><input id="fueling-odometer" name="odometer" type="number" min="0" step="1" required></div>
          <div class="form-field"><label for="fuel-type">Combustível</label><select id="fuel-type" name="fuel_type"><option value="diesel">Diesel</option><option value="gasoline">Gasolina</option><option value="ethanol">Etanol</option><option value="other">Outro</option></select></div>
          <div class="form-field"><label for="fueling-liters">Litros</label><input id="fueling-liters" name="liters" type="number" min="0.01" step="0.01" required></div>
          <div class="form-field"><label for="unit-price">Preço por litro (R$)</label><input id="unit-price" name="unit_price" type="number" min="0" step="0.001" required></div>
          <div class="form-field"><label for="fueling-station">Posto <span>opcional</span></label><input id="fueling-station" name="station" maxlength="120"></div>
          <div class="form-field full"><label for="fueling-notes">Observações <span>opcional</span></label><textarea id="fueling-notes" name="notes" maxlength="500"></textarea></div>
        </div>
        ${activeVehicles.length ? "" : '<p class="helper-text">Cadastre pelo menos um veículo ativo antes de registrar abastecimentos.</p>'}
        <div class="form-actions"><button class="button button-secondary" type="button" data-dismiss>Cancelar</button><button class="button button-primary" type="submit" ${activeVehicles.length ? "" : "disabled"}>Salvar abastecimento</button></div>
      </form>`);
    app.querySelector("[data-dismiss]").addEventListener("click", closeModal);
    app.querySelector("#fueling-form").addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      const data = new FormData(form);
      const { error } = await state.client.rpc("record_vehicle_fueling", {
        p_vehicle_id: data.get("vehicle_id"),
        p_fueled_at: new Date(`${data.get("fueled_at")}T12:00:00`).toISOString(),
        p_odometer: Number(data.get("odometer")),
        p_fuel_type: data.get("fuel_type"),
        p_liters: Number(data.get("liters")),
        p_unit_price: Number(data.get("unit_price")),
        p_station: String(data.get("station") || "").trim() || null,
        p_notes: String(data.get("notes") || "").trim() || null
      });
      if (error) {
        submit.disabled = false;
        showToast(error.message.includes("odometer_must_not_decrease")
          ? "A quilometragem informada é menor que a atual do veículo."
          : "Não foi possível registrar o abastecimento. Confira os dados.", true);
        console.error("Falha ao registrar abastecimento:", error.message);
        return;
      }
      closeModal();
      showToast("Abastecimento registrado.");
      await loadDashboard();
    });
  }

  async function loadDashboard() {
    if (!state.session) return;
    const requestToken = ++state.loadToken;
    const mobileLayout = isMobileLayout();
    const moduleId = mobileLayout ? "mobile-withdrawal" : state.activeModule;
    let results;

    if (mobileLayout) {
      results = await Promise.all([
        state.client.from("ppe_items").select("id,name,equipment_type,category,current_stock,minimum_stock").order("name"),
        state.client.from("employees").select("id,full_name,status").eq("status", "active").order("full_name"),
        state.client.from("supply_items").select("id,name,category,unit,current_stock,minimum_stock").order("name"),
        state.client.rpc("get_latest_time_punches")
      ]);
    } else if (moduleId === "ppe") {
      results = await Promise.all([
        state.client.from("ppe_items").select("id,name,equipment_type,category,size,ca_number,current_stock,minimum_stock,created_at").order("name"),
        state.client.from("stock_movements").select("id,item_id,movement_type,quantity,employee_id,employee_name,notes,created_at,ppe_items(name,equipment_type),employees(full_name)").order("created_at", { ascending: false }).limit(20),
        state.client.from("employees").select("id,full_name,status").eq("status", "active").order("full_name")
      ]);
    } else if (moduleId === "supplies") {
      results = await Promise.all([
        state.client.from("supply_items").select("id,name,category,unit,current_stock,minimum_stock,created_at").order("name"),
        state.client.from("supply_movements").select("id,item_id,movement_type,quantity,notes,created_at,supply_items(name,unit)").order("created_at", { ascending: false }).limit(20)
      ]);
    } else if (moduleId === "employees") {
      results = [await state.client.from("employees").select("id,full_name,employee_number,position,department,admission_date,status,created_at").order("full_name")];
    } else if (moduleId === "vacations") {
      results = await Promise.all([
        state.client.from("vacations").select("id,employee_id,start_date,end_date,status,notes,created_at,employees(full_name)").order("start_date", { ascending: false }),
        state.client.from("employees").select("id,full_name,status").order("full_name")
      ]);
    } else if (moduleId === "vehicles") {
      results = [await state.client.from("vehicles").select("id,plate,make,model,model_year,current_odometer,status,created_at").order("plate")];
    } else if (moduleId === "withdrawals") {
      results = [await state.client.from("stock_movements")
        .select("id,item_id,movement_type,quantity,employee_id,employee_name,notes,created_at,ppe_items(name,equipment_type),employees(full_name)")
        .eq("movement_type", "exit")
        .order("created_at", { ascending: false })
        .limit(1000)];
    } else if (moduleId === "timeclock") {
      results = [await state.client.from("time_punches")
        .select("id,employee_id,punch_type,punched_at,employees(full_name)")
        .order("punched_at", { ascending: false })
        .limit(1000)];
    } else {
      results = await Promise.all([
        state.client.from("fuelings").select("id,vehicle_id,fueled_at,odometer,fuel_type,liters,unit_price,total_cost,station,notes,vehicles(plate,model)").order("fueled_at", { ascending: false }).limit(500),
        state.client.from("vehicles").select("id,plate,model,current_odometer,status").order("plate")
      ]);
    }

    if (requestToken !== state.loadToken) return;
    const failedResult = results.slice(0, mobileLayout ? 3 : results.length).find((result) => result.error);
    if (failedResult) {
      const moduleTitle = mobileLayout
        ? state.mobileView === "clock" ? "controle de ponto" : "retirada rápida"
        : moduleDetails[moduleId].title.toLocaleLowerCase("pt-BR");
      if (state.loadedModules.has(moduleId)) {
        console.error(`Falha ao atualizar ${moduleTitle}:`, failedResult.error.message);
        showToast(`Não foi possível atualizar ${moduleTitle}. Exibindo os últimos dados carregados.`, true);
        return;
      }
      console.error(`Falha ao carregar ${moduleTitle}:`, failedResult.error.message);
      app.innerHTML = `<section class="center-screen"><div class="setup-card"><h1>Não foi possível carregar ${escapeHtml(moduleTitle)}</h1><p>Execute a versão atualizada de <strong>schema.sql</strong> no SQL Editor do Supabase e confira as permissões das tabelas. Se o problema continuar, fale com o administrador.</p><p class="load-error-detail"><strong>Detalhe técnico:</strong> ${escapeHtml(failedResult.error.message)}</p><button class="button button-primary" id="retry" type="button">Tentar novamente</button></div></section>`;
      app.querySelector("#retry").addEventListener("click", loadDashboard);
      return;
    }

    if (mobileLayout) {
      state.items = results[0].data || [];
      state.employees = results[1].data || [];
      state.supplyItems = results[2].data || [];
      state.timeClockReady = !results[3].error;
      state.timeClockError = results[3].error?.message || "";
      state.latestTimePunches = results[3].data || [];
      if (results[3].error) console.error("Falha ao carregar o estado do ponto móvel:", results[3].error.message);
    } else if (moduleId === "ppe") {
      state.items = results[0].data || [];
      state.movements = results[1].data || [];
      state.employees = results[2].data || [];
    } else if (moduleId === "supplies") {
      state.supplyItems = results[0].data || [];
      state.supplyMovements = results[1].data || [];
    } else if (moduleId === "employees") {
      state.employees = results[0].data || [];
    } else if (moduleId === "vacations") {
      state.vacations = results[0].data || [];
      state.employees = results[1].data || [];
    } else if (moduleId === "vehicles") {
      state.vehicles = results[0].data || [];
    } else if (moduleId === "withdrawals") {
      state.withdrawals = results[0].data || [];
    } else if (moduleId === "timeclock") {
      state.timePunches = results[0].data || [];
    } else {
      state.fuelings = results[0].data || [];
      state.vehicles = results[1].data || [];
    }
    state.loadedModules.add(moduleId);
    renderDashboard();
  }

  function connect(config = getSettings()) {
    if (!config) {
      renderSetup();
      return;
    }
    if (!window.supabase?.createClient) {
      renderSetup();
      showToast("Não foi possível carregar a biblioteca Supabase. Verifique sua conexão com a internet.", true);
      return;
    }
    try {
      state.client = window.supabase.createClient(config.url, config.key);
    } catch (error) {
      console.error("Falha ao iniciar a conexão Supabase:", error);
      renderSetup();
      showToast("Configuração Supabase inválida. Confira os dados e tente novamente.", true);
      return;
    }
    let sessionInitialized = false;
    state.client.auth.onAuthStateChange((event, session) => {
      if (state.session?.user?.id !== session?.user?.id) {
        state.loadToken++;
        state.loadedModules.clear();
        state.items = [];
        state.movements = [];
        state.supplyItems = [];
        state.supplyMovements = [];
        state.employees = [];
        state.vacations = [];
        state.vehicles = [];
        state.fuelings = [];
        state.withdrawals = [];
        state.timePunches = [];
        state.latestTimePunches = [];
        state.selectedWithdrawalEmployeeId = "";
        state.selectedClockEmployeeId = "";
        state.quickWithdrawalType = "ppe";
        state.quickWithdrawalSearch = "";
        state.mobileView = "withdrawal";
        state.timeClockDate = "";
        state.timePunchSearch = "";
        state.timeClockReady = false;
        state.timeClockError = "";
        state.clockSaving = false;
      }
      state.session = session;
      if (!sessionInitialized || event === "INITIAL_SESSION") return;
      window.setTimeout(() => {
        if (state.session) void loadDashboard();
        else renderLogin();
      }, 0);
    });
    state.client.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error("Falha ao verificar a sessão:", error.message);
        sessionInitialized = true;
        renderLogin("Não foi possível verificar sua sessão. Tente entrar novamente.");
        return;
      }
      state.session = data.session;
      sessionInitialized = true;
      if (state.session) void loadDashboard();
      else renderLogin();
    });
  }

  async function initializeConnection() {
    const localConfig = getSettings();
    try {
      const sharedConfig = await getSharedSettings();
      connect(sharedConfig || localConfig);
    } catch (error) {
      console.error("Não foi possível carregar a configuração compartilhada do Supabase:", error);
      if (localConfig) {
        connect(localConfig);
        return;
      }
      renderSetup("Não foi possível carregar a configuração central. Tente novamente ou informe os dados manualmente.");
    }
  }

  let lastMobileLayout = isMobileLayout();
  window.addEventListener("resize", () => {
    const mobileLayout = isMobileLayout();
    if (mobileLayout === lastMobileLayout) return;
    lastMobileLayout = mobileLayout;
    if (state.session) void loadDashboard();
  });

  void initializeConnection();
})();
