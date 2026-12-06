export function validateLogin(email, password) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Masukkan alamat email yang valid.';
  if (!password) return 'Masukkan kata sandi.';
  return '';
}

export function localDate(now = new Date()) {
  return [
    now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0'),
  ].join('-');
}

export function validatePlan(date, note, today = localDate()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return 'Gunakan format YYYY-MM-DD.';
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return 'Tanggal tidak valid.';
  if (date < today) return 'Tanggal kunjungan minimal hari ini.';
  if (note.length > 300) return 'Catatan maksimal 300 karakter.';
  return '';
}

export function validateReview(rating, comment) {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return 'Pilih rating dari 1 sampai 5.';
  if (comment.length > 1000) return 'Ulasan maksimal 1.000 karakter.';
  return '';
}
