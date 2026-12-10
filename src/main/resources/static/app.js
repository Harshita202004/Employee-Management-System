const API_URL = "/api/employees";

const elements = {
  total: document.querySelector("#total-employees"),
  departments: document.querySelector("#department-count"),
  salary: document.querySelector("#total-salary"),
  navCount: document.querySelector("#nav-count"),
  headingCount: document.querySelector("#heading-count"),
  tableBody: document.querySelector("#employee-table-body"),
  results: document.querySelector("#results-label"),
  search: document.querySelector("#employee-search"),
  departmentFilter: document.querySelector("#department-filter"),
  refresh: document.querySelector("#refresh-button"),
  addButton: document.querySelector("#add-employee-button"),
  dialog: document.querySelector("#employee-dialog"),
  form: document.querySelector("#employee-form"),
  formTitle: document.querySelector("#dialog-title"),
  formError: document.querySelector("#form-error"),
  employeeId: document.querySelector("#employee-id"),
  saveButton: document.querySelector("#save-employee-button"),
  deleteDialog: document.querySelector("#delete-dialog"),
  deleteCopy: document.querySelector("#delete-copy"),
  confirmDelete: document.querySelector("#confirm-delete-button"),
  toastRegion: document.querySelector("#toast-region"),
  menuToggle: document.querySelector("#menu-toggle"),
  sidebar: document.querySelector("#sidebar"),
  backdrop: document.querySelector("#nav-backdrop")
};

let employees = [];
let employeeToDelete = null;
let toastTimer;

const salaryFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0
});

const avatarColors = [
  ["#efeaff", "#785ce4"], ["#e8f3ff", "#4d8bdc"], ["#fff0f5", "#df7098"],
  ["#e9f8f2", "#319b78"], ["#fff4e8", "#cf8b3e"]
];

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function formatSalary(value) {
  return salaryFormatter.format(Number(value) || 0);
}

function initials(name) {
  return String(name || "?").trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function showToast(message, type = "success") {
  window.clearTimeout(toastTimer);
  elements.toastRegion.innerHTML = `<div class="toast ${type === "error" ? "error" : ""}"><span class="toast-icon">${type === "error" ? "!" : "✓"}</span><span>${escapeHtml(message)}</span></div>`;
  toastTimer = window.setTimeout(() => { elements.toastRegion.innerHTML = ""; }, 3600);
}

async function apiRequest(url, options = {}) {
  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers: { "Content-Type": "application/json", ...(options.headers || {}) }
    });
  } catch {
    throw new Error("Could not reach the application. Check that the server is running and try again.");
  }

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json") ? await response.json().catch(() => null) : null;
  if (!response.ok) {
    if (response.status === 400) throw new Error(payload?.error || "Please check the employee details and try again.");
    if (response.status === 404) throw new Error(payload?.error || "This employee could not be found. Refresh the list and try again.");
    if (response.status === 409) throw new Error(payload?.error || "An employee with these details already exists.");
    throw new Error(payload?.error || `The request could not be completed (HTTP ${response.status}).`);
  }
  return { status: response.status, data: payload };
}

function showLoading() {
  elements.tableBody.innerHTML = `<tr><td colspan="5"><div class="loading-state"><span class="spinner"></span><span>Getting your team together...</span></div></td></tr>`;
  elements.results.textContent = "Loading employees...";
  elements.refresh.classList.add("is-loading");
}

