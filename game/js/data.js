// Semua angka dan teks game ada di sini. Ubah file ini untuk menyeimbangkan atau menulis ulang cerita.
export const HEROES={
  agoun:{name:'The Agoun',rank:'C',title:'Yang Menolak Jatuh',color:'#ff6a2a',power:'Pembalik Luka',
    desc:'Semakin sedikit nyawanya, semakin besar pukulannya. Rank terendah, batas tertinggi.',
    hp:1150,atk:46,spd:6.1,passive:'Kerusakan naik sampai 90% saat nyawa hampir habis.',
    s1:{name:'Hantaman Rantai',cd:6,desc:'Menerjang berselimut api lalu menghantam tanah. Musuh tertarik ke arahmu.'},
    ult:{name:'TITIK BALIK',desc:'Pulih 25% nyawa, lalu satu pukulan api sepanjang 17 meter. Makin parah lukamu, makin besar.'}},
  bigbom:{name:'BigBom',rank:'B',title:'Jantung Mesiu',color:'#ffb52e',power:'Ledakan',
    desc:'Tubuh besar, langkah berat. Setiap hantamannya membongkar tanah.',
    hp:1500,atk:50,spd:5.3,passive:'Paling cepat menghabiskan keseimbangan bos. Reaksi Bumi memberi perisai.',
    s1:{name:'Bom Lempar',cd:7,desc:'Melempar tiga bom. Masing-masing meledak dan mementalkan musuh.'},
    ult:{name:'LEDAKAN INTI',desc:'Menyalakan semua mesiu di tubuh. Radius 14 meter, lalu mendapat perisai.'}},
  paslacti:{name:'Paslacti',rank:'A',title:'Bentuk Tanpa Batas',color:'#45b4ff',power:'Plastis',
    desc:'Tubuhnya bisa diregangkan dan dicetak ulang. Menyerang dari jarak yang tidak masuk akal.',
    hp:1050,atk:48,spd:6.3,passive:'Semua pukulan menjangkau lebih jauh.',
    s1:{name:'Tinju Karet',cd:5,desc:'Lengan memanjang 14 meter dan menembus semua musuh.'},
    ult:{name:'TANGAN RAKSASA',desc:'Mencetak kepalan sebesar rumah dan menjatuhkannya dari langit.'}},
  snc:{name:'Snc',rank:'S',title:'Lebih Cepat dari Gema',color:'#4fe8c8',power:'Kecepatan Suara',
    desc:'Ketika suaranya terdengar, serangannya sudah selesai.',
    hp:960,atk:47,spd:7.2,passive:'Lari dan hindar paling jauh, stamina lebih hemat.',
    s1:{name:'Tebasan Sonik',cd:4.5,desc:'Melesat menembus musuh dengan empat tebasan.'},
    ult:{name:'MACH SEPULUH',desc:'Sepuluh tebasan dari sepuluh arah dalam satu detik, lalu dentuman.'}},
  ghost:{name:'Ghost Universal',rank:'SS',title:'Gema Semesta',color:'#a56bff',power:'Hantu Kosmik',
    desc:'Sebagian tubuhnya berada di semesta lain. Serangan sering melewatinya begitu saja.',
    hp:1000,atk:54,spd:6.4,passive:'12% kemungkinan serangan menembus tubuh tanpa melukai.',
    s1:{name:'Sabit Nebula',cd:5.5,desc:'Sabit berputar terbang 15 meter lalu kembali, mengiris dua kali.'},
    ult:{name:'SEMESTA RUNTUH',desc:'Membuka lubang hitam yang menarik semua musuh lalu runtuh.'}},
  onehit:{name:'One Hit',rank:'A',title:'Satu Tebasan, Satu Akhir',color:'#ffe04a',power:'Serangan Tunggal',
    desc:'Tidak menyerang dua kali bila sekali sudah cukup. Lambat, tenang, mematikan.',
    hp:1000,atk:58,spd:6,passive:'Serangan pertama setelah Hindar Sempurna bernilai 2,6 kali lipat.',
    s1:{name:'Tarik Pedang',cd:6.5,desc:'Diam sejenak, lalu menembus 14 meter dalam satu garis petir.'},
    ult:{name:'SATU TEBASAN',desc:'Dunia kehilangan warna. Satu garis. Lalu petir menyusul.'}},
};
export const ELN={api:'Api',bumi:'Bumi',air:'Air',angin:'Angin',bayang:'Bayang',petir:'Petir'};
export const ORDER=['agoun','bigbom','paslacti','snc','ghost','onehit'];
export const RANKC={C:'#9aa3b5',B:'#4fb477',A:'#4d8dff',S:'#ffb02e',SS:'#ff3b6b'};
export const BOSSES=[
  {id:'gravor',name:'Gravor',law:'Berat',base:'Benteng Jangkar',color:'#ff7a2a',tall:42,abs:'Mengubah berat segala benda. Tanah menarikmu, langit ikut jatuh.'},
  {id:'silentia',name:'Silentia',law:'Sunyi',base:'Katedral Tanpa Suara',color:'#9fe3ff',tall:30,abs:'Menghapus suara. Serangannya datang tanpa peringatan.'},
  {id:'chronex',name:'Chronex',law:'Waktu',base:'Pabrik Jam Abadi',color:'#ffcf5a',tall:60,abs:'Menghentikan detik dan memutar ulang jejakmu.'},
  {id:'specula',name:'Specula',law:'Cermin',base:'Istana Seribu Pantulan',color:'#ff8ae2',tall:12,abs:'Naga cermin. Memantulkan dirinya, arahmu, dan cahaya.'},
  {id:'nihil',name:'Nihil',law:'Hampa',base:'Singgasana yang Terhapus',color:'#a07aff',tall:80,abs:'Menghapus tanah, warna, dan keberadaan.'},
];
export const RELICS=[
  {id:'berat',name:'Inti Berat',desc:'Kerusakan saat musuh goyah +35%.'},
  {id:'sunyi',name:'Inti Sunyi',desc:'Waktu tunggu jurus 20% lebih singkat.'},
  {id:'waktu',name:'Inti Waktu',desc:'Jendela Hindar Sempurna dan gerak lambat lebih panjang.'},
  {id:'cermin',name:'Inti Cermin',desc:'Hindar Sempurna memantulkan kerusakan ke musuh.'},
  {id:'hampa',name:'Inti Hampa',desc:'Ultimate terisi 40% lebih cepat.'},
];
export const STATS=[
  {id:'kuat',name:'Kekuatan',desc:'+6% kerusakan'},{id:'tahan',name:'Ketahanan',desc:'+7% nyawa'},
  {id:'fokus',name:'Fokus',desc:'-3% waktu tunggu jurus'},{id:'gesit',name:'Kegesitan',desc:'+6% stamina'}];
