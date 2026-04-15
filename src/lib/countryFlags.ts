// ISO 3166-1 alpha-3 → alpha-2 mapping
const iso3ToIso2: Record<string, string> = {
  AFG: "af", ALB: "al", ALG: "dz", DZA: "dz", AND: "ad", ANG: "ao", AGO: "ao",
  ANT: "ag", ATG: "ag", ARG: "ar", ARM: "am", AUS: "au", AUT: "at", AZE: "az",
  BAH: "bs", BHS: "bs", BHR: "bh", BAN: "bd", BGD: "bd", BAR: "bb", BRB: "bb",
  BLR: "by", BEL: "be", BLZ: "bz", BEN: "bj", BER: "bm", BMU: "bm", BHU: "bt",
  BTN: "bt", BOL: "bo", BIH: "ba", BOT: "bw", BWA: "bw", BRA: "br", BRU: "bn",
  BRN: "bn", BUL: "bg", BGR: "bg", BUR: "bf", BFA: "bf", BDI: "bi",
  CAM: "kh", KHM: "kh", CMR: "cm", CAN: "ca", CPV: "cv", CAF: "cf", CHA: "td",
  TCD: "td", CHI: "cl", CHL: "cl", CHN: "cn", COL: "co", COM: "km", COG: "cg",
  COD: "cd", CRC: "cr", CRI: "cr", CIV: "ci", CRO: "hr", HRV: "hr", CUB: "cu",
  CYP: "cy", CZE: "cz", DEN: "dk", DNK: "dk", DJI: "dj", DMA: "dm", DOM: "do",
  ECU: "ec", EGY: "eg", SLV: "sv", ESA: "sv", GNQ: "gq", EQG: "gq", ERI: "er",
  EST: "ee", ETH: "et", SWZ: "sz", FIJ: "fj", FIN: "fi", FRA: "fr", GAB: "ga",
  GAM: "gm", GMB: "gm", GEO: "ge", GER: "de", DEU: "de", GHA: "gh", GRE: "gr",
  GRC: "gr", GRN: "gd", GRD: "gd", GUA: "gt", GTM: "gt", GUI: "gn", GIN: "gn",
  GNB: "gw", GBR: "gb", GUY: "gy", HAI: "ht", HTI: "ht", HON: "hn", HND: "hn",
  HUN: "hu", ISL: "is", IND: "in", IDN: "id", INA: "id", IRN: "ir", IRQ: "iq",
  IRL: "ie", ISR: "il", ITA: "it", JAM: "jm", JPN: "jp", JOR: "jo", KAZ: "kz",
  KEN: "ke", KIR: "ki", PRK: "kp", KOR: "kr", KSA: "sa", KUW: "kw", KWT: "kw",
  KGZ: "kg", LAO: "la", LAT: "lv", LVA: "lv", LBN: "lb", LIB: "lb", LES: "ls",
  LSO: "ls", LBR: "lr", LBY: "ly", LIE: "li", LTU: "lt", LUX: "lu", MAD: "mg",
  MDG: "mg", MWI: "mw", MAS: "my", MYS: "my", MDV: "mv", MLI: "ml", MLT: "mt",
  MTN: "mr", MRT: "mr", MRI: "mu", MUS: "mu", MEX: "mx", MDA: "md", MON: "mc",
  MCO: "mc", MNG: "mn", MNE: "me", MAR: "ma", MOZ: "mz", MYA: "mm", MMR: "mm",
  NAM: "na", NAU: "nr", NRU: "nr", NEP: "np", NPL: "np", NED: "nl", NLD: "nl",
  NZL: "nz", NCA: "ni", NIC: "ni", NIG: "ne", NER: "ne", NGA: "ng", NOR: "no",
  OMA: "om", OMN: "om", PAK: "pk", PAN: "pa", PNG: "pg", PAR: "py", PRY: "py",
  PER: "pe", PHI: "ph", PHL: "ph", POL: "pl", POR: "pt", PRT: "pt", QAT: "qa",
  ROU: "ro", RUS: "ru", RWA: "rw", KNA: "kn", SKN: "kn", LCA: "lc", VIN: "vc",
  VCT: "vc", SAM: "ws", WSM: "ws", SMR: "sm", STP: "st", SEN: "sn", SRB: "rs",
  SEY: "sc", SYC: "sc", SLE: "sl", SGP: "sg", SIN: "sg", SVK: "sk", SVN: "si",
  SLB: "sb", SOL: "sb", SOM: "so", RSA: "za", ZAF: "za", ESP: "es", SRI: "lk",
  LKA: "lk", SDN: "sd", SUR: "sr", SWE: "se", SUI: "ch", CHE: "ch", SYR: "sy",
  TWN: "tw", TPE: "tw", TJK: "tj", TAN: "tz", TZA: "tz", THA: "th", TLS: "tl",
  TGO: "tg", TON: "to", TGA: "to", TRI: "tt", TTO: "tt", TUN: "tn", TUR: "tr",
  TKM: "tm", UGA: "ug", UKR: "ua", UAE: "ae", ARE: "ae", ENG: "gb-eng",
  SCO: "gb-sct", WAL: "gb-wls", NIR: "gb-nir", USA: "us", URU: "uy", URY: "uy",
  UZB: "uz", VAN: "vu", VUT: "vu", VEN: "ve", VIE: "vn", VNM: "vn", YEM: "ye",
  ZAM: "zm", ZMB: "zm", ZIM: "zw", ZWE: "zw",
};

