"""Bersihkan data spreadsheet lama SPMB SMPN 19 → JSON siap impor ke Supabase.

Pemakaian: python3 -I bersihkan.py <db.xlsx> <folder_keluaran>
Keluaran:
  pendaftar.json   — baris untuk tabel public.pendaftar
  kelas.json       — baris untuk tabel public.kelas
  log.json         — baris untuk tabel public.log_aktivitas
  laporan.csv      — daftar nilai yang dikoreksi otomatis / dikosongkan (untuk dicek panitia)
"""
import csv
import datetime as dt
import json
import os
import re
import sys

import openpyxl

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
wb = openpyxl.load_workbook(SRC, data_only=True)

laporan = []  # (no_pendaftaran, kolom, nilai_asal, hasil, keterangan)


def catat(no, kolom, asal, hasil, ket):
    laporan.append((no, kolom, '' if asal is None else str(asal), '' if hasil is None else str(hasil), ket))


# ---------------------------------------------------------------- helper umum
def kosong(v):
    return v is None or (isinstance(v, str) and v.strip() in ('', '-', '#ERROR!', 'Tidak ada', 'tidak ada'))


def teks(v):
    if kosong(v):
        return None
    if isinstance(v, float) and v.is_integer():
        return f'{v:.0f}'
    if isinstance(v, (dt.datetime, dt.date)):
        return v.strftime('%Y-%m-%d')
    return str(v).strip() or None


def digit(v):
    if kosong(v):
        return ''
    if isinstance(v, float):
        v = f'{v:.0f}'
    return re.sub(r'\D', '', str(v))


def tanggal(v):
    if kosong(v):
        return None
    if isinstance(v, dt.datetime):
        return v.date().isoformat()
    s = str(v).strip()
    for f in ('%Y-%m-%d', '%d/%m/%Y'):
        try:
            return dt.datetime.strptime(s, f).date().isoformat()
        except ValueError:
            pass
    return None


def waktu_wita(v):
    """Waktu pendaftaran/log. Teks 'dd/mm/yyyy HH:MM:SS' dibaca apa adanya.
    Sel yang sudah jadi tanggal oleh Google Sheets tertukar hari↔bulan
    (Sheets membacanya sebagai format Amerika), jadi ditukar kembali."""
    if kosong(v):
        return None, False
    if isinstance(v, dt.datetime):
        w = v.replace(month=v.day, day=v.month)
        tukar = True
    else:
        w = dt.datetime.strptime(str(v).strip(), '%d/%m/%Y %H:%M:%S')
        tukar = False
    return w.strftime('%Y-%m-%dT%H:%M:%S+08:00'), tukar


def ya_tidak(v):
    s = (teks(v) or '').lower()
    if s.startswith('ya') or s.startswith('ada'):
        return True
    if s.startswith('tidak'):
        return False
    return None


def daftar(v):
    s = teks(v)
    return [x.strip() for x in s.split(',') if x.strip()] if s else []


def no_hp(no, kolom, v):
    d = digit(v)
    if not d:
        return None
    if d.startswith('62'):
        d = '0' + d[2:]
    elif d.startswith('8'):
        d = '0' + d
    if not 9 <= len(d) <= 14:
        catat(no, kolom, teks(v), d, 'nomor HP panjangnya tidak wajar — mohon dicek')
    return d


def angka_rentang(no, kolom, v, lo, hi):
    if kosong(v):
        return None
    try:
        x = float(v)
    except (TypeError, ValueError):
        catat(no, kolom, v, None, 'bukan angka — dikosongkan')
        return None
    if x == 0:
        return None
    if lo <= x <= hi:
        return round(x, 2)
    catat(no, kolom, v, None, f'di luar batas wajar ({lo}–{hi}) — dikosongkan')
    return None


def tahun(no, kolom, v):
    if kosong(v):
        return None
    try:
        x = int(float(v))
    except (TypeError, ValueError):
        catat(no, kolom, v, None, 'bukan tahun — dikosongkan')
        return None
    if 2000 <= x <= 2100:
        return x
    if 2000 <= -x <= 2100:
        catat(no, kolom, v, -x, 'tanda minus dihapus')
        return -x
    catat(no, kolom, v, None, 'tahun tidak wajar — dikosongkan')
    return None


