// Application State Management
const DEFAULT_CATEGORIES = [
    { name: "Shopping", icon: "shopping-bag", color: "hsl(326, 100%, 74%)" },
    { name: "Food & Dining", icon: "utensils", color: "hsl(28, 100%, 60%)" },
    { name: "Travel & Transport", icon: "car", color: "hsl(194, 91%, 60%)" },
    { name: "Home & Rent", icon: "home", color: "hsl(210, 100%, 66%)" },
    { name: "Entertainment", icon: "tv", color: "hsl(271, 91%, 65%)" },
    { name: "Health & Fitness", icon: "activity", color: "hsl(150, 80%, 48%)" },
    { name: "Education", icon: "graduation-cap", color: "hsl(45, 100%, 55%)" },
    { name: "Business", icon: "briefcase", color: "hsl(175, 80%, 40%)" },
    { name: "Leisure/Other", icon: "sparkles", color: "hsl(230, 30%, 60%)" }
];

const DEFAULT_TRANSACTIONS = [
    { id: "1", type: "income", amount: 5000.00, category: "Business", date: "2026-06-01", description: "Monthly Salary & Bonus" },
    { id: "2", type: "expense", amount: 120.50, category: "Food & Dining", date: "2026-06-02", description: "Whole Foods Grocery" },
    { id: "3", type: "expense", amount: 15.99, category: "Entertainment", date: "2026-06-03", description: "Netflix Premium" },
    { id: "4", type: "expense", amount: 45.00, category: "Travel & Transport", date: "2026-06-04", description: "Gas Station Refill" },
    { id: "5", type: "expense", amount: 350.00, category: "Shopping", date: "2026-06-05", description: "Summer Wardrobe Shopping" }
];

let state = {
    categories: JSON.parse(localStorage.getItem("apex_categories")) || DEFAULT_CATEGORIES,
    transactions: JSON.parse(localStorage.getItem("apex_transactions")) || DEFAULT_TRANSACTIONS
};

let chartInstance = null;

// DOM Elements
const netBalanceEl = document.getElementById("net-balance");
const totalIncomeEl = document.getElementById("total-income");
const totalExpenseEl = document.getElementById("total-expense");
const incomeCountEl = document.getElementById("income-count");
const expenseCountEl = document.getElementById("expense-count");
const balanceIndicatorEl = document.getElementById("balance-indicator");
const balancePercentageEl = document.getElementById("balance-percentage");

const transactionForm = document.getElementById("transaction-form");
const amountInput = document.getElementById("amount");
const categorySelect = document.getElementById("category");
const dateInput = document.getElementById("date");
const descriptionInput = document.getElementById("description");

const searchInput = document.getElementById("search-input");
const filterCategorySelect = document.getElementById("filter-category");
const sortSelect = document.getElementById("sort-select");
const transactionList = document.getElementById("transaction-list");
const emptyStateEl = document.getElementById("empty-state");

const chartTimeframeSelect = document.getElementById("chart-timeframe");
const emptyChartMsgEl = document.getElementById("empty-chart-msg");

// Modal Elements
const addCategoryBtn = document.getElementById("add-category-btn");
const categoryModal = document.getElementById("category-modal");
const closeCategoryModal = document.getElementById("close-category-modal");
const addCustomCategoryForm = document.getElementById("add-custom-category-form");
const newCategoryNameInput = document.getElementById("new-category-name");
const newCategoryIconInput = document.getElementById("new-category-icon");
const modalCategoryList = document.getElementById("modal-category-list");

// Theme & Import/Export Elements
const themeToggleBtn = document.getElementById("theme-toggle");
const exportBtn = document.getElementById("export-btn");
const importBtnTrigger = document.getElementById("import-btn-trigger");
const importFileInput = document.getElementById("import-btn");

// Initialize Application
document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    setDefaultDate();
    populateCategoryDropdowns();
    updateUI();
    
    // Form and Event Listeners
    transactionForm.addEventListener("submit", handleAddTransaction);
    searchInput.addEventListener("input", updateUI);
    filterCategorySelect.addEventListener("change", updateUI);
    sortSelect.addEventListener("change", updateUI);
    chartTimeframeSelect.addEventListener("change", renderCharts);
    
    // Modal Event Listeners
    addCategoryBtn.addEventListener("click", () => toggleModal(true));
    closeCategoryModal.addEventListener("click", () => toggleModal(false));
    addCustomCategoryForm.addEventListener("submit", handleAddCategory);
    
    // Theme Toggle
    themeToggleBtn.addEventListener("click", toggleTheme);
    
    // Export/Import
    exportBtn.addEventListener("click", handleExportData);
    importBtnTrigger.addEventListener("click", () => importFileInput.click());
    importFileInput.addEventListener("change", handleImportData);
    
    // Backdrop click close modal
    categoryModal.addEventListener("click", (e) => {
        if (e.target === categoryModal) toggleModal(false);
    });
});

