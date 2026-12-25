
const budgetInput = document.getElementById("budget");
const incomeAmountInput = document.getElementById("incomeAmount");
const incomeCategoryInput = document.getElementById("incomeCategory");
const expenseAmountInput = document.getElementById("expenseAmount");
const expenseCategoryInput = document.getElementById("expenseCategory");

const historyMonthInput = document.getElementById("historyMonth");
const transactionFilterInput = document.getElementById("transactionFilter");

historyMonthInput.value = currentMonth();

historyMonthInput.addEventListener("change", displayHistory);
transactionFilterInput.addEventListener("change", displayHistory);


const incomeDateInput = document.getElementById("incomeDate");
const incomeNoteInput = document.getElementById("incomeNote");

const expenseDateInput = document.getElementById("expenseDate");
const paymentModeInput = document.getElementById("paymentMode");
const expenseNoteInput = document.getElementById("expenseNote");

incomeDateInput.value = todayString();
expenseDateInput.value = todayString();

paymentModeInput.value =
    localStorage.getItem("finance-last-payment-mode") || "UPI";

function formatDate(isoDate) {
    const [year, month, day] = isoDate.split("-");
    return `${day}/${month}/${year}`;
}

function validTransactionDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(year, month - 1, day);

    return date.getFullYear() === year &&
           date.getMonth() === month - 1 &&
           date.getDate() === day;
}


function currentMonth() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function todayString() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

const expenseStorageKey = "finance-expenses";
const incomeStorageKey = "finance-incomes";


const fixedStorageKey = "finance-fixed-expenses";

let fixedExpenses = JSON.parse(
    localStorage.getItem(fixedStorageKey) || "[]"
);

const fixedNameInput = document.getElementById("fixedName");
const fixedAmountInput = document.getElementById("fixedAmount");
const fixedDueDateInput = document.getElementById("fixedDueDate");

fixedDueDateInput.value = todayString();

function saveFixedExpenses() {
    localStorage.setItem(
        fixedStorageKey,
        JSON.stringify(fixedExpenses)
    );
}

function getReservedAmount() {
    const month = currentMonth();

    return fixedExpenses
        .filter(item =>
            !item.paid &&
            item.dueDate.slice(0, 7) <= month
        )
        .reduce((sum, item) => sum + item.amount, 0);
}


let expenses = JSON.parse(
    localStorage.getItem(expenseStorageKey) || "[]"
);

let incomes = JSON.parse(
    localStorage.getItem(incomeStorageKey) || "[]"
);

const loanStorageKey = "finance-loans";
const loanRepaymentStorageKey = "finance-loan-repayments";

let loans = JSON.parse(localStorage.getItem(loanStorageKey) || "[]");
let loanRepayments = JSON.parse(
    localStorage.getItem(loanRepaymentStorageKey) || "[]"
);

function getBudget() {
    return Number(
        localStorage.getItem(`finance-budget-${currentMonth()}`)
    ) || 0;
}

budgetInput.value = getBudget() || "";

function formatMoney(amount) {
    return "₹" + amount.toLocaleString("en-IN", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    });
}

function saveData() {
    localStorage.setItem(
        expenseStorageKey,
        JSON.stringify(expenses)
    );

    localStorage.setItem(
        incomeStorageKey,
        JSON.stringify(incomes)
    );
}

function updateDashboard() {
    const now = new Date();
    const month = currentMonth();
    const today = todayString();
    const budget = getBudget();

    const monthlyExpenses = expenses.filter(
        item => item.month === month
    );

    const monthlyIncomes = incomes.filter(
        item => item.month === month
    );

    const totalSpent = monthlyExpenses.reduce(
        (sum, item) => sum + item.amount, 0
    );

    const totalIncome = monthlyIncomes.reduce(
        (sum, item) => sum + item.amount, 0
    );

    // Supports dates saved by the previous version too.
    const spentToday = monthlyExpenses
        .filter(item =>
            item.dateISO === today ||
            (!item.dateISO &&
             item.date === now.toLocaleDateString("en-IN"))
        )
        .reduce((sum, item) => sum + item.amount, 0);

    const remainingBudget = budget - totalSpent;
    const monthlySurplus = totalIncome - totalSpent;

    const lastDay = new Date(
        now.getFullYear(),
        now.getMonth() + 1,
        0
    ).getDate();

    const daysRemaining = lastDay - now.getDate() + 1;

    
const reservedAmount = getReservedAmount();

const safeSpendingAmount = Math.max(
    0,
    remainingBudget - reservedAmount
);

const dailyLimit = safeSpendingAmount / daysRemaining;

document.getElementById("reservedAmount").textContent =
    formatMoney(reservedAmount);


    document.getElementById("totalIncome").textContent =
        formatMoney(totalIncome);

    document.getElementById("totalBudget").textContent =
        formatMoney(budget);

    document.getElementById("totalSpent").textContent =
        formatMoney(totalSpent);

    document.getElementById("spentToday").textContent =
        formatMoney(spentToday);

    document.getElementById("remainingBalance").textContent =
        formatMoney(remainingBudget);

    document.getElementById("monthlySurplus").textContent =
        formatMoney(monthlySurplus);

    document.getElementById("dailyLimit").textContent =
        formatMoney(Math.floor(dailyLimit));

    document.getElementById("daysLeft").textContent =
        `${daysRemaining} days remaining including today`;

    displayHistory();
displayFixedExpenses();

}


