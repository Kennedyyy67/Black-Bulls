/** Barangay-hall directory from the GovPath reference: 180 supplied entries across 7 districts. */
export const DISTRICTS = [
  "Iloilo City Proper",
  "La Paz",
  "Lapuz",
  "Jaro",
  "Molo",
  "Mandurriao",
  "Villa de Arevalo",
] as const;

export type District = (typeof DISTRICTS)[number];

/** Approximate district centres — used only when a barangay could not be geocoded. */
export const DISTRICT_CENTROIDS: Record<District, [number, number]> = {
  "Iloilo City Proper": [10.6962, 122.5668],
  "La Paz": [10.7101, 122.5689],
  Lapuz: [10.7006, 122.5874],
  Jaro: [10.7262, 122.5589],
  Molo: [10.6955, 122.5452],
  Mandurriao: [10.7176, 122.5372],
  "Villa de Arevalo": [10.6875, 122.5175],
};

export const BARANGAYS: Record<District, string[]> = {
  "Iloilo City Proper": [
    "Arsenal Aduana", "Baybay Tanza", "Bonifacio Tanza", "Concepcion-Montes", "Danao",
    "Delgado-Jalandoni-Bagumbayan", "Edganzon", "Flores", "General Hughes-Montes", "Gloria", "Hipodromo",
    "Inday", "Jalandoni-Wilson", "Kahirupan", "Kauswagan", "Legaspi dela Rama", "Liberation",
    "Mabolo-Delgado", "Magsaysay", "Malipayon-Delgado", "Maria Clara", "Monica Blumentritt",
    "Muelle Loney-Montes", "Nonoy", "Ortiz", "Osmeña", "President Roxas", "Rima-Rizal",
    "Rizal Estanzuela", "Rizal Ibarra", "Rizal Palapala I", "Rizal Palapala II", "Roxas Village",
    "Sampaguita", "San Agustin", "San Felix", "San Jose", "Santo Rosario-Duran", "Tanza-Esperanza",
    "Timawa Tanza I", "Timawa Tanza II", "Veterans Village", "Villa Anita", "Yulo-Arroyo", "Zamora-Melliza",
  ],
  "La Paz": [
    "Aguinaldo", "Baldoza", "Bantud", "Banuyao", "Burgos-Mabini-Plaza", "Caingin", "Divinagracia",
    "Gustilo", "Hinactacan", "Ingore", "Jereos", "Laguda", "Lopez Jaena Norte", "Lopez Jaena Sur", "Luna",
    "MacArthur", "Magdalo", "Magsaysay Village", "Nabitasan", "Railway", "Rizal", "San Isidro",
    "San Nicolas", "Tabuc Suba", "Ticud",
  ],
  Lapuz: [
    "Alalasan", "Bo. Obrero", "Don Esteban", "Jalandoni Estate", "Lapuz Norte", "Lapuz Sur", "Libertad",
    "Loboc", "Mansaya", "Progreso", "Punong", "Sinikway",
  ],
  Jaro: [
    "Arguelles", "Balabago", "Balantang", "Benedicto", "Bito-on", "Buhang", "Buntatala", "Calubihan",
    "Camalig", "Claudio Lopez (El 98 Castilla)", "Cuartero", "Cubay", "Democracia", "Desamparados",
    "Dungon A", "Dungon B", "Fajardo", "Javellana", "Lanit", "Libertad-Santa Isabel", "Lopez Jaena", "Luna",
    "M.V. Hechanova", "Marcelo H. del Pilar", "Maria Cristina", "Montinola", "Our Lady of Fatima",
    "Our Lady of Lourdes", "Quintin Salas", "Sambag", "San Isidro", "San Jose", "San Pedro", "San Roque",
    "San Vicente", "Seminario", "Simon Ledesma", "Tabuc Suba", "Tacás", "Tagbac", "Taytay Zone II", "Ungka",
  ],
  Molo: [
    "Calumpang", "Cochero", "Compania", "East Baluarte", "East Timawa", "Habog-Habog Salvacion", "Infante",
    "Kasingkasing", "Katilingban", "Molo Boulevard", "North Avanceña", "North Baluarte", "North Fundidor",
    "North San Jose", "Poblacion Molo", "San Antonio", "San Juan", "San Pedro", "South Baluarte",
    "South Fundidor", "South San Jose", "Taal", "Tap-oc", "West Habog-Habog", "West Timawa",
  ],
  Mandurriao: [
    "Abeto Mirasol Taft South (Quirino Abeto)", "Airport (Tabucan Airport)", "Bakhaw", "Bolilao",
    "Buhang Taft North", "Calahunan", "Dungon", "Guzman-Jesena", "Hibao-an Norte", "Hibao-an Sur", "Navais",
    "Oñate de Leon", "PHHC Block 17", "PHHC Block 22 NHA", "Pale Benedicto Rizal", "San Rafael",
    "Santa Rosa", "Tabucan",
  ],
  "Villa de Arevalo": [
    "Bonifacio", "Calaparan", "Dulonan", "Mohon", "Quezon", "San Jose", "Santa Cruz", "Santa Filomena",
    "Santo Domingo", "Santo Niño Norte", "Santo Niño Sur", "So-oc", "Yulo Drive",
  ],
};

export function slugify(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function barangayId(name: string, district: string): string {
  return `brgy-${slugify(district)}-${slugify(name)}`;
}

export function barangayAddress(name: string, district: string): string {
  return `Barangay ${name}, ${district}, Iloilo City, 5000 Iloilo, Philippines`;
}