// Set default date input value to today
function setDefaultDate() {
    const today = new Date().toISOString().split("T")[0];
    dateInput.value = today;
}

// State Persistence
function saveState() {
    localStorage.setItem("apex_categories", JSON.stringify(state.categories));
    localStorage.setItem("apex_transactions", JSON.stringify(state.transactions));
}

// Category List helpers
function getCategoryInfo(name) {
    return state.categories.find(c => c.name.toLowerCase() === name.toLowerCase()) || {
        name: name,
        icon: "help-circle",
        color: "hsl(230, 20%, 50%)"
    };
}

// Populates dropdown selects
function populateCategoryDropdowns() {
    // Transaction Category Select
    categorySelect.innerHTML = "";
    state.categories.forEach(cat => {
        const option = document.createElement("option");
        option.value = cat.name;
        option.textContent = cat.name;
        categorySelect.appendChild(option);
    });

    // Filtering Category Select
    const currentFilterVal = filterCategorySelect.value;
    filterCategorySelect.innerHTML = `<option value="all">All Categories</option>`;
    state.categories.forEach(cat => {
        const option = document.createElement("option");
        option.value = cat.name;
        option.textContent = cat.name;
        filterCategorySelect.appendChild(option);
    });
    filterCategorySelect.value = currentFilterVal || "all";
}

// Form Handlers
function handleAddTransaction(e) {
    e.preventDefault();
    
    const type = document.querySelector('input[name="type"]:checked').value;
    const amount = parseFloat(amountInput.value);
    const category = categorySelect.value;
    const date = dateInput.value;
    const description = descriptionInput.value.trim();
    
    if (isNaN(amount) || amount <= 0 || !category || !date || !description) return;
    
    const newTransaction = {
        id: Date.now().toString(),
        type,
        amount,
        category,
        date,
        description
    };
    
    state.transactions.unshift(newTransaction);
    saveState();
    updateUI();
    
    // Reset Form
    transactionForm.reset();
    setDefaultDate();
    document.getElementById("type-expense").checked = true; // reset to expense
}

function handleAddCategory(e) {
    e.preventDefault();
    const name = newCategoryNameInput.value.trim();
    const icon = newCategoryIconInput.value;
    
    if (!name) return;
    
    // Duplicate check
    const exists = state.categories.some(c => c.name.toLowerCase() === name.toLowerCase());
    if (exists) {
        alert("This category name already exists.");
        return;
    }
    
    // Generate HSL color based on string hash for consistency
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const hue = Math.abs(hash % 360);
    const color = `hsl(${hue}, 85%, 65%)`;
    
    const newCat = { name, icon, color };
    state.categories.push(newCat);
    saveState();
    populateCategoryDropdowns();
    renderModalCategoryList();
    updateUI();
    
    addCustomCategoryForm.reset();
}

function handleDeleteCategory(name) {
    // Check if category is currently used in transactions
    const isUsed = state.transactions.some(t => t.category.toLowerCase() === name.toLowerCase());
    if (isUsed) {
        alert("This category cannot be deleted because it is being used in existing transactions.");
        return;
    }
    
    state.categories = state.categories.filter(c => c.name.toLowerCase() !== name.toLowerCase());
    saveState();
    populateCategoryDropdowns();
    renderModalCategoryList();
}

function handleDeleteTransaction(id) {
    state.transactions = state.transactions.filter(t => t.id !== id);
    saveState();
    updateUI();
}

// Modal Toggle
function toggleModal(show) {
    if (show) {
        categoryModal.classList.add("active");
        renderModalCategoryList();
    } else {
        categoryModal.classList.remove("active");
    }
}

