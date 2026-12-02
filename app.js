let allHouses = [];
let selectedHouse = null;
let selectedYears = 1;
let favorites = JSON.parse(localStorage.getItem("orange_living_favs") || "[]");

const DEFAULT_WA_NUMBER = "6289528821712";

const formatIDR = (number) => {
  return (
    "IDR " +
    new Intl.NumberFormat("id-ID", {
      maximumFractionDigits: 0,
    }).format(number)
  );
};

function buildWaLink(rawPhone, message) {
  let clean = String(rawPhone || DEFAULT_WA_NUMBER).replace(/[^0-9]/g, "");
  if (clean.startsWith("0")) {
    clean = "62" + clean.slice(1);
  }
  if (!clean) clean = DEFAULT_WA_NUMBER;
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}

function updateFavBadge() {
  document.getElementById("favCount").textContent = favorites.length;
}

function toggleFavorite(houseId) {
  if (favorites.includes(houseId)) {
    favorites = favorites.filter((id) => id !== houseId);
  } else {
    favorites.push(houseId);
  }
  localStorage.setItem("orange_living_favs", JSON.stringify(favorites));
  updateFavBadge();
  renderHouses();
  renderFavorites();
}

// Navigasi Tab
function switchTab(tabName) {
  ["explore", "favorites", "register", "bookings", "reports"].forEach((t) => {
    document.getElementById(`view-${t}`).classList.add("hidden");
    const btn = document.getElementById(`tab-${t}`);
    btn.classList.remove("bg-orange-500", "text-white", "font-semibold");
    btn.classList.add("text-emerald-100", "font-medium");
  });

  document.getElementById(`view-${tabName}`).classList.remove("hidden");
  const activeBtn = document.getElementById(`tab-${tabName}`);
  activeBtn.classList.add("bg-orange-500", "text-white", "font-semibold");
  activeBtn.classList.remove("text-emerald-100", "font-medium");

  if (tabName === "explore") fetchHouses();
  if (tabName === "favorites") renderFavorites();
  if (tabName === "bookings") fetchBookings();
  if (tabName === "reports") {
    populateReportHouseOptions();
    fetchReports();
  }
}

// Ambil daftar rumah dari Backend
async function fetchHouses() {
  try {
    const res = await fetch("/api/houses");
    allHouses = await res.json();
    renderHouses();
    renderFavorites();
    populateReportHouseOptions();
  } catch (err) {
    console.error("Gagal mengambil data rumah:", err);
  }
}

// Isi pilihan unit rumah pada form Lapor Kendala
function populateReportHouseOptions(preselectHouseId = "") {
  const select = document.getElementById("reportHouseSelect");
  if (!select) return;

  select.innerHTML = allHouses
    .map(
      (h) =>
        `<option value="${h.id}" ${h.id === preselectHouseId ? "selected" : ""}>${h.title} — ${h.location} (${h.status})</option>`,
    )
    .join("");
}

// Pintasan lapor kendala dari tab Riwayat Kontrak
function openReportForBooking(houseId, tenantName, tenantPhone) {
  switchTab("reports");
  populateReportHouseOptions(houseId);
  if (tenantName)
    document.getElementById("reportTenantName").value = tenantName;
  if (tenantPhone)
    document.getElementById("reportTenantPhone").value = tenantPhone;
}