function displayHistory() {
    const selectedMonth = historyMonthInput.value;
    const selectedType = transactionFilterInput.value;

    const monthlyExpenses = expenses.filter(
        item => item.month === selectedMonth
    );

    const monthlyIncomes = incomes.filter(
        item => item.month === selectedMonth
    );

    const totalExpenses = monthlyExpenses.reduce(
        (sum, item) => sum + item.amount, 0
    );

    const totalIncome = monthlyIncomes.reduce(
        (sum, item) => sum + item.amount, 0
    );

    const summary = document.getElementById("historySummary");

    summary.textContent =
        `Income: ${formatMoney(totalIncome)} | Expenses: ${formatMoney(totalExpenses)}`;

    const transactions = [
        ...monthlyExpenses.map(item => ({
            ...item,
            type: "expense"
        })),
        ...monthlyIncomes.map(item => ({
            ...item,
            type: "income"
        }))
    ];

    const filtered = transactions.filter(item =>
        selectedType === "all" || item.type === selectedType
    );

    filtered.sort((a, b) => {
        const dateA = a.dateISO || "";
        const dateB = b.dateISO || "";

        return dateB.localeCompare(dateA) || b.id - a.id;
    });

    const list = document.getElementById("transactionList");
    list.innerHTML = "";

    if (filtered.length === 0) {
        list.textContent = "No transactions found for this selection.";
        return;
    }

    filtered.forEach(item => {
        const row = document.createElement("div");
        row.className = "transaction-item";

        const details = document.createElement("div");

        const category = document.createElement("div");
        category.textContent = item.category;

        const date = document.createElement("small");
        date.textContent = item.date || "";

        details.append(category, date);

        if (item.paymentMode) {
            const payment = document.createElement("small");
            payment.textContent = ` · ${item.paymentMode}`;
            details.appendChild(payment);
        }

        if (item.note) {
            const note = document.createElement("div");
            note.className = "transaction-note";
            note.textContent = item.note;
            details.appendChild(note);
        }

        const amount = document.createElement("strong");
        amount.textContent =
            (item.type === "income" ? "+" : "-") +
            formatMoney(item.amount);

        amount.className =
            item.type === "income"
                ? "income-text"
                : "expense-text";

        
const actions = document.createElement("div");
actions.className = "transaction-actions";

const editButton = document.createElement("button");
editButton.textContent = "Edit";
editButton.className = "edit-button";
editButton.addEventListener("click", () => {
    editTransaction(item);
});

const deleteButton = document.createElement("button");
deleteButton.textContent = "Delete";
deleteButton.className = "delete-button";
deleteButton.addEventListener("click", () => {
    deleteTransaction(item);
});

actions.append(editButton, deleteButton);

const rightSide = document.createElement("div");
rightSide.className = "transaction-right";
rightSide.append(amount, actions);

row.append(details, rightSide);
list.appendChild(row);

    });
}

document.getElementById("saveBudget").addEventListener("click", () => {
    const value = Number(budgetInput.value);

    if (!Number.isFinite(value) || value <= 0) {
        alert("Enter a valid monthly budget.");
        return;
    }

    localStorage.setItem(
        `finance-budget-${currentMonth()}`,
        String(value)
    );

    updateDashboard();
});


document.getElementById("addIncome").addEventListener("click", () => {
    const amount = Number(incomeAmountInput.value);
    const dateISO = incomeDateInput.value;

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Enter a valid income amount.");
        return;
    }

    if (!validTransactionDate(dateISO)) {
        alert("Select a valid income date.");
        return;
    }

    incomes.push({
        id: Date.now(),
        amount,
        category: incomeCategoryInput.value,
        month: dateISO.slice(0, 7),
        date: formatDate(dateISO),
        dateISO,
        note: incomeNoteInput.value.trim()
    });

    saveData();

    incomeAmountInput.value = "";
    incomeNoteInput.value = "";
    incomeDateInput.value = todayString();

    updateDashboard();
});



