(() => {
  const factorSelect = document.getElementById("emission-factor");
  const sourceLink = document.getElementById("factor-source-document");
  const factorBadge = document.getElementById("factor-top-badge");

  if (!factorSelect || !sourceLink || !factorBadge) return;

  const ESDM_OPTION = "esdm-2019-sumatera";

  function syncSourceLink() {
    const isEsdmSelected = factorSelect.value === ESDM_OPTION;

    sourceLink.hidden = !isEsdmSelected;
    factorBadge.hidden = isEsdmSelected;
  }

  factorSelect.addEventListener("change", syncSourceLink);
  syncSourceLink();
})();