ANGKA = r'(\d+(?:\s*[.,]\s*\d+)?)'


def ke_float(s):
    return float(re.sub(r'\s', '', s).replace(',', '.'))


def jarak_km(no, v):
    """Ubah isian jarak bebas ('300 meter', '1,5 Km', '2 kilo', '±850 meter') ke km."""
    if kosong(v):
        return None
    if isinstance(v, (int, float)):
        s = f'{v}'
    else:
        s = str(v).strip()
    low = s.lower()
    nums = [ke_float(x) for x in re.findall(ANGKA, low)]
    if not nums:
        catat(no, 'Jarak ke Sekolah', s, None, 'tidak terbaca — dikosongkan')
        return None
    x = sum(nums[:2]) / len(nums[:2]) if re.search(r'\d\s*[-/]\s*\d', low) else nums[0]
    if re.search(r'\d\s*(m\b|meter|mtr)', low) and not re.search(r'km|kilo', low):
        if x < 10 and 'meter' in low:  # mis. '1,7 meter' → jelas maksudnya km
            catat(no, 'Jarak ke Sekolah', s, x, 'satuan "meter" tidak wajar untuk angka ini, dianggap km')
            return round(x, 2)
        hasil = round(x / 1000, 3)
        return hasil
    if x >= 50:
        # Form lama otomatis menambah "Km"; orang tua yang mengetik meter (mis. 500)
        # tersimpan sebagai "500 Km". Angka ≥ 50 km tidak masuk akal untuk siswa
        # yang mendaftar ke SMPN 19, jadi dianggap meter.
        hasil = round(x / 1000, 3)
        catat(no, 'Jarak ke Sekolah', s, hasil, 'kemungkinan meter, bukan km — dikonversi')
        return hasil
    if x > 20:
        catat(no, 'Jarak ke Sekolah', s, x, 'jarak cukup jauh — mohon dicek')
    if re.search(r'\d\s*-\s*\d', low):
        catat(no, 'Jarak ke Sekolah', s, round(x, 2), 'rentang — diambil nilai tengah')
    if 'kg' in low:
        catat(no, 'Jarak ke Sekolah', s, round(x, 2), 'tertulis "kg", dianggap km')
    return round(x, 2)


def menit(no, v):
    if kosong(v):
        return None
    s = f'{v:.0f}' if isinstance(v, float) else str(v).strip()
    nums = [int(x) for x in re.findall(r'\d+', s)]
    if not nums:
        catat(no, 'Waktu Tempuh', s, None, 'tidak terbaca — dikosongkan')
        return None
    if re.search(r'\d\s*[-/]\s*\d', s):
        x = round(sum(nums[:2]) / 2)
        catat(no, 'Waktu Tempuh', s, x, 'rentang — diambil nilai tengah')
        return x
    x = nums[0]
    if x > 180:
        catat(no, 'Waktu Tempuh', s, None, 'tidak wajar — dikosongkan')
        return None
    return x


def pola(no, kolom, v, n):
    d = digit(v)
    if not d:
        return None
    if len(d) == n:
        return d
    catat(no, kolom, teks(v), None, f'bukan {n} digit — dikosongkan')
    return None


# ---------------------------------------------------------------- data kelas
ws_k = wb['Data Kelas']
hk = [c.value for c in ws_k[1]]
kelas = []
for r in ws_k.iter_rows(min_row=2, values_only=True):
    if not r[1]:
        continue
    o = dict(zip(hk, r))
    kelas.append({
        'nama': teks(o['Nama Kelas']),
        'wali_kelas': teks(o['Wali Kelas']),
        'kapasitas': int(o['Kapasitas'] or 32),
        'tahun_ajaran': teks(o['Tahun Ajaran']) or '2026/2027',
    })

# ---------------------------------------------------------------- data siswa
DOK = {
    'Kartu Keluarga (KK)': 'kk',
    'Akta Kelahiran': 'akta',
    'Ijazah/SKL SD': 'ijazah',
    'Pas Foto': 'foto',
    'Foto Rumah (bertitik koordinat/timestamp)': 'rumah',
    'KIP/KIS (jika ada)': 'kip',
}