// Template Kartu Rumah
function createHouseCardHTML(house) {
  const isAvailable = house.status === "Tersedia";
  const isFav = favorites.includes(house.id);
  const monthlyEst = Math.round(house.pricePerYear / 12);
  const waMsg = `Halo Pemilik O’Range Living, saya tertarik dengan kontrakan *${house.title}* di *${house.location}* (${formatIDR(house.pricePerYear)}/tahun). Apakah masih tersedia?`;
  const waUrl = buildWaLink(house.ownerPhone, waMsg);

  return `
    <div class="bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition border border-stone-200 flex flex-col justify-between">
      <div>
        <div class="relative h-52 bg-stone-200 cursor-pointer" onclick="openDetailModal('${house.id}')">
          <img src="${house.image}" alt="${house.title}"
            onerror="this.src='https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=900&q=80'"
            class="w-full h-full object-cover" />
          <span class="absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-bold shadow ${
            isAvailable ? "bg-emerald-600 text-white" : "bg-rose-600 text-white"
          }">
            ${house.status}
          </span>
          <button type="button" onclick="event.stopPropagation(); toggleFavorite('${house.id}')"
            title="Simpan ke Favorit"
            class="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 hover:bg-white shadow flex items-center justify-center text-base transition">
            ${isFav ? "❤️" : "🤍"}
          </button>
        </div>

        <div class="p-5">
          <p class="text-xs font-semibold text-orange-600 mb-1">${house.location}</p>
          <h3 onclick="openDetailModal('${house.id}')"
            class="text-lg font-bold text-stone-900 leading-snug cursor-pointer hover:text-orange-600 transition">
            ${house.title}
          </h3>
          <p class="text-xs text-stone-500 mt-1.5">
            🛏️ ${house.bedrooms} KT &bull; 🚿 ${house.bathrooms} KM &bull; 📐 ${house.area}
          </p>
          <p class="text-sm text-stone-600 mt-2.5 line-clamp-2">${house.description}</p>
        </div>
      </div>

      <div class="px-5 pb-5 pt-3 border-t border-stone-100">
        <div class="flex items-baseline justify-between mb-3">
          <div>
            <span class="text-lg font-extrabold text-stone-900">${formatIDR(house.pricePerYear)}</span>
            <span class="text-xs text-stone-500">/ tahun</span>
            <p class="text-[11px] text-stone-400">Setara ${formatIDR(monthlyEst)} / bulan</p>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2">
          <a href="${waUrl}" target="_blank"
            class="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold py-2.5 rounded-xl text-xs text-center transition">
            Chat WA Pemilik
          </a>
          ${
            isAvailable
              ? `<button onclick="openRentModal('${house.id}')"
                  class="bg-orange-500 hover:bg-orange-600 text-white font-bold py-2.5 rounded-xl text-xs transition">
                  Sewa (1–5 Thn)
                </button>`
              : `<button disabled
                  class="bg-stone-200 text-stone-500 font-semibold py-2.5 rounded-xl text-xs cursor-not-allowed">
                  Sudah Dikontrak
                </button>`
          }
        </div>
      </div>
    </div>
  `;
}

