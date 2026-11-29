/**
 * ============================================================================
 * GOLDVEST — DATASET WILAYAH COD BERTINGKAT JABODETABEK (0ms INSTAN, OFFLINE-SAFE)
 * Kota / Kabupaten -> Kecamatan -> Kelurahan / Desa
 * ============================================================================
 */
(function (w) {
  'use strict';

  const WILAYAH_COD = {
    'Jakarta Pusat': {
      'Cempaka Putih': ['Cempaka Putih Barat', 'Cempaka Putih Timur', 'Rawasari'],
      'Gambir': ['Cideng', 'Duri Pulo', 'Gambir', 'Kebon Kelapa', 'Petojo Selatan', 'Petojo Utara'],
      'Johar Baru': ['Galur', 'Johar Baru', 'Kampung Rawa', 'Tanah Tinggi'],
      'Kemayoran': ['Cempaka Baru', 'Gunung Sahari Selatan', 'Harapan Mulya', 'Kebon Kosong', 'Kemayoran', 'Serdang', 'Sumur Batu', 'Utan Panjang'],
      'Menteng': ['Cikini', 'Gondangdia', 'Kebon Sirih', 'Menteng', 'Pegangsaan'],
      'Sawah Besar': ['Gunung Sahari Utara', 'Karang Anyar', 'Kartini', 'Mangga Dua Selatan', 'Pasar Baru'],
      'Senen': ['Bungur', 'Kenari', 'Kramat', 'Kwitang', 'Paseban', 'Senen'],
      'Tanah Abang': ['Bendungan Hilir', 'Gelora', 'Kampung Bali', 'Karet Tengsin', 'Kebon Kacang', 'Kebon Melati', 'Petamburan']
    },
    'Jakarta Selatan': {
      'Cilandak': ['Cilandak Barat', 'Cipete Selatan', 'Gandaria Selatan', 'Lebak Bulus', 'Pondok Labu'],
      'Jagakarsa': ['Ciganjur', 'Cipedak', 'Jagakarsa', 'Lenteng Agung', 'Srengseng Sawah', 'Tanjung Barat'],
      'Kebayoran Baru': ['Cipete Utara', 'Gandaria Utara', 'Gunung', 'Kramat Pela', 'Melawai', 'Petogogan', 'Pulo', 'Rawa Barat', 'Selong', 'Senayan'],
      'Kebayoran Lama': ['Cipulir', 'Grogol Selatan', 'Grogol Utara', 'Kebayoran Lama Selatan', 'Kebayoran Lama Utara', 'Pondok Pinang'],
      'Mampang Prapatan': ['Bangka', 'Kuningan Barat', 'Mampang Prapatan', 'Pela Mampang', 'Tegal Parang'],
      'Pancoran': ['Cikoko', 'Duren Tiga', 'Kalibata', 'Pancoran', 'Pengadegan', 'Rawajati'],
      'Pasar Minggu': ['Cilandak Timur', 'Jati Padang', 'Kebagusan', 'Pasar Minggu', 'Pejaten Barat', 'Pejaten Timur', 'Ragunan'],
      'Pesanggrahan': ['Bintaro', 'Pesanggrahan', 'Petukangan Selatan', 'Petukangan Utara', 'Ulujami'],
      'Setiabudi': ['Guntur', 'Karet', 'Karet Kuningan', 'Karet Semanggi', 'Kuningan Timur', 'Menteng Atas', 'Pasar Manggis', 'Setiabudi'],
      'Tebet': ['Bukit Duri', 'Kebon Baru', 'Manggarai', 'Manggarai Selatan', 'Menteng Dalam', 'Tebet Barat', 'Tebet Timur']
    },
    'Jakarta Timur': {
      'Cakung': ['Cakung Barat', 'Cakung Timur', 'Jatinegara', 'Penggilingan', 'Pulo Gebang', 'Rawa Terate', 'Ujung Menteng'],
      'Cipayung': ['Bambu Apus', 'Ceger', 'Cilangkap', 'Cipayung', 'Lubang Buaya', 'Munjul', 'Pondok Ranggon', 'Setu'],
      'Ciracas': ['Cibubur', 'Ciracas', 'Kelapa Dua Wetan', 'Rambutan', 'Susukan'],
      'Duren Sawit': ['Duren Sawit', 'Klender', 'Malaka Jaya', 'Malaka Sari', 'Pondok Bambu', 'Pondok Kelapa', 'Pondok Kopi'],
      'Jatinegara': ['Bali Mester', 'Bidara Cina', 'Cipinang Besar Selatan', 'Cipinang Besar Utara', 'Cipinang Cempedak', 'Cipinang Muara', 'Kampung Melayu', 'Rawa Bunga'],
      'Kramat Jati': ['Balekambang', 'Batu Ampar', 'Cawang', 'Cililitan', 'Dukuh', 'Kramat Jati', 'Tengah'],
      'Makasar': ['Cipinang Melayu', 'Halim Perdana Kusuma', 'Kebon Pala', 'Makasar', 'Pinang Ranti'],
      'Matraman': ['Kayu Manis', 'Kebon Manggis', 'Pal Meriam', 'Pisangan Baru', 'Utan Kayu Selatan', 'Utan Kayu Utara'],
      'Pasar Rebo': ['Baru', 'Cijantung', 'Gedong', 'Kalisari', 'Pekayon'],
      'Pulo Gadung': ['Cipinang', 'Jati', 'Jatinegara Kaum', 'Kayu Putih', 'Pisangan Timur', 'Pulo Gadung', 'Rawamangun']
    },
    'Jakarta Barat': {
      'Cengkareng': ['Cengkareng Barat', 'Cengkareng Timur', 'Duri Kosambi', 'Kapuk', 'Kedaung Kali Angke', 'Rawa Buaya'],
      'Grogol Petamburan': ['Grogol', 'Jelambar', 'Jelambar Baru', 'Tanjung Duren Selatan', 'Tanjung Duren Utara', 'Tomang', 'Wijaya Kusuma'],
      'Kalideres': ['Kalideres', 'Kamal', 'Pegadungan', 'Semanan', 'Tegal Alur'],
      'Kebon Jeruk': ['Duri Kepa', 'Kebon Jeruk', 'Kedoya Selatan', 'Kedoya Utara', 'Kelapa Dua', 'Sukabumi Selatan', 'Sukabumi Utara'],
      'Kembangan': ['Joglo', 'Kembangan Selatan', 'Kembangan Utara', 'Meruya Selatan', 'Meruya Utara', 'Srengseng'],
      'Palmerah': ['Jatipulo', 'Kemanggisan', 'Kota Bambu Selatan', 'Kota Bambu Utara', 'Palmerah', 'Slipi'],
      'Taman Sari': ['Glodok', 'Keagungan', 'Krukut', 'Mangga Besar', 'Maphar', 'Pinangsia', 'Taman Sari', 'Tangki'],
      'Tambora': ['Angke', 'Duri Selatan', 'Duri Utara', 'Jembatan Besi', 'Jembatan Lima', 'Kali Anyar', 'Krendang', 'Pekojan', 'Roa Malaka', 'Tambora', 'Tanah Sereal']
    },
    'Jakarta Utara': {
      'Cilincing': ['Cilincing', 'Kalibaru', 'Marunda', 'Rorotan', 'Semper Barat', 'Semper Timur', 'Sukapura'],
      'Kelapa Gading': ['Kelapa Gading Barat', 'Kelapa Gading Timur', 'Pegangsaan Dua'],
      'Koja': ['Koja', 'Lagoa', 'Rawa Badak Selatan', 'Rawa Badak Utara', 'Tugu Selatan', 'Tugu Utara'],
      'Pademangan': ['Ancol', 'Pademangan Barat', 'Pademangan Timur'],
      'Penjaringan': ['Kamal Muara', 'Kapuk Muara', 'Pejagalan', 'Penjaringan', 'Pluit'],
      'Tanjung Priok': ['Kebon Bawang', 'Papanggo', 'Sungai Bambu', 'Sunter Agung', 'Sunter Jaya', 'Tanjung Priok', 'Warakas']
    },
    'Kota Bekasi': {
      'Bantargebang': ['Bantargebang', 'Ciketing Udik', 'Cikiwul', 'Sumur Batu'],
      'Bekasi Barat': ['Bintara', 'Bintara Jaya', 'Jakasampurna', 'Kota Baru', 'Kranji'],
      'Bekasi Selatan': ['Jakamulya', 'Jakasetia', 'Kayuringin Jaya', 'Marga Jaya', 'Pekayon Jaya'],
      'Bekasi Timur': ['Aren Jaya', 'Bekasi Jaya', 'Duren Jaya', 'Margahayu'],
      'Bekasi Utara': ['Harapan Baru', 'Harapan Jaya', 'Kaliabang Tengah', 'Marga Mulya', 'Perwira', 'Teluk Pucung'],
      'Jatiasih': ['Jatiasih', 'Jatikramat', 'Jatiluhur', 'Jatimekar', 'Jatirasa', 'Jatisari'],
      'Jatisampurna': ['Jatikarya', 'Jatiraden', 'Jatirangga', 'Jatiranggon', 'Jatisampurna'],
      'Medansatria': ['Harapan Mulya', 'Kalibaru', 'Medansatria', 'Pejuang'],
      'Mustikajaya': ['Cimuning', 'Mustikajaya', 'Mustikasari', 'Pedurenan'],
      'Pondokgede': ['Jatibening', 'Jatibening Baru', 'Jaticempaka', 'Jatimakmur', 'Jatiwaringin'],
      'Pondokmelati': ['Jatimelati', 'Jatimurni', 'Jatirahayu', 'Jatiwarna'],
      'Rawalumbu': ['Bojong Menteng', 'Bojong Rawalumbu', 'Pengasinan', 'Sepanjang Jaya']
    },
    'Kabupaten Bekasi': {
      'Babelan': ['Babelan Kota', 'Bahagia', 'Bunibakti', 'Huripjaya', 'Kebalen', 'Kedungjaya', 'Kedungpengawas', 'Muara Bakti', 'Pantai Hurip'],
      'Cibitung': ['Cibuntu', 'Kertamukti', 'Muktiwari', 'Sarimukti', 'Sukajaya', 'Wanajaya', 'Wanasari'],
      'Cikarang Barat': ['Cikedokan', 'Danau Indah', 'Gandamekar', 'Gandasari', 'Jatiwangi', 'Kalijaya', 'Mekarwangi', 'Sukadanau', 'Telaga Asih', 'Telagamurni', 'Telajung'],
      'Cikarang Pusat': ['Cicau', 'Hegarmukti', 'Jayamukti', 'Pasirranji', 'Pasirtanjung', 'Sukamahi'],
      'Cikarang Selatan': ['Ciantra', 'Cibatu', 'Pasirsari', 'Serang', 'Sukadami', 'Sukaresmi', 'Sukasejati'],
      'Cikarang Timur': ['Cipayung', 'Hegarmanah', 'Jatibaru', 'Jatireja', 'Karangsari', 'Labansari', 'Sertajaya', 'Tanjungbaru'],
      'Cikarang Utara': ['Cikarang Kota', 'Harjamekar', 'Karangasih', 'Karangbaru', 'Karangraharja', 'Mekarmukti', 'Pasirgombong', 'Simpangan', 'Tanjungsari', 'Waluya', 'Wangunharja'],
      'Setu': ['Burangkeng', 'Cibening', 'Cijengkol', 'Cikarageman', 'Ciledug', 'Kertarahayu', 'Lubangbuaya', 'Muktijaya', 'Ragemanunggal', 'Taman Rahayu', 'Taman Sari'],
      'Tambun Selatan': ['Jatimulya', 'Lambangjaya', 'Lambangsari', 'Mangunjaya', 'Mekarsari', 'Setiadarma', 'Setiamekar', 'Sumberjaya', 'Tambun', 'Tridayasakti'],
      'Tambun Utara': ['Jalenjaya', 'Karangsatria', 'Satriajaya', 'Satriamekar', 'Sriamur', 'Srijaya', 'Srimahi', 'Srimukti'],
      'Tarumajaya': ['Pahlawan Setia', 'Pantai Makmur', 'Pusaka Rakyat', 'Samudrajaya', 'Sagara Makmur', 'Segarajaya', 'Setia Asih', 'Setiamulya']
    },
    'Kota Depok': {
      'Beji': ['Beji', 'Beji Timur', 'Kemiri Muka', 'Kukusan', 'Pondok Cina', 'Tanah Baru'],
      'Bojongsari': ['Bojongsari', 'Bojongsari Baru', 'Curug', 'Duren Mekar', 'Duren Seribu', 'Pondok Petir', 'Serua'],
      'Cilodong': ['Cilodong', 'Jatimulya', 'Kalibaru', 'Kalimulya', 'Sukamaju'],
      'Cimanggis': ['Cisalak Pasar', 'Curug', 'Harjamukti', 'Mekarsari', 'Pasir Gunung Selatan', 'Tugu'],
      'Cinere': ['Cinere', 'Gandul', 'Pangkalan Jati', 'Pangkalan Jati Baru'],
      'Cipayung': ['Bojong Pondok Terong', 'Cipayung', 'Cipayung Jaya', 'Pondok Jaya', 'Ratujaya'],
      'Limo': ['Grogol', 'Krukut', 'Limo', 'Meruyung'],
      'Pancoran Mas': ['Depok', 'Depok Jaya', 'Mampang', 'Pancoran Mas', 'Rangkapan Jaya', 'Rangkapan Jaya Baru'],
      'Sawangan': ['Bedahan', 'Cinangka', 'Kedaung', 'Pasir Putih', 'Pengasinan', 'Sawangan', 'Sawangan Baru'],
      'Sukmajaya': ['Abadijaya', 'Baktijaya', 'Cisalak', 'Mekarjaya', 'Sukmajaya', 'Tirtajaya'],
      'Tapos': ['Cilangkap', 'Cimpaeun', 'Jatijajar', 'Leuwinanggung', 'Sukamaju Baru', 'Sukatani', 'Tapos']
    },
    'Kota Tangerang': {
      'Batuceper': ['Batuceper', 'Batujaya', 'Batusari', 'Kebon Besar', 'Poris Gaga', 'Poris Gaga Baru', 'Poris Jaya'],
      'Benda': ['Belendung', 'Benda', 'Jurumudi', 'Jurumudi Baru', 'Pajang'],
      'Cibodas': ['Cibodas', 'Cibodas Baru', 'Cibodasari', 'Jatiuwung', 'Panunggangan Barat', 'Uwung Jaya'],
      'Ciledug': ['Paninggilan', 'Paninggilan Utara', 'Parung Serab', 'Sudimara Barat', 'Sudimara Jaya', 'Sudimara Selatan', 'Sudimara Timur', 'Tajur'],
      'Cipondoh': ['Cipondoh', 'Cipondoh Indah', 'Cipondoh Makmur', 'Gondrong', 'Kenanga', 'Ketapang', 'Petir', 'Poris Plawad', 'Poris Plawad Indah', 'Poris Plawad Utara'],
      'Karang Tengah': ['Karang Mulya', 'Karang Tengah', 'Karang Timur', 'Parung Jaya', 'Pedurenan', 'Pondok Bahar', 'Pondok Pucung'],
      'Karawaci': ['Bojong Jaya', 'Bugel', 'Cimone', 'Cimone Jaya', 'Gerendeng', 'Karawaci', 'Karawaci Baru', 'Koang Jaya', 'Margasari', 'Nambo Jaya', 'Nusa Jaya', 'Pabuaran', 'Pabuaran Tumpeng', 'Pasar Baru', 'Sukajadi', 'Sumur Pacing'],
      'Larangan': ['Cipadu', 'Cipadu Jaya', 'Gaga', 'Kreo', 'Kreo Selatan', 'Larangan Indah', 'Larangan Selatan', 'Larangan Utara'],
      'Pinang': ['Cipete', 'Kunciran', 'Kunciran Indah', 'Kunciran Jaya', 'Nerogtog', 'Pakojan', 'Panunggangan', 'Panunggangan Timur', 'Panunggangan Utara', 'Pinang', 'Sudimara Pinang'],
      'Tangerang': ['Babakan', 'Buaran Indah', 'Cikokol', 'Kelapa Indah', 'Sukaasih', 'Sukarasa', 'Sukasari', 'Tanah Tinggi']
    },
    'Kota Tangerang Selatan': {
      'Ciputat': ['Cipayung', 'Ciputat', 'Jombang', 'Sawah Baru', 'Sawah Lama', 'Serua', 'Serua Indah'],
      'Ciputat Timur': ['Cempaka Putih', 'Cireundeu', 'Pisangan', 'Pondok Ranji', 'Rempoa', 'Rengas'],
      'Pamulang': ['Bambu Apus', 'Benda Baru', 'Kedaung', 'Pamulang Barat', 'Pamulang Timur', 'Pondok Benda', 'Pondok Cabe Ilir', 'Pondok Cabe Udik'],
      'Pondok Aren': ['Jurang Mangu Barat', 'Jurang Mangu Timur', 'Parigi', 'Parigi Baru', 'Pondok Aren', 'Pondok Betung', 'Pondok Jaya', 'Pondok Kacang Barat', 'Pondok Kacang Timur', 'Pondok Karya', 'Pondok Pucung'],
      'Serpong': ['Buaran', 'Ciater', 'Cilenggang', 'Lengkong Gudang', 'Lengkong Gudang Timur', 'Lengkong Wetan', 'Rawa Buntu', 'Rawa Mekar Jaya', 'Serpong'],
      'Serpong Utara': ['Jelupang', 'Lengkong Karya', 'Paku Alam', 'Pakualam', 'Pakulonan', 'Pondok Jagung', 'Pondok Jagung Timur'],
      'Setu': ['Babakan', 'Bakti Jaya', 'Kademangan', 'Keranggan', 'Muncul', 'Setu']
    },
    'Kota Bogor': {
      'Bogor Barat': ['Balumbangjaya', 'Bubulak', 'Cilendek Barat', 'Cilendek Timur', 'Curug', 'Curugmekar', 'Gunungbatu', 'Loji', 'Margajaya', 'Menteng', 'Pasirjaya', 'Pasirkuda', 'Pasirmulya', 'Semplak', 'Sindangbarang', 'Situgede'],
      'Bogor Selatan': ['Batutulis', 'Bojongkerta', 'Bondongan', 'Cikaret', 'Cipaku', 'Empang', 'Genteng', 'Harjasari', 'Kertamaya', 'Lawanggintung', 'Muarasari', 'Mulyaharja', 'Pakuan', 'Pamoyanan', 'Rancamaya', 'Ranggamekar'],
      'Bogor Tengah': ['Babakan', 'Babakanpasar', 'Cibogor', 'Ciwaringin', 'Gudang', 'Kebonkelapa', 'Pabaton', 'Paledang', 'Panaragan', 'Sempur', 'Tegallega'],
      'Bogor Timur': ['Baranangsiang', 'Katulampa', 'Sindangrasa', 'Sindangsari', 'Sukasari', 'Tajur'],
      'Bogor Utara': ['Bantarjati', 'Cibuluh', 'Ciluar', 'Cimahpar', 'Ciparigi', 'Kedunghalang', 'Tanahbaru', 'Tegalgundil'],
      'Tanah Sareal': ['Cibadak', 'Kayumanis', 'Kebonpedes', 'Kedungbadak', 'Kedungjaya', 'Kedungwaringin', 'Kencana', 'Mekarwangi', 'Sukadamai', 'Sukaresmi', 'Tanahsareal']
    },
    'Kabupaten Bogor': {
      'Babakan Madang (Sentul)': ['Babakan Madang', 'Bojong Koneng', 'Cijayanti', 'Cipambuan', 'Citaringgul', 'Kadumangu', 'Karang Tengah', 'Sentul', 'Sumur Batu'],
      'Bojonggede': ['Bojong Baru', 'Bojonggede', 'Cimanggis', 'Kedung Waringin', 'Pabuaran', 'Ragajaya', 'Rawa Panjang', 'Susukan', 'Waringin Jaya'],
      'Cibinong': ['Cibinong', 'Cirimekar', 'Ciriung', 'Harapan Jaya', 'Karadenan', 'Nanggewer', 'Nanggewer Mekar', 'Pabuaran', 'Pabuaran Mekar', 'Pakansari', 'Pondok Rajeg', 'Sukahati', 'Tengah'],
      'Cileungsi': ['Cileungsi', 'Cileungsi Kidul', 'Cipenjo', 'Cipeucang', 'Dayeuh', 'Gandoang', 'Jatisari', 'Limus Nunggal', 'Mampir', 'Mekarsari', 'Pasir Angin', 'Setu Sari'],
      'Citeureup': ['Citeureup', 'Gunung Sari', 'Hambalang', 'Karang Asem Barat', 'Karang Asem Timur', 'Leuwinutug', 'Pasir Mukti', 'Puspanegara', 'Puspasari', 'Sanja', 'Sukahati', 'Tajur', 'Tangkil', 'Tarikolot'],
      'Gunung Putri': ['Bojong Kulur', 'Bojong Nangka', 'Ciangsana', 'Cicadas', 'Cikeas Udik', 'Gunung Putri', 'Karanggan', 'Nagrak', 'Tlajung Udik', 'Wanaherang'],
      'Parung': ['Bojong Indah', 'Bojong Sempu', 'Cogreg', 'Iwul', 'Jabon Mekar', 'Pamegarsari', 'Parung', 'Waru', 'Warujaya']
    }
  };

  w.GVWilayah = {
    DATA: WILAYAH_COD,
    getKotaList: function () { return Object.keys(WILAYAH_COD); },
    getKecamatanList: function (kota) {
      return (kota && WILAYAH_COD[kota]) ? Object.keys(WILAYAH_COD[kota]) : [];
    },
    getKelurahanList: function (kota, kec) {
      return (kota && kec && WILAYAH_COD[kota] && WILAYAH_COD[kota][kec]) ? WILAYAH_COD[kota][kec] : [];
    },
    formatArea: function (kota, kec, kel) {
      const parts = [];
      if (kel) parts.push('Kel. ' + kel);
      if (kec) parts.push('Kec. ' + kec);
      if (kota) parts.push(kota);
      return parts.join(', ');
    }
  };
})(window);