ws = wb['Data Siswa']
h = [c.value for c in ws[1]]
pendaftar = []
for r in ws.iter_rows(min_row=2, values_only=True):
    if not any(v not in (None, '') for v in r):
        continue
    o = dict(zip(h, r))
    g = lambda k: o.get(k)
    no = teks(g('No. Pendaftaran'))

    waktu, tukar = waktu_wita(g('Waktu Daftar'))
    if tukar:
        catat(no, 'Waktu Daftar', g('Waktu Daftar'), waktu, 'hari & bulan tertukar oleh Google Sheets — diperbaiki')

    nisn = digit(g('NISN'))
    if 8 <= len(nisn) < 10:
        nisn = nisn.zfill(10)  # angka nol di depan hilang karena Sheets menganggapnya angka

    prestasi = []
    for i in (1, 2, 3):
        p = {
            'nama': teks(g(f'Prestasi {i} - Nama')),
            'tingkat': teks(g(f'Prestasi {i} - Tingkat')),
            'tahun': teks(g(f'Prestasi {i} - Tahun')),
            'penyelenggara': teks(g(f'Prestasi {i} - Penyelenggara')),
        }
        if p['nama']:
            prestasi.append(p)
    beasiswa = []
    for i in (1, 2):
        b = {
            'nama': teks(g(f'Beasiswa {i} - Nama')),
            'pemberi': teks(g(f'Beasiswa {i} - Pemberi')),
            'tahun': teks(g(f'Beasiswa {i} - Tahun')),
            'nominal': teks(g(f'Beasiswa {i} - Nominal')),
        }
        if b['nama']:
            beasiswa.append(b)
    kontak = []
    for i in (1, 2):
        k = {
            'nama': teks(g(f'KD{i} - Nama')),
            'hubungan': teks(g(f'KD{i} - Hubungan')),
            'no_hp': no_hp(no, f'KD{i} - No. HP', g(f'KD{i} - No. HP')),
            'pekerjaan': teks(g(f'KD{i} - Pekerjaan')),
            'alamat': teks(g(f'KD{i} - Alamat')),
        }
        if k['nama']:
            kontak.append(k)

    checklist = []
    for x in daftar(g('Checklist Dokumen')):
        checklist.append(DOK.get(x, x))

    pendaftar.append({
        'no_pendaftaran': no,
        'tahun_ajaran': '2026/2027',
        'waktu_daftar': waktu,
        'status': teks(g('Status')) or 'Menunggu Verifikasi',
        'jalur_pendaftaran': teks(g('Jalur Pendaftaran')),
        'nisn': nisn,
        'nik': digit(g('NIK Siswa')),
        'no_kk': pola(no, 'No. KK', g('No. KK'), 16),
        'nama': teks(g('Nama Siswa')),
        'tempat_lahir': teks(g('Tempat Lahir')),
        'tanggal_lahir': tanggal(g('Tanggal Lahir')),
        'jenis_kelamin': teks(g('Jenis Kelamin')),
        'agama': teks(g('Agama')),
        'suku_bangsa': teks(g('Suku Bangsa')),
        'asal_daerah': teks(g('Asal Daerah')),
        'kewarganegaraan': teks(g('Kewarganegaraan')),
        'status_keluarga': teks(g('Status Keluarga')),
        'no_telepon': no_hp(no, 'No. Telepon Siswa', g('No. Telepon Siswa')),
        'email': (teks(g('Email Siswa')) or '').lower() or None,
        'jumlah_saudara': int(float(g('Jumlah Saudara'))) if not kosong(g('Jumlah Saudara')) else None,
        'anak_ke': int(float(g('Anak Ke'))) if not kosong(g('Anak Ke')) else None,
        'penerima_kip': ya_tidak(g('Penerima KIP/KIS/KKS')),
        'nomor_kip': teks(g('Nomor KIP/KIS/KKS')),
        'alamat': teks(g('Alamat Domisili')),
        'rt': digit(g('RT')).zfill(3) if digit(g('RT')) else None,
        'rw': digit(g('RW')).zfill(3) if digit(g('RW')) else None,
        'kelurahan': teks(g('Kelurahan')),
        'kecamatan': teks(g('Kecamatan')),
        'kota': teks(g('Kota/Kab.')),
        'kode_pos': digit(g('Kode Pos')) or None,
        'tempat_tinggal': teks(g('Tempat Tinggal')),
        'tinggal_bersama': daftar(g('Tinggal Bersama')),
        'transportasi': daftar(g('Transportasi ke Sekolah')),
        'jarak_sekolah_km': jarak_km(no, g('Jarak ke Sekolah')),
        'waktu_tempuh_menit': menit(no, g('Waktu Tempuh')),
        'url_maps': teks(g('URL Google Maps')),

        'ayah_nama': teks(g('Nama Ayah')),
        'ayah_status': teks(g('Status Ayah')),
        'ayah_kondisi': teks(g('Kondisi Ayah')),
        'ayah_nik': pola(no, 'NIK Ayah', g('NIK Ayah'), 16),
        'ayah_tempat_lahir': teks(g('Tempat Lahir Ayah')),
        'ayah_tgl_lahir': tanggal(g('Tgl Lahir Ayah')),
        'ayah_pendidikan': teks(g('Pendidikan Ayah')),
        'ayah_pekerjaan': teks(g('Pekerjaan Ayah')),
        'ayah_penghasilan': teks(g('Penghasilan Ayah')),
        'ayah_no_hp': no_hp(no, 'No. HP Ayah', g('No. HP Ayah')),
        'ayah_alamat': teks(g('Alamat Ayah')),

        'ibu_nama': teks(g('Nama Ibu')),
        'ibu_status': teks(g('Status Ibu')),
        'ibu_kondisi': teks(g('Kondisi Ibu')),
        'ibu_nik': pola(no, 'NIK Ibu', g('NIK Ibu'), 16),
        'ibu_tempat_lahir': teks(g('Tempat Lahir Ibu')),
        'ibu_tgl_lahir': tanggal(g('Tgl Lahir Ibu')),
        'ibu_pendidikan': teks(g('Pendidikan Ibu')),
        'ibu_pekerjaan': teks(g('Pekerjaan Ibu')),
        'ibu_penghasilan': teks(g('Penghasilan Ibu')),
        'ibu_no_hp': no_hp(no, 'No. HP Ibu', g('No. HP Ibu')),
        'ibu_alamat': teks(g('Alamat Ibu')),

        'wali_nama': teks(g('Nama Wali')),
        'wali_hubungan': teks(g('Hubungan Wali')),
        'wali_nik': pola(no, 'NIK Wali', g('NIK Wali'), 16),
        'wali_tgl_lahir': tanggal(g('Tgl Lahir Wali')),
        'wali_pekerjaan': teks(g('Pekerjaan Wali')),
        'wali_no_hp': no_hp(no, 'No. HP Wali', g('No. HP Wali')),
        'wali_alamat': teks(g('Alamat Wali')),

        'tinggi_badan_cm': angka_rentang(no, 'Tinggi Badan (cm)', g('Tinggi Badan (cm)'), 50, 250),
        'berat_badan_kg': angka_rentang(no, 'Berat Badan (kg)', g('Berat Badan (kg)'), 10, 200),
        'lingkar_kepala_cm': angka_rentang(no, 'Lingkar Kepala (cm)', g('Lingkar Kepala (cm)'), 20, 100),
        'lingkar_pinggang_cm': angka_rentang(no, 'Lingkar Pinggang (cm)', g('Lingkar Pinggang (cm)'), 20, 200),
        'golongan_darah': teks(g('Golongan Darah')),
        'vaksin_covid': teks(g('Vaksin COVID-19')),
        'penyakit_tetap_ada': ya_tidak(g('Penyakit Tetap Ada')),
        'penyakit_tetap': teks(g('Penyakit Tetap/Cacat')),
        'penyakit_menular_ada': ya_tidak(g('Penyakit Menular Ada')),
        'penyakit_menular': teks(g('Penyakit Menular')),
        'alergi_ada': ya_tidak(g('Alergi Ada')),
        'alergi': teks(g('Riwayat Alergi')),
        'riwayat_sakit': teks(g('Riwayat Sakit')),

        'abk_ada': ya_tidak(g('ABK Ada')),
        'abk_jenis': daftar(g('Jenis Kebutuhan Khusus')),
        'abk_keterangan': teks(g('Keterangan ABK')),
        'abk_surat': teks(g('Surat Keterangan ABK')),
        'abk_fasilitas': teks(g('Fasilitas Dibutuhkan')),

        'jenis_pendaftaran': teks(g('Status Pendaftaran')),
        'riwayat_keluar_sd': teks(g('Riwayat Keluar SD')),
        'pernah_paud': ya_tidak(g('Pernah PAUD')),
        'pernah_tk': ya_tidak(g('Pernah TK')),
        'sd_nama': teks(g('Nama SD/MI Asal')),
        'sd_alamat': teks(g('Alamat SD/MI Asal')),
        'sd_npsn': pola(no, 'NPSN SD/MI', g('NPSN SD/MI'), 8),
        'sd_tahun_masuk': tahun(no, 'Tahun Masuk SD', g('Tahun Masuk SD')),
        'sd_tahun_lulus': tahun(no, 'Tahun Lulus SD', g('Tahun Lulus SD')),
        'tgl_masuk': tanggal(g('Tgl Masuk SMPN 19')),
        'no_ijazah_sd': teks(g('No. Ijazah SD')),
        'no_skhun_sd': teks(g('No. SKHUN SD')),

        'prestasi': prestasi,
        'beasiswa': beasiswa,
        'kontak_darurat': kontak,

        'drive_folder_url': teks(g('Link Folder Dokumen (Drive)')),
        'kelas_nama': teks(g('Kelas')),  # dipetakan ke kelas_id saat impor
        'nomor_induk': teks(g('Nomor Induk')),
        'catatan_verifikasi': teks(g('Catatan Verifikasi')),
        'checklist_dokumen': checklist,
    })

