const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, "database.json");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Data awal otomatis O'Range Living
const initialData = {
  houses: [
    {
      id: "OL-001",
      title: "O’Range Residence Taman Asri",
      location: "Beji, Depok, Jawa Barat",
      bedrooms: 2,
      bathrooms: 1,
      area: "72 / 54 m²",
      pricePerYear: 18000000,
      facilities: [
        "Carport Mobil",
        "Bebas Banjir",
        "Dekat Stasiun KRL",
        "Token Listrik 2200W",
      ],
      description:
        "Rumah minimalis modern di lingkungan tenang dan aman. Akses 5 menit ke stasiun KRL, carport muat 1 mobil + 2 motor, air tanah jernih.",
      ownerName: "Admin O’Range Living",
      ownerPhone: "089528821712",
      image:
        "https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=900&q=80",
      status: "Tersedia",
    },
    {
      id: "OL-002",
      title: "Villa Kontrakan Keluarga Halaman Luas",
      location: "Mlati, Sleman, Yogyakarta",
      bedrooms: 3,
      bathrooms: 2,
      area: "120 / 85 m²",
      pricePerYear: 22000000,
      facilities: [
        "Carport Mobil",
        "Halaman Luas",
        "Kitchen Set",
        "Bebas Banjir",
      ],
      description:
        "Sangat ideal untuk keluarga. Halaman depan dan belakang luas, sudah dilengkapi kitchen set minimalis, sirkulasi udara sejuk.",
      ownerName: "Admin O’Range Living",
      ownerPhone: "089528821712",
      image:
        "https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=900&q=80",
      status: "Tersedia",
    },
    {
      id: "OL-003",
      title: "Modern Townhouse Dekat Kampus",
      location: "Coblong, Bandung, Jawa Barat",
      bedrooms: 2,
      bathrooms: 2,
      area: "80 / 65 m²",
      pricePerYear: 26000000,
      facilities: [
        "AC Terpasang",
        "Water Heater",
        "Keamanan 24 Jam",
        "Dekat Kampus",
      ],
      description:
        "Hunian 2 lantai siap huni dengan udara sejuk Bandung Utara. Sudah termasuk AC kamar utama, water heater, dan kanopi.",
      ownerName: "Admin O’Range Living",
      ownerPhone: "089528821712",
      image:
        "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=900&q=80",
      status: "Tersedia",
    },
    {
      id: "OL-004",
      title: "Rumah Sudut Cluster Harmoni",
      location: "Cibubur, Jakarta Timur",
      bedrooms: 3,
      bathrooms: 2,
      area: "105 / 75 m²",
      pricePerYear: 28000000,
      facilities: [
        "Carport Mobil",
        "Keamanan 24 Jam",
        "Kitchen Set",
        "Akses Tol Dekat",
      ],
      description:
        "Posisi hook dengan pencahayaan alami maksimal. Lokasi strategis dekat gerbang tol dan pusat perbelanjaan.",
      ownerName: "Admin O’Range Living",
      ownerPhone: "089528821712",
      image:
        "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=900&q=80",
      status: "Tersedia",
    },
  ],
  bookings: [],
  reports: [],
};

function readDB() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2));
  }
  const data = JSON.parse(fs.readFileSync(DB_FILE, "utf-8"));
  if (!Array.isArray(data.houses)) data.houses = [];
  if (!Array.isArray(data.bookings)) data.bookings = [];
  if (!Array.isArray(data.reports)) data.reports = [];
  return data;
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

function calculateDiscountRate(years) {
  if (years === 2) return 0.05;
  if (years === 3) return 0.08;
  if (years >= 4) return 0.12;
  return 0;
}

// GET semua daftar rumah
app.get("/api/houses", (req, res) => {
  const db = readDB();
  res.json(db.houses);
});

// POST tambah rumah baru jadi kontrakan
app.post("/api/houses", (req, res) => {
  const {
    title,
    location,
    bedrooms,
    bathrooms,
    area,
    pricePerYear,
    facilities,
    description,
    ownerName,
    ownerPhone,
    image,
  } = req.body;

  if (!title || !location || !pricePerYear || !ownerName) {
    return res
      .status(400)
      .json({
        message:
          "Judul rumah, lokasi, harga sewa, dan nama pemilik wajib diisi.",
      });
  }

  const db = readDB();
  const newHouse = {
    id: "OL-" + String(Date.now()).slice(-4),
    title: title.trim(),
    location: location.trim(),
    bedrooms: Number(bedrooms) || 2,
    bathrooms: Number(bathrooms) || 1,
    area: area && area.trim() ? area.trim() : "72 / 54 m²",
    pricePerYear: Number(pricePerYear),
    facilities:
      Array.isArray(facilities) && facilities.length > 0
        ? facilities
        : ["Siap Huni", "Listrik Token"],
    description:
      description && description.trim()
        ? description.trim()
        : "Rumah kontrakan nyaman siap huni di O’Range Living.",
    ownerName: ownerName.trim(),
    ownerPhone:
      ownerPhone && ownerPhone.trim() ? ownerPhone.trim() : "089528821712",
    image:
      image && image.trim().startsWith("http")
        ? image.trim()
        : "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=900&q=80",
    status: "Tersedia",
  };

  db.houses.unshift(newHouse);
  writeDB(db);

  res
    .status(201)
    .json({
      message: "Rumah berhasil ditayangkan di O’Range Living!",
      house: newHouse,
    });
});

