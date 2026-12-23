// External destinations are data only. Local tools register a mount function by ID.
const groups = {
  beat:['Beat Feel','≋',['dash','drums','rhythm-fight','guitar','dance','orbit','tiles','symphony','bricks','defense','race','city','aquarium','koi','snake','blocks','pinball','garden','constellation','rain','prism']],
  games:['Trò chơi','✥',['pairs','xo','lights','order','react','math','dice','sequence','merge']],
  movies:['Xem phim','▶',{'FPT Play':'fptplay.vn','VieON':'vieon.vn','Galaxy Play':'galaxyplay.vn','Netflix':'www.netflix.com','Prime Video':'www.primevideo.com','YouTube':'www.youtube.com','VTVgo':'vtvgo.vn','TV360':'tv360.vn'}],
  news:['Đọc báo','▤',{'VnExpress':'vnexpress.net','Tuổi Trẻ':'tuoitre.vn','Dân trí':'dantri.com.vn','Thanh Niên':'thanhnien.vn','VietNamNet':'vietnamnet.vn','VTV':'vtv.vn','Tinh tế':'tinhte.vn','AutoPro':'autopro.com.vn','Báo Mới':'baomoi.com','Thể thao 247':'thethao247.vn'}],
  audio:['Âm nhạc','♫',{'SoundCloud':'soundcloud.com','Spotify':'open.spotify.com','Zing MP3':'zingmp3.vn','YouTube Music':'music.youtube.com','NhacCuaTui':'www.nhaccuatui.com','Mixcloud':'www.mixcloud.com'}],
  listen:['Nghe kể','◉',{'VOV Live':'vovlive.vn','VnExpress Podcasts':'vnexpress.net/podcast','Apple Podcasts':'podcasts.apple.com/vn','Radio Garden':'radio.garden','TED Talks':'www.ted.com/talks'}],
  explore:['Khám phá','◎',{'Bản đồ':'maps.google.com','Thời tiết':'www.windy.com','Google Earth':'earth.google.com/web/','Bảo tàng':'artsandculture.google.com','Wikipedia':'vi.wikipedia.org','Bầu trời':'stellarium-web.org','NASA':'www.nasa.gov'}],
  trip:['Chuyến đi','↗',['split','fuel','convert','tasks','random']],
  clocks:['Thời gian','◷',['timer','watch','focus','world']]
};
const labels={
  prism:['Prism','♫'],symphony:['Symphony','✦'],bricks:['Gạch Nhịp','▦'],defense:['Thủ Thành','♜'],
  race:['Đua Đêm','⇈'],city:['Phố Nhịp','▥'],aquarium:['Bể Cá Đêm','≈'],koi:['Hồ Koi','鯉'],snake:['Rắn Neon','∿'],blocks:['Xếp Khối Rơi','▚'],pinball:['Bàn Bi Nảy','●'],
  dash:['Vượt Nhịp','▲'],drums:['Trống Đối Đáp','◉'],'rhythm-fight':['Đấu Nhịp','✹'],guitar:['Dây Đàn','♫'],dance:['Sàn Nhảy','✣'],orbit:['Vòng Nhịp','◎'],tiles:['Phím Nhạc','▥'],
  garden:['Vườn Nhịp','❋'],constellation:['Tinh Vân','✧'],rain:['Mưa Nhạc','≋'],
  pairs:['Tìm cặp','◆'],xo:['Cờ X/O','×○'],lights:['Tắt đèn','☀'],order:['Nhanh tay','12'],
  react:['Phản xạ','ϟ'],math:['Tính nhanh','±'],dice:['Xúc xắc','⚄'],sequence:['Nhớ màu','◈'],merge:['Ghép số','2ⁿ'],
  notes:['Ghi chú','✎'],tasks:['Việc cần làm','✓'],calc:['Máy tính','÷'],split:['Chia tiền','₫'],fuel:['Tiền xăng','L'],
  convert:['Đổi đơn vị','⇄'],random:['Chọn giúp','?'],timer:['Hẹn giờ','◴'],watch:['Bấm giờ','◷'],focus:['Tập trung','25'],world:['Giờ thế giới','◍']
};
const apps={...groups,...labels};
const mounts={};
const read=(key,fallback)=>{
  try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
};
function save(key,value){
  try{localStorage.setItem(key,JSON.stringify(value))}catch{notice('Trình duyệt không cho lưu dữ liệu.')}
}
const find=s=>document.querySelector(s);
const main=find('main');
function button(label,action,parent=main){
  const el=document.createElement('button');
  el.textContent=label;
  el.onclick=action;
  parent.append(el);
  return el;
}