// Full team names → ISO-2
const teamNameToCode: Record<string, string> = {
  // Português & English — Americas
  "Brasil": "br", "Brazil": "br",
  "Argentina": "ar",
  "Uruguai": "uy", "Uruguay": "uy",
  "Colômbia": "co", "Colombia": "co",
  "Chile": "cl",
  "México": "mx", "Mexico": "mx",
  "EUA": "us", "Estados Unidos": "us", "USA": "us", "United States": "us",
  "Canadá": "ca", "Canada": "ca",
  "Equador": "ec", "Ecuador": "ec",
  "Peru": "pe",
  "Paraguai": "py", "Paraguay": "py",
  "Bolívia": "bo", "Bolivia": "bo",
  "Venezuela": "ve",
  "Costa Rica": "cr",
  "Panamá": "pa", "Panama": "pa",
  "Honduras": "hn",
  "Jamaica": "jm",
  "Trinidad e Tobago": "tt", "Trinidad and Tobago": "tt",
  "El Salvador": "sv",
  "Guatemala": "gt",
  "Haiti": "ht",
  "Cuba": "cu",
  "Nicarágua": "ni", "Nicaragua": "ni",
  "República Dominicana": "do", "Dominican Republic": "do",
  "Suriname": "sr",
  "Guiana": "gy", "Guyana": "gy",

  // Europe
  "Alemanha": "de", "Germany": "de",
  "França": "fr", "France": "fr",
  "Espanha": "es", "Spain": "es",
  "Inglaterra": "gb-eng", "England": "gb-eng",
  "Portugal": "pt",
  "Itália": "it", "Italy": "it",
  "Holanda": "nl", "Países Baixos": "nl", "Netherlands": "nl",
  "Bélgica": "be", "Belgium": "be",
  "Croácia": "hr", "Croatia": "hr",
  "Polônia": "pl", "Poland": "pl",
  "Suíça": "ch", "Switzerland": "ch",
  "Suécia": "se", "Sweden": "se",
  "Dinamarca": "dk", "Denmark": "dk",
  "Noruega": "no", "Norway": "no",
  "Áustria": "at", "Austria": "at",
  "República Tcheca": "cz", "Czech Republic": "cz", "Tchéquia": "cz", "Czechia": "cz",
  "Sérvia": "rs", "Serbia": "rs",
  "Escócia": "gb-sct", "Scotland": "gb-sct",
  "País de Gales": "gb-wls", "Wales": "gb-wls",
  "Irlanda": "ie", "Ireland": "ie",
  "Irlanda do Norte": "gb-nir", "Northern Ireland": "gb-nir",
  "Rússia": "ru", "Russia": "ru",
  "Ucrânia": "ua", "Ukraine": "ua",
  "Turquia": "tr", "Turkey": "tr", "Türkiye": "tr",
  "Grécia": "gr", "Greece": "gr",
  "Romênia": "ro", "Romania": "ro",
  "Hungria": "hu", "Hungary": "hu",
  "Eslováquia": "sk", "Slovakia": "sk",
  "Eslovênia": "si", "Slovenia": "si",
  "Albânia": "al", "Albania": "al",
  "Geórgia": "ge", "Georgia": "ge",
  "Islândia": "is", "Iceland": "is",
  "Finlândia": "fi", "Finland": "fi",
  "Bósnia e Herzegovina": "ba", "Bosnia and Herzegovina": "ba", "Bósnia": "ba",
  "Montenegro": "me",
  "Macedônia do Norte": "mk", "North Macedonia": "mk",
  "Kosovo": "xk",
  "Luxemburgo": "lu", "Luxembourg": "lu",
  "Bulgária": "bg", "Bulgaria": "bg",
  "Lituânia": "lt", "Lithuania": "lt",
  "Letônia": "lv", "Latvia": "lv",
  "Estônia": "ee", "Estonia": "ee",
  "Chipre": "cy", "Cyprus": "cy",
  "Malta": "mt",
  "Moldávia": "md", "Moldova": "md",
  "Belarus": "by",
  "Liechtenstein": "li",
  "Andorra": "ad",
  "San Marino": "sm",

  // Africa
  "Marrocos": "ma", "Morocco": "ma",
  "Senegal": "sn",
  "Gana": "gh", "Ghana": "gh",
  "Camarões": "cm", "Cameroon": "cm",
  "Nigéria": "ng", "Nigeria": "ng",
  "Tunísia": "tn", "Tunisia": "tn",
  "Egito": "eg", "Egypt": "eg",
  "Argélia": "dz", "Algeria": "dz",
  "África do Sul": "za", "South Africa": "za",
  "Costa do Marfim": "ci", "Ivory Coast": "ci", "Côte d'Ivoire": "ci",
  "Mali": "ml",
  "Burkina Faso": "bf", "Burkina": "bf",
  "Guiné": "gn", "Guinea": "gn",
  "Guiné-Bissau": "gw", "Guinea-Bissau": "gw",
  "Guiné Equatorial": "gq", "Equatorial Guinea": "gq",
  "RD Congo": "cd", "DR Congo": "cd", "Rep. Dem. Congo": "cd", "Congo DR": "cd",
  "República Democrática do Congo": "cd", "Democratic Republic of the Congo": "cd",
  "Congo": "cg", "Republic of the Congo": "cg",
  "Moçambique": "mz", "Mozambique": "mz",
  "Angola": "ao",
  "Cabo Verde": "cv", "Cape Verde": "cv",
  "Zimbábue": "zw", "Zimbabwe": "zw",
  "Zâmbia": "zm", "Zambia": "zm",
  "Uganda": "ug",
  "Quênia": "ke", "Kenya": "ke",
  "Tanzânia": "tz", "Tanzania": "tz",
  "Etiópia": "et", "Ethiopia": "et",
  "Líbia": "ly", "Libya": "ly",
  "Sudão": "sd", "Sudan": "sd",
  "Sudão do Sul": "ss", "South Sudan": "ss",
  "Namíbia": "na", "Namibia": "na",
  "Botsuana": "bw", "Botswana": "bw",
  "Ruanda": "rw", "Rwanda": "rw",
  "Benin": "bj",
  "Togo": "tg",
  "Níger": "ne", "Niger": "ne",
  "Gâmbia": "gm", "Gambia": "gm",
  "Serra Leoa": "sl", "Sierra Leone": "sl",
  "Libéria": "lr", "Liberia": "lr",
  "Mauritânia": "mr", "Mauritania": "mr",
  "Madagascar": "mg",
  "República Centro-Africana": "cf", "Central African Republic": "cf",
  "Chade": "td", "Chad": "td",
  "Eritreia": "er", "Eritrea": "er",
  "Somália": "so", "Somalia": "so",
  "Djibuti": "dj", "Djibouti": "dj",
  "Comores": "km", "Comoros": "km",
  "Maurício": "mu", "Mauritius": "mu",
  "Eswatini": "sz", "Suazilândia": "sz", "Swaziland": "sz",
  "Lesoto": "ls", "Lesotho": "ls",
  "Burundi": "bi",
  "Malawi": "mw", "Maláui": "mw",
  "Seychelles": "sc",

  // Asia & Middle East
  "Japão": "jp", "Japan": "jp",
  "Coreia do Sul": "kr", "South Korea": "kr", "Coreia": "kr",
  "China": "cn",
  "Índia": "in", "India": "in",
  "Arábia Saudita": "sa", "Saudi Arabia": "sa", "Arábia": "sa",
  "Irã": "ir", "Iran": "ir",
  "Catar": "qa", "Qatar": "qa",
  "Emirados Árabes Unidos": "ae", "UAE": "ae", "United Arab Emirates": "ae",
  "Iraque": "iq", "Iraq": "iq",
  "Síria": "sy", "Syria": "sy",
  "Jordânia": "jo", "Jordan": "jo",
  "Líbano": "lb", "Lebanon": "lb",
  "Palestina": "ps", "Palestine": "ps",
  "Iêmen": "ye", "Yemen": "ye",
  "Omã": "om", "Oman": "om",
  "Bahrein": "bh", "Bahrain": "bh",
  "Kuwait": "kw",
  "Uzbequistão": "uz", "Uzbekistan": "uz",
  "Tajiquistão": "tj", "Tajikistan": "tj",
  "Quirguistão": "kg", "Kyrgyzstan": "kg",
  "Turcomenistão": "tm", "Turkmenistan": "tm",
  "Cazaquistão": "kz", "Kazakhstan": "kz",
  "Indonésia": "id", "Indonesia": "id",
  "Malásia": "my", "Malaysia": "my",
  "Tailândia": "th", "Thailand": "th",
  "Vietnã": "vn", "Vietnam": "vn",
  "Filipinas": "ph", "Philippines": "ph",
  "Myanmar": "mm",
  "Camboja": "kh", "Cambodia": "kh",
  "Laos": "la",
  "Coreia do Norte": "kp", "North Korea": "kp",
  "Taiwan": "tw",
  "Hong Kong": "hk",
  "Singapura": "sg", "Singapore": "sg",
  "Mongólia": "mn", "Mongolia": "mn",
  "Nepal": "np",
  "Bangladesh": "bd",
  "Sri Lanka": "lk",
  "Paquistão": "pk", "Pakistan": "pk",
  "Afeganistão": "af", "Afghanistan": "af",
  "Israel": "il",
  "Armênia": "am", "Armenia": "am",
  "Azerbaijão": "az", "Azerbaijan": "az",

  // Oceania
  "Austrália": "au", "Australia": "au",
  "Nova Zelândia": "nz", "New Zealand": "nz",
};