# ---------------------------------------------------------------- log aktivitas
ws_l = wb['Log Aktivitas']
log = []
for r in ws_l.iter_rows(min_row=2, values_only=True):
    if not any(r[:4]):
        continue
    w, _ = waktu_wita(r[0])
    log.append({
        'waktu': w,
        'username': teks(r[1]),
        'aksi': (teks(r[2]) or '').upper(),
        'detail': teks(r[3]),
    })

# ---------------------------------------------------------------- pemeriksaan akhir
gagal = []
for p in pendaftar:
    if not re.fullmatch(r'\d{10}', p['nisn'] or ''):
        gagal.append((p['no_pendaftaran'], 'nisn', p['nisn']))
    if not re.fullmatch(r'\d{16}', p['nik'] or ''):
        gagal.append((p['no_pendaftaran'], 'nik', p['nik']))
    for k in ('nama', 'jalur_pendaftaran', 'waktu_daftar'):
        if not p[k]:
            gagal.append((p['no_pendaftaran'], k, p[k]))
assert not gagal, gagal
assert len({p['no_pendaftaran'] for p in pendaftar}) == len(pendaftar)

with open(os.path.join(OUT, 'pendaftar.json'), 'w') as f:
    json.dump(pendaftar, f, ensure_ascii=False, separators=(',', ':'))
with open(os.path.join(OUT, 'kelas.json'), 'w') as f:
    json.dump(kelas, f, ensure_ascii=False, separators=(',', ':'))
with open(os.path.join(OUT, 'log.json'), 'w') as f:
    json.dump(log, f, ensure_ascii=False, separators=(',', ':'))
with open(os.path.join(OUT, 'laporan.csv'), 'w', newline='', encoding='utf-8-sig') as f:
    w = csv.writer(f)
    w.writerow(['No. Pendaftaran', 'Kolom', 'Nilai Asal', 'Nilai di Sistem Baru', 'Keterangan'])
    w.writerows(sorted(laporan))

print('pendaftar', len(pendaftar), '| kelas', len(kelas), '| log', len(log), '| catatan laporan', len(laporan))
