// Naskah SS+ bagian 1. Baris: ['tokoh','dialog',{ex,a,cam,do,...}] | shot tanpa dialog: [detik,{...}]
// do:{tokoh:{a:aksi,ex:ekspresi,p:[x,z],to:[x,z],T:detik,r:arah(rad)|'tokoh',hurt,hide}}
export const OP = { id: 'op', title: 'Pembuka', scenes: [
  { set: 'gerbang', mood: 'pagi', mus: 'op', amb: 'pagi', cast: { ham: { p: [.25, 0], r: 0, a: 'saku', ex: 'tegas' }, hin: { p: [-.35, 0], r: .1, a: 'tarik', ex: 'senyum' } }, beats: [
    [4.2, { cam: { p: [0, 5.4, 9], l: [0, 5.2, -8], p2: [0, 2.2, 7.5], l2: [0, 3.2, -8], fov: 34 }, fx: [['petal', 0, {}]], title: 'studio' }],
    ['narator', 'Haiii! Aku mau bacain cerita anime buat kamu, yaa! Judulnya, SS+!', { cam: { p: [-1.6, .7, 3.4], l: [0, 1.45, 0], p2: [-1.1, .9, 3.0], l2: [0, 1.4, 0], fov: 32 } }],
    ['narator', 'Dunia yang sering muncul monster… mungkin karena Dewa Kehancuran yang mengendalikannya. Siap? Oke, mulai!', { cam: 'cu ham 25' }] ] },
  { set: 'hutan', mood: 'merah', cast: { ronan: { p: [0, 0], r: .2, a: 'siaga', ex: 'berapi' } }, beats: [
    [2.3, { cam: 'low ronan -30', do: { ronan: { a: 'tinju', at: .55 } }, fx: [['speed', .7, { d: 1 }]], sfx: [['ayun', .7]], tag: 'ronan' }] ] },
  { set: 'koridor', mood: 'siang', cast: { kenji: { p: [0, 0], r: -.3, a: 'saku', ex: 'dingin' }, miyu: { p: [-.9, -.9], r: .2, a: 'fold', ex: 'datar' }, kaito: { p: [.95, -1.0], r: -.2, a: 'garuk', ex: 'cemas' } }, beats: [
    [1.9, { cam: 'mcu kenji 25', tag: 'kenji' }], [1.7, { cam: 'mcu miyu -20', tag: 'miyu' }], [1.7, { cam: 'mcu kaito 20', tag: 'kaito' }] ] },
  { set: 'hutan', mood: 'pagi', cast: { zosen: { p: [0, 0], r: 0, a: 'saku', ex: 'sombong' } }, beats: [[2.2, { cam: 'low zosen 28', tag: 'zosen', fx: [['speed', 0, { d: .5 }]] }]] },
  { set: 'lapangan', mood: 'subuh', cast: { hayato: { p: [0, 0], r: 0, a: 'pinggang', ex: 'bangga' }, airi: { p: [-.95, .1], r: .2, a: 'idle', ex: 'senyum' }, toma: { p: [.95, .05], r: -.2, a: 'fold', ex: 'dingin' }, ryo: { p: [1.9, -.6], r: -.3, a: 'saku', ex: 'sombong' }, shizuka: { p: [-1.9, -.6], r: .3, a: 'idle', ex: 'dingin' } }, beats: [
    [3.0, { cam: { p: [2.6, .5, 3.6], l: [.2, 1.3, 0], p2: [-1.6, .6, 4.0], l2: [0, 1.25, 0], fov: 34 } }] ] },
  { set: 'hutan', mood: 'merah', mon: { med: { p: [0, -2.5], r: 0, a: 'raung' } }, cast: { ham: { p: [-.4, 2.6], r: 3.14, a: 'siaga', ex: 'tegas' }, hin: { p: [.4, 2.75], r: 3.14, a: 'cemas', ex: 'takut' } }, beats: [
    [3.4, { cam: { p: [.0, .5, 5.4], l: [0, 2.0, -2.5], p2: [0, .7, 4.7], l2: [0, 2.2, -2.5], fov: 40 }, sfx: [['raung', .3]], shake: [.4, .05, 1.8] }],
    [3.6, { cam: { p: [.0, 1.6, -.2], l: [0, 1.4, 2.6], p2: [0, 1.5, .5], l2: [0, 1.35, 2.6], fov: 36 }, title: 'logo' }] ] }
] };

