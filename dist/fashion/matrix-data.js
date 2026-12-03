// Provisional imagery selected from the supplied fashion folder.
const bundledMatrixPhotos = [
  {
    "src": "fashion/matrix-images/matrix-01.jpg",
    "position": "center 25%"
  },
  {
    "src": "fashion/matrix-images/matrix-02.jpg",
    "position": "center 3%"
  },
  {
    "src": "fashion/matrix-images/matrix-03.jpg",
    "position": "center 12%"
  },
  {
    "src": "fashion/matrix-images/matrix-04.jpg",
    "position": "center 0%"
  },
  {
    "src": "fashion/matrix-images/matrix-05.jpg",
    "position": "center 0%"
  },
  {
    "src": "fashion/matrix-images/matrix-06.jpg",
    "position": "center 10%"
  },
  {
    "src": "fashion/matrix-images/matrix-07.jpg",
    "position": "center 35%"
  },
  {
    "src": "fashion/matrix-images/matrix-08.jpg",
    "position": "center 20%"
  },
  {
    "src": "fashion/matrix-images/matrix-09.jpg",
    "position": "center 0%"
  },
  {
    "src": "fashion/matrix-images/matrix-10.jpg",
    "position": "center 0%"
  },
  {
    "src": "fashion/matrix-images/matrix-11.jpg",
    "position": "center 20%"
  },
  {
    "src": "fashion/matrix-images/matrix-12.jpg",
    "position": "center 25%"
  },
  {
    "src": "fashion/matrix-images/matrix-13.jpg",
    "position": "center 0%"
  },
  {
    "src": "fashion/matrix-images/matrix-14.jpg",
    "position": "center 25%"
  },
  {
    "src": "fashion/matrix-images/matrix-15.jpg",
    "position": "center 30%"
  },
  {
    "src": "fashion/matrix-images/matrix-16.jpg",
    "position": "center 0%"
  },
  {
    "src": "fashion/matrix-images/matrix-17.jpg",
    "position": "center 80%"
  },
  {
    "src": "fashion/matrix-images/matrix-18.jpg",
    "position": "center 0%"
  },
  {
    "src": "fashion/matrix-images/matrix-19.jpg",
    "position": "center 5%"
  },
  {
    "src": "fashion/matrix-images/matrix-20.jpg",
    "position": "center 10%"
  },
  {
    "src": "fashion/matrix-images/matrix-21.jpg",
    "position": "center 5%"
  },
  {
    "src": "fashion/matrix-images/matrix-22.jpg",
    "position": "center 0%"
  },
  {
    "src": "fashion/matrix-images/matrix-23.jpg",
    "position": "center 10%"
  },
  {
    "src": "fashion/matrix-images/matrix-24.jpg",
    "position": "center 8%"
  }
];

const fashionMatrixPhotos = globalThis.VIVAHA_CONTENT?.sections.find(s=>s.id===(document.body.dataset.portfolio==='weddings'?'weddings-hero':'fashion-hero'))?.photos || bundledMatrixPhotos;
