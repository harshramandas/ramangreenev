// Model cards for Raman Green EV lineup — based on user's product videos
// (electric scooters in multiple colorways + 3-wheelers).
// No descriptions — just card placement per user's request.

const SCOOTER_IMG =
  "https://images.unsplash.com/photo-1684938165113-de976f24f6d6?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzOTB8MHwxfHNlYXJjaHwxfHxlbGVjdHJpYyUyMHNjb290ZXIlMjB3aGl0ZSUyMGJhY2tncm91bmR8ZW58MHx8fHwxNzgzMTUyMjE5fDA&ixlib=rb-4.1.0&q=85";

const THREEWHEELER_IMG =
  "https://images.pexels.com/photos/11698756/pexels-photo-11698756.jpeg";

export const MODELS = [
  {
    id: "rge-01",
    name: "RGE-01",
    category: "Electric Scooter",
    tint: "#0d9488",
    accent: "#5eead4",
    image: SCOOTER_IMG,
  },
  {
    id: "rge-02",
    name: "RGE-02",
    category: "Electric Scooter",
    tint: "#b91c1c",
    accent: "#fca5a5",
    image: SCOOTER_IMG,
  },
  {
    id: "rge-03",
    name: "RGE-03",
    category: "Electric Scooter",
    tint: "#1e40af",
    accent: "#93c5fd",
    image: SCOOTER_IMG,
  },
  {
    id: "rge-04",
    name: "RGE-04",
    category: "Electric Scooter",
    tint: "#064e3b",
    accent: "#6ee7b7",
    image: SCOOTER_IMG,
  },
  {
    id: "rge-3w-1",
    name: "SX-5 Passenger",
    category: "3-Wheeler",
    tint: "#eab308",
    accent: "#fde68a",
    image: THREEWHEELER_IMG,
  },
  {
    id: "rge-3w-2",
    name: "SX-5 Cargo",
    category: "3-Wheeler",
    tint: "#059669",
    accent: "#6ee7b7",
    image: THREEWHEELER_IMG,
  },
];

export const HERO_VIDEOS = [
  "https://customer-assets.emergentagent.com/job_a4fe8d17-9f80-4ef9-89b0-2c7a9450daee/artifacts/ks2enbau_try_again_but_don_t_add_any_te.mp4",
  "https://customer-assets.emergentagent.com/job_a4fe8d17-9f80-4ef9-89b0-2c7a9450daee/artifacts/ybjqngks_remove_all_background_and_crea.mp4",
];

export const ABOUT_IMAGE =
  "https://images.unsplash.com/photo-1716643863806-989dd76ae093?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Njd8MHwxfHNlYXJjaHwyfHxtb2Rlcm4lMjBlY28lMjBmcmllbmRseSUyMG1hbnVmYWN0dXJpbmclMjBmYWNpbGl0eXxlbnwwfHx8fDE3ODMxNTIyMjB8MA&ixlib=rb-4.1.0&q=85";