document.getElementById("addExpense").addEventListener("click", () => {
    const amount = Number(expenseAmountInput.value);
    const dateISO = expenseDateInput.value;

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Enter a valid expense amount.");
        return;
    }

    if (!validTransactionDate(dateISO)) {
        alert("Select a valid expense date.");
        return;
    }

    expenses.push({
        id: Date.now(),
        amount,
        category: expenseCategoryInput.value,
        month: dateISO.slice(0, 7),
        date: formatDate(dateISO),
        dateISO,
        paymentMode: paymentModeInput.value,
        note: expenseNoteInput.value.trim()
    });

    saveData();

localStorage.setItem(
    "finance-last-payment-mode",
    paymentModeInput.value
);

expenseAmountInput.value = "";
    expenseNoteInput.value = "";
    expenseDateInput.value = todayString();

    updateDashboard();
});


updateDashboard();

document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
        budgetInput.value = getBudget() || "";
        updateDashboard();
    }
});


document.getElementById("downloadBackup").addEventListener("click", () => {
    const budgets = {};

    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);

        if (key.startsWith("finance-budget-")) {
            budgets[key] = localStorage.getItem(key);
        }
    }

    const backupData = {
        app: "Personal Finance Tracker",
        version: 2,
        exportedAt: new Date().toISOString(),
        budgets,
        incomes,
        expenses,
        fixedExpenses,
        loans,
        loanRepayments
    };

    const file = new Blob(
        [JSON.stringify(backupData, null, 2)],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(file);
    const link = document.createElement("a");

    link.href = url;
    link.download = `finance-backup-${todayString()}.json`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
});


function editTransaction(item) {
    const isIncome = item.type === "income";
    const records = isIncome ? incomes : expenses;

    const original = records.find(
        record => record.id === item.id
    );

    if (!original) {
        alert("Transaction not found.");
        return;
    }

    const amountInput = prompt(
        "Enter corrected amount (₹):",
        original.amount
    );

    if (amountInput === null) return;

    if (amountInput.trim() === "") {
        alert("Amount cannot be empty.");
        return;
    }

    const amount = Number(amountInput);

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Enter a valid amount.");
        return;
    }

    const category = prompt(
        "Enter category:",
        original.category
    );

    if (category === null) return;

    if (!category.trim()) {
        alert("Category cannot be empty.");
        return;
    }

    const dateInput = prompt(
        "Enter date (YYYY-MM-DD):",
        original.dateISO || todayString()
    );

    if (dateInput === null) return;

    if (!validTransactionDate(dateInput)) {
        alert("Enter a valid date in YYYY-MM-DD format.");
        return;
    }

    let paymentMode = original.paymentMode || "";

    if (!isIncome) {
        const paymentInput = prompt(
            "Payment Mode (UPI, Cash, Debit Card, Credit Card, Bank Transfer):",
            paymentMode || "UPI"
        );

        if (paymentInput === null) return;

        const allowedModes = [
            "UPI",
            "Cash",
            "Debit Card",
            "Credit Card",
            "Bank Transfer"
        ];

        const matchedMode = allowedModes.find(
            mode => mode.toLowerCase() === paymentInput.trim().toLowerCase()
        );

        if (!matchedMode) {
            alert("Enter a valid payment mode.");
            return;
        }

        paymentMode = matchedMode;
    }

    const note = prompt(
        "Enter note (optional):",
        original.note || ""
    );

    if (note === null) return;

    // Apply all changes only after validation.
    const updated = {
        ...original,
        amount,
        category: category.trim(),
        dateISO: dateInput,
        date: formatDate(dateInput),
        month: dateInput.slice(0, 7),
        note: note.trim()
    };

    if (!isIncome) {
        updated.paymentMode = paymentMode;
    }

    const index = records.findIndex(
        record => record.id === original.id
    );

    if (index === -1) return;

    const oldRecord = records[index];
    records[index] = updated;

    try {
        saveData();
    } catch (error) {
        records[index] = oldRecord;
        alert("Could not save the changes.");
        return;
    }

    updateDashboard();
    alert("Transaction updated successfully.");
}

function deleteTransaction(item) {
    const isIncome = item.type === "income";

    const confirmed = confirm(
        `Delete this ${isIncome ? "income" : "expense"} of ${formatMoney(item.amount)}?`
    );

    if (!confirmed) return;

    const previousRecords = isIncome ? [...incomes] : [...expenses];

    if (isIncome) {
        incomes = incomes.filter(record => record.id !== item.id);
    } else {
        expenses = expenses.filter(record => record.id !== item.id);
    }

    try {
        saveData();
    } catch (error) {
        if (isIncome) {
            incomes = previousRecords;
        } else {
            expenses = previousRecords;
        }

        alert("Could not delete the transaction.");
        return;
    }

    updateDashboard();
}


