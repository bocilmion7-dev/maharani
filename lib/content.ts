export const contentFields = [
 ['title','Nama brand','Maharani Karaoke'],['headline','Judul utama','Your room. Your stage.'],['subtitle','Deskripsi utama','Nikmati ruang karaoke privat bersama orang terdekat.'],['cta','Tombol reservasi','Pesan room'],['about','Tentang kami',''],['hours','Informasi jam operasional',''],['terms','Ketentuan reservasi',''],['contact','Kontak',''],['faq','Pertanyaan umum',''],['promo_title','Judul promosi',''],['promo_text','Deskripsi promosi',''],['footer','Teks footer',''],['gallery_caption','Keterangan galeri','']
] as const;
export const imageFields = ['logo','banner','promo_image','cafe_image','gallery_1','gallery_2','gallery_3'] as const;
export const imageLabels: Record<string, string> = {
  logo: 'Logo',
  banner: 'Banner utama',
  promo_image: 'Gambar promo',
  cafe_image: 'Gambar cafe lounge',
  gallery_1: 'Galeri 1',
  gallery_2: 'Galeri 2',
  gallery_3: 'Galeri 3'
};