export const EP1 = { id: 'ep1', no: 'Episode 1', title: 'Kemunculan Monster', intro: 'Episode 1! Kemunculan Monster! Tenang, aku bikin pelan-pelan, ya. Tidak langsung ribut terus!', scenes: [
  { set: 'gerbang', mood: 'pagi', mus: 'tenang', amb: 'pagi', loc: 'Pagi · Gerbang Akademi Hero',
    cast: { ham: { p: [0, 0], r: .25, a: 'saku' }, hin: { p: [-.46, -.06], r: .35, a: 'tarik', ex: 'cemas' }, ronan: { p: [4.2, .5], r: -1.4, a: 'jalansaku', ex: 'sombong' }, sota: { p: [-2.6, -3.0], r: 2.9, a: 'talk', x: 1 }, nana: { p: [-3.3, -3.4], r: 1.6, a: 'talk2', x: 1, ex: 'senyum' }, sakura: { p: [2.4, -3.6], r: 3.4, a: 'idle', x: 1 }, takeshi: { p: [3.3, -2.9], r: -2.2, a: 'fold', x: 1 }, mei: { p: [-1.5, -5.4], r: 3.1, a: 'walk', to: [-1.0, -9.5], T: 16, x: 1 }, aiko: { p: [1.1, -5.0], r: 3.1, a: 'walk', to: [.7, -9.5], T: 17, x: 1 } }, beats: [
    [4.6, { cam: { p: [2.6, 4.6, 8.5], l: [0, 3.0, -7], p2: [1.2, 1.9, 5.2], l2: [0, 1.7, -3], fov: 36 }, title: 'ep', fx: [['petal', 0, {}]] }],
    ['ham', '…Hin. Jangan tarik-tarik jaketku terus. Aku udah bilang, kita cuma datang buat daftar.', { cam: 'two ham hin', ex: 'datar', fx: [['petal', 0, {}]] }],
    ['hin', 'Tapi kak… aku takut. Semua orang di sini keliatan kuat banget… Kita kan nggak punya bakat apa-apa…', { cam: 'cu hin 20', ex: 'takut', a: 'tarik' }],
    ['ham', 'Diam. Jangan bilang itu keras-keras.', { cam: 'mcu ham -20', ex: 'kesal' }],
    [2.2, { cam: { p: [1.8, 1.4, 3.6], l: [.5, 1.2, 0], p2: [1.6, 1.4, 3.2], l2: [.35, 1.25, 0], fov: 34 }, do: { ronan: { a: 'jalansaku', to: [.72, .10], T: 1.5 }, ham: { a: 'terdorong', at: 1.5, ex: 'kaget' }, hin: { ex: 'kaget', at: 1.5, a: 'cemas' } }, sfx: [['tabrak', 1.5]] }],
    ['ronan', 'Oi. Kalian berdua dari mana? Kelihatan banget kayak yang salah masuk tempat. Akademi Hero bukan tempat buat yang nggak punya bakat, tahu nggak?', { cam: 'low ronan -25', ex: 'sombong', do: { ronan: { p: [.95, .25], r: 'ham', a: 'saku' }, ham: { a: 'idle', r: 'ronan', ex: 'datar' }, hin: { p: [-.50, -.12], r: 'ronan', a: 'cemas' } } }],
    ['ham', '…Siapa kamu?', { cam: 'cu ham 20', ex: 'dingin' }],
    ['ronan', 'Ronan Hige. Kelas 1C… kalau lolos. Badanku udah kayak anak kuliah, tapi masih harus mulai dari bawah.', { cam: 'mcu ronan 25', ex: 'bangga', a: 'tekad', tag: 'ronan' }],
    ['ronan', 'Hah! Aku keras kepala, jadi aku bakal naik ke 1A. Kalian? Kelihatan lemah.', { cam: 'cu ronan -20', ex: 'berapi', a: 'tunjuk' }],
    ['hin', 'A-aku Hin… ini kakakku, Ham…', { cam: 'ots ronan hin', ex: 'malu', a: 'cemas' }],
    ['ronan', 'Ham dan Hin? Nama aneh. Yah, terserah. Tapi jangan harap bisa masuk kelas bagus kalau cuma modal muka.', { cam: 'two ronan ham', ex: 'sombong', a: 'lebar' }],
    [2.4, { cam: { p: [-1.2, 1.5, -3.4], l: [.4, 1.2, .6], p2: [-.8, 1.9, -4.6], l2: [.3, 1.3, 0], fov: 36 }, do: { ronan: { a: 'jalansaku', to: [1.4, -5], T: 4.5 }, ham: { a: 'saku', r: 3.1, at: .6 }, hin: { r: 3.0, at: .8, a: 'cemas' } }, trans: 'wipe' }] ] },
  { set: 'aula', mood: 'aula', mus: 'tenang', amb: 'kerumunan', loc: 'Aula Penerimaan Siswa Baru',
    cast: { kurogane: { p: [0, -5.2], y: .8, r: 0, a: 'mikrofon', ex: 'tegas' }, ham: { p: [-.38, 1.3], r: 3.14, a: 'sit', ex: 'datar' }, hin: { p: [-1.14, 1.3], r: 3.14, a: 'sit', ex: 'cemas' }, ronan: { p: [.38, 1.3], r: 3.14, a: 'dudukngantuk', ex: 'datar' }, sota: { p: [1.14, 1.3], r: 3.14, a: 'sit' }, takeshi: { p: [1.9, 1.3], r: 3.14, a: 'sit' }, nana: { p: [-1.9, 1.3], r: 3.14, a: 'sit' }, kenji: { p: [-1.14, 2.5], r: 3.14, a: 'sit', x: 1 }, sakura: { p: [-.38, 2.5], r: 3.14, a: 'sit', x: 1 }, kaito: { p: [.38, 2.5], r: 3.14, a: 'sit', x: 1 }, miyu: { p: [1.14, 2.5], r: 3.14, a: 'sit', x: 1 } }, beats: [
    ['kurogane', 'Diam. Semua siswa baru, dengarkan. Namaku Kurogane. Aku pengajar kelas 1C tahun ini.', { cam: { p: [0, 2.4, 6.4], l: [0, 1.7, -5], p2: [0, 2.0, 4.8], l2: [0, 1.75, -5], fov: 34 }, ex: 'tegas', a: 'mikrofon', tag: 'kurogane' }],
    ['kurogane', 'Akademi Hero membagi siswa berdasarkan potensi. Kelas 1C, 1B, 1A. Lalu 2C, 2B, 2A.', { cam: 'ms kurogane 20', ex: 'netral', a: 'mikrofon', card: 'kelas' }],
    ['kurogane', 'Setelah itu 3C, 3B, 3A… dan hanya yang benar-benar istimewa yang bisa masuk 3S atau bahkan 3SS+.', { cam: 'cu kurogane -20', ex: 'tegas', a: 'mikrofon', card: 'kelas2' }],
    ['kurogane', 'Peringkat hero di luar sana juga sama ketatnya. Jangan kira masuk sini sudah jadi hero. Banyak yang keluar di tengah jalan.', { cam: 'low kurogane 25', ex: 'gelap', a: 'mikrofon' }],
    ['sota', 'Katanya tahun ini monster makin sering muncul di luar kota…', { cam: { p: [1.5, 1.35, -.9], l: [1.5, 1.05, 1.3], fov: 30 }, ex: 'cemas', a: 'sittalk', whisper: 1, do: { sota: { look: 'takeshi' }, takeshi: { look: 'sota' } } }],
    ['takeshi', 'Iya. Ada yang bilang itu ulah Dewa Kehancuran. Tapi guru-guru nggak pernah bilang secara resmi.', { cam: 'cu takeshi 20', ex: 'cemas', a: 'sittalk', whisper: 1 }],
    ['kurogane', 'Cukup. Hari ini hanya pendaftaran dan tes bakat dasar. Besok baru ada evaluasi lapangan ringan. Jangan buat keributan.', { cam: 'mcu kurogane 15', ex: 'marah', a: 'mikrofon', do: { sota: { ex: 'kaget', look: 'kurogane' }, takeshi: { look: 'kurogane' } } }],
    ['hin', 'Kak… tes bakat… kita pasti gagal, kan?', { cam: { p: [-.75, 1.25, -.7], l: [-.75, 1.02, 1.3], fov: 32 }, ex: 'sedih', a: 'sittalk' }],
    ['ham', '…Belum tentu. Diam dulu.', { cam: 'cu ham -20', ex: 'datar', a: 'sit' }],
    ['ronan', 'Hah. Kalian berdua udah kelihatan menyerah sebelum mulai. Lemah.', { cam: { p: [.55, 1.2, -.35], l: [.15, 1.08, 1.3], fov: 34 }, ex: 'sombong', a: 'dudukngantuk', trans: 'wipe' }] ] },
  { set: 'lab', mood: 'lab', mus: 'misteri', amb: 'mesin', loc: 'Siang · Ruang Tes Bakat',
    cast: { aoi: { p: [1.55, .15], r: -1.2, a: 'fold', ex: 'netral' }, ham: { p: [0, 1.7], r: 3.14, a: 'idle', ex: 'datar' }, hin: { p: [-1.5, 1.0], r: 2.3, a: 'cemas', ex: 'cemas' }, ronan: { p: [-2.3, .3], r: 1.6, a: 'fold', ex: 'sombong' } }, beats: [
    ['aoi', 'Berdiri di atas lingkaran. Jangan bergerak. Alat ini akan membaca potensi hero kalian.', { cam: 'ms aoi -20', ex: 'netral', tag: 'aoi', do: { ham: { a: 'walk', to: [0, 0], T: 2.2 } } }],
    [4.2, { cam: { p: [0, .55, 3.4], l: [0, 1.15, 0], p2: [0, 1.2, 2.5], l2: [0, 1.2, 0], fov: 36 }, do: { ham: { p: [0, 0], r: 0, a: 'idle', ex: 'tegas' } }, fx: [['scan', .3, { p: [0, 0], d: 3.4, ok: 0 }]], sfx: [['scan', .3], ['redup', 2.8]] }],
    ['aoi', '…Hasil: tidak terdeteksi bakat khusus. Potensi dasar sangat rendah.', { cam: 'cu aoi -15', ex: 'datar', screen: 'rendah' }],
    ['hin', 'A-aku juga… boleh?', { cam: 'mcu hin 20', ex: 'takut', a: 'cemas', do: { ham: { a: 'walk', to: [-.95, .9], T: 1.4 } } }],
    [3.8, { cam: { p: [1.5, 1.0, 2.6], l: [0, 1.0, 0], p2: [1.0, 1.0, 2.1], l2: [0, 1.05, 0], fov: 34 }, do: { hin: { p: [0, 0], r: 0, a: 'cemas', ex: 'takut' }, ham: { p: [-1.1, .9], r: 'hin', a: 'idle' } }, fx: [['scan', .2, { p: [0, 0], d: 3.0, ok: 0 }]], sfx: [['scan', .2], ['redup', 2.4]] }],
    ['aoi', 'Sama. Tidak ada bakat yang terdeteksi. Kalian berdua… masuk kategori non-talent. Masih bisa diterima di kelas 1C, tapi peluang naik kelas sangat kecil.', { cam: 'mcu aoi -25', ex: 'sedih', a: 'talk', screen: 'rendah', do: { hin: { ex: 'sedih', a: 'tunduk' } } }],
    ['ronan', 'Hah! Aku aja cuma biasa-biasa, tapi kalian benar-benar kosong. Mau jadi apa di sini?', { cam: 'mcu ronan 25', ex: 'sombong', a: 'lebar' }],
    [2.6, { cam: 'cu ham 25', do: { ham: { a: 'tunduk', ex: 'sedih', r: .2 } } }],
    ['ham', '…Kami tetap masuk.', { cam: 'cu ham -10', ex: 'tegas', a: 'kepal', sfx: [['degup', 0]], do: { ham: { r: 'aoi' }, hin: { ex: 'kaget', a: 'cemas', look: 'ham' } } }],
    ['aoi', 'Kalau begitu, kalian akan ditempatkan di Kelas 1C bersama Ronan Hige dan siswa non-talent lainnya. Jangan mengharapkan perlakuan khusus.', { cam: 'ots ham aoi', ex: 'dingin', a: 'talk', trans: 'wipe' }] ] },
  { set: 'halaman', mood: 'sore', mus: 'sedih', amb: 'sore', loc: 'Sore · Halaman Belakang Akademi',
    cast: { ham: { p: [.35, 0], r: -.2, a: 'saku', ex: 'datar' }, hin: { p: [-.42, .02], r: .3, a: 'cemas', ex: 'sedih' }, ronan: { p: [3.0, -1.7], r: -1.0, a: 'saku', ex: 'datar', hide: 1 } }, beats: [
    [3.4, { cam: { p: [-3.4, 1.0, 4.6], l: [.2, 1.6, -2], p2: [-2.4, 1.2, 4.0], l2: [0, 1.3, -1], fov: 38 } }],
    ['hin', 'Kak… kita benar-benar nggak punya apa-apa ya…', { cam: 'cu hin 20', ex: 'sedih', a: 'tunduk' }],
    ['ham', 'Iya.', { cam: 'cu ham -20', ex: 'datar' }],
    ['hin', 'Tapi kenapa kakak tetap mau sekolah di sini?', { cam: 'ots ham hin', ex: 'cemas', a: 'cemas', do: { hin: { r: 'ham' } } }],
    ['ham', '…Karena kalau kita pulang sekarang, kita cuma akan jadi orang biasa yang menunggu monster datang. Aku tidak mau itu.', { cam: { p: [1.3, 1.35, 2.2], l: [.3, 1.45, 0], p2: [.9, 1.4, 1.35], l2: [.35, 1.47, 0], fov: 30 }, ex: 'tegas', a: 'tekad' }],
    [2.4, { cam: { p: [.2, 1.5, 3.2], l: [2.0, 1.3, -1.4], p2: [.3, 1.5, 3.0], l2: [1.7, 1.35, -1.0], fov: 34 }, do: { ronan: { hide: 0, a: 'jalansaku', to: [1.55, -.25], T: 2.2 }, ham: { r: 'ronan', at: 1 }, hin: { r: 'ronan', at: 1.1 } }, sfx: [['langkah', .2]] }],
    ['ronan', 'Masih di sini? Sudah dengar hasilnya, kan? Kalian kosong. Aku sih keras kepala, jadi aku bakal naik ke 1B setidaknya. Kalian? Mungkin cuma jadi pengisi jumlah di 1C.', { cam: 'mcu ronan -20', ex: 'sombong', a: 'saku', do: { ronan: { p: [1.5, -.2], r: 'ham' } } }],
    ['ham', 'Terserah.', { cam: 'cu ham 20', ex: 'dingin' }],
    ['ronan', '…Hmph. Tapi setidaknya kalian tidak langsung kabur. Lumayan. Besok evaluasi lapangan. Jangan sampai jadi beban.', { cam: 'low ronan 25', ex: 'senyum', a: 'garuk' }],
    [2.8, { cam: { p: [0, .16, 2.0], l: [0, .12, 0], p2: [0, .16, 1.8], l2: [0, .12, 0], fov: 34 }, sfx: [['getar', .3]], shake: [.4, .018, 2.0], fx: [['kerikil', .4, { p: [0, .5], d: 2 }]], mus: 'misteri' }],
    ['hin', 'Kak… tadi tanahnya… bergoyang dikit?', { cam: 'mcu hin 15', ex: 'kaget', a: 'cemas' }],
    ['ham', '…Angin saja. Pulang. Besok kita datang lagi.', { cam: 'two ham hin', ex: 'datar' }],
    [5.4, { cam: { p: [0, 1.5, -2.2], l: [0, 1.2, 4], p2: [0, 2.6, -3.4], l2: [0, 1.0, 5], fov: 38 }, do: { ham: { a: 'walk', r: 0, to: [.5, 7], T: 6 }, hin: { a: 'walk', r: 0, to: [-.3, 7], T: 6 }, ronan: { a: 'jalansaku', r: .3, to: [2.2, 7], T: 6 } } }],
    [4.8, { cam: { p: [0, 2.0, 3.0], l: [0, 3.0, -14], p2: [0, 2.4, 0], l2: [0, 3.4, -14], fov: 26 }, bayang: 1, sfx: [['raungjauh', 1.4]], fx: [['bayangan', 1, { p: [2.2, -13.5], d: 2.4 }]] }],
    ['narator', 'Ehehe… sekian dulu Episode 1-nya yaa!', { cam: { p: [0, 2.5, -.5], l: [0, 4.4, -14], p2: [0, 2.5, -.5], l2: [0, 6.5, -14], fov: 26 }, trans: 'fade' }] ] }
] };

