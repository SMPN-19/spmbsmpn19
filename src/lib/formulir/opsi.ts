// Pilihan isian formulir — diambil dari formulir lama (Index.html) agar data tetap konsisten.

export type Opsi = string | [nilai: string, label: string];

export const ABK_SURAT: Opsi[] = ["Ada — akan dilampirkan", "Tidak Ada", "Sedang Diproses"];
export const AGAMA: Opsi[] = ["Islam", "Kristen Protestan", "Kristen Katolik", "Hindu", "Buddha", "Konghucu"];
export const GOLONGAN_DARAH: Opsi[] = ["A", "B", "AB", "O", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
export const HUBUNGAN_WALI: Opsi[] = ["Kakek / Nenek", "Paman / Bibi", "Kakak Kandung", "Saudara Jauh", "Tetangga Dipercaya", "Lainnya"];
export const JALUR_PENDAFTARAN: Opsi[] = ["Domisili", "Afirmasi", "Mutasi", "Prestasi Akademik", "Prestasi Non Akademik"];
export const JENIS_KELAMIN: Opsi[] = ["Laki-laki", "Perempuan"];
export const KD1_HUBUNGAN: Opsi[] = ["Kakek / Nenek", "Paman / Bibi", "Kakak Kandung", "Sepupu", "Tetangga", "Rekan Kerja Orangtua", "Guru / Tokoh Masyarakat", "Lainnya"];
export const KD2_HUBUNGAN: Opsi[] = ["Kakek / Nenek", "Paman / Bibi", "Kakak Kandung", "Sepupu", "Tetangga", "Rekan Kerja Orangtua", "Lainnya"];
export const KEWARGANEGARAAN: Opsi[] = [["WNI", "Warga Negara Indonesia (WNI)"], ["WNA", "Warga Negara Asing (WNA)"]];
export const KONDISI_ORTU: Opsi[] = ["Masih Hidup", "Sudah Meninggal"];
export const PENDIDIKAN: Opsi[] = ["Tidak Sekolah", "SD/MI", "SMP/MTs", "SMA/SMK/MA", "D1/D2/D3", "Sarjana (S1)", "Magister (S2)", "Doktor (S3)"];
export const PENGHASILAN: Opsi[] = ["Tidak Berpenghasilan", "< Rp 1.000.000", "Rp 1.000.000 – Rp 2.000.000", "Rp 2.000.000 – Rp 3.500.000", "Rp 3.500.000 – Rp 5.000.000", "> Rp 5.000.000"];
export const TINGKAT_PRESTASI: Opsi[] = ["Sekolah", "Kecamatan", "Kota/Kabupaten", "Provinsi", "Nasional", "Internasional"];
export const RIWAYAT_KELUAR: Opsi[] = ["Lulus", "Mutasi", "Dikeluarkan", "Mengundurkan Diri", "Wafat", "Hilang", "Putus Sekolah", "Lainnya"];
export const STATUS_AYAH: Opsi[] = ["Ayah Kandung", "Ayah Tiri", "Ayah Angkat", "Wali Laki-laki"];
export const JENIS_PENDAFTARAN: Opsi[] = ["Siswa Baru", "Pindahan (Mutasi)"];
export const STATUS_IBU: Opsi[] = ["Ibu Kandung", "Ibu Tiri", "Ibu Angkat", "Wali Perempuan"];
export const STATUS_KELUARGA: Opsi[] = ["Anak Kandung", "Anak Tiri", "Anak Angkat", "Anak Asuh", "Lainnya"];
export const TEMPAT_TINGGAL: Opsi[] = ["Rumah Orangtua", "Rumah Wali", "Rumah Dinas", "Kos/Kontrakan", "Asrama", "Panti Asuhan"];
export const VAKSIN_COVID: Opsi[] = ["Belum Vaksin", "Sudah Vaksin Dosis 1", "Sudah Vaksin Dosis 2", "Sudah Vaksin Booster"];
export const TINGGAL_BERSAMA: string[] = ["Orangtua", "Saudara Kandung", "Kakek/Nenek", "Om/Tante", "Wali", "Sendiri", "Teman/Kos"];
export const TRANSPORTASI: string[] = ["Jalan Kaki", "Sepeda", "Sepeda Motor", "Mobil Pribadi", "Mobil Antar Jemput", "Angkutan Umum", "Ojek", "Ojek Online"];
export const JENIS_ABK: string[] = ["Tunanetra", "Tunarungu", "Tunawicara", "Tunadaksa", "Tunagrahita", "Autisme", "ADHD", "Disleksia", "Lambat Belajar", "Berbakat Istimewa", "Lainnya"];
