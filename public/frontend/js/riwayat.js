// Frontend 2: tabel riwayat (edit/hapus), ringkasan, dan simulasi hemat.
// Data diambil dari app.js lewat window.appData.
(() => {
  const $ = (id) => document.getElementById(id);
  const { api, parseKwh, formatNumber, formatPeriod } = window.appData;

  let editingId = null; // id catatan yang sedang diedit

  // Membuat elemen HTML. textContent dipakai agar isi data tidak dibaca sebagai HTML.
  function el(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(text, className, onClick) {
    const node = el("button", `rounded-lg border px-3 py-1 text-xs font-semibold disabled:opacity-60 ${className}`, text);
    node.type = "button";
    node.addEventListener("click", onClick);
    return node;
  }

  const blueButton = "border-brand-300 text-brand-700 hover:bg-brand-100";
  const redButton = "border-danger text-danger hover:bg-danger-bg";

  // Urutan terbaru dulu. [...list] menyalin array agar data asli tidak berubah.
  const sortedReadings = () =>
    [...window.appData.getReadings()].sort((a, b) => b.month.localeCompare(a.month));

  function showMessage(text, isError = false) {
    const box = $("history-message");
    box.textContent = text;
    box.className = `text-[13px] font-semibold ${isError ? "text-danger" : "text-ok"}`;
  }

  // ---------- Tabel riwayat ----------
  function viewRow(item, factor) {
    const tr = el("tr", "border-t border-brand-200");
    tr.append(
      el("td", "px-3 py-2", formatPeriod(item.month)),
      el("td", "px-3 py-2", formatNumber(item.kwh)),
      el("td", "px-3 py-2", factor ? formatNumber(item.kwh * factor.value) : "–"),
    );

    const actions = el("td", "flex gap-2 px-3 py-2");
    actions.append(
      button("Edit", blueButton, () => {
        editingId = item.id;
        showMessage("");
        renderTable();
      }),
      button("Hapus", redButton, (event) => deleteReading(item, event.target)),
    );
    tr.append(actions);
    return tr;
  }

  function editRow(item) {
    const tr = el("tr", "border-t border-brand-200 bg-brand-100");
    const inputClass = "w-full min-w-[8rem] rounded-lg border border-slate-400 px-2 py-1";

    const monthInput = el("input", inputClass);
    monthInput.type = "month";
    monthInput.value = item.month;
    monthInput.setAttribute("aria-label", "Periode");

    const kwhInput = el("input", inputClass);
    kwhInput.type = "text";
    kwhInput.inputMode = "decimal";
    kwhInput.value = String(item.kwh).replace(".", ",");
    kwhInput.setAttribute("aria-label", "Konsumsi kWh");

    const monthCell = el("td", "px-3 py-2");
    monthCell.append(monthInput);
    const kwhCell = el("td", "px-3 py-2");
    kwhCell.append(kwhInput);

    const actions = el("td", "flex gap-2 px-3 py-2");
    actions.append(
      button("Simpan", blueButton, (event) =>
        saveEdit(item.id, monthInput.value, kwhInput.value, event.target)),
      button("Batal", redButton, () => {
        editingId = null;
        showMessage("");
        renderTable();
      }),
    );

    tr.append(monthCell, kwhCell, el("td", "px-3 py-2", "–"), actions);
    return tr;
  }

  function renderTable() {
    const factor = window.appData.getFactor();
    const rows = sortedReadings().map((item) =>
      item.id === editingId ? editRow(item) : viewRow(item, factor));

    $("history-body").replaceChildren(...rows);
    $("history-table-wrapper").hidden = rows.length === 0;
    $("history-empty-state").hidden = rows.length > 0;
    $("history-count-label").textContent = `Jumlah catatan: ${rows.length} bulan`;
    $("history-factor-note").textContent =
      factor ? `Emisi dihitung dengan: ${factor.label} (${factor.year})` : "";
  }

  // ---------- Edit & hapus ----------
  async function saveEdit(id, month, kwhText, saveBtn) {
    const readings = window.appData.getReadings();
    const kwh = parseKwh(kwhText);

    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return showMessage("Periode wajib diisi (format YYYY-MM).", true);
    if (readings.some((r) => r.id !== id && r.month === month)) return showMessage("Periode ini sudah dicatat.", true);
    if (kwh === null) return showMessage("kWh harus angka 0 atau lebih, tanpa pemisah ribuan.", true);

    saveBtn.disabled = true;
    try {
      const updated = await api(`/api/readings/${encodeURIComponent(id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ unit: "kWh", month, kwh }),
      });
      editingId = null;
      window.appData.setReadings(window.appData.getReadings().map((r) => (r.id === id ? updated : r)));
      showMessage("Catatan berhasil diperbarui.");
    } catch (error) {
      saveBtn.disabled = false;
      showMessage(`Gagal memperbarui: ${error.message}`, true);
    }
  }

  async function deleteReading(item, deleteBtn) {
    if (!confirm(`Hapus catatan ${formatPeriod(item.month)}?`)) return;

    deleteBtn.disabled = true;
    try {
      // Respons DELETE tidak punya "data", cukup pastikan tidak error
      await api(`/api/readings/${encodeURIComponent(item.id)}`, { method: "DELETE" });
      window.appData.setReadings(window.appData.getReadings().filter((r) => r.id !== item.id));
      showMessage("Catatan berhasil dihapus.");
    } catch (error) {
      deleteBtn.disabled = false;
      showMessage(`Gagal menghapus: ${error.message}`, true);
    }
  }

  // ---------- Ringkasan ----------
  function renderSummary() {
    const factor = window.appData.getFactor();
    const list = sortedReadings();
    const ready = list.length > 0 && factor;

    $("summary-empty").hidden = ready;
    $("summary-list").hidden = !ready;
    if (!ready) return;

    const totalKwh = list.reduce((sum, r) => sum + r.kwh, 0);
    const totalEmission = totalKwh * factor.value;

    $("summary-latest-label").textContent = `Emisi ${formatPeriod(list[0].month)}`;
    $("summary-latest").textContent = `${formatNumber(list[0].kwh * factor.value)} kg CO₂`;
    $("summary-total").textContent = `${formatNumber(totalEmission)} kg CO₂`;
    $("summary-average").textContent = `${formatNumber(totalEmission / list.length)} kg CO₂`;
    $("summary-kwh").textContent = `${formatNumber(totalKwh)} kWh`;
  }

  // ---------- Simulasi (hanya menghitung, tidak mengubah catatan) ----------
  function renderSimulationOptions() {
    const select = $("simulation-period");
    const previous = select.value;
    const list = sortedReadings();

    select.replaceChildren(
      ...list.map((r) => new Option(formatPeriod(r.month), r.month)),
      new Option("Total semua catatan", "all"),
    );
    // Pertahankan pilihan pengguna kalau masih ada
    if ([...select.options].some((o) => o.value === previous)) select.value = previous;
  }

  function renderSimulation() {
    const factor = window.appData.getFactor();
    const list = sortedReadings();
    const ready = list.length > 0 && factor;

    $("simulation-empty").hidden = ready;
    $("simulation-content").hidden = !ready;
    if (!ready) return;

    const choice = $("simulation-period").value;
    const kwh = list
      .filter((r) => choice === "all" || r.month === choice)
      .reduce((sum, r) => sum + r.kwh, 0);

    const percent = parseKwh($("simulation-percent").value);
    const valid = percent !== null && percent <= 100;
    $("simulation-error").textContent = valid ? "" : "Isi persentase antara 0 sampai 100.";
    $("simulation-result").hidden = !valid;

    if (valid) {
      const afterKwh = kwh * (1 - percent / 100);
      $("simulation-before").textContent = `${formatNumber(kwh * factor.value)} kg CO₂`;
      $("simulation-before-kwh").textContent = `${formatNumber(kwh)} kWh`;
      $("simulation-after").textContent = `${formatNumber(afterKwh * factor.value)} kg CO₂`;
      $("simulation-after-kwh").textContent = `${formatNumber(afterKwh)} kWh`;
      $("simulation-saved").textContent = `${formatNumber((kwh - afterKwh) * factor.value)} kg CO₂`;
      $("simulation-saved-kwh").textContent = `${formatNumber(kwh - afterKwh)} kWh`;
    }

    // Tabel perbandingan preset 10%, 20%, 30%
    $("simulation-compare").replaceChildren(
      ...[10, 20, 30].map((p) => {
        const tr = el("tr", "border-t border-brand-200");
        const afterKwh = kwh * (1 - p / 100);
        tr.append(
          el("td", "px-3 py-2", `Hemat ${p}%`),
          el("td", "px-3 py-2", formatNumber(afterKwh)),
          el("td", "px-3 py-2", formatNumber(afterKwh * factor.value)),
          el("td", "px-3 py-2", formatNumber((kwh - afterKwh) * factor.value)),
        );
        return tr;
      }),
    );
  }

  function renderAll() {
    renderTable();
    renderSummary();
    renderSimulationOptions();
    renderSimulation();
  }

  $("simulation-period").addEventListener("change", renderSimulation);
  $("simulation-percent").addEventListener("input", renderSimulation);
  document.querySelectorAll("[data-preset]").forEach((btn) =>
    btn.addEventListener("click", () => {
      $("simulation-percent").value = btn.dataset.preset;
      renderSimulation();
    }));

  // app.js mengirim event ini setiap data atau faktor berubah
  document.addEventListener("data-berubah", renderAll);
  renderAll();
})();