document.getElementById("addFixedExpense").addEventListener("click", () => {
    const name = fixedNameInput.value.trim();
    const amount = Number(fixedAmountInput.value);
    const dueDate = fixedDueDateInput.value;

    if (!name) {
        alert("Enter an expense name.");
        return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Enter a valid amount.");
        return;
    }

    if (!validTransactionDate(dueDate)) {
        alert("Select a valid due date.");
        return;
    }

    const item = {
        id: Date.now(),
        name,
        amount,
        dueDate,
        paid: false
    };

    fixedExpenses.push(item);

    try {
        saveFixedExpenses();
    } catch (error) {
        fixedExpenses.pop();
        alert("Could not save upcoming expense.");
        return;
    }

    fixedNameInput.value = "";
    fixedAmountInput.value = "";
    fixedDueDateInput.value = todayString();

    updateDashboard();
});

function displayFixedExpenses() {
    const list = document.getElementById("fixedExpenseList");
    list.innerHTML = "";

    const pending = fixedExpenses
        .filter(item => !item.paid)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

    if (pending.length === 0) {
        list.textContent = "No upcoming expenses.";
        return;
    }

    pending.forEach(item => {
        const row = document.createElement("div");
        row.className = "fixed-item";

        const header = document.createElement("div");
        header.className = "fixed-item-header";

        const details = document.createElement("div");

        const name = document.createElement("strong");
        name.textContent = item.name;

        const date = document.createElement("small");
        date.textContent = `Due: ${formatDate(item.dueDate)}`;

        details.append(name, date);

        const amount = document.createElement("strong");
        amount.textContent = formatMoney(item.amount);

        header.append(details, amount);

        const actions = document.createElement("div");
        actions.className = "fixed-actions";

        const paidButton = document.createElement("button");
        paidButton.textContent = "Mark Paid";
        paidButton.className = "paid-button";
        paidButton.addEventListener("click", () => {
            markFixedExpensePaid(item.id);
        });

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.className = "fixed-edit-button";
        editButton.addEventListener("click", () => {
            editFixedExpense(item.id);
        });

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "fixed-delete-button";
        deleteButton.addEventListener("click", () => {
            deleteFixedExpense(item.id);
        });

        actions.append(paidButton, editButton, deleteButton);
        row.append(header, actions);
        list.appendChild(row);
    });
}

function markFixedExpensePaid(id) {
    const item = fixedExpenses.find(record => record.id === id);
    if (!item || item.paid) return;

    const confirmed = confirm(
        `Mark ${item.name} (${formatMoney(item.amount)}) as paid and add it to expenses?`
    );

    if (!confirmed) return;

    const now = new Date();
    const transactionId = Date.now();

    const expense = {
        id: transactionId,
        amount: item.amount,
        category: "Bills",
        month: currentMonth(),
        date: now.toLocaleDateString("en-IN"),
        dateISO: todayString(),
        paymentMode: "Other",
        note: item.name,
        fixedExpenseId: id
    };

    // Save both records together in one localStorage key.
    // This avoids a partial update if saving fails.
    const updatedFixed = fixedExpenses.map(record =>
        record.id === id
            ? { ...record, paid: true, paidTransactionId: transactionId }
            : record
    );

    const updatedExpenses = [...expenses, expense];

    try {
        localStorage.setItem(
            "finance-fixed-payment-pending",
            JSON.stringify({
                fixedExpenses: updatedFixed,
                expenses: updatedExpenses
            })
        );

        localStorage.setItem(
            expenseStorageKey,
            JSON.stringify(updatedExpenses)
        );

        localStorage.setItem(
            fixedStorageKey,
            JSON.stringify(updatedFixed)
        );

        localStorage.removeItem("finance-fixed-payment-pending");

        expenses = updatedExpenses;
        fixedExpenses = updatedFixed;

        updateDashboard();
    } catch (error) {
        alert("Payment could not be saved completely. Please do not retry yet; check your records first.");
    }
}

function editFixedExpense(id) {
    const item = fixedExpenses.find(record => record.id === id);
    if (!item || item.paid) return;

    const name = prompt("Expense name:", item.name);
    if (name === null) return;

    if (!name.trim()) {
        alert("Name cannot be empty.");
        return;
    }

    const amountInput = prompt("Amount (₹):", item.amount);
    if (amountInput === null) return;

    const amount = Number(amountInput);

    if (!amountInput.trim() || !Number.isFinite(amount) || amount <= 0) {
        alert("Enter a valid amount.");
        return;
    }

    const dueDate = prompt(
        "Due date (YYYY-MM-DD):",
        item.dueDate
    );

    if (dueDate === null) return;

    if (!validTransactionDate(dueDate)) {
        alert("Enter a valid due date.");
        return;
    }

    const previous = { ...item };

    item.name = name.trim();
    item.amount = amount;
    item.dueDate = dueDate;

    try {
        saveFixedExpenses();
    } catch (error) {
        Object.assign(item, previous);
        alert("Could not save changes.");
        return;
    }

    updateDashboard();
}