// GET semua riwayat kontrak
app.get("/api/bookings", (req, res) => {
  const db = readDB();
  res.json(db.bookings);
});

// POST ajukan sewa multi-tahun
app.post("/api/bookings", (req, res) => {
  const { houseId, tenantName, tenantPhone, years, startDate } = req.body;
  const durationYears = Number(years);

  if (!houseId || !tenantName || !tenantPhone || !durationYears || !startDate) {
    return res
      .status(400)
      .json({
        message: "Mohon lengkapi semua data penyewa dan tanggal mulai.",
      });
  }

  const db = readDB();
  const houseIndex = db.houses.findIndex((h) => h.id === houseId);

  if (houseIndex === -1) {
    return res.status(404).json({ message: "Rumah tidak ditemukan." });
  }

  if (db.houses[houseIndex].status !== "Tersedia") {
    return res
      .status(400)
      .json({ message: "Maaf, rumah ini sudah dikontrak penyewa lain." });
  }

  const house = db.houses[houseIndex];
  const baseTotal = house.pricePerYear * durationYears;
  const discountRate = calculateDiscountRate(durationYears);
  const discountAmount = Math.round(baseTotal * discountRate);
  const finalTotal = baseTotal - discountAmount;

  const start = new Date(startDate);
  const end = new Date(start);
  end.setFullYear(end.getFullYear() + durationYears);

  const newBooking = {
    bookingId: "ORL-" + Date.now().toString().slice(-6),
    houseId: house.id,
    houseTitle: house.title,
    houseLocation: house.location,
    ownerPhone: house.ownerPhone || "089528821712",
    tenantName: tenantName.trim(),
    tenantPhone: tenantPhone.trim(),
    years: durationYears,
    startDate,
    endDate: end.toISOString().split("T")[0],
    pricePerYear: house.pricePerYear,
    discountAmount,
    totalPrice: finalTotal,
    createdAt: new Date().toISOString(),
  };

  db.houses[houseIndex].status = "Sudah Dikontrak";
  db.bookings.unshift(newBooking);
  writeDB(db);

  res
    .status(201)
    .json({
      message: "Pengajuan kontrak berhasil dicatat!",
      booking: newBooking,
    });
});

// PATCH kembalikan status rumah menjadi Tersedia
app.patch("/api/houses/:id/available", (req, res) => {
  const db = readDB();
  const house = db.houses.find((h) => h.id === req.params.id);
  if (!house)
    return res.status(404).json({ message: "Rumah tidak ditemukan." });

  house.status = "Tersedia";
  writeDB(db);
  res.json({ message: "Status rumah kembali Tersedia.", house });
});

// ================= ENDPOINT LAPORAN MASALAH / KENDALA =================

// GET semua laporan masalah kontrakan
app.get("/api/reports", (req, res) => {
  const db = readDB();
  res.json(db.reports);
});

// POST kirim laporan kendala baru
app.post("/api/reports", (req, res) => {
  const { houseId, tenantName, tenantPhone, category, urgency, description } =
    req.body;

  if (!houseId || !tenantName || !category || !description) {
    return res
      .status(400)
      .json({
        message:
          "Unit rumah, nama pelapor, kategori masalah, dan detail keluhan wajib diisi.",
      });
  }

  const db = readDB();
  const house = db.houses.find((h) => h.id === houseId);

  const newReport = {
    reportId: "RPT-" + Date.now().toString().slice(-6),
    houseId,
    houseTitle: house ? house.title : "Unit Kontrakan O’Range Living",
    houseLocation: house ? house.location : "-",
    ownerPhone: house && house.ownerPhone ? house.ownerPhone : "089528821712",
    tenantName: tenantName.trim(),
    tenantPhone: tenantPhone && tenantPhone.trim() ? tenantPhone.trim() : "-",
    category,
    urgency: urgency || "Normal",
    description: description.trim(),
    status: "Menunggu Penanganan",
    createdAt: new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
  };

  db.reports.unshift(newReport);
  writeDB(db);

  res
    .status(201)
    .json({ message: "Laporan kendala berhasil dikirim!", report: newReport });
});

// PATCH perbarui status penanganan laporan
app.patch("/api/reports/:id/status", (req, res) => {
  const { status } = req.body;
  const db = readDB();
  const report = db.reports.find((r) => r.reportId === req.params.id);

  if (!report) {
    return res.status(404).json({ message: "Laporan tidak ditemukan." });
  }

  report.status = status;
  writeDB(db);
  res.json({
    message: `Status laporan diperbarui menjadi "${status}".`,
    report,
  });
});

app.listen(PORT, () => {
  console.log(`Server O’Range Living berjalan di http://localhost:${PORT}`);
});
