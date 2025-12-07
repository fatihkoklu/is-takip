const BASE_URL = "/is-takip";
let selectedJobs = [];
let currentDiscount = 0;
let currentDiscountType = "percent"; // "percent" veya "amount"

document.addEventListener("DOMContentLoaded", () => {
  const loadingOverlay = document.getElementById("loadingOverlay");
  if (loadingOverlay) loadingOverlay.style.display = "none";
  const searchInput = document.getElementById("searchInput");
  const pdfButton = document.getElementById("pdfButton");
  const selectAllCheckbox = document.getElementById("selectAllCheckbox");
  const discountInput = document.getElementById("discountInput");
  const discountType = document.getElementById("discountType");
  const applyDiscountBtn = document.getElementById("applyDiscountBtn");
  const discountInfo = document.getElementById("discountInfo");

  searchInput.addEventListener("input", () => {
    const term = searchInput.value.trim();
    if (term.length === 0) {
      clearResults();
      return;
    }
    searchJobs(term);
  });

  pdfButton.addEventListener("click", generatePDF);

  selectAllCheckbox.addEventListener("change", () => {
    const checkboxes = document.querySelectorAll("#searchResults input[type=checkbox]");
    checkboxes.forEach(cb => {
      cb.checked = selectAllCheckbox.checked;

      const jobDiv = cb.closest("div.flex.justify-between");
      if (!jobDiv) return;

      const jobData = JSON.parse(jobDiv.dataset.job);
      toggleJobSelection(jobData, cb.checked, false);
    });

    updateSelectedJobsUI();
  });

  applyDiscountBtn.addEventListener("click", () => {
    let val = discountInput.value.trim();
    if (val === "" || isNaN(val) || Number(val) < 0) {
      alert("Lütfen geçerli bir indirim değeri girin.");
      return;
    }
    currentDiscount = Number(val);
    currentDiscountType = discountType.value;
    updateSelectedJobsUI();
  });

  discountType.addEventListener("change", () => {
    // İndirim tipi değişince input temizlenebilir
    discountInput.value = "";
    currentDiscount = 0;
    discountInfo.textContent = "";
    updateSelectedJobsUI();
  });
});

function clearResults() {
  document.getElementById("searchResults").innerHTML = "";
  selectedJobs = [];
  updateSelectedJobsUI();
  document.getElementById("selectAllCheckbox").checked = false;
  resetDiscount();
}

async function searchJobs(term) {
  try {
    const res = await fetch(`${BASE_URL}/backend/jobs/search.php?search=${encodeURIComponent(term)}`);
    if (!res.ok) throw new Error("Arama başarısız");

    const jobs = await res.json();

    const container = document.getElementById("searchResults");
    container.innerHTML = "";
    document.getElementById("selectAllCheckbox").checked = false;

    if (jobs.length === 0) {
      container.innerHTML = "<p>Hiçbir iş bulunamadı.</p>";
      return;
    }

    jobs.forEach(job => {
      if (job.is_deleted === 1) return;

      const jobDiv = document.createElement("div");
      jobDiv.className = "flex justify-between items-center py-2 border-b border-gray-700";
      jobDiv.dataset.job = JSON.stringify(job);

      const infoDiv = document.createElement("div");
      infoDiv.innerHTML = `
        <div class="font-semibold">${job.description}</div>
        <div class="text-xs text-[#251AFF] bg-[#1a1a40] inline-block px-2 py-0.5 rounded mt-1">${job.job_type}</div>
      `;

      const rightDiv = document.createElement("div");
      rightDiv.className = "flex items-center gap-3";

      const priceSpan = document.createElement("span");
      priceSpan.textContent = `${job.price}₺`;

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = selectedJobs.some(j => j.job_id === job.job_id);
      checkbox.addEventListener("change", () => {
        toggleJobSelection(job, checkbox.checked);
      });

      rightDiv.appendChild(priceSpan);
      rightDiv.appendChild(checkbox);

      jobDiv.appendChild(infoDiv);
      jobDiv.appendChild(rightDiv);

      container.appendChild(jobDiv);
    });

  } catch (e) {
    console.error(e);
    alert("İşler getirilirken hata oluştu!");
  }
}

function toggleJobSelection(job, checked, updateSelectAll = true) {
  if (checked) {
    if (!selectedJobs.some(j => j.job_id === job.job_id)) selectedJobs.push(job);
  } else {
    selectedJobs = selectedJobs.filter(j => j.job_id !== job.job_id);
  }
  updateSelectedJobsUI();

  if (updateSelectAll) {
    const allCheckboxes = document.querySelectorAll("#searchResults input[type=checkbox]");
    const allChecked = Array.from(allCheckboxes).length > 0 && Array.from(allCheckboxes).every(cb => cb.checked);
    document.getElementById("selectAllCheckbox").checked = allChecked;
  }
}