function deleteFixedExpense(id) {
    const item = fixedExpenses.find(record => record.id === id);
    if (!item || item.paid) return;

    if (!confirm(`Delete upcoming expense "${item.name}"?`)) {
        return;
    }

    const previous = [...fixedExpenses];
    fixedExpenses = fixedExpenses.filter(record => record.id !== id);

    try {
        saveFixedExpenses();
    } catch (error) {
        fixedExpenses = previous;
        alert("Could not delete upcoming expense.");
        return;
    }

    updateDashboard();
}


function validateBackup(data) {
    if (!data || typeof data !== "object" ||
        Array.isArray(data) ||
        data.app !== "Personal Finance Tracker" ||
        ![1, 2].includes(data.version) ||
        !data.budgets ||
        typeof data.budgets !== "object" ||
        Array.isArray(data.budgets) ||
        !Array.isArray(data.incomes) ||
        !Array.isArray(data.expenses) ||
        !Array.isArray(data.fixedExpenses) ||
        (data.version === 2 &&
            (!Array.isArray(data.loans) ||
             !Array.isArray(data.loanRepayments)))) {
        return false;
    }

    const validMoney = value =>
        typeof value === "number" &&
        Number.isFinite(value) &&
        value > 0;

    const validRecord = item =>
        item && typeof item === "object" &&
        !Array.isArray(item) &&
        Number.isSafeInteger(item.id) &&
        typeof item.category === "string" &&
        item.category.trim().length > 0 &&
        validMoney(item.amount) &&
        typeof item.month === "string" &&
        /^\d{4}-(0[1-9]|1[0-2])$/.test(item.month) &&
        typeof item.date === "string" &&
        (item.dateISO === undefined ||
         validTransactionDate(item.dateISO));

    const validFixed = item =>
        item && typeof item === "object" &&
        !Array.isArray(item) &&
        Number.isSafeInteger(item.id) &&
        typeof item.name === "string" &&
        item.name.trim().length > 0 &&
        validMoney(item.amount) &&
        validTransactionDate(item.dueDate) &&
        typeof item.paid === "boolean";

    const validBudgets = Object.entries(data.budgets)
        .every(([key, value]) =>
            /^finance-budget-\d{4}-(0[1-9]|1[0-2])$/.test(key) &&
            typeof value === "string" &&
            value.trim() !== "" &&
            Number.isFinite(Number(value)) &&
            Number(value) > 0
        );

    const validLoan = item =>
        item && typeof item === "object" && !Array.isArray(item) &&
        Number.isSafeInteger(item.id) &&
        typeof item.person === "string" && item.person.trim().length > 0 &&
        ["lent", "borrowed"].includes(item.direction) &&
        validMoney(item.amount) &&
        validTransactionDate(item.date) &&
        (item.dueDate === "" || validTransactionDate(item.dueDate)) &&
        typeof item.note === "string";

    const validRepayment = item =>
        item && typeof item === "object" && !Array.isArray(item) &&
        Number.isSafeInteger(item.id) && Number.isSafeInteger(item.loanId) &&
        validMoney(item.amount) && validTransactionDate(item.date) &&
        typeof item.note === "string";

    const backupLoans = data.loans || [];
    const backupRepayments = data.loanRepayments || [];
    const loanIds = new Set(backupLoans.map(item => item.id));
    const uniqueIds = records =>
        new Set(records.map(item => item.id)).size === records.length;

    return validBudgets &&
        data.incomes.every(validRecord) &&
        data.expenses.every(validRecord) &&
        data.fixedExpenses.every(validFixed) &&
        backupLoans.every(validLoan) &&
        backupRepayments.every(validRepayment) &&
        backupRepayments.every(item => loanIds.has(item.loanId)) &&
        uniqueIds(data.incomes) &&
        uniqueIds(data.expenses) &&
        uniqueIds(data.fixedExpenses) &&
        uniqueIds(backupLoans) &&
        uniqueIds(backupRepayments);
}

