const API_URL = "https://open.er-api.com/v6/latest/";
// const API_URL = "https://open.er-api.com/v6/latest/";

const form = document.querySelector("#converter-form");
const amountInput = document.querySelector("#amount");
const fromCurrency = document.querySelector("#from-currency");
const toCurrency = document.querySelector("#to-currency");
const resultOutput = document.querySelector("#result");
const exchangeRate = document.querySelector("#exchange-rate");
const statusMessage = document.querySelector("#status");
const swapButton = document.querySelector("#swap-button");

let rates = null;
let ratesBase = null;
let latestRequest = 0;

function setStatus(message, isError = false) {
    statusMessage.textContent = message;
    statusMessage.classList.toggle("error", isError);
}

function formatCurrency(value, currency) {
    return new Intl.NumberFormat("ar-EG", {
        style: "currency",
        currency,
        maximumFractionDigits: 4
    }).format(value);
}

function convert() {
    const amount = Number(amountInput.value);
    const base = fromCurrency.value;
    const target = toCurrency.value;

    if (!Number.isFinite(amount) || amount < 0) {
        resultOutput.textContent = "أدخل مبلغًا صحيحًا";
        exchangeRate.textContent = "";
        return;
    }

    if (!rates || ratesBase !== base || !rates[target]) {
        resultOutput.textContent = "—";
        exchangeRate.textContent = "";
        return;
    }

    const rate = rates[target];
    resultOutput.textContent = formatCurrency(amount * rate, target);
    exchangeRate.textContent = `1 ${base} = ${new Intl.NumberFormat("en-US", {
        maximumFractionDigits: 6
    }).format(rate)} ${target}`;
}

async function loadRates(base) {
    const requestId = ++latestRequest;
    rates = null;
    ratesBase = null;
    resultOutput.textContent = "—";
    exchangeRate.textContent = "";
    setStatus("جارٍ جلب أسعار الصرف...");

    try {
        const response = await fetch(`${API_URL}${encodeURIComponent(base)}`);
        if (!response.ok) {
            throw new Error(`تعذر الاتصال بخدمة أسعار الصرف (${response.status}).`);
        }

        const data = await response.json();
        if (data.result !== "success" || !data.rates || typeof data.rates !== "object") {
            throw new Error("لم تصل بيانات أسعار الصرف بشكل صحيح.");
        }

        if (requestId !== latestRequest) {
            return;
        }

        rates = data.rates;
        ratesBase = base;
        convert();

        const updateDate = data.time_last_update_utc
            ? new Date(data.time_last_update_utc).toLocaleDateString("ar-EG")
            : "";
        setStatus(updateDate ? `آخر تحديث للأسعار: ${updateDate}` : "تم تحديث أسعار الصرف.");
    } catch (error) {
        if (requestId !== latestRequest) {
            return;
        }

        setStatus(error instanceof Error ? error.message : "تعذر تحميل أسعار الصرف. حاول مرة أخرى.", true);
    }
}

form.addEventListener("submit", (event) => {
    event.preventDefault();
    convert();
});

amountInput.addEventListener("input", convert);
toCurrency.addEventListener("change", convert);
fromCurrency.addEventListener("change", () => loadRates(fromCurrency.value));

swapButton.addEventListener("click", () => {
    const previousFrom = fromCurrency.value;
    fromCurrency.value = toCurrency.value;
    toCurrency.value = previousFrom;
    loadRates(fromCurrency.value);
});

loadRates(fromCurrency.value);



