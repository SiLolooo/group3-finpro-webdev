// Logic form input dan tabel riwayat, terhubung ke API backend.
(() => {
  const $ = (id) => document.getElementById(id);

  const form = $("reading-form");
  const monthSelect = $("period-month");
  const yearSelect = $("period-year");
  const kwhInput = $("reading-kwh");
  const saveButton = $("save-reading");
  const factorSelect = $("emission-factor");

  let factors = [];
  let readings = [];

  // ---------- Helper ----------
  async function api(url, options) {
    const res = await fetch(url, options);
    const body = await res.json().catch(() => null);
    if (!res.ok || !body || !body.success) {
      const message = body?.errors?.join(", ") || body?.message;
      throw new Error(message || `Server bermasalah (HTTP ${res.status})`);
    }
    return body.data;
  }

  // Menerima "300", "300,5", "300.5". Selain itu (termasuk "1.000") ditolak.
  function parseKwh(text) {
    const clean = text.trim();
    if (!/^\d+([.,]\d{1,2})?$/.test(clean)) return null;
    return Number(clean.replace(",", "."));
  }

  const formatNumber = (n) => n.toLocaleString("id-ID", { maximumFractionDigits: 2 });

  function formatPeriod(month) {
    const [y, m] = month.split("-").map(Number);
    return new Date(y, m - 1).toLocaleDateString("id-ID", { month: "long", year: "numeric" });
  }

  const getPeriod = () => (monthSelect.value ? `${yearSelect.value}-${monthSelect.value}` : "");
  const getFactor = () => factors.find((f) => f.id === factorSelect.value);

  // Menampilkan / menyembunyikan pesan
  function setMessage(id, text) {
    const el = $(id);
    el.textContent = text;
    el.classList.toggle("hidden", !text);
  }

  // ---------- Faktor emisi ----------
  function showFactor() {
    const f = getFactor();
    if (!f) return;
    $("factor-detail-value").textContent = `${formatNumber(f.value)} ${f.unit}`;
    $("factor-detail-source").textContent = f.source;
    $("factor-detail-year").textContent = f.year;
    $("factor-detail-status").textContent = f.status;

    const link = $("factor-source-document");
    link.hidden = !f.sourceUrl;
    if (f.sourceUrl) link.href = f.sourceUrl;
    $("factor-top-badge").hidden = f.status !== "latihan";
  }

  async function loadFactors() {
    try {
      const data = await api("/api/faktor-emisi");
      factors = data.factors;
      factorSelect.replaceChildren(
        ...factors.map((f) => new Option(`${f.label} (${f.year})`, f.id))
      );
      showFactor();
    } catch (error) {
      setMessage("factor-state", `Gagal memuat faktor emisi: ${error.message}`);
    }
  }

  // ---------- Pratinjau ----------
  function updatePreview() {
    const period = getPeriod();
    $("reading-period").value = period;
    $("period-format-preview").textContent = period ? formatPeriod(period) : "belum dipilih";

    const kwh = parseKwh(kwhInput.value);
    const f = getFactor();
    $("emission-preview").textContent =
      kwh !== null && f
        ? `Estimasi emisi: ${formatNumber(kwh * f.value)} kg CO₂`
        : "Isi konsumsi kWh untuk melihat estimasi emisi.";
  }

  // ---------- Tabel riwayat ----------
  function renderHistory() {
    const f = getFactor();
    const rows = [...readings]
      .sort((a, b) => b.month.localeCompare(a.month))
      .map((item) => {
        const tr = document.createElement("tr");
        tr.className = "border-t border-brand-200";
        [
          formatPeriod(item.month),
          formatNumber(item.kwh),
          f ? formatNumber(item.kwh * f.value) : "–",
        ].forEach((text) => {
          const td = document.createElement("td");
          td.className = "px-3 py-2";
          td.textContent = text;
          tr.append(td);
        });
        return tr;
      });

    $("history-body").replaceChildren(...rows);
    $("history-table-wrapper").hidden = rows.length === 0;
    $("history-empty-state").hidden = rows.length > 0;
    $("history-factor-note").textContent = f ? `Emisi dihitung dengan: ${f.label} (${f.year})` : "";
    $("history-count-label").textContent = `Jumlah catatan: ${rows.length} bulan`;
  }

  async function loadHistory() {
    try {
      readings = await api("/api/readings");
      renderHistory();
    } catch (error) {
      $("history-empty-state").textContent = `Gagal memuat riwayat: ${error.message}`;
    }
  }

  // ---------- Submit ----------
  function validate() {
    const period = getPeriod();
    const kwh = parseKwh(kwhInput.value);

    let periodError = "";
    if (!period) periodError = "Bulan wajib dipilih.";
    else if (readings.some((r) => r.month === period)) periodError = "Periode ini sudah dicatat.";

    const kwhError = kwh === null
      ? "Isi angka 0 atau lebih, tanpa pemisah ribuan. Contoh: 1000 atau 300,5."
      : "";

    setMessage("period-error", periodError);
    setMessage("kwh-error", kwhError);
    monthSelect.setAttribute("aria-invalid", Boolean(periodError));
    kwhInput.setAttribute("aria-invalid", Boolean(kwhError));

    return periodError || kwhError ? null : { unit: "kWh", month: period, kwh };
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault(); // cegah halaman reload
    setMessage("form-error", "");
    setMessage("form-status", "");

    const payload = validate();
    if (!payload) return;

    saveButton.disabled = true;
    saveButton.textContent = "Menyimpan...";
    try {
      const saved = await api("/api/readings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      readings.push(saved);
      renderHistory();
      monthSelect.value = "";
      kwhInput.value = "";
      updatePreview();
      setMessage("form-status", "Catatan berhasil disimpan.");
    } catch (error) {
      setMessage("form-error", `Gagal menyimpan: ${error.message}`);
    } finally {
      saveButton.disabled = false;
      saveButton.textContent = "Simpan catatan";
    }
  });

  [monthSelect, yearSelect, kwhInput].forEach((el) => el.addEventListener("input", updatePreview));
  factorSelect.addEventListener("change", () => {
    showFactor();
    updatePreview();
    renderHistory();
  });

  // Faktor dan riwayat dimuat dulu, baru tombol simpan diaktifkan
  saveButton.disabled = true;
  Promise.all([loadFactors(), loadHistory()]).then(() => {
    renderHistory();
    updatePreview();
    saveButton.disabled = false;
  });
})();
