const BASE_URL = "/is-takip";
let selectedUser = null;
let predefinedJobs = [];

document.addEventListener("DOMContentLoaded", async () => {
    const loadingOverlay = document.getElementById("loadingOverlay");
  if (loadingOverlay) loadingOverlay.style.display = "none";
  await loadPredefinedJobs();
  await loadAllJobs();
  await loadDeletedJobs();
  await loadSummary();
});

// Modal Açma / Kapatma
function openModal(userId) {
  selectedUser = userId;
  document.getElementById("modalUserId").value = userId;
  document.getElementById("editJobId").value = "";
  document.getElementById("jobForm").reset();
  document.getElementById("modal").classList.remove("hidden");
}

function showToast(message = "Bir şeyler oldu!", type = "success") {
  Toastify({
    text: message,
    duration: 3000,
    gravity: "top",
    position: "left",
    backgroundColor: type === "success" ? "#22c55e" : "#ef4444",
    stopOnFocus: true,
    className: "text-sm font-medium rounded",
  }).showToast();
}

function openEditModal(job) {
  document.getElementById("editJobId").value = job.job_id;
  document.getElementById("modalUserId").value = job.user_id;
  document.getElementById("predefined").value = job.job_type;
  document.getElementById("description").value = job.description;
  document.getElementById("price").value = job.price;
  document.getElementById("modal").classList.remove("hidden");
}

function closeModal() {
  document.getElementById("modal").classList.add("hidden");
  document.getElementById("jobForm").reset();
}

// Ön Tanımlı İşleri Yükle
async function loadPredefinedJobs() {
  try {
    const res = await fetch(`${BASE_URL}/backend/predefined/get.php`);
    if (!res.ok) throw new Error("Ön tanımlı işler yüklenemedi");

    predefinedJobs = await res.json();

    const select = document.getElementById("predefined");
    select.innerHTML = `<option value="">Seçiniz</option>`;

    // Seçenekleri doldur
    predefinedJobs.forEach(job => {
      const option = document.createElement("option");
      option.value = job.job_type;
      option.textContent = `${job.job_type} - ${job.price}₺`;
      option.dataset.price = job.price;
      select.appendChild(option);
    });

    // Seçim yapıldığında fiyatı otomatik getir
    select.addEventListener("change", () => {
      const selectedJob = predefinedJobs.find(j => j.job_type === select.value);
      if (selectedJob) {
        document.getElementById("price").value = selectedJob.price;

        // Açıklama otomatik dolmasın isteniyorsa bunu yorumda bırak
        // document.getElementById("description").value = selectedJob.job_type;
      }
    });
  } catch (error) {
    showToast("Bir hata oluştu!"+ error.message, "error");
  }
}