function updateSelectedJobsUI() {
  const listContainer = document.getElementById("selectedJobsList");
  const discountInfo = document.getElementById("discountInfo");
  listContainer.innerHTML = "";

  let total = 0;
  selectedJobs.forEach(job => {
    total += Number(job.price);
    const div = document.createElement("div");
    div.textContent = `${job.job_type} - ${job.description} - ${Number(job.price).toFixed(2)}₺`;
    div.className = "border-b border-gray-600 py-1";
    listContainer.appendChild(div);
  });

  let discountValue = 0;
  let finalPrice = total;

  if (currentDiscount > 0) {
    if (currentDiscountType === "percent") {
      discountValue = total * (currentDiscount / 100);
    } else {
      discountValue = currentDiscount > total ? total : currentDiscount;
    }
    finalPrice = total - discountValue;
    discountInfo.textContent = `İndirim: ${discountValue.toFixed(2)}₺ | Son Fiyat: ${finalPrice.toFixed(2)}₺`;
  } else {
    discountInfo.textContent = "";
  }

  document.getElementById("selectedJobsTotal").textContent = `Toplam: ${total.toFixed(2)}₺`;
}

function generatePDF() {
  const pdfTitle = document.getElementById("pdfTitleInput")?.value.trim() || "Seçilen İşler Raporu";
  const pdfNote = document.getElementById("pdfNoteInput")?.value.trim();

  if (selectedJobs.length === 0) {
    alert("Lütfen önce iş seçin!");
    return;
  }

  const total = selectedJobs.reduce((sum, j) => sum + Number(j.price), 0);
  let discountValue = 0;
  let finalPrice = total;

  if (currentDiscount > 0) {
    if (currentDiscountType === "percent") {
      discountValue = total * (currentDiscount / 100);
    } else {
      discountValue = currentDiscount > total ? total : currentDiscount;
    }
    finalPrice = total - discountValue;
  }

  const body = [
    [
      { text: "#", fillColor: "#251AFF", color: "white", bold: true, alignment: "center" },
      { text: "İş Türü", fillColor: "#251AFF", color: "white", bold: true },
      { text: "Açıklama", fillColor: "#251AFF", color: "white", bold: true },
      { text: "Fiyat (₺)", fillColor: "#251AFF", color: "white", bold: true, alignment: "right" },
    ],
  ];

  selectedJobs.forEach((job, i) => {
    body.push([
      { text: i + 1, alignment: "center" },
      job.job_type,
      job.description,
      { text: Number(job.price).toFixed(2), alignment: "right" },
    ]);
  });

  body.push([
    { text: "Toplam Fiyat", colSpan: 3, alignment: "right", bold: true },
    {},
    {},
    { text: total.toFixed(2) + "₺", alignment: "right", bold: true, color: "#251AFF" },
  ]);

  if (discountValue > 0) {
    body.push([
      { text: "İndirim", colSpan: 3, alignment: "right", bold: true },
      {},
      {},
      { text: discountValue.toFixed(2) + "₺", alignment: "right", bold: true, color: "#22c55e" },
    ]);
  }

  if (discountValue > 0) {
    body.push([
      { text: "Son Fiyat", colSpan: 3, alignment: "right", bold: true },
      {},
      {},
      { text: finalPrice.toFixed(2) + "₺", alignment: "right", bold: true, color: "#251AFF" },
    ]);
  }

  const content = [
    { text: pdfTitle, fontSize: 18, bold: true, margin: [0, 0, 0, 10], color: "#251AFF" },
    {
      table: {
        headerRows: 1,
        widths: ["auto", "auto", "*", "auto"],
        body: body,
      },
      layout: {
        fillColor: (rowIndex) => (rowIndex % 2 === 0 ? "#0a0a0a" : "#1a1a40"),
        hLineWidth: () => 0.5,
        vLineWidth: () => 0.5,
        hLineColor: () => "#251AFF",
        vLineColor: () => "#251AFF",
      },
    },
  ];

  if (pdfNote) {
    content.push(
      { text: "\nNotlar:", style: "notesTitle", margin: [0, 20, 0, 5], color: "#251AFF", bold: true },
      { text: pdfNote, style: "notesText", color: "black", italics: false }
    );
  }

  content.push(
    {
      text: "\nCira Works ile markanıza değer katın.",
      style: "footer",
      margin: [0, 20, 0, 0],
      alignment: "center",
      color: "#888",
      italics: true,
    }
  );

  const docDefinition = {
    content: content,
    styles: {
      footer: { fontSize: 12 },
      notesTitle: { fontSize: 14 },
      notesText: { fontSize: 12 },
    },
    defaultStyle: {
      color: "white",
      fillColor: "#0a0a0a",
      font: "Roboto",
    },
    pageMargins: [40, 60, 40, 60],
  };

  pdfMake.createPdf(docDefinition).download("secilen_isler_raporu.pdf");
}



