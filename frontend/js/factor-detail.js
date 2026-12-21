(() => {
    const factorSelect = document.getElementById("emission-factor");

    const factorValue = document.getElementById("factor-detail-value");
    const factorSource = document.getElementById("factor-detail-source");
    const factorYear = document.getElementById("factor-detail-year");
    const factorStatus = document.getElementById("factor-detail-status");

    if (
        !factorSelect ||
        !factorValue ||
        !factorSource ||
        !factorYear ||
        !factorStatus
    ) return;

    const FACTOR_DETAILS = {
        "synthetic-2026": {
        value: "0,87 kg CO₂/kWh",
        source: "Data sintetis untuk latihan",
        year: "2026",
        status: "Tidak resmi — edukatif"
        },

        "esdm-2019-sumatera": {
        value: "Mengikuti sistem/grid terkait",
        source: "Kementerian ESDM",
        year: "2019",
        status: "Dokumen resmi ESDM"
        }
    };

    function updateFactorDetail() {
        const selectedFactor = factorSelect.value;
        const detail = FACTOR_DETAILS[selectedFactor];

        if (!detail) return;

        factorValue.textContent = detail.value;
        factorSource.textContent = detail.source;
        factorYear.textContent = detail.year;
        factorStatus.textContent = detail.status;
    }

    factorSelect.addEventListener("change", updateFactorDetail);

    updateFactorDetail();
})();