// Form Submit
document.getElementById("jobForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const job_id = document.getElementById("editJobId").value;
  const data = {
    user_id: parseInt(document.getElementById("modalUserId").value),
    job_type: document.getElementById("predefined").value || "Serbest",
    description: document.getElementById("description").value.trim(),
    price: parseFloat(document.getElementById("price").value)
  };

  if (job_id) data.job_id = parseInt(job_id);

  const url = job_id ? "update.php" : "create.php";

  try {
    const res = await fetch(`${BASE_URL}/backend/jobs/${url}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });

    const result = await res.json();

    // Bildirim göster
    showToast(result.message || "İşlem tamamlandı.", result.status === "success" ? "success" : "error");

    if (result.status === "success") {
      closeModal();
      await loadAllJobs();
      await loadDeletedJobs();
      await loadSummary();
    }

  } catch (err) {
    console.error("Form gönderme hatası:", err);
    showToast("Sunucu hatası oluştu!", "error");
  }
});


// İşleri Listele
async function loadAllJobs() {
  await loadUserJobs(1, "listFatih", "totalFatih");
  await loadUserJobs(2, "listKubra", "totalKubra");
}

async function loadUserJobs(userId, listId, totalId) {
  const res = await fetch(`${BASE_URL}/backend/jobs/read.php?user_id=${userId}`);
  const jobs = await res.json();

  const container = document.getElementById(listId);
  container.innerHTML = "";
  let total = 0;
  let count = 0; // iş sayısı için

  jobs.forEach(job => {
    if (job.is_deleted === 0) {
      total += parseFloat(job.price);
      count++; // silinmemiş iş sayısını say
      const div = document.createElement("div");
      const date = new Date(job.created_date).toLocaleDateString('tr-TR');
      div.className = "job-item bg-[#0a0a0a] border border-[#251AFF] p-3 rounded my-2 relative cursor-pointer";
      div.dataset.job = JSON.stringify(job);
      div.innerHTML = `
        <div class="flex justify-between">
          <span>${job.description}</span>
          <span>${job.price}₺</span>
        </div>
        <div class="inline-block mt-1 px-2 py-0.5 text-xs font-semibold text-[#251AFF] bg-[#1a1a40] rounded">
          ${job.job_type}
        </div>
        <div class="text-xs text-gray-500">${date}</div>
      `;
      container.appendChild(div);
    }
  });

  document.getElementById(totalId).textContent = `Toplam: ${total.toFixed(2)}₺ | İş Sayısı: ${count}`;
  initializeContextMenu();
}



// Sağ Klik Menüsü
function initializeContextMenu() {
  const contextMenu = document.getElementById("contextMenu");
  if (!contextMenu) return;

  document.querySelectorAll(".job-item").forEach(el => {
    el.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      const job = JSON.parse(el.dataset.job);
      contextMenu.style.top = `${e.clientY}px`;
      contextMenu.style.left = `${e.clientX}px`;
      contextMenu.classList.remove("hidden");

      document.getElementById("ctx-edit").onclick = () => {
        openEditModal(job);
        contextMenu.classList.add("hidden");
      };

      document.getElementById("ctx-delete").onclick = () => {
        deleteJob(job.job_id);
        contextMenu.classList.add("hidden");
      };
    });
  });

  document.addEventListener("click", () => {
    contextMenu.classList.add("hidden");
  });
}

// Silme (Çöp Kutusuna)
async function deleteJob(job_id) {
  try {
    const res = await fetch(`${BASE_URL}/backend/jobs/delete.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ job_id })
    });

    const result = await res.json();

    // Başarı veya hata mesajını göster
    if (result.status === "success") {
      showToast(result.message, "success"); // 🟢 Başarılı silme
    } else {
      showToast(result.message || "İş silinemedi!", "error"); // 🔴 Hata mesajı
    }

    // Sayfayı güncelle
    await loadAllJobs();
    await loadDeletedJobs();
    await loadSummary();

  } catch (error) {
    console.error("Silme sırasında hata:", error);
    showToast("Sunucuya erişilemedi!", "error");
  }
}

// Silinmiş İşleri Yükle
async function loadDeletedJobs() {
  await loadUserDeletedJobs(1, "deletedJobsListFatih");
  await loadUserDeletedJobs(2, "deletedJobsListKubra");
}

async function loadUserDeletedJobs(userId, containerId) {
  const res = await fetch(`${BASE_URL}/backend/jobs/read_deleted.php?user_id=${userId}`);
  const jobs = await res.json();
  const container = document.getElementById(containerId);
  container.innerHTML = "";

  jobs.forEach(job => {
    const div = document.createElement("div");
    const date = new Date(job.created_date).toLocaleDateString('tr-TR');
    div.className = "bg-[#1c1c1c] border border-red-600 p-3 rounded mb-2";
    div.innerHTML = `
      <div class="flex justify-between">
        <span>${job.description}</span>
        <span>${job.price}₺</span>
      </div>
      <div class="text-sm text-[#aaa]">${job.job_type}</div>
      <div class="text-xs text-[#666]">${date}</div>
    `;
    container.appendChild(div);
  });
}

