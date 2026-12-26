/**
 * ============================================================
 *  DATA UNDANGAN
 *  Ubah nilai di bawah ini saat detail acara sudah tersedia.
 *  Tampilan akad & resepsi akan otomatis terisi, hitung mundur
 *  dan tombol kalender/lokasi akan muncul bila datanya lengkap.
 * ============================================================
 *
 *  Contoh pengisian event:
 *    dateLabel:        "Sabtu, 12 Juni 2027",
 *    countdownTarget:  "2027-06-12T09:00:00+07:00",
 *    calendarStart:    "2027-06-12T09:00:00+07:00",
 *    calendarEnd:      "2027-06-12T12:00:00+07:00",
 *    calendarLocation: "Masjid Agung, Bandung",
 *    akad: {
 *      time:    "09.00 - 11.00 WIB",
 *      venue:   "Masjid Agung",
 *      address: "Jl. Contoh No. 1, Bandung",
 *      mapsUrl: "https://maps.google.com/?q=Masjid+Agung+Bandung",
 *    },
 *
 *  Contoh pengisian story (ganti teks contoh dengan cerita asli):
 *    items: [
 *      { date: "2019", title: "Pertemuan", text: "..." },
 *    ],
 *
 *  Contoh pengisian RSVP:
 *    whatsapp: "6281234567890",   // boleh juga diawali "08"
 *    deadlineLabel: "Mohon konfirmasi sebelum 1 Juni 2027",
 *
 *  Contoh pengisian amplop digital:
 *    accounts: [
 *      { label: "Bank BCA", number: "1234567890", holder: "Mochammad Musa" },
 *      { label: "DANA", number: "081234567890", holder: "Dafina Lulu Hafilah" },
 *    ],
 *    qris: {
 *      image: "assets/qris/qris.png",   // letakkan file QRIS di folder assets/qris/
 *      caption: "QRIS atas nama Dafina Lulu Hafilah",
 *    },
 */
window.INVITATION_CONFIG = {
  // Nama parameter URL untuk nama penerima, contoh: ?kepada=Budi%20Santoso
  recipientParam: "kepada",

  event: {
    // Ditampilkan sebagai tanggal acara. Bila kosong: "Segera Diumumkan".
    dateLabel: "",
    // Target hitung mundur (format ISO 8601 dengan zona waktu).
    countdownTarget: "",
    // Dipakai untuk tombol "Simpan ke Kalender" (Google Calendar).
    calendarStart: "",
    calendarEnd: "",
    calendarLocation: "",

    akad: {
      time: "",
      venue: "",
      address: "",
      mapsUrl: "",
    },

    resepsi: {
      time: "",
      venue: "",
      address: "",
      mapsUrl: "",
    },
  },

  // Perjalanan Cinta — tampil sebagai garis waktu.
  // Kosongkan daftar (items: []) untuk menampilkan pesan "Cerita kami akan segera dibagikan."
  story: {
    items: [
      {
        date: "Bab 1",
        title: "Pertemuan",
        text: "Tuliskan cerita singkat tentang awal pertemuan kalian di sini.",
      },
      {
        date: "Bab 2",
        title: "Tumbuh Bersama",
        text: "Tuliskan momen-momen yang membuat kalian semakin dekat.",
      },
      {
        date: "Bab 3",
        title: "Lamaran",
        text: "Tuliskan cerita tentang momen lamaran dan janji untuk melangkah bersama.",
      },
      {
        date: "Bab 4",
        title: "Menuju Akad",
        text: "Tuliskan harapan dan doa menjelang hari akad.",
      },
    ],
  },

  // RSVP — konfirmasi kehadiran dikirim melalui WhatsApp.
  rsvp: {
    // Nomor WhatsApp tujuan, contoh: "6281234567890" (atau "081234567890").
    // Bila kosong/tidak valid, formulir disembunyikan dan RSVP belum dibuka.
    whatsapp: "",
    // Opsional, tampil di atas formulir. Kosongkan untuk menyembunyikan.
    deadlineLabel: "",
  },

  // Amplop Digital — rekening/e-wallet dan QRIS (opsional).
  gift: {
    accounts: [
      // { label: "Bank BCA", number: "1234567890", holder: "Mochammad Musa" },
    ],
    qris: {
      // Path gambar QRIS, mis. "assets/qris/qris.png". Kosongkan untuk menyembunyikan.
      image: "",
      caption: "",
    },
  },
};
