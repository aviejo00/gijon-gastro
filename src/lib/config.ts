export const identity = {
  name: "Gijón Gastronómico",
  subtitle: "Mis restaurantes favoritos de Gijón",
  description: "Una selección personal de restaurantes, platos y valoraciones para explorar Gijón.",
  authorship:
    "Mi selección de restaurantes, con los platos que recomiendo y mi valoración personal.",
  section: "Cuaderno gastronómico",
  location: "Gijón, Asturias",
};

export const mapConfig = {
  center: [43.543, -5.659] as [number, number],
  zoom: 15,
  tileUrl: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  copyright: "https://www.openstreetmap.org/copyright",
  localPlan: "plano-gijon.webp",
  planBounds: [
    [43.48481212891602, -5.7568359375],
    [43.58039085560785, -5.537109375],
  ] as [[number, number], [number, number]],
};