// Temizlik
async function clearJobs() {
  if (!confirm("Tüm işler temizlenecek. Emin misiniz?")) return;

  try {
    const res = await fetch(`${BASE_URL}/backend/jobs/clear.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json" }
    });

    const result = await res.json();
    showToast(result.message || "İşler temizlendi!", result.status === "success" ? "success" : "error");

    await loadAllJobs();
    await loadDeletedJobs();
    await loadSummary();

  } catch (error) {
    console.error("Clear error:", error);
    showToast("Sunucu hatası oluştu!", "error");
  }
}


// Çöp Kutusu Temizleme
async function confirmTrashDelete() {
  closeTrashConfirmModal();

  try {
    const res = await fetch(`${BASE_URL}/backend/jobs/permanently_delete.php`, { method: "DELETE" });
    const result = await res.json();

    showToast(result.message || "Çöp kutusu temizlendi!", result.status === "success" ? "success" : "error");
    await loadDeletedJobs();
  } catch (error) {
    console.error("Çöp kutusu temizleme hatası:", error);
    showToast("Sunucuya erişilemedi!", "error");
  }
}
async function restoreAllDeletedJobs() {
  if (!confirm("Çöp kutusundaki tüm silinmiş işler geri getirilecek. Emin misiniz?")) return;

  try {
    const res = await fetch(`${BASE_URL}/backend/jobs/restore_deleted.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({})
    });
    const result = await res.json();

    if (result.status === "success") {
      showToast(result.message || "Çöp kutusundaki tüm işler geri getirildi!", "success");
      await loadAllJobs();
      await loadDeletedJobs();
      await loadSummary();
    } else {
      showToast(result.message || "İşler geri getirilemedi!", "error");
    }
  } catch (error) {
    console.error("Geri getirme hatası:", error);
    showToast("Sunucu hatası oluştu!", "error");
  }
}

// Modal'ı açma fonksiyonu
function openSearchModal() {
  document.getElementById('searchModal').classList.remove('hidden');
}

// Modal'ı kapama fonksiyonu
function closeSearchModal() {
  document.getElementById('searchModal').classList.add('hidden');
}

// Modal dışına tıklanınca da kapanmasını sağlamak için
window.addEventListener('click', function(event) {
  const modal = document.getElementById('searchModal');
  if (event.target === modal) {
    closeSearchModal();
  }
});

// Arama işlemi
document.getElementById('searchInput').addEventListener('input', function() {
  let searchTerm = this.value.trim();

  // Eğer arama kutusu boşsa, arama yapılmasın
  if (searchTerm === "") {
    document.getElementById('searchResults').innerHTML = "";
    return;
  }

  // Arama yapılan veriyi PHP'ye gönder
  fetch(`${BASE_URL}/backend/jobs/search.php?search=` + searchTerm)
    .then(response => response.json())
    .then(data => {
      let searchResults = document.getElementById('searchResults');
      searchResults.innerHTML = ''; // Önceki sonuçları temizle

      // Eğer sonuç varsa, her birini ekle
      if (data.length > 0) {
        data.forEach(job => {
          const isDeleted = job.is_deleted === 1;
          const backgroundColor = isDeleted ? "#9b1d1d" : "#0a0a0a"; // Çöp kutusu: kırmızı, normal işler: siyah
          const textColor = isDeleted ? "text-white" : "text-white"; // Çöp kutusundaki işler için beyaz metin

          // İş öğesini oluştur
          let div = document.createElement('div');
          div.classList.add("py-2", "border-b", "border-gray-700");
          div.style.backgroundColor = backgroundColor; // Arka planı ayarlıyoruz
          div.classList.add(textColor); // Metin rengini beyaz yapıyoruz
          div.dataset.job = JSON.stringify(job);  // Bu işin verilerini saklıyoruz

          const date = new Date(job.created_date).toLocaleDateString('tr-TR'); // Tarihi formatlıyoruz
          
          div.innerHTML = `
            <div class="flex justify-between">
              <span>${job.description}</span>
              <span>${job.price}₺</span>
            </div>
            <div class="inline-block mt-1 px-2 py-0.5 text-xs font-semibold text-[#251AFF] bg-[#1a1a40] rounded">
              ${job.job_type}
            </div>
            <div class="text-xs text-gray-500">${date}</div>
          `;

          // Div'i container'a ekliyoruz
          searchResults.appendChild(div);
        });
      } else {
        // Eğer sonuç bulunmazsa
        searchResults.innerHTML = '<p>Hiçbir iş bulunamadı.</p>';
      }
    })
    .catch(error => {
      console.error("Hata oluştu:", error);
    });
});