function createSafetyBackup() {
    const budgets = {};

    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);

        if (key.startsWith("finance-budget-")) {
            budgets[key] = localStorage.getItem(key);
        }
    }

    const data = {
        app: "Personal Finance Tracker",
        version: 2,
        exportedAt: new Date().toISOString(),
        budgets,
        incomes,
        expenses,
        fixedExpenses,
        loans,
        loanRepayments
    };

    const blob = new Blob(
        [JSON.stringify(data, null, 2)],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `finance-safety-backup-${todayString()}.json`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

document.getElementById("restoreBackup").addEventListener("click", async () => {
    const fileInput = document.getElementById("restoreFile");
    const file = fileInput.files[0];

    if (!file) {
        alert("Please select a JSON backup file.");
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        alert("Backup file is too large.");
        return;
    }

    let data;

    try {
        data = JSON.parse(await file.text());
    } catch (error) {
        alert("Invalid JSON file.");
        return;
    }

    if (!validateBackup(data)) {
        alert("Invalid or unsupported backup format. No data changed.");
        return;
    }

    const confirmed = confirm(
        `Restore this backup?\n\n` +
        `Income records: ${data.incomes.length}\n` +
        `Expense records: ${data.expenses.length}\n` +
        `Upcoming expenses: ${data.fixedExpenses.length}\n\n` +
        `Your current records will be replaced.`
    );

    if (!confirmed) return;

    // Save a recoverable copy in browser storage before changes.
    const previous = {};

    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);

        if (key.startsWith("finance-budget-") ||
            key === expenseStorageKey ||
            key === incomeStorageKey ||
            key === fixedStorageKey ||
            key === loanStorageKey ||
            key === loanRepaymentStorageKey) {
            previous[key] = localStorage.getItem(key);
        }
    }

    try {
        localStorage.setItem(
            "finance-restore-safety",
            JSON.stringify(previous)
        );
    } catch (error) {
        alert("Unable to create a browser safety copy. Restore cancelled.");
        return;
    }

    // Download an additional safety backup.
    createSafetyBackup();

    try {
        // Remove old monthly budget keys only.
        Object.keys(previous)
            .filter(key => key.startsWith("finance-budget-"))
            .forEach(key => localStorage.removeItem(key));

        Object.entries(data.budgets).forEach(([key, value]) => {
            localStorage.setItem(key, value);
        });

        localStorage.setItem(
            incomeStorageKey,
            JSON.stringify(data.incomes)
        );

        localStorage.setItem(
            expenseStorageKey,
            JSON.stringify(data.expenses)
        );

        localStorage.setItem(
            fixedStorageKey,
            JSON.stringify(data.fixedExpenses)
        );

        // Version 1 backups predate Borrow & Lend; restore them as empty.
        localStorage.setItem(
            loanStorageKey,
            JSON.stringify(data.loans || [])
        );
        localStorage.setItem(
            loanRepaymentStorageKey,
            JSON.stringify(data.loanRepayments || [])
        );

    } catch (error) {
        // Attempt to recover the previous browser data.
        try {
            Object.keys(data.budgets)
                .forEach(key => localStorage.removeItem(key));

            // Remove new module keys too if they did not exist before restore.
            if (!(loanStorageKey in previous)) localStorage.removeItem(loanStorageKey);
            if (!(loanRepaymentStorageKey in previous)) {
                localStorage.removeItem(loanRepaymentStorageKey);
            }

            Object.entries(previous).forEach(([key, value]) => {
                localStorage.setItem(key, value);
            });
        } catch (recoveryError) {
            alert(
                "Restore failed and automatic recovery was incomplete. " +
                "Do not add transactions. Keep your backup files safe."
            );
            return;
        }

        alert("Restore failed. Previous data recovered.");
        return;
    }

    alert("Backup restored. The app will now reload.");
    location.reload();
});

const reportMonthInput = document.getElementById("reportMonth");

if (!reportMonthInput.value) {
    reportMonthInput.value = currentMonth();
}

function displayMonthlyReport() {
    const month = reportMonthInput.value;

    const monthIncomes = incomes.filter(item => item.month === month);
    const monthExpenses = expenses.filter(item => item.month === month);

    const totalIncome = monthIncomes.reduce(
        (sum, item) => sum + item.amount, 0
    );

    const totalExpenses = monthExpenses.reduce(
        (sum, item) => sum + item.amount, 0
    );

    const budget = Number(
        localStorage.getItem(`finance-budget-${month}`)
    ) || 0;

    const netSavings = totalIncome - totalExpenses;

    const categories = {};

    monthExpenses.forEach(item => {
        categories[item.category] =
            (categories[item.category] || 0) + item.amount;
    });

    const report = document.getElementById("monthlyReport");
    report.innerHTML = "";

    const summary = document.createElement("div");
    summary.className = "report-summary";

    [
        ["Total Income", totalIncome],
        ["Total Expenses", totalExpenses],
        ["Net Savings", netSavings],
        ["Monthly Budget", budget],
        ["Budget Remaining", budget - totalExpenses]
    ].forEach(([label, amount]) => {
        const line = document.createElement("div");
        line.textContent = `${label}: ${formatMoney(amount)}`;
        summary.appendChild(line);
    });

    report.appendChild(summary);

    const heading = document.createElement("h4");
    heading.textContent = "Expenses by Category";
    report.appendChild(heading);

    const sortedCategories = Object.entries(categories)
        .sort((a, b) => b[1] - a[1]);

    if (sortedCategories.length === 0) {
        const empty = document.createElement("p");
        empty.textContent = "No expenses recorded for this month.";
        report.appendChild(empty);
    }

    sortedCategories.forEach(([category, amount]) => {
        const row = document.createElement("div");
        row.className = "report-category";

        const name = document.createElement("span");
        name.textContent = category;

        const value = document.createElement("strong");
        value.textContent = formatMoney(amount);

        row.append(name, value);
        report.appendChild(row);
    });
}