export const EP2 = { id: 'ep2', no: 'Episode 2', title: 'Ham dan Hin vs Monster', intro: 'Ehehe! Episode 2, yaa! Kali ini agak tegang dikit… tapi aku bacain pelan-pelan biar seru! Siap?', scenes: [
  { set: 'hutan', mood: 'pagi', mus: 'tenang', amb: 'hutan', loc: 'Hutan Latihan Akademi · Evaluasi Lapangan',
    cast: { kurogane: { p: [-.5, -1.8], r: 0, a: 'fold', ex: 'tegas' }, aoi: { p: [.6, -1.7], r: -.1, a: 'talk', ex: 'netral' }, ham: { p: [.1, .9], r: 3.14, a: 'saku', ex: 'datar' }, hin: { p: [-.55, 1.0], r: 3.0, a: 'tarik', ex: 'cemas' }, ronan: { p: [1.0, .8], r: 3.3, a: 'fold', ex: 'bangga' }, miyu: { p: [-1.7, .9], r: 2.6, a: 'idle', ex: 'datar' }, kaito: { p: [2.0, 1.1], r: 3.7, a: 'idle', ex: 'cemas' } }, beats: [
    [4.0, { cam: { p: [-3.8, 3.2, 6.2], l: [0, 1.4, -1], p2: [-2.4, 2.2, 5.2], l2: [0, 1.2, -1], fov: 38 }, title: 'ep' }],
    ['kurogane', 'Hari ini evaluasi lapangan ringan. Kalian akan dibagi kelompok kecil. Tugasnya sederhana: bertahan hidup di area hutan selama dua jam dan laporkan jika menemukan anomali. Jangan sok jago.', { cam: 'ms kurogane 20', ex: 'tegas', a: 'fold' }],
    ['aoi', 'Kelompok 1C-07: Ham, Hin, Ronan Hige, dan dua siswa baru… Miyu dan Kaito. Jangan berpisah.', { cam: 'mcu aoi -20', ex: 'netral', a: 'mikir' }],
    [1.8, { cam: 'ms miyu 30', do: { miyu: { a: 'walk', to: [-1.15, .35], T: 1.2, r: 1.2 }, ham: { r: -1.9 }, hin: { r: -1.7, a: 'cemas' } } }],
    ['miyu', '…Miyu. Aku tidak suka ribut. Jangan tarik-tarik aku kalau ada bahaya.', { cam: 'cu miyu -15', ex: 'datar', a: 'idle', tag: 'miyu', do: { miyu: { p: [-1.15, .35], r: 1.1 } } }],
    ['kaito', 'A-aku Kaito! Ehm… aku juga non-talent sih. Tapi aku bisa lari kencang… kayaknya.', { cam: 'mcu kaito 20', ex: 'malu', a: 'garuk', tag: 'kaito', do: { kaito: { r: 'ham' }, ham: { r: 1.6 } } }],
    ['ronan', 'Hah. Satu kelompok sama dua orang kosong dan dua orang biasa. Sempurna. Jangan sampai aku yang harus menyelamatkan kalian.', { cam: 'low ronan 25', ex: 'sombong', a: 'pinggang', do: { ronan: { r: -.4 } } }],
    ['ham', '…Jalan saja.', { cam: 'cu ham -20', ex: 'datar' }],
    ['hin', 'Kak… aku takut dikit…', { cam: 'cu hin 20', ex: 'takut', a: 'tarik', trans: 'wipe' }] ] },
  { set: 'hutan', mood: 'rimba', mus: 'tegang', amb: 'hutan', loc: '30 menit kemudian · Di dalam hutan',
    mon: { wolf: { p: [1.6, -7.5], r: -.2, a: 'diam', hide: 1 } },
    cast: { ham: { p: [0, 0], r: 3.14, a: 'sneak', ex: 'tegas' }, hin: { p: [-.55, .35], r: 3.14, a: 'cemas', ex: 'takut' }, ronan: { p: [1.0, -.3], r: 3.14, a: 'saku', ex: 'datar' }, miyu: { p: [-1.4, -.1], r: 2.9, a: 'idle', ex: 'datar' }, kaito: { p: [1.9, .5], r: 3.3, a: 'gemetar', ex: 'takut' } }, beats: [
    [3.6, { cam: { p: [2.6, .7, -4.2], l: [0, 1.1, 1.5], p2: [1.8, .9, -3.8], l2: [0, 1.1, 0], fov: 36 }, do: { ham: { p: [0, 3], a: 'walk', to: [0, 0], T: 3.4 }, hin: { p: [-.55, 3.3], a: 'scaredwalk', to: [-.55, .35], T: 3.4 }, ronan: { p: [1.0, 2.7], a: 'jalansaku', to: [1.0, -.3], T: 3.4 }, miyu: { p: [-1.4, 2.9], a: 'walk', to: [-1.4, -.1], T: 3.4 }, kaito: { p: [1.9, 3.5], a: 'scaredwalk', to: [1.9, .5], T: 3.4 } }, sfx: [['langkahdaun', 0], ['ranting', 3.2, 1.2]] }],
    ['kaito', 'T-tadi… ada yang gerak di semak itu, kan?', { cam: 'cu kaito 20', ex: 'takut', a: 'gemetar', do: { ham: { a: 'idle' }, hin: { a: 'cemas' }, ronan: { a: 'idle' }, miyu: { a: 'idle' } } }],
    ['miyu', '…Bukan angin.', { cam: 'cu miyu -20', ex: 'dingin', sfx: [['semak', .3]] }],
    [4.4, { cam: { p: [.3, .5, -2.4], l: [1.2, 1.0, -7], p2: [.4, .6, -3.0], l2: [1.0, 1.0, -6], fov: 40 }, do: { wolf: { hide: 0, a: 'jalan', to: [.6, -4.4], T: 3.2 } }, mus: 'tarung1', sfx: [['geram', .8, 1.2]], fx: [['asap', .4, { p: [1.2, -6.6], d: 3, col: '#1a1420' }]] }],
    [2.4, { cam: { p: [1.15, .72, -2.0], l: [.55, .80, -3.9], p2: [1.08, .72, -2.15], l2: [.55, .80, -3.9], fov: 34 }, do: { wolf: { p: [.6, -4.4], a: 'geram' } }, sfx: [['geram', .2, 1.2]], freeze: 'Low · Kartu D' }],
    ['hin', 'K-kak… itu… monster…!', { cam: 'cu hin 15', ex: 'takut', a: 'gemetar' }],
    ['ronan', 'Sial! Baru evaluasi sudah ketemu yang beneran?! Oi, Ham! Bawa adikmu mundur!', { cam: 'mcu ronan 25', ex: 'teriak', a: 'siaga' }],
    ['ham', 'Hin, di belakangku.', { cam: 'low ham 20', ex: 'tegas', a: 'lindungi', do: { ham: { a: 'lindungi', p: [-.1, -.35] } } }],
    [1.5, { cam: { p: [2.7, 1.1, -3.4], l: [.3, 1.0, -3.4], p2: [2.7, 1.1, -2.0], l2: [.2, 1.0, -2.0], fov: 38 }, do: { wolf: { a: 'lari', to: [.1, -1.5], T: 1.3 } }, sfx: [['raung', 0, 1.1], ['lariserigala', .1]], fx: [['speed', .2, { d: 1.3 }]] }],
    [1.5, { cam: { p: [-2.1, .9, -2.3], l: [0, .95, -.8], p2: [-1.9, .85, -2.2], l2: [0, .95, -.75], fov: 38 }, do: { wolf: { a: 'terkam', p: [0, -1.55], r: 0 }, ham: { a: 'tangkis', ex: 'sakit' } }, sfx: [['hantam', .35]], shake: [.35, .05, .6], fx: [['bintang', .35, { p: [0, 1.2, -.8] }]] }],
    [1.6, { cam: { p: [-3.3, 1.0, 1.4], l: [-.9, 1.0, .4], p2: [-3.3, 1.0, 1.9], l2: [-1.0, .7, 1.0], fov: 38 }, do: { ham: { a: 'terlempar', to: [-1.5, 1.9], arc: 1.0, T: .9, r: .6 }, wolf: { a: 'sabet' }, hin: { p: [-.3, .9], a: 'kaget' } }, sfx: [['ayun', 0], ['jatuh', .9]], shake: [.9, .06, .5], fx: [['speed', 0, { d: .9 }], ['debu', .9, { p: [-1.5, 1.9] }]] }],
    ['hin', 'Kakaaak!', { cam: 'cu hin 10', ex: 'teriak', a: 'cemas', do: { ham: { p: [-1.5, 1.9], r: 1.2, a: 'terkapar', hurt: 1, ex: 'sakit' } } }],
    [1.3, { cam: { p: [2.0, .7, -2.0], l: [.6, 1.0, -.7], p2: [1.8, .7, -2.1], l2: [.3, 1.0, -.95], fov: 40 }, do: { ronan: { p: [.9, -.4], r: 'wolf', a: 'larininja', to: [.35, -1.0], T: .9, ex: 'teriak' } }, fx: [['speed', 0, { d: 1.2 }]], sfx: [['ayun', .7]] }],
    [1.6, { cam: { p: [2.1, .8, -.7], l: [.1, 1.0, -1.6], p2: [1.9, .8, -.8], l2: [.1, 1.0, -1.6], fov: 38 }, do: { ronan: { p: [.35, -.75], r: 'wolf', a: 'tinju' }, wolf: { a: 'kena', at: .25 } }, sfx: [['hantam', .25, 1.2]], shake: [.25, .06, .5], fx: [['bintang', .25, { p: [.2, 1.05, -1.35] }]], txt: [['DUGH!', .25, .8, { x: .68, y: .3, s: 1 }]] }],
    [1.4, { cam: { p: [-1.75, .75, -.1], l: [.1, .9, -1.15], fov: 36 }, do: { wolf: { a: 'geram' }, ronan: { ex: 'kaget' } }, sfx: [['retak', .1]] }],
    [1.4, { cam: { p: [3.1, 1.1, -2.6], l: [.5, .9, -.9], p2: [3.3, 1.1, -2.2], l2: [1.3, .8, -.1], fov: 42 }, do: { wolf: { a: 'sabet' }, ronan: { a: 'terlempar', at: .22, to: [2.3, .9], arc: .7, T: .8, r: -1.2, ex: 'sakit', hurt: 1 }, miyu: { a: 'menghindar', ex: 'kaget' }, kaito: { a: 'menghindar', p: [2.6, 1.6], ex: 'takut' } }, sfx: [['hantam', .22], ['jatuh', 1.0]], shake: [.22, .05, .5], fx: [['debu', 1.0, { p: [2.3, .9] }]] }],
    ['ronan', 'Brengsek… badan berisi begini saja masih kalah…!', { cam: 'mcu ronan 20', ex: 'sakit', a: 'berlutut', do: { ronan: { p: [2.3, .9], r: 'wolf', a: 'berlutut' } } }],
    ['ham', '…Hin… lari…', { cam: { p: [-2.7, .42, .75], l: [-1.45, .36, 1.65], fov: 34 }, ex: 'lemas', a: 'merangkak', do: { ham: { r: 2.6, a: 'merangkak', hurt: 1 }, hin: { a: 'cemas', p: [-1.0, 1.0], r: 'wolf' } } }],
    ['hin', 'Nggak mau! Aku nggak mau tinggalin kakak!', { cam: 'cu hin -15', ex: 'nangis', a: 'lindungi', do: { hin: { p: [-1.0, 1.0], a: 'lindungi' } } }],
    [3.0, { cam: { p: [-1.3, .45, 2.2], l: [-.6, 1.5, -.6], p2: [-1.25, .4, 2.4], l2: [-.6, 1.7, -.6], fov: 42 }, do: { wolf: { p: [-.55, -.45], r: -.3, a: 'angkat' } }, sfx: [['geram', 0, 1.3], ['degup', 1], ['degup', 2]], mus: null }] ] },
  { set: 'hutan', mood: 'rimba', mus: null, amb: 'hutan', mon: { wolf: { p: [-.55, -.45], r: -.3, a: 'angkat' } },
    cast: { hin: { p: [-1.0, 1.0], r: 'wolf', a: 'lindungi', ex: 'nangis' }, ham: { p: [-1.5, 1.9], r: 2.6, a: 'merangkak', ex: 'lemas', hurt: 1 }, zosen: { p: [2.4, -.9], r: -1.4, a: 'pukulanzosen', ex: 'teriak', hide: 1 }, ronan: { p: [2.3, 1.2], r: -2.2, a: 'berlutut', hurt: 1, ex: 'sakit' }, miyu: { p: [-2.7, .4], r: 1.7, a: 'cemas', ex: 'kaget' }, kaito: { p: [3.2, 1.7], r: -2.2, a: 'gemetar', ex: 'takut' } }, beats: [
    [.9, { cam: { p: [-1.0, 1.4, 2.0], l: [-.7, 1.3, 0], fov: 40 }, do: { hin: { ex: 'sakit' } }, sfx: [['angin', 0, 1.4]], fx: [['speed', .2, { d: .7 }]] }],
    [.55, { cam: { p: [1.7, 1.5, 1.3], l: [.7, 1.5, -.6], fov: 34 }, do: { zosen: { hide: 0, p: [1.3, -.55], to: [.35, -.5], T: .5, r: -1.5, a: 'pukulanzosen' } }, fx: [['speed', 0, { d: .5 }]] }],
    [1.5, { cam: { p: [.0, 1.3, 2.9], l: [-.2, 1.25, -.5], fov: 36 }, slow: .22, do: { zosen: { p: [.55, -.5], r: -1.55, a: { n: 'pukulanzosen', o: .31 } }, wolf: { a: 'hancur' } }, impact: [0, .32], sfx: [['ledak', 0, 1.4], ['retak', .1, 1.3]], shake: [0, .12, .9], fx: [['bintang', 0, { p: [-.15, 1.3, -.45], s: 2 }], ['serpih', 0, { p: [-.4, 1.2, -.45], v: [-5, 2, 0], n: 40 }], ['gelombang', 0, { p: [-.2, 1.2, -.45], ax: 1 }]], txt: [['DUARRR!!', 0, 1.4, { x: .5, y: .24, s: 1.6 }]] }],
    [1.9, { cam: { p: [-1.6, 1.0, 3.6], l: [-3.0, 1.0, -.6], p2: [-2.0, 1.0, 3.4], l2: [-4.2, .8, -.8], fov: 40 }, do: { wolf: { a: 'hancur', to: [-5.2, -.9], T: .6 }, zosen: { a: { n: 'pukulanzosen', o: 1.0 } } }, sfx: [['pohontumbang', .55, 1.2]], shake: [.55, .08, .7], fx: [['serpih', .55, { p: [-5.2, 1.0, -.9], v: [0, 3, 1.5], n: 30 }], ['debu', .55, { p: [-5.2, -.9], s: 1.8 }]] }],
    [3.2, { cam: { p: [1.1, .25, 1.6], l: [.45, 1.25, -.5], p2: [.9, .5, 1.4], l2: [.45, 1.45, -.5], fov: 36 }, do: { zosen: { p: [.45, -.5], r: .35, a: 'kibas', ex: 'sombong' }, hin: { a: 'cemas', ex: 'kaget', r: 'zosen' }, wolf: { hide: 1 } }, sfx: [['hentak', .1]], mus: 'keren', tag: 'zosen' }],
    ['zosen', 'Hah. Dasar monster kelas rendah. Mengganggu evaluasi anak-anak sepele.', { cam: 'low zosen 25', ex: 'sombong', a: 'saku', do: { zosen: { a: 'saku' }, ronan: { a: 'idle', ex: 'kaget' } } }],
    ['ronan', 'Itu… Zosen senpai?! Kelas 2A… peringkat fisik nomor 6 seluruh akademi?!', { cam: 'cu ronan -15', ex: 'kaget', a: 'tunjuk', do: { ronan: { r: 'zosen' } } }],
    ['zosen', 'Benar. Zosen. Alumni angkatan 2014 yang masih aktif di 2A. Fisik terkuat di tingkatanku.', { cam: 'mcu zosen -20', ex: 'bangga', a: 'pinggang' }],
    ['zosen', 'Dan kalian… dasar bocah ‘pahlawan’. Mau jadi hero tapi hampir mati di evaluasi pertama?', { cam: 'cu zosen 20', ex: 'sombong', a: 'tunjuk', do: { zosen: { r: 'ham' } } }],
    ['zosen', 'Menyelamatkan pahlawan itu sendiri kadang bikin orang benci, tahu nggak? Apalagi yang lemah kayak kalian.', { cam: 'ots hin zosen', ex: 'dingin', a: 'lebar' }],
    ['ham', '…Terima kasih.', { cam: 'mcu ham 20', ex: 'lemas', a: 'pegangbahu', do: { ham: { a: 'pegangbahu', r: 'zosen', p: [-1.3, 1.5] }, hin: { p: [-1.75, 1.45], r: 'ham', a: 'cemas', ex: 'nangis' } } }],
    ['zosen', 'Jangan bilang terima kasih. Aku cuma tidak mau laporan kematian siswa baru merepotkan. Cepat kembali ke titik kumpul. Evaluasi kalian gagal total.', { cam: 'mcu zosen 15', ex: 'kesal', a: 'kibas' }],
    ['miyu', '…Sombong sekali.', { cam: 'cu miyu 15', ex: 'datar', do: { miyu: { a: 'fold', r: 'zosen', p: [-1.6, -.2] } } }],
    ['zosen', 'Hah? Bilang apa, cewek datar?', { cam: 'cu zosen -20', ex: 'marah', a: 'saku', do: { zosen: { r: 'miyu' } } }],
    ['miyu', '…Tidak ada.', { cam: 'cu miyu -10', ex: 'datar' }],
    ['kaito', 'S-senpai kuat banget…!', { cam: 'mcu kaito 20', ex: 'berapi', a: 'tekad', do: { kaito: { p: [2.7, 1.5], r: 'zosen' } } }],
    ['zosen', 'Tentu saja. Aku bukan sampah non-talent seperti kalian. Pulang.', { cam: 'low zosen -25', ex: 'sombong', a: 'saku' }],
    [3.6, { cam: { p: [-.6, 1.3, 3.8], l: [.4, 1.2, -2], p2: [-.6, 1.5, 4.2], l2: [.4, 1.2, -3], fov: 36 }, do: { zosen: { a: 'jalansaku', r: 3.14, to: [1.2, -6.5], T: 4.6 }, ham: { a: 'pegangbahu', ex: 'tegas' } }, sfx: [['langkahdaun', .2]], trans: 'fade' }] ] },
  { set: 'kamar', mood: 'malam', mus: 'sedih', amb: 'jangkrik', loc: 'Malam · Asrama Kelas 1C',
    cast: { ham: { p: [.38, -.55], r: 0, a: 'sit', ex: 'datar', hurt: 1, seat: .10 }, hin: { p: [-.42, -.55], r: .2, a: 'sit', ex: 'sedih', seat: .10 } }, beats: [
    [3.0, { cam: { p: [2.2, 1.7, 3.3], l: [0, 1.0, -.6], p2: [1.7, 1.5, 2.9], l2: [0, .95, -.6], fov: 36 } }],
    ['hin', 'Kak… tadi kita hampir mati…', { cam: 'cu hin 20', ex: 'sedih', a: 'sit' }],
    ['ham', '…Aku tahu.', { cam: 'cu ham -20', ex: 'datar', a: 'sit' }],
    ['hin', 'Kalau Zosen senpai tidak datang…', { cam: 'two ham hin', ex: 'cemas', a: 'sit' }],
    [3.6, { cam: { p: [0, 1.15, 1.9], l: [0, 1.0, -.6], p2: [0, 1.1, 1.3], l2: [0, 1.0, -.6], fov: 34 }, do: { ham: { ex: 'kaget' }, hin: { ex: 'kaget' } }, gelap: 1, sfx: [['tenggelam', .4]], mus: null }] ] },
  { set: 'mimpi', mood: 'mimpi', mus: 'mimpi', amb: 'mimpi', loc: 'Dunia Mimpi',
    mon: { wolf: { p: [0, -5.0], r: 0, a: 'melayang', hantu: 1, hide: 1 } }, cast: { ham: { p: [.32, .6], r: 3.14, a: 'idle', ex: 'cemas' }, hin: { p: [-.36, .65], r: 3.14, a: 'cemas', ex: 'takut' } }, beats: [
    [3.2, { cam: { p: [0, 4.5, 6], l: [0, .6, -.5], p2: [0, 3.0, 5], l2: [0, .9, -1], fov: 38 }, sfx: [['denting', .4], ['denting', 1.9]] }],
    [2.8, { cam: { p: [.1, .8, 2.6], l: [0, 1.5, -3.6], p2: [.1, .9, 2.2], l2: [0, 1.6, -3.6], fov: 40 }, do: { wolf: { hide: 0 } }, sfx: [['bisik', .2]] }],
    ['monster', '…Kalian hampir mati. Lemah. Kosong. Aku akan memberikan kekuatan.', { cam: { p: [1.1, 1.3, -.6], l: [0, 1.95, -4.0], p2: [.9, 1.3, -1.0], l2: [0, 2.0, -4.0], fov: 38 } }],
    ['monster', 'Power… Trubes. Kekuatan yang berbentuk seperti gigi.', { cam: { p: [0, 1.4, 1.9], l: [0, 1.7, -3], fov: 38 }, card: 'trubes' }],
    ['monster', 'Gigi Netral sebagai dasar. Gigi 1, Pukulan Bahaya. Gigi 2, Pukulan Beruntun. Gigi 3, Kecepatan Pukulan. Gigi 4, Kecepatan tubuh.', { cam: { p: [0, 1.4, 1.9], l: [0, 1.7, -3], p2: [0, 1.4, 1.5], l2: [0, 1.7, -3], fov: 38 }, card: 'gigi' }],
    ['monster', 'Tapi syaratnya satu. Lepaskan segelku… setelah kalian lulus Kelas 1. Apakah kalian menerima?', { cam: { p: [-1.0, 1.5, -1.2], l: [0, 2.1, -3.9], p2: [-.8, 1.55, -1.6], l2: [0, 2.15, -3.9], fov: 32 } }],
    ['hin', 'Kak… ini… mimpi?', { cam: { p: [-.9, 1.4, -1.1], l: [-.25, 1.25, .6], fov: 32 }, ex: 'takut', a: 'tarik' }],
    ['ham', '…Entah. Tapi kalau ini bisa bikin kita tidak mati sia-sia lagi…', { cam: { p: [.7, 1.45, -.7], l: [.3, 1.45, .6], p2: [.6, 1.45, -.4], l2: [.3, 1.47, .6], fov: 30 }, ex: 'tegas', a: 'kepal' }],
    ['hamhin', '…Kami terima.', { cam: { p: [0, 1.35, -1.3], l: [0, 1.32, .6], p2: [0, 1.35, -1.0], l2: [0, 1.32, .6], fov: 34 }, ex: 'tegas', do: { ham: { a: 'tekad', ex: 'tegas' }, hin: { ex: 'tegas', a: 'tekad' } } }],
    [3.4, { cam: { p: [0, 1.4, -1.2], l: [0, 1.35, .6], p2: [0, 1.45, -.4], l2: [0, 1.4, .6], fov: 34 }, do: { ham: { a: 'pegangmulut', ex: 'sakit', at: .5 }, hin: { a: 'pegangmulut', ex: 'sakit', at: .5 } }, fx: [['aura', .3, { p: [.32, .6], d: 3, col: '#bfe4ff' }], ['aura', .3, { p: [-.36, .65], d: 3, col: '#ffd0ea' }]], sfx: [['cahaya', .2, 1.2]], putih: [1.6, 1.8] }] ] },
  { set: 'kamar', mood: 'pagikamar', mus: 'ceria', amb: 'pagi', loc: 'Pagi berikutnya · Asrama',
    cast: { ham: { p: [.75, .15], r: -.4, a: 'lihattangan', ex: 'datar' }, hin: { p: [-.42, -.55], r: .2, a: 'sit', seat: .10, ex: 'cemas' }, ronan: { p: [2.05, 1.6], r: -2.3, a: 'fold', hide: 1 } }, beats: [
    ['hin', 'Kak… gigiku… terasa aneh…', { cam: 'cu hin 20', ex: 'cemas', a: { n: 'dudukngantuk' } }],
    ['ham', '…Aku juga.', { cam: 'mcu ham -20', ex: 'datar', a: 'lihattangan', fx: [['aura', .4, { p: [.75, .15], d: 1.6, col: '#bfe4ff', s: .5 }]], sfx: [['denting', .5]] }] ] },
  { set: 'koridorasrama', mood: 'siang', amb: 'pagi', cast: { ronan: { p: [.2, 0], r: 0, a: 'pinggang', ex: 'sombong' }, miyu: { p: [-1.0, -.6], r: .5, a: 'idle', ex: 'datar' }, kaito: { p: [1.3, -.7], r: -.5, a: 'gemetar', ex: 'takut' } }, beats: [
    ['ronan', 'Oi, dua orang kalah kemarin! Cepat bangun! Sensei Kurogane manggil semua yang gagal evaluasi. Kayaknya kalian bakalan dihukum lari sepuluh putaran!', { cam: 'ms ronan 20', ex: 'berapi', a: 'lebar', sfx: [['ketuk', 0]] }],
    ['miyu', '…Aku ikut dihukum juga, ya. Sial.', { cam: 'cu miyu 20', ex: 'datar' }],
    ['kaito', 'A-aku masih gemetar ingat mukanya Zosen senpai…', { cam: 'cu kaito -20', ex: 'takut', a: 'gemetar' }] ] },
  { set: 'kamar', mood: 'pagikamar', amb: 'pagi', cast: { ham: { p: [.4, .3], r: -1.1, a: 'idle', ex: 'tegas' }, hin: { p: [-.42, -.55], r: .6, a: 'sit', seat: .10, ex: 'cemas' } }, beats: [
    ['ham', '…Hin. Mulai hari ini… kita berlatih. Diam-diam.', { cam: 'low ham 20', ex: 'tegas', a: 'tekad' }],
    ['hin', 'Mm… ikut kakak.', { cam: 'cu hin 10', ex: 'senyum', a: 'sit' }],
    ['narator', 'Uee, selesai Episode 2! Syaratnya, segel harus dilepas setelah lulus Kelas 1, yaa!', { cam: { p: [1.4, 1.5, 2.8], l: [0, 1.0, -.4], p2: [2.0, 1.8, 3.4], l2: [0, 1.1, -.4], fov: 36 }, trans: 'fade' }] ] }
] };

