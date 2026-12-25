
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

var reportReady = false;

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
    if (reportReady) displayFinancialReport();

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
        version: 3,
        exportedAt: new Date().toISOString(),
        budgets,
        incomes,
        expenses,
        fixedExpenses,
        loans,
        loanRepayments,
        groups,
        groupExpenses,
        groupSettlements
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
        ![1, 2, 3].includes(data.version) ||
        !data.budgets ||
        typeof data.budgets !== "object" ||
        Array.isArray(data.budgets) ||
        !Array.isArray(data.incomes) ||
        !Array.isArray(data.expenses) ||
        !Array.isArray(data.fixedExpenses) ||
        (data.version >= 2 &&
            (!Array.isArray(data.loans) ||
             !Array.isArray(data.loanRepayments)))) {
        return false;
    }

    if (data.version === 3 &&
        (!Array.isArray(data.groups) || !Array.isArray(data.groupExpenses) ||
         !Array.isArray(data.groupSettlements))) return false;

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

    const validGroup = item => item && typeof item === "object" && !Array.isArray(item) &&
        Number.isSafeInteger(item.id) && typeof item.name === "string" && item.name.trim() &&
        Array.isArray(item.members) && item.members.length >= 1 && item.members.length <= 100 &&
        item.members.every(name => typeof name === "string" && name.trim()) &&
        item.members[0] === "You" && new Set(item.members).size === item.members.length;
    const validGroupExpense = item => item && typeof item === "object" && !Array.isArray(item) &&
        Number.isSafeInteger(item.id) && Number.isSafeInteger(item.groupId) &&
        typeof item.description === "string" && item.description.trim() &&
        validMoney(item.amount) && validTransactionDate(item.date) &&
        typeof item.paidBy === "string" && item.paidBy.trim() &&
        item.shares && typeof item.shares === "object" && !Array.isArray(item.shares) &&
        Object.keys(item.shares).length > 0 &&
        Object.values(item.shares).every(value => typeof value === "number" && Number.isFinite(value) && value >= 0) &&
        Math.abs(Object.values(item.shares).reduce((a,b)=>a+b,0) - item.amount) < 0.011;
    const validGroupSettlement = item => item && typeof item === "object" && !Array.isArray(item) &&
        Number.isSafeInteger(item.id) && Number.isSafeInteger(item.groupId) &&
        typeof item.from === "string" && item.from.trim() && typeof item.to === "string" &&
        item.to.trim() && item.from !== item.to && validMoney(item.amount) && validTransactionDate(item.date);

    const backupGroups = data.groups || [];
    const backupGroupExpenses = data.groupExpenses || [];
    const backupGroupSettlements = data.groupSettlements || [];
    const groupIds = new Set(backupGroups.map(item => item.id));
    const groupById = new Map(backupGroups.map(item => [item.id, item]));
    const groupExpenseValid = backupGroupExpenses.every(item => {
        const group = groupById.get(item.groupId);
        return validGroupExpense(item) && group && group.members.includes(item.paidBy) &&
            Object.keys(item.shares).every(name => group.members.includes(name));
    });
    const groupSettlementValid = backupGroupSettlements.every(item => {
        const group = groupById.get(item.groupId);
        return validGroupSettlement(item) && group && group.members.includes(item.from) && group.members.includes(item.to);
    });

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
        uniqueIds(backupRepayments) &&
        backupGroups.every(validGroup) && groupExpenseValid && groupSettlementValid &&
        uniqueIds(backupGroups) && uniqueIds(backupGroupExpenses) && uniqueIds(backupGroupSettlements) &&
        backupGroupExpenses.every(item => groupIds.has(item.groupId)) &&
        backupGroupSettlements.every(item => groupIds.has(item.groupId));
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
        version: 3,
        exportedAt: new Date().toISOString(),
        budgets,
        incomes,
        expenses,
        fixedExpenses,
        loans,
        loanRepayments,
        groups,
        groupExpenses,
        groupSettlements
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
            key === loanRepaymentStorageKey ||
            key === groupStorageKey || key === groupExpenseStorageKey ||
            key === groupSettlementStorageKey) {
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
        localStorage.setItem(groupStorageKey, JSON.stringify(data.groups || []));
        localStorage.setItem(groupExpenseStorageKey, JSON.stringify(data.groupExpenses || []));
        localStorage.setItem(groupSettlementStorageKey, JSON.stringify(data.groupSettlements || []));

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
            [groupStorageKey, groupExpenseStorageKey, groupSettlementStorageKey].forEach(key => {
                if (!(key in previous)) localStorage.removeItem(key);
            });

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
const reportWeekDateInput = document.getElementById("reportWeekDate");
const reportMonthlyBtn = document.getElementById("reportMonthlyBtn");
const reportWeeklyBtn = document.getElementById("reportWeeklyBtn");
const reportDateLabel = document.getElementById("reportDateLabel");
let reportMode = "monthly";

if (!reportMonthInput.value) reportMonthInput.value = currentMonth();
reportWeekDateInput.value = todayString();

function reportTransactionDate(item) {
    if (item.dateISO && validTransactionDate(item.dateISO)) return item.dateISO;
    if (item.date && /^\d{2}\/\d{2}\/\d{4}$/.test(item.date)) {
        const [day, month, year] = item.date.split("/");
        return `${year}-${month}-${day}`;
    }
    return "";
}

function shiftReportDate(date, days) {
    const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    result.setDate(result.getDate() + days);
    return result;
}

function isoFromDate(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function displayFinancialReport() {
    const report = document.getElementById("monthlyReport");
    report.innerHTML = "";

    let startDate;
    let endDate;
    let periodLabel;
    let budget = 0;

    if (reportMode === "monthly") {
        const selected = reportMonthInput.value || currentMonth();
        const [year, month] = selected.split("-").map(Number);
        startDate = new Date(year, month - 1, 1);
        endDate = new Date(year, month, 0);
        periodLabel = startDate.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
        budget = Number(localStorage.getItem(`finance-budget-${selected}`)) || 0;
    } else {
        const selected = reportWeekDateInput.value || todayString();
        const [year, month, day] = selected.split("-").map(Number);
        const chosenDate = new Date(year, month - 1, day);
        const mondayOffset = (chosenDate.getDay() + 6) % 7;
        startDate = shiftReportDate(chosenDate, -mondayOffset);
        endDate = shiftReportDate(startDate, 6);
        periodLabel = `${startDate.toLocaleDateString("en-IN", { day: "numeric", month: "short" })} – ${endDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`;
    }

    const startISO = isoFromDate(startDate);
    const endISO = isoFromDate(endDate);
    const inPeriod = item => {
        const date = reportTransactionDate(item);
        return date && date >= startISO && date <= endISO;
    };
    const periodIncomes = incomes.filter(inPeriod);
    const periodExpenses = expenses.filter(inPeriod);
    const totalIncome = periodIncomes.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const totalExpenses = periodExpenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const net = totalIncome - totalExpenses;
    const remaining = budget - totalExpenses;

    const period = document.createElement("div");
    period.className = "report-period-caption";
    period.textContent = periodLabel;
    report.appendChild(period);

    const cards = document.createElement("div");
    cards.className = "report-metric-grid";
    [
        ["Income", totalIncome, "income"],
        ["Expenses", totalExpenses, "expense"],
        ["Net balance", net, net >= 0 ? "positive" : "negative"]
    ].forEach(([label, amount, type]) => {
        const card = document.createElement("div");
        card.className = `report-metric ${type}`;
        const name = document.createElement("span");
        name.textContent = label;
        const value = document.createElement("strong");
        value.textContent = formatMoney(amount);
        card.append(name, value);
        cards.appendChild(card);
    });
    report.appendChild(cards);

    const flow = document.createElement("div");
    flow.className = "report-flow-card";
    const flowTitle = document.createElement("div");
    flowTitle.className = "report-section-title";
    flowTitle.textContent = "Income vs expenses";
    const flowNumbers = document.createElement("div");
    flowNumbers.className = "report-flow-labels";
    const incomeLabel = document.createElement("span");
    incomeLabel.textContent = `Income ${formatMoney(totalIncome)}`;
    const expenseLabel = document.createElement("span");
    expenseLabel.textContent = `Expenses ${formatMoney(totalExpenses)}`;
    flowNumbers.append(incomeLabel, expenseLabel);
    const flowTrack = document.createElement("div");
    flowTrack.className = "report-flow-track";
    const incomePart = document.createElement("div");
    incomePart.className = "report-flow-income";
    const expensePart = document.createElement("div");
    expensePart.className = "report-flow-expense";
    const totalFlow = totalIncome + totalExpenses;
    incomePart.style.width = `${totalFlow ? totalIncome / totalFlow * 100 : 0}%`;
    expensePart.style.width = `${totalFlow ? totalExpenses / totalFlow * 100 : 0}%`;
    flowTrack.append(incomePart, expensePart);
    flow.append(flowTitle, flowNumbers, flowTrack);
    if (reportMode === "monthly") {
        const budgetLine = document.createElement("div");
        budgetLine.className = "report-budget-line";
        budgetLine.textContent = budget > 0
            ? `Budget remaining: ${formatMoney(remaining)} of ${formatMoney(budget)}`
            : "No monthly budget set for this month.";
        flow.appendChild(budgetLine);
    }
    report.appendChild(flow);

    const categoryTotals = {};
    periodExpenses.forEach(item => {
        const category = item.category || "Other";
        categoryTotals[category] = (categoryTotals[category] || 0) + Number(item.amount || 0);
    });
    const sorted = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
    const categorySection = document.createElement("div");
    categorySection.className = "report-category-section";
    const categoryHeading = document.createElement("div");
    categoryHeading.className = "report-section-title";
    categoryHeading.textContent = "Spending by category";
    categorySection.appendChild(categoryHeading);

    if (!sorted.length) {
        const empty = document.createElement("p");
        empty.className = "report-empty";
        empty.textContent = "No expenses recorded for this period yet.";
        categorySection.appendChild(empty);
    } else {
        sorted.forEach(([category, amount]) => {
            const row = document.createElement("div");
            row.className = "report-category-item";
            const top = document.createElement("div");
            top.className = "report-category-top";
            const name = document.createElement("span");
            name.textContent = category;
            const value = document.createElement("strong");
            value.textContent = `${formatMoney(amount)} · ${Math.round(amount / totalExpenses * 100)}%`;
            top.append(name, value);
            const track = document.createElement("div");
            track.className = "report-category-track";
            const fill = document.createElement("div");
            fill.className = "report-category-fill";
            fill.style.width = `${totalExpenses ? amount / totalExpenses * 100 : 0}%`;
            track.appendChild(fill);
            row.append(top, track);
            categorySection.appendChild(row);
        });
    }
    report.appendChild(categorySection);
}

function setReportMode(mode) {
    reportMode = mode;
    const monthly = mode === "monthly";
    reportMonthInput.hidden = !monthly;
    reportWeekDateInput.hidden = monthly;
    reportDateLabel.textContent = monthly ? "Select month" : "Choose any date in the week";
    reportMonthlyBtn.classList.toggle("active", monthly);
    reportWeeklyBtn.classList.toggle("active", !monthly);
    displayFinancialReport();
}

reportMonthlyBtn.addEventListener("click", () => setReportMode("monthly"));
reportWeeklyBtn.addEventListener("click", () => setReportMode("weekly"));
reportMonthInput.addEventListener("change", displayFinancialReport);
reportWeekDateInput.addEventListener("change", displayFinancialReport);
displayFinancialReport();
reportReady = true;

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


// Group Expenses module: all data stays local to this browser/device.
const groupStorageKey = "finance-groups";
const groupExpenseStorageKey = "finance-group-expenses";
const groupSettlementStorageKey = "finance-group-settlements";
let groups = JSON.parse(localStorage.getItem(groupStorageKey) || "[]");
let groupExpenses = JSON.parse(localStorage.getItem(groupExpenseStorageKey) || "[]");
let groupSettlements = JSON.parse(localStorage.getItem(groupSettlementStorageKey) || "[]");
const groupNameInput = document.getElementById("groupName");
const groupMembersInput = document.getElementById("groupMembers");
const groupSelect = document.getElementById("groupSelect");
const groupExpenseDate = document.getElementById("groupExpenseDate");
const groupPaidBy = document.getElementById("groupPaidBy");
const groupParticipants = document.getElementById("groupParticipants");
groupExpenseDate.value = todayString();

function saveGroups() {
    const keys = [groupStorageKey, groupExpenseStorageKey, groupSettlementStorageKey];
    const old = keys.map(key => localStorage.getItem(key));
    try {
        localStorage.setItem(groupStorageKey, JSON.stringify(groups));
        localStorage.setItem(groupExpenseStorageKey, JSON.stringify(groupExpenses));
        localStorage.setItem(groupSettlementStorageKey, JSON.stringify(groupSettlements));
    } catch (error) {
        keys.forEach((key, i) => old[i] === null ? localStorage.removeItem(key) : localStorage.setItem(key, old[i]));
        throw error;
    }
}

function selectedGroup() { return groups.find(group => group.id === Number(groupSelect.value)); }

function populateGroupPeople(group) {
    groupPaidBy.replaceChildren();
    groupParticipants.replaceChildren();
    group.members.forEach((person, index) => {
        const option = document.createElement("option");
        option.value = person; option.textContent = person; groupPaidBy.appendChild(option);
        const label = document.createElement("label");
        label.className = "group-person-option";
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox"; checkbox.value = person; checkbox.checked = true;
        checkbox.className = "group-person-check";
        label.append(checkbox, document.createTextNode(person));
        groupParticipants.appendChild(label);
    });
}

function groupBalances(group) {
    const balances = Object.fromEntries(group.members.map(name => [name, 0]));
    groupExpenses.filter(item => item.groupId === group.id).forEach(item => {
        balances[item.paidBy] += item.amount;
        Object.entries(item.shares).forEach(([name, share]) => { balances[name] -= share; });
    });
    groupSettlements.filter(item => item.groupId === group.id).forEach(item => {
        balances[item.from] += item.amount;
        balances[item.to] -= item.amount;
    });
    Object.keys(balances).forEach(name => balances[name] = Number(balances[name].toFixed(2)));
    return balances;
}

function settlementPlan(balances) {
    const debtors = Object.entries(balances).filter(([,v]) => v < -0.009).map(([name,v])=>({name,amount:-v}));
    const creditors = Object.entries(balances).filter(([,v]) => v > 0.009).map(([name,v])=>({name,amount:v}));
    const plan = []; let i=0, j=0;
    while (i<debtors.length && j<creditors.length) {
        const amount = Number(Math.min(debtors[i].amount, creditors[j].amount).toFixed(2));
        if (amount > 0) plan.push({from:debtors[i].name,to:creditors[j].name,amount});
        debtors[i].amount = Number((debtors[i].amount-amount).toFixed(2));
        creditors[j].amount = Number((creditors[j].amount-amount).toFixed(2));
        if (debtors[i].amount < 0.01) i++;
        if (creditors[j].amount < 0.01) j++;
    }
    return plan;
}

function renderGroups() {
    const previous = groupSelect.value;
    groupSelect.replaceChildren(new Option("Select a group", ""));
    groups.slice().sort((a,b)=>a.name.localeCompare(b.name)).forEach(group => groupSelect.add(new Option(group.name, String(group.id))));
    if (groups.some(group=>String(group.id)===previous)) groupSelect.value = previous;
    const group = selectedGroup();
    const form = document.getElementById("groupExpenseForm");
    form.hidden = !group;
    document.getElementById("groupOverview").replaceChildren();
    document.getElementById("groupExpenseList").replaceChildren();
    document.getElementById("groupBalances").replaceChildren();
    document.getElementById("groupSettlements").replaceChildren();
    if (!group) return;
    populateGroupPeople(group);
    const overview = document.createElement("p"); overview.className="group-help";
    overview.textContent = `Participants: ${group.members.join(", ")}`;
    document.getElementById("groupOverview").appendChild(overview);

    const expenses = groupExpenses.filter(item=>item.groupId===group.id).sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);
    const expenseWrap = document.getElementById("groupExpenseList");
    const expenseTitle = document.createElement("h4"); expenseTitle.textContent = `Expenses (${expenses.length})`; expenseWrap.appendChild(expenseTitle);
    if (!expenses.length) { const empty=document.createElement("p"); empty.className="group-help"; empty.textContent="No group expenses added yet."; expenseWrap.appendChild(empty); }
    expenses.forEach(item=>{
        const card=document.createElement("article"); card.className="group-expense-card";
        const title=document.createElement("strong"); title.textContent=item.description;
        const amount=document.createElement("p"); amount.textContent=`${formatMoney(item.amount)} · Paid by ${item.paidBy}`;
        const details=document.createElement("p"); details.className="group-help"; details.textContent=`${formatDate(item.date)} · ${Object.entries(item.shares).map(([n,v])=>`${n}: ${formatMoney(v)}`).join(" | ")}`;
        card.append(title,amount,details); expenseWrap.appendChild(card);
    });

    const balances=groupBalances(group);
    const balanceWrap=document.getElementById("groupBalances");
    const balanceTitle=document.createElement("h4"); balanceTitle.textContent="Current Balances"; balanceWrap.appendChild(balanceTitle);
    Object.entries(balances).forEach(([name,value])=>{
        const line=document.createElement("p"); line.className="group-balance-line";
        line.textContent = value > 0.009 ? `${name} should receive ${formatMoney(value)}` : value < -0.009 ? `${name} should pay ${formatMoney(-value)}` : `${name}: Settled`;
        balanceWrap.appendChild(line);
    });
    const plan=settlementPlan(balances); const settlementWrap=document.getElementById("groupSettlements");
    const settlementTitle=document.createElement("h4"); settlementTitle.textContent="Suggested Settlements"; settlementWrap.appendChild(settlementTitle);
    if (!plan.length) { const done=document.createElement("p"); done.className="group-help"; done.textContent="All balances are settled."; settlementWrap.appendChild(done); }
    plan.forEach(item=>{
        const row=document.createElement("div"); row.className="group-settlement-row";
        const label=document.createElement("span"); label.textContent=`${item.from} pays ${item.to} ${formatMoney(item.amount)}`;
        const button=document.createElement("button"); button.type="button"; button.textContent="Record paid";
        button.addEventListener("click",()=>{
            if(!confirm(`Record that ${item.from} paid ${item.to} ${formatMoney(item.amount)}?`)) return;
            groupSettlements.push({id:Date.now(),groupId:group.id,from:item.from,to:item.to,amount:item.amount,date:todayString()});
            try { saveGroups(); renderGroups(); } catch(error) { groupSettlements.pop(); alert("Could not save settlement. Please check available browser storage."); }
        });
        row.append(label,button); settlementWrap.appendChild(row);
    });
}

document.getElementById("createGroup").addEventListener("click",()=>{
    const name=groupNameInput.value.trim();
    const names=groupMembersInput.value.split(",").map(v=>v.trim()).filter(Boolean);
    if(!name){alert("Enter a group or trip name.");groupNameInput.focus();return;}
    if(names.some(v=>v.length>60) || names.length>99){alert("Each participant name must be 60 characters or fewer, with up to 99 friends.");return;}
    const members=["You",...names.filter(v=>v.toLowerCase()!=="you")];
    const unique=members.filter((v,i,a)=>a.findIndex(x=>x.toLowerCase()===v.toLowerCase())===i);
    if(unique.length<2){alert("Add at least one friend. You are included automatically.");groupMembersInput.focus();return;}
    if(groups.some(g=>g.name.toLowerCase()===name.toLowerCase())){alert("A group with this name already exists.");return;}
    const group={id:Date.now(),name,members:unique}; groups.push(group);
    try{saveGroups();groupNameInput.value="";groupMembersInput.value="";groupSelect.value=String(group.id);renderGroups();}
    catch(error){groups.pop();alert("Could not save group. Please check available browser storage.");}
});

groupSelect.addEventListener("change",renderGroups);

document.getElementById("addGroupExpense").addEventListener("click",()=>{
    const group=selectedGroup(); if(!group)return;
    const description=document.getElementById("groupExpenseDescription").value.trim();
    const amount=Number(document.getElementById("groupExpenseAmount").value);
    const date=groupExpenseDate.value; const paidBy=groupPaidBy.value;
    const participants=[...groupParticipants.querySelectorAll("input:checked")].map(el=>el.value);
    if(!description){alert("Enter an expense description.");return;}
    if(!Number.isFinite(amount)||amount<=0){alert("Enter a valid expense amount.");return;}
    if(!validTransactionDate(date)){alert("Select a valid expense date.");return;}
    if(!participants.length){alert("Select at least one participant for this expense.");return;}
    const total=Number(amount.toFixed(2)); const shares={};
    if(document.getElementById("groupSplitType").value==="equal"){
        const base=Math.floor((total/participants.length)*100)/100;
        let remainder=Math.round((total-base*participants.length)*100);
        participants.forEach(person=>{shares[person]=base+(remainder>0?0.01:0);if(remainder>0)remainder--;});
    } else {
        let sum=0;
        for(const person of participants){
            const raw=prompt(`Enter ${person}'s share in ₹ (total ${formatMoney(total)}):`);
            if(raw===null)return;
            const share=Number(raw);
            if(!Number.isFinite(share)||share<0){alert("Enter a valid non-negative share for each participant.");return;}
            shares[person]=Number(share.toFixed(2));sum+=shares[person];
        }
        if(Math.abs(sum-total)>0.009){alert(`Custom shares must total exactly ${formatMoney(total)}. Current total: ${formatMoney(sum)}.`);return;}
    }
    const record={id:Date.now(),groupId:group.id,description,amount:total,date,paidBy,shares};
    groupExpenses.push(record);
    try{saveGroups();document.getElementById("groupExpenseDescription").value="";document.getElementById("groupExpenseAmount").value="";groupExpenseDate.value=todayString();renderGroups();}
    catch(error){groupExpenses.pop();alert("Could not save group expense. Please check available browser storage.");}
});
renderGroups();

function setupTabs() {
    const app = document.querySelector(".app");
    const nav = document.querySelector(".bottom-nav");

    const tabs = {
        home: ["budget-section", "dashboard"],
        add: ["entry-section"],
        reports: ["report-section", "history-section"],
        shared: ["loans-section", "group-expenses-section"],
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