reportMonthInput.addEventListener("change", displayMonthlyReport);
displayMonthlyReport();


// ---------------- Borrow & Lend ----------------
const loanDirectionInput = document.getElementById("loanDirection");
const loanPersonInput = document.getElementById("loanPerson");
const loanAmountInput = document.getElementById("loanAmount");
const loanDateInput = document.getElementById("loanDate");
const loanDueDateInput = document.getElementById("loanDueDate");
const loanNoteInput = document.getElementById("loanNote");
const loanFilterInput = document.getElementById("loanFilter");

loanDateInput.value = todayString();

function saveLoans() {
    const previousLoans = localStorage.getItem(loanStorageKey);
    const previousRepayments = localStorage.getItem(loanRepaymentStorageKey);

    try {
        localStorage.setItem(loanStorageKey, JSON.stringify(loans));
        localStorage.setItem(
            loanRepaymentStorageKey,
            JSON.stringify(loanRepayments)
        );
    } catch (error) {
        // Keep the two related records in sync if either write fails.
        if (previousLoans === null) localStorage.removeItem(loanStorageKey);
        else localStorage.setItem(loanStorageKey, previousLoans);

        if (previousRepayments === null) localStorage.removeItem(loanRepaymentStorageKey);
        else localStorage.setItem(loanRepaymentStorageKey, previousRepayments);
        throw error;
    }
}

function getLoanRepaid(loanId) {
    return loanRepayments
        .filter(item => item.loanId === loanId)
        .reduce((sum, item) => sum + item.amount, 0);
}

function getLoanOutstanding(loan) {
    return Math.max(0, Number((loan.amount - getLoanRepaid(loan.id)).toFixed(2)));
}

function renderLoans() {
    const toReceive = loans
        .filter(item => item.direction === "lent")
        .reduce((sum, item) => sum + getLoanOutstanding(item), 0);
    const toPay = loans
        .filter(item => item.direction === "borrowed")
        .reduce((sum, item) => sum + getLoanOutstanding(item), 0);

    document.getElementById("loanToReceive").textContent = formatMoney(toReceive);
    document.getElementById("loanToPay").textContent = formatMoney(toPay);

    const filter = loanFilterInput.value;
    const list = document.getElementById("loanList");
    list.replaceChildren();

    const visibleLoans = [...loans].sort((a, b) =>
        b.date.localeCompare(a.date) || b.id - a.id
    ).filter(loan => {
        const remaining = getLoanOutstanding(loan);
        if (filter === "lent" || filter === "borrowed") {
            return loan.direction === filter;
        }
        if (filter === "pending") return remaining > 0;
        if (filter === "settled") return remaining === 0;
        return true;
    });

    if (!visibleLoans.length) {
        const empty = document.createElement("p");
        empty.className = "loan-empty";
        empty.textContent = "No records found.";
        list.appendChild(empty);
        return;
    }

    visibleLoans.forEach(loan => {
        const repaid = getLoanRepaid(loan.id);
        const remaining = getLoanOutstanding(loan);
        const card = document.createElement("article");
        card.className = "loan-card";

        const top = document.createElement("div");
        top.className = "loan-card-top";
        const title = document.createElement("strong");
        title.textContent = loan.person;
        const tag = document.createElement("span");
        tag.className = `loan-tag ${loan.direction}`;
        tag.textContent = loan.direction === "lent" ? "I Lent" : "I Borrowed";
        top.append(title, tag);

        const amountLine = document.createElement("p");
        amountLine.className = "loan-amount-line";
        amountLine.textContent = `Original: ${formatMoney(loan.amount)} · Repaid: ${formatMoney(repaid)}`;

        const outstanding = document.createElement("p");
        outstanding.className = "loan-outstanding";
        outstanding.textContent = remaining > 0
            ? `Outstanding: ${formatMoney(remaining)}`
            : "Settled";

        const meta = document.createElement("p");
        meta.className = "loan-meta";
        meta.textContent = `Date: ${formatDate(loan.date)}${loan.dueDate ? ` · Due: ${formatDate(loan.dueDate)}` : ""}`;

        card.append(top, amountLine, outstanding, meta);
        if (loan.note) {
            const note = document.createElement("p");
            note.className = "loan-note";
            note.textContent = loan.note;
            card.appendChild(note);
        }

        const repayments = loanRepayments
            .filter(item => item.loanId === loan.id)
            .sort((a, b) => b.date.localeCompare(a.date));
        if (repayments.length) {
            const history = document.createElement("details");
            history.className = "loan-repayment-history";
            const summary = document.createElement("summary");
            summary.textContent = `Repayment history (${repayments.length})`;
            history.appendChild(summary);
            repayments.forEach(item => {
                const line = document.createElement("p");
                line.textContent = `${formatDate(item.date)} · ${formatMoney(item.amount)}${item.note ? ` · ${item.note}` : ""}`;
                history.appendChild(line);
            });
            card.appendChild(history);
        }

        if (remaining > 0) {
            const repayButton = document.createElement("button");
            repayButton.type = "button";
            repayButton.className = "loan-repay-button";
            repayButton.textContent = loan.direction === "lent"
                ? "Record money received"
                : "Record repayment";
            repayButton.addEventListener("click", () => recordLoanRepayment(loan));
            card.appendChild(repayButton);
        }

        list.appendChild(card);
    });
}