// Render the list of categories in the modal management pane
function renderModalCategoryList() {
    modalCategoryList.innerHTML = "";
    state.categories.forEach(cat => {
        const li = document.createElement("li");
        li.className = "category-item";
        
        // Check if category is delete-able (not built-in default and not in-use)
        const isDefault = DEFAULT_CATEGORIES.some(c => c.name.toLowerCase() === cat.name.toLowerCase());
        const isUsed = state.transactions.some(t => t.category.toLowerCase() === cat.name.toLowerCase());
        
        li.innerHTML = `
            <div class="category-item-info">
                <div class="cat-icon-container" style="background-color: ${cat.color}20; color: ${cat.color};">
                    <i data-lucide="${cat.icon}"></i>
                </div>
                <span>${cat.name}</span>
            </div>
            ${(!isDefault && !isUsed) ? `
                <button type="button" class="btn-delete" onclick="handleDeleteCategory('${cat.name}')">
                    <i data-lucide="trash-2"></i>
                </button>
            ` : `<span class="badge" style="font-size: 0.65rem; padding: 2px 6px;">Locked</span>`}
        `;
        modalCategoryList.appendChild(li);
    });
    lucide.createIcons();
}

// Calculations & Stats
function updateUI() {
    updateSummary();
    renderTransactionList();
    renderCharts();
    lucide.createIcons();
}

function updateSummary() {
    let incomeSum = 0;
    let expenseSum = 0;
    let incomeCount = 0;
    let expenseCount = 0;
    
    state.transactions.forEach(t => {
        if (t.type === "income") {
            incomeSum += t.amount;
            incomeCount++;
        } else {
            expenseSum += t.amount;
            expenseCount++;
        }
    });
    
    const balance = incomeSum - expenseSum;
    
    // Formatting values
    netBalanceEl.textContent = formatCurrency(balance);
    totalIncomeEl.textContent = formatCurrency(incomeSum);
    totalExpenseEl.textContent = formatCurrency(expenseSum);
    
    incomeCountEl.textContent = `${incomeCount} transaction${incomeCount === 1 ? '' : 's'}`;
    expenseCountEl.textContent = `${expenseCount} transaction${expenseCount === 1 ? '' : 's'}`;
    
    // Set Indicator
    if (balance >= 0) {
        netBalanceEl.classList.remove("text-danger");
        balanceIndicatorEl.className = "stat-indicator positive";
        balanceIndicatorEl.querySelector("i").setAttribute("data-lucide", "trending-up");
    } else {
        netBalanceEl.classList.add("text-danger");
        balanceIndicatorEl.className = "stat-indicator negative";
        balanceIndicatorEl.querySelector("i").setAttribute("data-lucide", "trending-down");
    }
    
    // Expense Ratio to Income
    if (incomeSum > 0) {
        const ratio = ((expenseSum / incomeSum) * 100).toFixed(0);
        balancePercentageEl.textContent = `${ratio}% of income spent`;
    } else if (expenseSum > 0) {
        balancePercentageEl.textContent = `100%+ spent (No Income)`;
    } else {
        balancePercentageEl.textContent = `0% of income spent`;
    }
}

// Transaction List Renderer
function renderTransactionList() {
    transactionList.innerHTML = "";
    
    const searchQuery = searchInput.value.toLowerCase().trim();
    const filterCategory = filterCategorySelect.value;
    const sortCriteria = sortSelect.value;
    
    // Filter
    let filtered = state.transactions.filter(t => {
        const descMatches = t.description.toLowerCase().includes(searchQuery);
        const catMatches = filterCategory === "all" || t.category.toLowerCase() === filterCategory.toLowerCase();
        return descMatches && catMatches;
    });
    
    // Sort
    filtered.sort((a, b) => {
        if (sortCriteria === "date-desc") return new Date(b.date) - new Date(a.date);
        if (sortCriteria === "date-asc") return new Date(a.date) - new Date(b.date);
        if (sortCriteria === "amount-desc") return b.amount - a.amount;
        if (sortCriteria === "amount-asc") return a.amount - b.amount;
        return 0;
    });
    
    if (filtered.length === 0) {
        emptyStateEl.style.display = "flex";
        transactionList.style.display = "none";
    } else {
        emptyStateEl.style.display = "none";
        transactionList.style.display = "flex";
        
        filtered.forEach(t => {
            const cat = getCategoryInfo(t.category);
            const li = document.createElement("li");
            li.className = "transaction-item";
            
            li.innerHTML = `
                <div class="col-desc">
                    <div class="cat-icon-container" style="background-color: ${cat.color}20; color: ${cat.color};">
                        <i data-lucide="${cat.icon}"></i>
                    </div>
                    <span>${t.description}</span>
                </div>
                <div class="col-cat">
                    <span class="badge" style="background-color: ${cat.color}15; color: ${cat.color};">${t.category}</span>
                </div>
                <div class="col-date">${formatDate(t.date)}</div>
                <div class="col-amt ${t.type === 'expense' ? 'expense' : 'income'}">
                    ${t.type === 'expense' ? '-' : '+'}${formatCurrency(t.amount)}
                </div>
                <div class="col-act">
                    <button type="button" class="btn-delete" onclick="handleDeleteTransaction('${t.id}')" title="Delete Transaction">
                        <i data-lucide="trash-2"></i>
                    </button>
                </div>
            `;
            transactionList.appendChild(li);
        });
    }
}