function showEmpty(message = "No employees yet", detail = "Add someone to get your people list started.") {
  elements.tableBody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><span class="empty-icon">✦</span><strong>${escapeHtml(message)}</strong><p>${escapeHtml(detail)}</p>${employees.length === 0 ? '<button class="primary-button" data-action="add"><span class="plus">+</span> Add your first employee</button>' : ""}</div></td></tr>`;
}

function updateStatistics() {
  const departments = new Set(employees.map((employee) => String(employee.department || "").trim()).filter(Boolean));
  const salaryTotal = employees.reduce((total, employee) => total + (Number(employee.salary) || 0), 0);
  elements.total.textContent = employees.length.toLocaleString("en-IN");
  elements.departments.textContent = departments.size.toLocaleString("en-IN");
  elements.salary.textContent = formatSalary(salaryTotal);
  elements.navCount.textContent = employees.length.toLocaleString("en-IN");
  elements.headingCount.textContent = employees.length.toLocaleString("en-IN");

  const selectedDepartment = elements.departmentFilter.value;
  const options = [...departments].sort((a, b) => a.localeCompare(b));
  elements.departmentFilter.innerHTML = `<option value="">All departments</option>${options.map((department) => `<option value="${escapeHtml(department)}">${escapeHtml(department)}</option>`).join("")}`;
  if (options.includes(selectedDepartment)) elements.departmentFilter.value = selectedDepartment;
}

function filteredEmployees() {
  const query = elements.search.value.trim().toLowerCase();
  const department = elements.departmentFilter.value;
  return employees.filter((employee) => {
    const matchesQuery = [employee.name, employee.email, employee.department].some((value) => String(value || "").toLowerCase().includes(query));
    return matchesQuery && (!department || employee.department === department);
  });
}

function renderEmployees() {
  const visibleEmployees = filteredEmployees();
  if (employees.length === 0) {
    showEmpty();
    elements.results.textContent = "No employees to show";
    return;
  }
  if (visibleEmployees.length === 0) {
    showEmpty("No matching employees", "Try a different search or department filter.");
    elements.results.textContent = "No matching employees";
    return;
  }

  elements.tableBody.innerHTML = visibleEmployees.map((employee, index) => {
    const [background, foreground] = avatarColors[index % avatarColors.length];
    return `<tr data-employee-row="${employee.id}">
      <td><div class="employee-cell"><span class="employee-avatar" style="--avatar-bg:${background};--avatar-fg:${foreground}">${escapeHtml(initials(employee.name))}</span><span class="employee-copy"><strong class="employee-name">${escapeHtml(employee.name)}</strong><span class="employee-email">${escapeHtml(employee.email)}</span></span></div></td>
      <td><span class="department-pill">${escapeHtml(employee.department)}</span></td>
      <td class="salary-cell">${escapeHtml(formatSalary(employee.salary))}</td>
      <td class="id-cell">${escapeHtml(employee.id)}</td>
      <td class="action-cell"><span class="row-actions"><button class="row-action edit" type="button" data-action="edit" data-id="${escapeHtml(employee.id)}" aria-label="Edit ${escapeHtml(employee.name)}" title="Edit employee"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5 4 4M4 20l4-.8L19 8a2.8 2.8 0 0 0-4-4L4 15z"/></svg></button><button class="row-action delete" type="button" data-action="delete" data-id="${escapeHtml(employee.id)}" aria-label="Delete ${escapeHtml(employee.name)}" title="Delete employee"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button></span></td>
    </tr>`;
  }).join("");
  elements.results.textContent = `Showing ${visibleEmployees.length} of ${employees.length} ${employees.length === 1 ? "employee" : "employees"}`;
}

async function loadEmployees() {
  showLoading();
  try {
    const result = await apiRequest(API_URL, { method: "GET" });
    employees = Array.isArray(result.data) ? result.data : [];
    updateStatistics();
    renderEmployees();
  } catch (error) {
    employees = [];
    updateStatistics();
    elements.tableBody.innerHTML = `<tr><td colspan="5"><div class="error-state"><strong>We couldn’t load your employees</strong><span>${escapeHtml(error.message)}</span><button class="secondary-button" data-action="refresh">Try again</button></div></td></tr>`;
    elements.results.textContent = "Unable to load employees";
    showToast(error.message, "error");
  } finally {
    elements.refresh.classList.remove("is-loading");
  }
}

function resetFormErrors() {
  elements.formError.hidden = true;
  elements.formError.textContent = "";
  elements.form.querySelectorAll(".field-error").forEach((item) => { item.textContent = ""; });
  elements.form.querySelectorAll("input:not([type=hidden])").forEach((input) => input.removeAttribute("aria-invalid"));
}

function openAddDialog() {
  elements.form.reset();
  elements.employeeId.value = "";
  elements.formTitle.textContent = "Add an employee";
  elements.saveButton.querySelector(".button-label").textContent = "Save employee";
  resetFormErrors();
  elements.dialog.showModal();
  document.querySelector("#employee-name").focus();
}

async function openEditDialog(id) {
  resetFormErrors();
  elements.form.reset();
  elements.formTitle.textContent = "Edit employee";
  elements.saveButton.querySelector(".button-label").textContent = "Save changes";
  elements.dialog.showModal();
  try {
    const result = await apiRequest(`${API_URL}/${encodeURIComponent(id)}`, { method: "GET" });
    const employee = result.data;
    elements.employeeId.value = employee.id;
    document.querySelector("#employee-name").value = employee.name ?? "";
    document.querySelector("#employee-email").value = employee.email ?? "";
    document.querySelector("#employee-department").value = employee.department ?? "";
    document.querySelector("#employee-salary").value = employee.salary ?? "";
  } catch (error) {
    elements.dialog.close();
    showToast(error.message, "error");
    if (error.message.toLowerCase().includes("not found")) await loadEmployees();
  }
}

function setFieldError(field, message) {
  const input = elements.form.elements.namedItem(field);
  const error = elements.form.querySelector(`[data-error-for="${field}"]`);
  if (input) input.setAttribute("aria-invalid", "true");
  if (error) error.textContent = message;
}

function validateForm(data) {
  resetFormErrors();
  let valid = true;
  if (!data.name.trim()) { setFieldError("name", "Please enter the employee’s name."); valid = false; }
  if (!data.email.trim()) { setFieldError("email", "Please enter an email address."); valid = false; }
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) { setFieldError("email", "Enter a valid email address."); valid = false; }
  if (!data.department.trim()) { setFieldError("department", "Please enter a department."); valid = false; }
  if (data.salary === "" || !Number.isFinite(Number(data.salary))) { setFieldError("salary", "Please enter a valid salary."); valid = false; }
  else if (Number(data.salary) < 0) { setFieldError("salary", "Salary cannot be negative."); valid = false; }
  return valid;
}

function setSaving(isSaving) {
  elements.saveButton.disabled = isSaving;
  elements.saveButton.classList.toggle("is-saving", isSaving);
}

function showApiError(error) {
  const message = error.message || "Please check the employee details and try again.";
  if (/email/i.test(message) && /already exists|duplicate|conflict/i.test(message)) setFieldError("email", message);
  else {
    elements.formError.textContent = message;
    elements.formError.hidden = false;
  }
}

async function saveEmployee(event) {
  event.preventDefault();
  const data = {
    name: document.querySelector("#employee-name").value.trim(),
    email: document.querySelector("#employee-email").value.trim(),
    department: document.querySelector("#employee-department").value.trim(),
    salary: document.querySelector("#employee-salary").value
  };
  if (!validateForm(data)) return;

  const id = elements.employeeId.value;
  const isEdit = Boolean(id);
  setSaving(true);
  try {
    await apiRequest(isEdit ? `${API_URL}/${encodeURIComponent(id)}` : API_URL, {
      method: isEdit ? "PUT" : "POST",
      body: JSON.stringify({ ...data, salary: Number(data.salary) })
    });
    elements.dialog.close();
    showToast(isEdit ? "Employee details updated." : "Employee added to your team.");
    await loadEmployees();
  } catch (error) {
    showApiError(error);
  } finally {
    setSaving(false);
  }
}

function openDeleteDialog(employee) {
  employeeToDelete = employee;
  elements.deleteCopy.textContent = `${employee.name} will be removed from the employee list. This action can’t be undone.`;
  elements.deleteDialog.showModal();
}

async function deleteEmployee() {
  if (!employeeToDelete) return;
  elements.confirmDelete.disabled = true;
  try {
    await apiRequest(`${API_URL}/${encodeURIComponent(employeeToDelete.id)}`, { method: "DELETE" });
    elements.deleteDialog.close();
    showToast("Employee removed from the team.");
    employeeToDelete = null;
    await loadEmployees();
  } catch (error) {
    elements.deleteDialog.close();
    showToast(error.message, "error");
    employeeToDelete = null;
    await loadEmployees();
  } finally {
    elements.confirmDelete.disabled = false;
  }
}

function closeMobileNav() {
  elements.sidebar.classList.remove("is-open");
  elements.backdrop.classList.remove("is-open");
  elements.menuToggle.setAttribute("aria-expanded", "false");
}

document.querySelector("#today-label").textContent = new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric" }).format(new Date());
elements.addButton.addEventListener("click", openAddDialog);
elements.refresh.addEventListener("click", loadEmployees);
elements.search.addEventListener("input", renderEmployees);
elements.departmentFilter.addEventListener("change", renderEmployees);
elements.form.addEventListener("submit", saveEmployee);
elements.confirmDelete.addEventListener("click", deleteEmployee);
document.querySelectorAll("[data-close-dialog]").forEach((button) => button.addEventListener("click", () => elements.dialog.close()));
document.querySelectorAll("[data-cancel-delete]").forEach((button) => button.addEventListener("click", () => elements.deleteDialog.close()));
elements.menuToggle.addEventListener("click", () => {
  const open = !elements.sidebar.classList.contains("is-open");
  elements.sidebar.classList.toggle("is-open", open);
  elements.backdrop.classList.toggle("is-open", open);
  elements.menuToggle.setAttribute("aria-expanded", String(open));
});
elements.backdrop.addEventListener("click", closeMobileNav);
elements.sidebar.querySelectorAll(".nav-link").forEach((link) => link.addEventListener("click", closeMobileNav));
elements.tableBody.addEventListener("click", async (event) => {
  const action = event.target.closest("[data-action]");
  if (!action) return;
  if (action.dataset.action === "add") openAddDialog();
  if (action.dataset.action === "refresh") await loadEmployees();
  if (action.dataset.action === "edit") await openEditDialog(action.dataset.id);
  if (action.dataset.action === "delete") {
    const employee = employees.find((item) => String(item.id) === action.dataset.id);
    if (employee) openDeleteDialog(employee);
  }
});
elements.dialog.addEventListener("click", (event) => { if (event.target === elements.dialog) elements.dialog.close(); });
elements.deleteDialog.addEventListener("click", (event) => { if (event.target === elements.deleteDialog) elements.deleteDialog.close(); });

loadEmployees();
