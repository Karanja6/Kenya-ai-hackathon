export const KENYA_LOCATIONS: Record<string, string[]> = {
  Mombasa: ["Mombasa CBD", "Changamwe", "Jomvu", "Kisauni", "Likoni", "Nyali"],
  Kwale: ["Kwale Town", "Msambweni", "Lunga Lunga", "Matuga", "Kinango"],
  Kilifi: ["Kilifi Town", "Malindi", "Ganze", "Kaloleni", "Rabai", "Magarini"],
  "Tana River": ["Hola", "Bura", "Garsen", "Galole", "Madogo"],
  Lamu: ["Lamu Town", "Mpeketoni", "Hindi", "Faza", "Witu"],
  "Taita Taveta": ["Voi", "Wundanyi", "Mwatate", "Taveta"],
  Garissa: ["Garissa Town", "Balambala", "Dadaab", "Fafi", "Hulugho", "Ijara"],
  Wajir: ["Wajir Town", "Eldas", "Tarbaj", "Habaswein", "Bute", "Griftu"],
  Mandera: ["Mandera Town", "Elwak", "Rhamu", "Banissa", "Lafey", "Takaba"],
  Marsabit: ["Marsabit Town", "Moyale", "North Horr", "Laisamis", "Sololo"],
  Isiolo: ["Isiolo Town", "Garbatulla", "Merti"],
  Meru: ["Meru Town", "Maua", "Nkubu", "Timau", "Laare", "Mikinduri"],
  "Tharaka Nithi": ["Chuka", "Chogoria", "Marimanti", "Kathwana", "Maara"],
  Embu: ["Embu Town", "Runyenjes", "Siakago", "Manyatta", "Kiritiri"],
  Kitui: ["Kitui Town", "Mwingi", "Mutomo", "Kisasi", "Kabati", "Kyuso"],
  Machakos: ["Machakos Town", "Athi River", "Mlolongo", "Kangundo", "Tala", "Matuu"],
  Makueni: ["Wote", "Makindu", "Emali", "Kibwezi", "Sultan Hamud", "Mtito Andei"],
  Nyandarua: ["Ol Kalou", "Engineer", "Njabini", "Ndaragwa", "Kinangop"],
  Nyeri: ["Nyeri Town", "Karatina", "Othaya", "Mukurweini", "Naro Moru"],
  Kirinyaga: ["Kerugoya", "Kutus", "Sagana", "Wanguru", "Kianyaga"],
  Muranga: ["Muranga Town", "Kenol", "Kangema", "Maragua", "Kandara"],
  Kiambu: ["Kiambu Town", "Thika", "Ruiru", "Kikuyu", "Limuru", "Githunguri", "Juja"],
  Turkana: ["Lodwar", "Lokichoggio", "Kakuma", "Lokitaung", "Kalokol"],
  "West Pokot": ["Kapenguria", "Makutano", "Sigor", "Chepareria", "Ortum"],
  Samburu: ["Maralal", "Baragoi", "Wamba", "Archers Post"],
  "Trans Nzoia": ["Kitale", "Kiminini", "Endebess", "Saboti", "Cherangany"],
  "Uasin Gishu": ["Eldoret", "Turbo", "Moiben", "Burnt Forest", "Ziwa"],
  "Elgeyo Marakwet": ["Iten", "Kapsowar", "Chepkorio", "Tot", "Tambach"],
  Nandi: ["Kapsabet", "Nandi Hills", "Mosoriot", "Kabiyet", "Kobujoi"],
  Baringo: ["Kabarnet", "Eldama Ravine", "Marigat", "Mogotio", "Chemolingot"],
  Laikipia: ["Nanyuki", "Nyahururu", "Rumuruti", "Doldol", "Kinamba"],
  Nakuru: ["Nakuru Town", "Naivasha", "Molo", "Gilgil", "Njoro", "Subukia"],
  Narok: ["Narok Town", "Kilgoris", "Ololulunga", "Suswa", "Mulot"],
  Kajiado: ["Kajiado Town", "Ngong", "Kitengela", "Isinya", "Namanga", "Loitokitok"],
  Kericho: ["Kericho Town", "Litein", "Londiani", "Kipkelion", "Fort Ternan"],
  Bomet: ["Bomet Town", "Sotik", "Longisa", "Mulot", "Chebunyo"],
  Kakamega: ["Kakamega Town", "Mumias", "Butere", "Malava", "Lugari", "Khwisero"],
  Vihiga: ["Mbale", "Luanda", "Chavakali", "Hamisi", "Majengo"],
  Bungoma: ["Bungoma Town", "Webuye", "Kimilili", "Chwele", "Sirisia", "Tongaren"],
  Busia: ["Busia Town", "Malaba", "Nambale", "Port Victoria", "Funyula"],
  Siaya: ["Siaya Town", "Bondo", "Ugunja", "Yala", "Ukwala"],
  Kisumu: ["Kisumu City", "Ahero", "Maseno", "Muhoroni", "Kombewa"],
  "Homa Bay": ["Homa Bay Town", "Oyugis", "Mbita", "Kendu Bay", "Ndhiwa"],
  Migori: ["Migori Town", "Rongo", "Awendo", "Kehancha", "Isebania"],
  Kisii: ["Kisii Town", "Ogembo", "Keroka", "Suneka", "Nyamache"],
  Nyamira: ["Nyamira Town", "Keroka", "Manga", "Ekerenyo", "Rigoma"],
  Nairobi: ["Nairobi CBD", "Westlands", "Kasarani", "Embakasi", "Langata", "Roysambu", "Kibra"],
};

export type KenyaCounty = keyof typeof KENYA_LOCATIONS;

export const getDeliveryFee = (county: string, town: string) => {
  const countyIndex = Object.keys(KENYA_LOCATIONS).indexOf(county);
  const townIndex = KENYA_LOCATIONS[county]?.indexOf(town) ?? 0;

  return 150 + countyIndex * 20 + townIndex * 30;
};