// Chart.js Rendering Logic
function renderCharts() {
    const timeframe = chartTimeframeSelect.value;
    const ctx = document.getElementById("expenseChart").getContext("2d");
    
    // Filter transactions by date range & only include expenses
    const today = new Date();
    let startDate = null;
    
    if (timeframe === "week") {
        startDate = new Date();
        startDate.setDate(today.getDate() - 7);
    } else if (timeframe === "month") {
        startDate = new Date();
        startDate.setMonth(today.getMonth() - 1);
    }
    
    const expenses = state.transactions.filter(t => {
        if (t.type !== "expense") return false;
        if (!startDate) return true; // all-time
        return new Date(t.date) >= startDate;
    });
    
    if (expenses.length === 0) {
        if (chartInstance) {
            chartInstance.destroy();
            chartInstance = null;
        }
        document.getElementById("expenseChart").style.display = "none";
        emptyChartMsgEl.style.display = "flex";
        return;
    }
    
    document.getElementById("expenseChart").style.display = "block";
    emptyChartMsgEl.style.display = "none";
    
    // Group expenses by category
    const catTotals = {};
    expenses.forEach(t => {
        catTotals[t.category] = (catTotals[t.category] || 0) + t.amount;
    });
    
    const labels = Object.keys(catTotals);
    const dataValues = Object.values(catTotals);
    const colors = labels.map(label => getCategoryInfo(label).color);
    
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const textMainColor = isDark ? "hsl(210, 40%, 98%)" : "hsl(220, 40%, 15%)";
    const gridBorderColor = isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.05)";
    
    if (chartInstance) {
        chartInstance.destroy();
    }
    
    chartInstance = new Chart(ctx, {
        type: "doughnut",
        data: {
            labels: labels,
            datasets: [{
                data: dataValues,
                backgroundColor: colors,
                borderWidth: isDark ? 2 : 1,
                borderColor: isDark ? "hsl(223, 47%, 13%)" : "#ffffff",
                hoverOffset: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: "right",
                    labels: {
                        color: textMainColor,
                        font: {
                            family: "'Plus Jakarta Sans', sans-serif",
                            weight: 600,
                            size: 11
                        },
                        padding: 14,
                        boxWidth: 12,
                        boxHeight: 12,
                        borderRadius: 3,
                        usePointStyle: true
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            let value = context.raw;
                            return ` $${value.toFixed(2)}`;
                        }
                    }
                }
            },
            layout: {
                padding: {
                    left: 10,
                    right: 10,
                    top: 10,
                    bottom: 10
                }
            }
        }
    });
}

// Helpers
function formatCurrency(num) {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD"
    }).format(num);
}

function formatDate(dateStr) {
    const options = { year: "numeric", month: "short", day: "numeric" };
    return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", options);
}

// Theme Engine
function initTheme() {
    const savedTheme = localStorage.getItem("apex_theme");
    const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    const activeTheme = savedTheme || systemTheme;
    
    document.documentElement.setAttribute("data-theme", activeTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute("data-theme");
    const nextTheme = currentTheme === "dark" ? "light" : "dark";
    
    document.documentElement.setAttribute("data-theme", nextTheme);
    localStorage.setItem("apex_theme", nextTheme);
    
    // Refresh chart to match colors
    renderCharts();
}

// Export / Import
function handleExportData() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `apex-spend-backup-${new Date().toISOString().split("T")[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
}

function handleImportData(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(evt) {
        try {
            const importedData = JSON.parse(evt.target.result);
            
            // Basic shape validation
            if (importedData && Array.isArray(importedData.categories) && Array.isArray(importedData.transactions)) {
                state.categories = importedData.categories;
                state.transactions = importedData.transactions;
                saveState();
                populateCategoryDropdowns();
                updateUI();
                alert("Data imported successfully!");
            } else {
                alert("Invalid file structure. Make sure you import a valid Apex Spend JSON backup.");
            }
        } catch (err) {
            alert("Error parsing JSON file: " + err.message);
        }
    };
    reader.readAsText(file);
    importFileInput.value = ""; // clear input
}