/**
 * Resolves any team identifier (full name, ISO-3, ISO-2) to an ISO-2 code.
 * Returns null if no match found.
 */
export function getCountryCode(teamName: string): string | null {
  if (!teamName) return null;
  const trimmed = teamName.trim();

  // 1. Try full name match (case-sensitive)
  if (teamNameToCode[trimmed]) return teamNameToCode[trimmed];

  // 2. Try ISO-3 uppercase (BRA, ARG, MEX...)
  const upper = trimmed.toUpperCase();
  if (iso3ToIso2[upper]) return iso3ToIso2[upper];

  // 3. If it's already a 2-letter code, use it directly
  if (/^[a-z]{2}(-[a-z]{2,3})?$/.test(trimmed.toLowerCase())) {
    return trimmed.toLowerCase();
  }

  // 4. Case-insensitive name search
  const lower = trimmed.toLowerCase();
  for (const [key, val] of Object.entries(teamNameToCode)) {
    if (key.toLowerCase() === lower) return val;
  }

  return null;
}

/**
 * Returns the flag image URL for a team. Supports full names, ISO-3, and ISO-2.
 */
export function getFlagUrl(teamName: string, size: number = 80): string | null {
  const code = getCountryCode(teamName);
  if (!code) return null;
  // flagcdn supports w20, w40, w80, w160, w320
  const validSize = [20, 40, 80, 160, 320].reduce((prev, curr) =>
    Math.abs(curr - size) < Math.abs(prev - size) ? curr : prev
  );
  return `https://flagcdn.com/w${validSize}/${code}.png`;
}