function recordLoanRepayment(loan) {
    const remaining = getLoanOutstanding(loan);
    const rawAmount = prompt(
        `Outstanding: ${formatMoney(remaining)}\nEnter repayment amount (₹):`
    );
    if (rawAmount === null) return;

    const amount = Number(rawAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Enter a valid repayment amount.");
        return;
    }
    if (amount > remaining + 0.000001) {
        alert(`Repayment cannot exceed the outstanding amount of ${formatMoney(remaining)}.`);
        return;
    }

    const repayment = {
        id: Date.now(),
        loanId: loan.id,
        amount: Number(amount.toFixed(2)),
        date: todayString(),
        note: ""
    };
    loanRepayments.push(repayment);
    try {
        saveLoans();
    } catch (error) {
        loanRepayments.pop();
        alert("Could not save repayment. Please check available browser storage.");
        return;
    }
    renderLoans();
}

document.getElementById("addLoan").addEventListener("click", () => {
    const person = loanPersonInput.value.trim();
    const amount = Number(loanAmountInput.value);
    const date = loanDateInput.value;
    const dueDate = loanDueDateInput.value;

    if (!person) {
        alert("Please enter the person's name.");
        loanPersonInput.focus();
        return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Please enter a valid amount.");
        loanAmountInput.focus();
        return;
    }
    if (!validTransactionDate(date)) {
        alert("Please select a valid transaction date.");
        return;
    }
    if (dueDate && (!validTransactionDate(dueDate) || dueDate < date)) {
        alert("Due date must be valid and cannot be earlier than the transaction date.");
        return;
    }

    const record = {
        id: Date.now(),
        person,
        direction: loanDirectionInput.value,
        amount: Number(amount.toFixed(2)),
        date,
        dueDate,
        note: loanNoteInput.value.trim()
    };

    loans.push(record);
    try {
        saveLoans();
    } catch (error) {
        loans.pop();
        alert("Could not save record. Please check available browser storage.");
        return;
    }

    loanPersonInput.value = "";
    loanAmountInput.value = "";
    loanDateInput.value = todayString();
    loanDueDateInput.value = "";
    loanNoteInput.value = "";
    renderLoans();
    loanPersonInput.focus();
});

loanFilterInput.addEventListener("change", renderLoans);
renderLoans();

function setupTabs() {
    const app = document.querySelector(".app");
    const nav = document.querySelector(".bottom-nav");

    const tabs = {
        home: ["budget-section", "dashboard"],
        add: ["entry-section"],
        reports: ["report-section", "history-section"],
        shared: ["loans-section"],
        more: ["fixed-section", "backup-section"]
    };

    const pages = {};

    Object.keys(tabs).forEach(tab => {
        const page = document.createElement("div");
        page.id = `tab-${tab}`;
        page.className = "tab-page";
        pages[tab] = page;
        app.insertBefore(page, nav);
    });

    Object.entries(tabs).forEach(([tab, classes]) => {
        classes.forEach(className => {
            document.querySelectorAll(
                `.app > section.${className}`
            ).forEach(section => {
                pages[tab].appendChild(section);
            });
        });
    });

    function openTab(tab) {
        Object.entries(pages).forEach(([name, page]) => {
            page.classList.toggle("active", name === tab);
        });

        document.querySelectorAll(".nav-btn").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.tab === tab
            );
        });

        window.scrollTo(0, 0);
    }

    document.querySelectorAll(".nav-btn").forEach(button => {
        button.addEventListener("click", () => {
            openTab(button.dataset.tab);
        });
    });

    openTab("add");
}

setupTabs();