// Cerita: [siapa, teks]
export const STORY=[
 {intro:[['','Lima Hukum menopang dunia Arkhe: Berat, Sunyi, Waktu, Cermin, dan Hampa.'],['','Lima Penguasa mencuri semuanya, lalu membesarkan tubuh mereka di langit, seratus ribu kilometer dari tanah. Siapa pun yang mendongak akan melihat mereka.'],['','Enam petarung dipanggil. Yang terakhir datang hanya rank C.'],
   ['onehit','Enam orang melawan lima Penguasa. Peluangnya kecil.'],['agoun','Kalau begitu kita menang lima kali. Sesederhana itu.'],['snc','Rank C bicara paling keras. Seperti biasa.'],
   ['ghost','Yang di langit itu bayangan mereka. Tubuh aslinya menunggu di lima wilayah. Mulai dari Gravor di utara, atau pilih jalanmu sendiri.']],
  boss:[['gravor','Semua yang berdiri akhirnya jatuh. Aku hanya mempercepatnya.'],['bigbom','Tubuhnya besar. Ledakanku juga besar. Aku suka tempat ini.'],['gravor','Kalian ringan. Terlalu ringan untuk bertahan.']],
  end:[['gravor','Aneh... Aku menaruh seluruh dunia di pundak kalian, dan kalian masih berdiri.'],['agoun','Aku sudah memikul yang lebih berat. Namanya diremehkan.'],['paslacti','Hukum Berat kembali. Empat lagi.']]},
 {intro:[['paslacti','Dengar? Tidak ada gema. Langkah kita pun hilang.'],['snc','Kekuatanku adalah suara. Di sini aku hampir buta.'],['ghost','Silentia mengambil suara dari siapa pun yang takut. Percayai matamu, bukan telingamu.'],['onehit','Diam justru membantuku berpikir.']],
  boss:[['silentia','Ssst.'],['silentia','Kata-kata adalah luka. Aku menyembuhkan dunia dengan menghapusnya.'],['snc','Kalau begitu dengarkan yang satu ini.']],
  end:[['silentia','Berisik... tetapi hangat. Aku lupa rasanya.'],['snc','Agoun. Teriakanmu tadi membantuku menemukan arah.'],['agoun','Jadi bicara keras ada gunanya juga.']]},
 {intro:[['bigbom','Jam sebesar gunung. Siapa yang butuh jam sebesar ini?'],['onehit','Orang yang takut kehabisan waktu.'],['ghost','Chronex mengulang masa lalu. Jangan berdiri di tempat yang baru saja kamu tinggalkan.']],
  boss:[['chronex','Kalian datang tepat waktu. Seperti seratus tiga kali sebelumnya.'],['chronex','Dan seratus tiga kali kalian gagal di ruangan ini.'],['agoun','Berarti kamu sudah melihatku bangkit seratus tiga kali.']],
  end:[['chronex','Kali ini... jarumnya bergerak maju.'],['chronex','Di ujung semua waktu hanya ada Nihil. Ia pernah sepertimu, rank C.'],['agoun','Seperti aku?']]},
 {intro:[['snc','Setiap cermin menunjukkan diriku yang lebih cepat.'],['bigbom','Punyaku lebih tinggi.'],['paslacti','Punyaku tidak berbentuk. Aku tidak suka ini.'],['ghost','Specula menunjukkan siapa yang kalian inginkan. Yang palsu tidak punya bayangan utuh. Perhatikan.']],
  boss:[['specula','Lihat, Agoun. Di cermin ini kamu rank SS. Semua orang menyebut namamu.'],['agoun','...'],['specula','Tinggallah di sini. Kamu tidak perlu terluka lagi.'],['agoun','Dia kelihatan hebat. Tetapi dia tidak punya bekas luka. Itu bukan aku.']],
  end:[['specula','Pecah... Akhirnya aku melihat wajahku sendiri.'],['onehit','Agoun. Aku salah menilaimu.'],['agoun','Simpan itu untuk nanti. Masih ada satu.']]},
 {intro:[['','Tidak ada langit. Tidak ada suara. Hanya putih, dan sisa-sisa empat markas yang sudah dihapus.'],['ghost','Aku mengenal tempat ini. Separuh diriku berasal dari sini.'],['paslacti','Semua yang tidak punya nama berakhir di sini.'],['agoun','Kalau begitu kita masuk sambil menyebut nama masing-masing.']],
  boss:[['nihil','Dulu aku petarung rank C. Aku menyelamatkan dunia ini.'],['nihil','Lalu mereka menghapus namaku, karena pahlawan tidak boleh berasal dari bawah.'],['nihil','Maka aku akan menghapus semuanya. Tanpa rank. Tanpa nama. Tanpa luka.'],['agoun','Tanpa luka berarti tanpa bukti bahwa kita pernah bangkit.']],
  end:[['nihil','Kamu... tidak membenciku?'],['agoun','Sebutkan namamu. Aku akan mengingatnya.'],['nihil','Namaku... Kael.'],['','Lima Hukum kembali ke tempatnya. Pagi itu, papan rank di kota diturunkan.'],['','Sebagai gantinya tertulis enam nama, ditambah satu yang lama terlupakan: Kael.'],['','TAMAT. Terima kasih sudah bermain.']]},
];
export const TIPS=['Tanda menyala di tanah berarti bahaya. Keluar, atau berguling menembusnya.','Tekan HINDAR tepat sebelum serangan mendarat: waktu melambat dan energi terisi.','Tahan tombol SERANG untuk serangan berat. Serangan berat menghabiskan keseimbangan musuh.','Ganti petarung untuk menggabungkan unsur. Air lalu Api menjadi Uap: kerusakan hampir dua kali lipat.','Saat bos goyah, dekati intinya lalu tekan EKSEKUSI.','Lompat dari tebing, lalu tekan LOMPAT lagi untuk melayang.','Bos boleh dilawan dengan urutan apa pun. Nihil terbuka setelah empat Hukum kembali.','Rank tinggi bukan jaminan. The Agoun paling berbahaya saat nyawanya tipis.'];
