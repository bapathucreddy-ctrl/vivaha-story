// Shared album catalogue for the opening gallery and the main portfolio.
const bundledProjects = [
  {id:'niharika',title:'Niharika & Prudhvi',category:'weddings',label:'Wedding story',cover:30,photos:[39,37,38,40,41,42,43],alt:'Niharika in traditional bridal attire, photographed in warm window light'},
  {id:'kusum',title:'Kusum',category:'weddings',label:'Bridal portrait',cover:13,photos:[13],alt:'A bride in an emerald green lehenga against a warm, textured backdrop'},
  {id:'harika',title:'Harika & Tharun',category:'weddings',label:'Wedding story',cover:29,photos:[29],alt:'A couple leaning close together in a quiet moment'},
  {id:'varshini',title:'Varshini & Suhas',category:'weddings',label:'Wedding story',cover:18,photos:[18],alt:'An intimate black and white bridal portrait'},
  {id:'bhargav',title:'Bhargav & Sindhu',category:'weddings',label:'Together',cover:19,photos:[19],alt:'A couple walking hand in hand with a red umbrella'},
  {id:'rakesh',title:'Rakesh & Rajitha',category:'weddings',label:'Wedding story',cover:16,photos:[16],alt:'A bride in a dramatic portrait against a dark background'},
  {id:'sirihanmanth',title:'Siri Hanmanth',category:'fashion',label:'Fashion & portraits',cover:33,photos:[44,45,46,47,48,53,54,55,56,57,58,59],alt:'Fashion portrait of Siri Hanmanth in black with a purple backdrop'},
  {id:'vishnupriya',title:'Vishnupriya Bhimeneni',category:'fashion',label:'Fashion & portraits',cover:22,photos:[49,50,51,52],alt:'A fashion portrait in expressive violet and red lighting'},
  {id:'anasuya',title:'Anasuya',category:'fashion',label:'Fashion & portraits',cover:36,photos:[36],alt:'Anasuya in a fashion portrait against a warm yellow background'},
  {id:'sreemukhi',title:'Sreemukhi',category:'fashion',label:'Fashion & portraits',cover:32,photos:[32,31,27,28,20,34,35],alt:'Sreemukhi in a vintage-inspired portrait with a black veil'},
  {id:'anupama',title:'Anupama Parmeswaran',category:'fashion',label:'Fashion & portraits',cover:6,photos:[6],alt:'Anupama Parmeswaran in a yellow sari against a grey studio backdrop'},
  {id:'vyshnavi',title:'Vyshnavi & Sai Kumar',category:'weddings',label:'Wedding details',cover:23,photos:[23],alt:'Wedding rings photographed in warm light'},
  {id:'sadhya',title:'Sadhya Anwar',category:'fashion',label:'Fashion & portraits',cover:12,photos:[12],alt:'A traditional portrait featuring a pink sari and ornate jewellery'},
  {id:'bhanu',title:'Bhanu Shree',category:'fashion',label:'Fashion & portraits',cover:26,photos:[26],alt:'Bhanu Shree in a warm fashion portrait wearing yellow'},
  {id:'rishan',title:'Rishan’s first birthday',category:'celebrations',label:'Celebrations',cover:24,photos:[24],alt:'Black and white portrait of a young child'},
  {id:'vibha',title:'Vibha portraits',category:'celebrations',label:'Childhood portraits',cover:17,photos:[17],alt:'A child in a red outfit sitting outdoors'},
  {id:'jewellery',title:'A closer look',category:'products',label:'Jewellery & details',cover:25,photos:[25],alt:'Gold jewellery photographed against a dark background'},
  {id:'anuhya',title:'Anuhya',category:'fashion',label:'Fashion & portraits',cover:2,photos:[2],alt:'Anuhya in a pink silk sari in a studio portrait'}
];

const projects = globalThis.VIVAHA_CONTENT ? globalThis.VIVAHA_CONTENT.albums.map(a => ({...a, photos:a.photos.map(p=>p.src)})) : bundledProjects;