// Arama sonuçlarını modalda göstermek için fonksiyon
async function loadSearchResults(searchTerm) {
  // API'den arama sonuçlarını alıyoruz
  const res = await fetch(`/path/to/search.php?search=${searchTerm}`);
  const jobs = await res.json();

  const container = document.getElementById('searchResults');
  container.innerHTML = ""; // Önceki sonuçları temizle
  let total = 0;

  // Her iş için iş öğesini oluşturuyoruz
  jobs.forEach(job => {
    // Çöp kutusundaki işler için özel arka plan (koyu kırmızı)
    const isDeleted = job.is_deleted === 1;
    const backgroundColor = isDeleted ? "#9b1d1d" : "#0a0a0a"; // Çöp kutusu: kırmızı, normal işler: siyah
    const textColor = isDeleted ? "text-white" : "text-white"; // Çöp kutusundaki işler için beyaz metin

    // Silinmemiş işler için toplam hesaplama
    if (!isDeleted) {
      total += parseFloat(job.price);  // 🔥 Kritik satır burada
    }

    // İş öğesini oluşturuyoruz
    const div = document.createElement("div");
    const date = new Date(job.created_date).toLocaleDateString('tr-TR');
    div.className = `job-item bg-[${backgroundColor}] border border-[#251AFF] p-3 rounded my-2 relative cursor-pointer ${textColor}`;
    div.dataset.job = JSON.stringify(job);  // Bu işin verilerini saklıyoruz

    // HTML içeriğini oluşturuyoruz
    div.innerHTML = `
      <div class="flex justify-between">
        <span>${job.description}</span>
        <span>${job.price}₺</span>
      </div>
      <div class="inline-block mt-1 px-2 py-0.5 text-xs font-semibold text-[#251AFF] bg-[#1a1a40] rounded">
        ${job.job_type}
      </div>
      <div class="text-xs text-gray-500">${date}</div>
    `;

    // İş öğesini container'a ekliyoruz
    container.appendChild(div);
  });

  // Toplam fiyatı modalda gösteriyoruz
  const totalElement = document.getElementById('totalPrice');
  totalElement.textContent = `Toplam: ${total.toFixed(2)}₺`;
}

// Toggle Görünürlük
function toggleTrashVisibility() {
  const trashSection = document.getElementById("trashSection");
  trashSection.classList.toggle("hidden");
}

function showTrashConfirmModal() {
  document.getElementById("trashConfirmModal").classList.remove("hidden");
}

function closeTrashConfirmModal() {
  document.getElementById("trashConfirmModal").classList.add("hidden");
}

// Modalı açma
function openClearConfirmModal() {
  document.getElementById('clearConfirmModal').classList.remove('hidden');
}

// Modalı kapama
function closeClearConfirmModal() {
  document.getElementById('clearConfirmModal').classList.add('hidden');
}

// Onay verildiğinde çalışacak temizlik fonksiyonu
function confirmClearDelete() {
  fetch(`${BASE_URL}/backend/jobs/clear.php`, {
    method: 'POST'
  })
  .then(res => res.json())
  .then(data => {
    if (data.status === 'success') {
      alert('Tüm veriler başarıyla silindi!');
      // Burada frontend'i de güncelleyebilirsin, listeyi sıfırlamak gibi
    } else {
      alert('Hata oluştu: ' + data.message);
    }
  })
  .catch(err => {
    console.error('Sunucu hatası:', err);
  })
  .finally(() => {
    closeClearConfirmModal(); // İşlem bitince modalı kapat
  });
}



// Özet ve Glow Efekti
async function loadSummary() {
  const res = await fetch(`${BASE_URL}/backend/jobs/summary.php`);
  const data = await res.json();

  document.getElementById("priceDifference").textContent = data.difference || "";

  const fatih = document.getElementById("userFatihCard");
  const kubra = document.getElementById("userKubraCard");

  fatih.classList.remove("glow-neon");
  kubra.classList.remove("glow-neon");

  if (data.total_fatih > data.total_kubra) fatih.classList.add("glow-neon");
  else if (data.total_kubra > data.total_fatih) kubra.classList.add("glow-neon");

  // 🟦 Yüzdelik Bar Hesabı
  const total = data.total_fatih + data.total_kubra || 1; // 0'a bölmeyi engelle
  const fatihPercent = (data.total_fatih / total) * 100;
  const kubraPercent = (data.total_kubra / total) * 100;

  document.getElementById("fatihBar").style.width = `${fatihPercent}%`;
  document.getElementById("kubraBar").style.width = `${kubraPercent}%`;
}

