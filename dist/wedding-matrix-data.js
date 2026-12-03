// Wedding-only photographs for the shared photo matrix.
const bundledMatrixPhotos = [
  {
    "src": "images/039-640.jpg",
    "position": "center 30%"
  },
  {
    "src": "images/013-640.jpg",
    "position": "center 15%"
  },
  {
    "src": "images/029-640.jpg",
    "position": "center 20%"
  },
  {
    "src": "images/015-640.jpg",
    "position": "center 10%"
  },
  {
    "src": "images/030-640.jpg",
    "position": "center 25%"
  },
  {
    "src": "images/018-640.jpg",
    "position": "center 20%"
  },
  {
    "src": "images/037-640.jpg",
    "position": "center 25%"
  },
  {
    "src": "images/014-640.jpg",
    "position": "center 15%"
  },
  {
    "src": "images/019-640.jpg",
    "position": "center 40%"
  },
  {
    "src": "images/040-640.jpg",
    "position": "center 25%"
  },
  {
    "src": "images/016-640.jpg",
    "position": "center 20%"
  },
  {
    "src": "images/041-640.jpg",
    "position": "center 25%"
  },
  {
    "src": "images/038-640.jpg",
    "position": "center 25%"
  },
  {
    "src": "images/023-640.jpg",
    "position": "center 50%"
  },
  {
    "src": "images/042-640.jpg",
    "position": "center 25%"
  },
  {
    "src": "images/043-640.jpg",
    "position": "center 25%"
  }
];

const fashionMatrixPhotos = globalThis.VIVAHA_CONTENT?.sections.find(s=>s.id===(document.body.dataset.portfolio==='weddings'?'weddings-hero':'fashion-hero'))?.photos || bundledMatrixPhotos;