export const KARTU = { id: 'kartu', no: 'Pelajaran Pak Runuzo', title: 'Sistem Kartu Monster', intro: 'Eeehh, mau dengar detail sistem kartu monsternya, ya? Okeoke! Pak Runuzo lagi ngajar di kelas!', scenes: [
  { set: 'kelas', mood: 'siang', mus: 'ceria', amb: 'kelas', loc: 'Kelas 1C · Pelajaran Monster', cast: { runuzo: { p: [-1.9, -2.75], r: .5, a: 'tulis', ex: 'netral' }, ham: { p: [-.9, 1.05], r: 3.14, a: 'dudukmeja', seat: 0 }, hin: { p: [-.9, 2.25], r: 3.14, a: 'dudukmeja' }, ronan: { p: [.9, 1.05], r: 3.14, a: 'dudukngantuk' }, kenji: { p: [.0, 1.05], r: 3.14, a: 'dudukmeja' }, kaito: { p: [.9, 2.25], r: 3.14, a: 'dudukmeja' }, miyu: { p: [0, 2.25], r: 3.14, a: 'dudukmeja' } }, beats: [
    ['runuzo', 'Setiap monster yang terdeteksi langsung mendapat kartu sesuai kekuatannya. Ada tiga tingkatan utama.', { cam: { p: [.6, 1.7, 3.6], l: [-.6, 1.6, -3.4], p2: [.2, 1.7, 2.6], l2: [-.9, 1.6, -3.4], fov: 36 }, a: 'talk', title: 'ep', tag: 'runuzo' }],
    ['runuzo', 'Tingkat Low, sepuluh kartu, dari J sampai A. Kartu B setara pahlawan Kelas 2C. Yang menyerang Ham dan Hin di hutan kemarin, Low Kartu D.', { cam: 'ms runuzo 15', a: 'tunjukatas', card: 'low' }],
    ['runuzo', 'Tingkat Medium, tujuh kartu, G sampai A. Kartu D dan C mengancam siswa 2A sampai 3C.', { cam: 'mcu runuzo -10', a: 'talk', card: 'medium' }],
    ['runuzo', 'Tingkat High, lima kartu, E sampai A. Kartu A hanya boleh dihadapi hero kelas atas.', { cam: 'ms runuzo 20', ex: 'tegas', a: 'talk', card: 'high' }],
    ['runuzo', 'Yang paling ditakuti… monster tanpa kartu. Karena datanya kosong.', { cam: 'cu runuzo 15', ex: 'gelap', a: 'fold', card: 'kosong', mus: 'misteri', trans: 'fade' }] ] }
] };