// Render Daftar Rumah
function renderHouses() {
  const keyword = document.getElementById("searchInput").value.toLowerCase();
  const statusFilter = document.getElementById("filterStatus").value;
  const bedFilter = document.getElementById("filterBedrooms").value;
  const sortOrder = document.getElementById("sortPrice").value;
  const grid = document.getElementById("housesGrid");

  let filtered = allHouses.filter((h) => {
    const matchText =
      h.title.toLowerCase().includes(keyword) ||
      h.location.toLowerCase().includes(keyword);
    const matchStatus = statusFilter === "all" || h.status === statusFilter;
    const matchBed =
      bedFilter === "all" || Number(h.bedrooms) >= Number(bedFilter);
    return matchText && matchStatus && matchBed;
  });

  if (sortOrder === "lowest") {
    filtered.sort((a, b) => a.pricePerYear - b.pricePerYear);
  } else if (sortOrder === "highest") {
    filtered.sort((a, b) => b.pricePerYear - a.pricePerYear);
  }

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="col-span-full bg-white p-10 rounded-2xl border border-stone-200 text-center text-stone-500">Tidak ada hunian yang sesuai dengan filter pencarian Anda.</div>`;
    return;
  }

  grid.innerHTML = filtered.map((house) => createHouseCardHTML(house)).join("");
}

// Render Tab Favorit
function renderFavorites() {
  const grid = document.getElementById("favoritesGrid");
  const favHouses = allHouses.filter((h) => favorites.includes(h.id));

  if (favHouses.length === 0) {
    grid.innerHTML = `<div class="col-span-full bg-white p-10 rounded-2xl border border-stone-200 text-center text-stone-500">Belum ada rumah yang disimpan ke favorit. Klik ikon hati (🤍) pada kartu rumah untuk menyimpannya.</div>`;
    return;
  }

  grid.innerHTML = favHouses
    .map((house) => createHouseCardHTML(house))
    .join("");
}

// Modal Detail Properti
function openDetailModal(houseId) {
  const house = allHouses.find((h) => h.id === houseId);
  if (!house) return;

  const isAvailable = house.status === "Tersedia";
  document.getElementById("detailImage").src = house.image;
  document.getElementById("detailLocation").textContent = house.location;
  document.getElementById("detailTitle").textContent = house.title;
  document.getElementById("detailBed").textContent =
    `${house.bedrooms} Kamar Tidur`;
  document.getElementById("detailBath").textContent =
    `${house.bathrooms} Kamar Mandi`;
  document.getElementById("detailArea").textContent = `Luas ${house.area}`;
  document.getElementById("detailDescription").textContent = house.description;
  document.getElementById("detailOwner").textContent = house.ownerName;
  document.getElementById("detailPhone").textContent = `+62 895-2882-1712`;
  document.getElementById("detailPrice").textContent = formatIDR(
    house.pricePerYear,
  );

  const statusBadge = document.getElementById("detailStatus");
  statusBadge.textContent = house.status;
  statusBadge.className = `text-xs font-bold px-3 py-1 rounded-full ${
    isAvailable
      ? "bg-emerald-100 text-emerald-800"
      : "bg-rose-100 text-rose-800"
  }`;

  const facilities = Array.isArray(house.facilities)
    ? house.facilities
    : ["Siap Huni"];
  document.getElementById("detailFacilities").innerHTML = facilities
    .map(
      (f) =>
        `<span class="text-xs bg-stone-100 text-stone-700 px-3 py-1 rounded-lg border border-stone-200">✓ ${f}</span>`,
    )
    .join("");

  const waMsg = `Halo ${house.ownerName} (O’Range Living), saya mau tanya detail untuk rumah *${house.title}* di *${house.location}*.`;
  document.getElementById("detailWaBtn").href = buildWaLink(
    house.ownerPhone,
    waMsg,
  );

  const rentBtn = document.getElementById("detailRentBtn");
  if (isAvailable) {
    rentBtn.disabled = false;
    rentBtn.textContent = "Pilih Durasi & Ajukan Kontrak";
    rentBtn.className =
      "w-full sm:w-auto bg-orange-500 hover:bg-orange-600 text-white font-bold px-6 py-2.5 rounded-xl text-sm transition";
    rentBtn.onclick = () => {
      closeDetailModal();
      openRentModal(house.id);
    };
  } else {
    rentBtn.disabled = true;
    rentBtn.textContent = "Sudah Dikontrak";
    rentBtn.className =
      "w-full sm:w-auto bg-stone-300 text-stone-500 font-bold px-6 py-2.5 rounded-xl text-sm cursor-not-allowed";
  }

  const modal = document.getElementById("detailModal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

function closeDetailModal() {
  const modal = document.getElementById("detailModal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

// Tambah rumah baru oleh pemilik
document
  .getElementById("addHouseForm")
  .addEventListener("submit", async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const payload = Object.fromEntries(formData.entries());
    payload.facilities = formData.getAll("facilities");

    try {
      const res = await fetch("/api/houses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok) {
        alert(data.message);
        e.target.reset();
        switchTab("explore");
      } else {
        alert(data.message || "Gagal menayangkan rumah.");
      }
    } catch (err) {
      alert(
        "Gagal terhubung ke server. Pastikan terminal (npm.cmd start) masih menyala.",
      );
    }
  });

// Modal Pilihan Tahun Tinggal
function openRentModal(houseId) {
  selectedHouse = allHouses.find((h) => h.id === houseId);
  if (!selectedHouse) return;

  document.getElementById("modalHouseId").value = selectedHouse.id;
  document.getElementById("modalHouseTitle").textContent = selectedHouse.title;
  document.getElementById("modalHouseLocation").textContent =
    selectedHouse.location;

  const today = new Date().toISOString().split("T")[0];
  document.getElementById("startDate").value = today;

  selectYear(1);
  const modal = document.getElementById("rentModal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

function closeRentModal() {
  const modal = document.getElementById("rentModal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

function selectYear(year) {
  selectedYears = year;
  document.querySelectorAll(".year-btn").forEach((btn) => {
    const btnYear = Number(btn.dataset.year);
    if (btnYear === year) {
      btn.className =
        "year-btn border-2 border-orange-500 bg-orange-50 text-orange-950 rounded-xl py-2.5 text-center transition";
    } else {
      btn.className =
        "year-btn border border-stone-300 hover:border-orange-400 rounded-xl py-2.5 text-center transition";
    }
  });
  updateCalculation();
}

function updateCalculation() {
  if (!selectedHouse) return;

  let discountRate = 0;
  if (selectedYears === 2) discountRate = 0.05;
  if (selectedYears === 3) discountRate = 0.08;
  if (selectedYears >= 4) discountRate = 0.12;

  const baseTotal = selectedHouse.pricePerYear * selectedYears;
  const discountAmount = Math.round(baseTotal * discountRate);
  const finalTotal = baseTotal - discountAmount;
  const monthlyEquiv = Math.round(finalTotal / (selectedYears * 12));

  document.getElementById("calcBasePrice").textContent = formatIDR(
    selectedHouse.pricePerYear,
  );
  document.getElementById("calcDuration").textContent =
    `${selectedYears} Tahun`;
  document.getElementById("calcDiscount").textContent =
    `- ${formatIDR(discountAmount)}`;
  document.getElementById("calcTotalPrice").textContent = formatIDR(finalTotal);
  document.getElementById("calcMonthlyEquiv").textContent =
    `${formatIDR(monthlyEquiv)} / bln`;

  const startVal = document.getElementById("startDate").value;
  if (startVal) {
    const end = new Date(startVal);
    end.setFullYear(end.getFullYear() + selectedYears);
    document.getElementById("endDateInfo").textContent =
      `Masa kontrak berakhir: ${end.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}`;
  }

  const consultMsg = `Halo Pemilik O’Range Living, saya berencana mengontrak *${selectedHouse.title}* (${selectedHouse.location}) selama *${selectedYears} tahun* dengan estimasi total ${formatIDR(finalTotal)}. Boleh minta info jadwal survei?`;
  document.getElementById("modalWaConsultBtn").href = buildWaLink(
    selectedHouse.ownerPhone,
    consultMsg,
  );
}

// Kirim pengajuan sewa ke Backend
document.getElementById("rentForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const payload = {
    houseId: document.getElementById("modalHouseId").value,
    tenantName: document.getElementById("tenantName").value,
    tenantPhone: document.getElementById("tenantPhone").value,
    years: selectedYears,
    startDate: document.getElementById("startDate").value,
  };

  try {
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (res.ok) {
      alert(`${data.message}\nKode Kontrak: ${data.booking.bookingId}`);
      e.target.reset();
      closeRentModal();
      switchTab("bookings");
    } else {
      alert(data.message || "Gagal mengajukan kontrak.");
    }
  } catch (err) {
    alert("Gagal terhubung ke server.");
  }
});

// Ambil riwayat kontrak dari Backend
async function fetchBookings() {
  const res = await fetch("/api/bookings");
  const bookings = await res.json();
  const container = document.getElementById("bookingsList");

  if (bookings.length === 0) {
    container.innerHTML = `<div class="bg-white p-8 rounded-2xl border border-stone-200 text-center text-stone-500">Belum ada kontrak sewa yang tercatat.</div>`;
    return;
  }

  container.innerHTML = bookings
    .map((b) => {
      const confirmWaMsg = `Halo Pemilik O’Range Living, saya *${b.tenantName}* baru saja mengajukan kontrak *${b.houseTitle}* (Kode: *${b.bookingId}*) untuk durasi *${b.years} tahun* mulai ${b.startDate}. Mohon konfirmasinya.`;
      const waConfirmUrl = buildWaLink(b.ownerPhone, confirmWaMsg);

      return `
        <div class="bg-white p-5 rounded-2xl shadow-sm border border-stone-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div class="flex items-center gap-2">
              <span class="text-xs font-bold bg-amber-100 text-amber-900 px-2.5 py-0.5 rounded">${b.bookingId}</span>
              <span class="text-xs font-semibold bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded">Durasi: ${b.years} Tahun</span>
            </div>
            <h3 class="text-lg font-bold text-stone-900 mt-1">${b.houseTitle}</h3>
            <p class="text-xs text-stone-500">${b.houseLocation}</p>
            <p class="text-sm text-stone-700 mt-2">
              Penyewa: <strong>${b.tenantName}</strong> (${b.tenantPhone}) &bull; Periode: <strong>${b.startDate}</strong> s/d <strong>${b.endDate}</strong>
            </p>
          </div>

          <div class="text-left md:text-right w-full md:w-auto border-t md:border-t-0 pt-3 md:pt-0 flex flex-col md:items-end gap-2">
            <div>
              <p class="text-xs text-stone-500">Total Kontrak (${b.years} Tahun)</p>
              <p class="text-lg font-bold text-orange-600">${formatIDR(b.totalPrice)}</p>
            </div>
            <div class="flex flex-wrap gap-2">
              <button onclick="openReportForBooking('${b.houseId}', '${b.tenantName.replace(/'/g, "\\'")}', '${b.tenantPhone}')"
                class="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold px-3 py-1.5 rounded-lg transition">
                Lapor Masalah
              </button>
              <a href="${waConfirmUrl}" target="_blank"
                class="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition">
                Konfirmasi via WA
              </a>
              <button onclick="releaseHouse('${b.houseId}')"
                class="bg-stone-100 hover:bg-stone-200 text-stone-600 text-xs font-semibold px-3 py-1.5 rounded-lg transition">
                Akhiri Kontrak
              </button>
            </div>
          </div>
        </div>
      `;
    })
    .join("");
}

async function releaseHouse(houseId) {
  await fetch(`/api/houses/${houseId}/available`, { method: "PATCH" });
  alert("Status rumah dikembalikan menjadi Tersedia.");
  fetchBookings();
}

// ================= LOGIKA LAPOR KENDALA / KERUSAKAN =================

document.getElementById("reportForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const payload = {
    houseId: document.getElementById("reportHouseSelect").value,
    tenantName: document.getElementById("reportTenantName").value,
    tenantPhone: document.getElementById("reportTenantPhone").value,
    category: document.getElementById("reportCategory").value,
    urgency: document.getElementById("reportUrgency").value,
    description: document.getElementById("reportDescription").value,
  };

  try {
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (res.ok) {
      alert(`${data.message}\nNomor Tiket: ${data.report.reportId}`);
      document.getElementById("reportDescription").value = "";
      fetchReports();
    } else {
      alert(data.message || "Gagal mengirim laporan.");
    }
  } catch (err) {
    alert("Gagal terhubung ke server.");
  }
});

async function fetchReports() {
  try {
    const res = await fetch("/api/reports");
    const reports = await res.json();

    const activeCount = reports.filter((r) => r.status !== "Selesai").length;
    document.getElementById("reportBadge").textContent = activeCount;

    const container = document.getElementById("reportsList");
    if (reports.length === 0) {
      container.innerHTML = `<div class="bg-white p-8 rounded-2xl border border-stone-200 text-center text-stone-500">Belum ada laporan kerusakan kontrakan. Semua hunian dalam kondisi baik.</div>`;
      return;
    }

    container.innerHTML = reports
      .map((r) => {
        const urgencyColor =
          r.urgency === "Darurat"
            ? "bg-rose-100 text-rose-800"
            : r.urgency === "Mendesak"
              ? "bg-amber-100 text-amber-800"
              : "bg-stone-100 text-stone-700";

        const statusColor =
          r.status === "Selesai"
            ? "bg-emerald-100 text-emerald-800"
            : r.status === "Sedang Diperbaiki"
              ? "bg-blue-100 text-blue-800"
              : "bg-orange-100 text-orange-800";

        const reportWaMsg = `Halo Pemilik O’Range Living, saya *${r.tenantName}* ingin melaporkan kendala di kontrakan *${r.houseTitle}* (${r.houseLocation}).\n\n• Tiket: *${r.reportId}*\n• Kategori: *${r.category}*\n• Urgensi: *${r.urgency}*\n• Detail: ${r.description}\n\nMohon bantuannya untuk tindak lanjut perbaikan.`;
        const waReportUrl = buildWaLink(r.ownerPhone, reportWaMsg);

        return `
          <div class="bg-white p-5 rounded-2xl shadow-sm border border-stone-200">
            <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-xs font-bold bg-stone-800 text-white px-2.5 py-0.5 rounded">${r.reportId}</span>
                <span class="text-xs font-semibold px-2.5 py-0.5 rounded ${urgencyColor}">${r.urgency}</span>
                <span class="text-xs font-bold px-2.5 py-0.5 rounded ${statusColor}">${r.status}</span>
              </div>
              <span class="text-[11px] text-stone-400">${r.createdAt}</span>
            </div>

            <h4 class="font-bold text-stone-900 text-base">${r.category} — <span class="text-orange-600">${r.houseTitle}</span></h4>
            <p class="text-xs text-stone-500 mb-2">Pelapor: <strong>${r.tenantName}</strong> (${r.tenantPhone})</p>
            <p class="text-sm text-stone-700 bg-stone-50 p-3 rounded-xl border border-stone-100">${r.description}</p>

            <div class="mt-4 pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-1.5">
                <span class="text-xs text-stone-500">Ubah Status:</span>
                <select onchange="updateReportStatus('${r.reportId}', this.value)"
                  class="px-2.5 py-1 border border-stone-300 rounded-lg text-xs bg-white">
                  <option value="Menunggu Penanganan" ${r.status === "Menunggu Penanganan" ? "selected" : ""}>Menunggu Penanganan</option>
                  <option value="Sedang Diperbaiki" ${r.status === "Sedang Diperbaiki" ? "selected" : ""}>Sedang Diperbaiki</option>
                  <option value="Selesai" ${r.status === "Selesai" ? "selected" : ""}>Selesai</option>
                </select>
              </div>

              <a href="${waReportUrl}" target="_blank"
                class="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg transition">
                Kirim ke WA Pemilik
              </a>
            </div>
          </div>
        `;
      })
      .join("");
  } catch (err) {
    console.error("Gagal mengambil laporan:", err);
  }
}

async function updateReportStatus(reportId, newStatus) {
  await fetch(`/api/reports/${reportId}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: newStatus }),
  });
  fetchReports();
}

// Inisialisasi awal
updateFavBadge();
fetchHouses();
fetchReports();
