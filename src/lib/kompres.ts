// Mengecilkan foto di browser sebelum diunggah: sisi terpanjang maks. 1600 px, JPEG.
// Foto HP (3–8 MB) biasanya menjadi 200–600 KB tanpa kehilangan keterbacaan.

const SISI_MAKS = 1600;

export async function kompresGambar(berkas: File, mutu = 0.82): Promise<File> {
  if (!berkas.type.startsWith("image/") || berkas.type === "image/gif") return berkas;

  let gambar: ImageBitmap | HTMLImageElement;
  try {
    gambar = await createImageBitmap(berkas, { imageOrientation: "from-image" });
  } catch {
    gambar = await new Promise<HTMLImageElement>((ok, gagal) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = () => gagal(new Error("Gambar tidak dapat dibaca."));
      img.src = URL.createObjectURL(berkas);
    });
  }

  const lebar = "naturalWidth" in gambar ? gambar.naturalWidth : gambar.width;
  const tinggi = "naturalHeight" in gambar ? gambar.naturalHeight : gambar.height;
  const skala = Math.min(1, SISI_MAKS / Math.max(lebar, tinggi));
  const w = Math.round(lebar * skala);
  const h = Math.round(tinggi * skala);

  const kanvas = document.createElement("canvas");
  kanvas.width = w;
  kanvas.height = h;
  const ctx = kanvas.getContext("2d");
  if (!ctx) return berkas;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(gambar, 0, 0, w, h);
  if ("close" in gambar) gambar.close();

  const blob = await new Promise<Blob | null>((ok) => kanvas.toBlob(ok, "image/jpeg", mutu));
  if (!blob) return berkas;
  if (blob.size >= berkas.size && berkas.type === "image/jpeg" && skala === 1) return berkas;
  const nama = berkas.name.replace(/\.[^.]+$/, "") + ".jpg";
  return new File([blob], nama, { type: "image/jpeg", lastModified: Date.now() });
}

export function formatUkuran(byte: number) {
  if (byte < 1024 * 1024) return `${Math.max(1, Math.round(byte / 1024))} KB`;
  return `${(byte / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}
