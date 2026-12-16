export type ProjectStatus = "ACTIVE" | "COMPLETED";

export type DistrictId =
  | "saburtalo"
  | "vake"
  | "dighomi"
  | "vazisubani"
  | "didube";

export type DeliveryFrame = "GREEN_FRAME" | "WHITE_FRAME";

export type UnitStatus = "AVAILABLE" | "RESERVED" | "SOLD";

export type TowerStyle =
  | "stepped_flagship"
  | "boutique_vake"
  | "terrace_plateau"
  | "twin_modern"
  | "urban_courtyard"
  | "garden_lowrise";

export interface ApartmentUnit {
  id: string;
  projectSlug: string;
  floor: number;
  flatNumber: number;
  variantCode: string;
  rooms: number; // 1, 2, 3, 4
  areaSqm: number;
  livingSqm: number;
  balconySqm: number;
  orientation: "N" | "NE" | "E" | "SE" | "S" | "SW" | "W" | "NW";
  viewLabel: { en: string; ka: string };
  status: UnitStatus;
  pricePerSqmUsd: number;
  totalPriceUsd: number;
  /** Position on normalized floor plate [-1..1, -1..1] */
  slot: { x: number; z: number; w: number; d: number };
  /** Official harvested assets from newgroup.ge when available */
  officialRenderUrl?: string;
  officialFloorPlanUrl?: string;
  sketchfabEmbedUrl?: string;
}

export interface ProjectData {
  slug: string;
  title: { en: string; ka: string };
  shortName: { en: string; ka: string };
  status: ProjectStatus;
  district: DistrictId;
  districtLabel: { en: string; ka: string };
  address: { en: string; ka: string };
  startDate: string;
  endDate: string;
  deliveryCondition: DeliveryFrame;
  floors: number;
  flats: number;
  parkingSpaces: number;
  soldPercentage: number;
  priceFromPerSqmUsd: number;
  tagline: { en: string; ka: string };
  description: { en: string; ka: string };
  highlights: { en: string[]; ka: string[] };
  /** Normalized 3D Tbilisi Map coordinates (X: west-east, Z: north-south) */
  mapCoords: [number, number];
  nearbyLandmarks: {
    label: { en: string; ka: string };
    distance: string;
    type: "metro" | "park" | "university" | "hub";
  }[];
  /** 3D procedural tower visual config */
  architecture: {
    style: TowerStyle;
    width: number;
    depth: number;
    accentColor: string;
    facadeTone: string;
    hasCrown: boolean;
    hasPodium: boolean;
    balconyDepth: number;
  };
  /** Authentic HTTPS-upgraded images harvested from newgroup.ge */
  heroImage: string;
  facadeMapImage?: string;
  gallery: string[];
  featured?: boolean;
}

export const BRAND_ASSETS = {
  heroCutout:
    "https://res.cloudinary.com/drhuandie/image/upload/v1750616772/ri1tgubyplbkaljv5v9k.png",
  homeFeatured:
    "https://res.cloudinary.com/drhuandie/image/upload/v1750616396/fv3wgvwwbiyfvvw5zbgj.png",
  gtDevelopmentLogo: "https://www.newgroup.ge/assets/gtlogo.webp",
  gtDevelopmentUrl: "https://gtdevelopment.ge/en",
  footerLogo: "https://www.newgroup.ge/assets/Group.webp",
};

export const COMPANY_INFO = {
  legalName: "LLC New Group",
  identificationNumber: "405203694",
  foundedYear: 2016,
  address: {
    en: "60 Peter Kavtaradze Street, Tbilisi, Georgia",
    ka: "პეტრე ქავთარაძის ქ. #60, თბილისი, საქართველო",
  },
  email: "newgroupbuild@gmail.com",
  phones: ["+995 599 475 959", "+995 514 955 959", "+995 595 485 959"],
  whatsappNumber: "995595485959",
  whatsappUrl: "https://wa.me/995595485959",
  facebookUrl: "https://www.facebook.com/newgroupbuild/",
  instagramUrl: "https://www.instagram.com/newgroupbuild/",
  stats: [
    { value: 10, suffix: "+", key: "years" },
    { value: 16, suffix: "", key: "projects" },
    { value: 1000, suffix: "+", key: "residents" },
    { value: 8, suffix: "", key: "active" },
  ] as const,
};

export const PROJECTS: ProjectData[] = [
  // ================= ACTIVE PROJECTS (8) =================
  {
    slug: "universiteti",
    title: { en: "New Group University", ka: "ნიუ გრუპ უნივერსიტეტი" },
    shortName: { en: "University Tower", ka: "უნივერსიტეტი" },
    status: "ACTIVE",
    district: "saburtalo",
    districtLabel: { en: "Saburtalo", ka: "საბურთალო" },
    address: { en: "University Street, Tbilisi", ka: "უნივერსიტეტის ქუჩა, თბილისი" },
    startDate: "31.05.2023",
    endDate: "29.09.2026",
    deliveryCondition: "GREEN_FRAME",
    floors: 20,
    flats: 180,
    parkingSpaces: 90,
    soldPercentage: 81,
    priceFromPerSqmUsd: 1650,
    tagline: {
      en: "Flagship 20-story architectural landmark on University Street",
      ka: "ფლაგმანი 20-სართულიანი არქიტექტურული კომპლექსი უნივერსიტეტის ქუჩაზე",
    },
    description: {
      en: "Our signature 20-story residential tower in Upper Saburtalo, engineered with panoramic aluminum glazing, generous cantilevered balconies, two-level underground parking, and Green Frame delivery tailored for modern Tbilisi living.",
      ka: "ჩვენი ფლაგმანი 20-სართულიანი საცხოვრებელი კომპლექსი საბურთალოზე, პანორამული ალუმინის ვიტრაჟებით, ფართო აივნებით, ორდონიანი მიწისქვეშა პარკინგითა და მწვანე კარკასის კონდიციით.",
    },
    highlights: {
      en: [
        "20-story seismic-engineered monolithic frame",
        "Green Frame delivery with acoustic & thermal insulation",
        "90 private underground parking spaces + EV readiness",
        "24/7 concierge lobby, landscaped courtyard & panoramic city views",
      ],
      ka: [
        "20-სართულიანი სეისმომდგრადი მონოლითური კონსტრუქცია",
        "მწვანე კარკასი თბო და ხმის იზოლაციით",
        "90 მიწისქვეშა პარკინგის ადგილი და ელექტრომობილების დამტენები",
        "24/7 კონსიერჟი, გამწვანებული ეზო და პანორამული ხედები",
      ],
    },
    mapCoords: [-5.1, 0.05],
    nearbyLandmarks: [
      { label: { en: "State University Metro", ka: "მეტრო სახ. უნივერსიტეტი" }, distance: "4 min", type: "metro" },
      { label: { en: "TSU High-Rise Campus", ka: "თსუ მაღლივი კორპუსი" }, distance: "2 min", type: "university" },
      { label: { en: "Lisi Lake Trail", ka: "ლისის ტბის ბილიკი" }, distance: "7 min", type: "park" },
    ],
    architecture: {
      style: "stepped_flagship",
      width: 3.6,
      depth: 2.5,
      accentColor: "#D9B682",
      facadeTone: "#1D2836",
      hasCrown: true,
      hasPodium: true,
      balconyDepth: 0.34,
    },
    heroImage:
      "https://res.cloudinary.com/drhuandie/image/upload/v1746695836/mrm8zr7acbqcarjyom1k.png",
    facadeMapImage:
      "https://res.cloudinary.com/drhuandie/image/upload/v1750615722/sikgdxfj0rzryk7h4sci.png",
    gallery: [
      "https://res.cloudinary.com/drhuandie/image/upload/v1746695836/mrm8zr7acbqcarjyom1k.png",
      "https://res.cloudinary.com/drhuandie/image/upload/v1746695845/v8obrfckw6vw0zoujclw.png",
      "https://res.cloudinary.com/drhuandie/image/upload/v1746695851/tcd9rehjznglvyfmr8qp.png",
      "https://res.cloudinary.com/drhuandie/image/upload/v1746695856/qiyqi6qpy2r0lbdc7l5p.png",
    ],
    featured: true,
  },
  {
    slug: "paliashvili",
    title: { en: "New Group Paliashvili", ka: "ნიუ გრუპ ფალიაშვილი" },
    shortName: { en: "Paliashvili Boutique", ka: "ფალიაშვილი" },
    status: "ACTIVE",
    district: "vake",
    districtLabel: { en: "Vake", ka: "ვაკე" },
    address: { en: "Paliashvili Street, Vake, Tbilisi", ka: "ფალიაშვილის ქუჩა, ვაკე, თბილისი" },
    startDate: "31.08.2025",
    endDate: "30.12.2027",
    deliveryCondition: "GREEN_FRAME",
    floors: 9,
    flats: 32,
    parkingSpaces: 21,
    soldPercentage: 88,
    priceFromPerSqmUsd: 2650,
    tagline: {
      en: "Intimate 32-residence boutique address in the heart of Vake",
      ka: "ექსკლუზიური 32-ბინიანი ბუტიკური რეზიდენცია ვაკის გულში",
    },
    description: {
      en: "An exclusive low-density 9-story residence on prestigious Paliashvili Street. Crafted with natural stone cladding, bronze architectural metalwork, high ceilings, and quiet proximity to Vake Park.",
      ka: "ექსკლუზიური 9-სართულიანი რეზიდენცია პრესტიჟულ ფალიაშვილის ქუჩაზე, ბუნებრივი ქვის ფასადით, მაღალი ჭერით და ვაკის პარკიდან ფეხით სავალ მანძილზე.",
    },
    highlights: {
      en: [
        "Only 32 bespoke residences across 9 floors",
        "Natural travertine & architectural bronze facade",
        "Private underground parking & boutique concierge lobby",
        "Steps from Vake Park, cafes, and diplomatic quarter",
      ],
      ka: [
        "მხოლოდ 32 ბუტიკური რეზიდენცია 9 სართულზე",
        "ბუნებრივი ტრავერტინისა და ბრინჯაოს არქიტექტურული ფასადი",
        "მიწისქვეშა პარკინგი და დახურული ლობი",
        "ვაკის პარკთან და პრესტიჟულ ინფრასტრუქტურასთან ახლოს",
      ],
    },
    mapCoords: [-2.13, 1.38],
    nearbyLandmarks: [
      { label: { en: "Vake Park", ka: "ვაკის პარკი" }, distance: "3 min", type: "park" },
      { label: { en: "Abashidze Promenade", ka: "აბაშიძის ქუჩა" }, distance: "2 min", type: "hub" },
      { label: { en: "Ilia State University", ka: "ილიას უნივერსიტეტი" }, distance: "6 min", type: "university" },
    ],
    architecture: {
      style: "boutique_vake",
      width: 3.1,
      depth: 2.3,
      accentColor: "#E2C290",
      facadeTone: "#23252C",
      hasCrown: true,
      hasPodium: true,
      balconyDepth: 0.28,
    },
    heroImage:
      "https://res.cloudinary.com/drhuandie/image/upload/v1725301172/hi1dtx968wwagm60o0kr.png",
    facadeMapImage:
      "https://res.cloudinary.com/drhuandie/image/upload/v1725019394/hxqm5m5roh2ym4q5nntd.png",
    gallery: [
      "https://res.cloudinary.com/drhuandie/image/upload/v1725301172/hi1dtx968wwagm60o0kr.png",
      "https://res.cloudinary.com/drhuandie/image/upload/v1725301200/n5ls5x89bnretytilri0.png",
      "https://res.cloudinary.com/drhuandie/image/upload/v1725301222/urpqdhovelqbwdjuymtt.png",
      "https://res.cloudinary.com/drhuandie/image/upload/v1725301241/vmupjocae4fryumrxibw.png",
      "https://res.cloudinary.com/drhuandie/image/upload/v1725301260/xfp26yetpnjompgoydf9.png",
      "https://res.cloudinary.com/drhuandie/image/upload/v1725301286/qwmzeduusznxbz44ss8f.png",
      "https://res.cloudinary.com/drhuandie/image/upload/v1725347887/tzhqggisaftpgojbz7de.png",
    ],
    featured: true,
  },
  {
    slug: "nucubidze4",
    title: { en: "Nutsubidze IV", ka: "ნუცუბიძე IV" },
    shortName: { en: "Nutsubidze IV", ka: "ნუცუბიძე IV" },
    status: "ACTIVE",
    district: "saburtalo",
    districtLabel: { en: "Saburtalo / Nutsubidze", ka: "საბურთალო / ნუცუბიძე" },
    address: { en: "Nutsubidze IV Plateau, Tbilisi", ka: "ნუცუბიძის IV პლატო, თბილისი" },
    startDate: "31.05.2026",
    endDate: "01.01.2028",
    deliveryCondition: "GREEN_FRAME",
    floors: 8,
    flats: 108,
    parkingSpaces: 20,
    soldPercentage: 33,
    priceFromPerSqmUsd: 1320,
    tagline: {
      en: "Elevated hillside sanctuary overlooking Saburtalo & Lisi greenery",
      ka: "მშვიდი საცხოვრებელი კომპლექსი ნუცუბიძის მე-4 პლატოზე, სუფთა ჰაერითა და ხედებით",
    },
    description: {
      en: "Positioned high on Nutsubidze IV Plateau for crisp mountain air and sweeping city panoramas. An 8-story contemporary complex with bright family floor plans, landscaped recreation space, and flexible 0% internal installments.",
      ka: "ნუცუბიძის IV პლატოზე განთავსებული 8-სართულიანი თანამედროვე კომპლექსი, ნათელი საოჯახო გეგმარებებით, გამწვანებული სარეკრეაციო სივრცითა და მოქნილი შიდა განვადებით.",
    },
    highlights: {
      en: [
        "Elevated eco-zone minutes from Lisi Lake",
        "108 sunlit residences with wide panoramic balconies",
        "Energy-efficient facade & Green Frame delivery",
        "Flexible developer installment plans through 2028",
      ],
      ka: [
        "ეკოლოგიურად სუფთა ზონა ლისის ტბასთან ახლოს",
        "108 ნათელი ბინა ფართო პანორამული აივნებით",
        "ენერგოეფექტური ფასადი და მწვანე კარკასი",
        "მოქნილი შიდა განვადება 2028 წლამდე",
      ],
    },
    mapCoords: [-4.97, -1.21],
    nearbyLandmarks: [
      { label: { en: "Lisi Lake Park", ka: "ლისის ტბის პარკი" }, distance: "5 min", type: "park" },
      { label: { en: "Vazha-Pshavela Metro", ka: "მეტრო ვაჟა-ფშაველა" }, distance: "8 min", type: "metro" },
    ],
    architecture: {
      style: "terrace_plateau",
      width: 4.1,
      depth: 2.2,
      accentColor: "#2A8CE6",
      facadeTone: "#1F2A38",
      hasCrown: false,
      hasPodium: true,
      balconyDepth: 0.36,
    },
    heroImage:
      "https://res.cloudinary.com/drhuandie/image/upload/v1788028438/wjwffkquqkzsr2uujfmb.png",
    facadeMapImage:
      "https://res.cloudinary.com/drhuandie/image/upload/v1786893370/xjg3w4ec9uf8cdrq65jw.png",
    gallery: [
      "https://res.cloudinary.com/drhuandie/image/upload/v1788028438/wjwffkquqkzsr2uujfmb.png",
      "https://res.cloudinary.com/drhuandie/image/upload/v1788028448/zaiiofd1jihna7cs1nw2.png",
      "https://res.cloudinary.com/drhuandie/image/upload/v1788028457/hnpsows8myij0yyknmip.png",
    ],
    featured: true,
  },
  {
    slug: "kavtaradze-58",
    title: { en: "New Group Qavtaradze 58", ka: "ნიუ გრუპ ქავთარაძე 58" },
    shortName: { en: "Qavtaradze 58", ka: "ქავთარაძე 58" },
    status: "ACTIVE",
    district: "saburtalo",
    districtLabel: { en: "Saburtalo", ka: "საბურთალო" },
    address: { en: "58 Peter Kavtaradze Street, Tbilisi", ka: "პეტრე ქავთარაძის ქ. #58, თბილისი" },
    startDate: "28.02.2026",
    endDate: "31.12.2027",
    deliveryCondition: "GREEN_FRAME",
    floors: 8,
    flats: 70,
    parkingSpaces: 20,
    soldPercentage: 100,
    priceFromPerSqmUsd: 1620,
    tagline: {
      en: "Sold-out modern Saburtalo residence steps from City Mall",
      ka: "სრულად რეალიზებული თანამედროვე კომპლექსი სითი მოლთან ახლოს",
    },
    description: {
      en: "A high-demand 8-story residential development directly on Kavtaradze Street, adjacent to New Group headquarters and City Mall. Currently 100% allocated with resale & waitlist concierge available.",
      ka: "მაღალი მოთხოვნის 8-სართულიანი საცხოვრებელი კომპლექსი ქავთარაძის ქუჩაზე, სითი მოლის სიახლოვეს. კომპლექსი სრულად რეალიზებულია.",
    },
    highlights: {
      en: [
        "100% allocated — testament to New Group investor trust",
        "Prime Saburtalo corridor 3 minutes from City Mall",
        "70 refined apartments with underground parking",
        "Waitlist & sister-project allocation available via Concierge",
      ],
      ka: [
        "100% გაყიდული — მომხმარებლის ნდობის დასტური",
        "საბურთალოს ცენტრალური მდებარეობა სითი მოლიდან 3 წუთში",
        "70 თანამედროვე ბინა მიწისქვეშა პარკინგით",
        "მსგავსი შეთავაზებები ხელმისაწვდომია ახლომდებარე პროექტებში",
      ],
    },
    mapCoords: [-3.74, -0.07],
    nearbyLandmarks: [
      { label: { en: "City Mall Saburtalo", ka: "სითი მოლი საბურთალო" }, distance: "3 min", type: "hub" },
      { label: { en: "Vazha-Pshavela Metro", ka: "მეტრო ვაჟა-ფშაველა" }, distance: "4 min", type: "metro" },
    ],
    architecture: {
      style: "urban_courtyard",
      width: 3.4,
      depth: 2.3,
      accentColor: "#D9B682",
      facadeTone: "#1B2532",
      hasCrown: false,
      hasPodium: true,
      balconyDepth: 0.3,
    },
    heroImage:
      "https://res.cloudinary.com/drhuandie/image/upload/v1767892636/ig3qxhflua9tzuam69vj.png",
    facadeMapImage:
      "https://res.cloudinary.com/drhuandie/image/upload/v1768468058/sc1csx1q0f7zbo0mea5l.png",
    gallery: [
      "https://res.cloudinary.com/drhuandie/image/upload/v1767892636/ig3qxhflua9tzuam69vj.png",
      "https://res.cloudinary.com/drhuandie/image/upload/v1767892645/xdvkfm19myif3hv40zjv.png",
      "https://res.cloudinary.com/drhuandie/image/upload/v1767893404/gvddjlgddql6afzymxhr.png",
    ],
  },
  {
    slug: "vazisubani",
    title: { en: "New Group Vazisubani", ka: "ნიუ გრუპ ვაზისუბანი" },
    shortName: { en: "Vazisubani", ka: "ვაზისუბანი" },
    status: "ACTIVE",
    district: "vazisubani",
    districtLabel: { en: "Vazisubani", ka: "ვაზისუბანი" },
    address: { en: "30 Shandor Petefi Street, Tbilisi", ka: "შანდორ პეტეფის ქ. #30, თბილისი" },
    startDate: "30.09.2024",
    endDate: "01.12.2026",
    deliveryCondition: "WHITE_FRAME",
    floors: 10,
    flats: 51,
    parkingSpaces: 25,
    soldPercentage: 57,
    priceFromPerSqmUsd: 1180,
    tagline: {
      en: "Elevated 10-story modern living in eastern Tbilisi",
      ka: "10-სართულიანი თანამედროვე საცხოვრებელი კომპლექსი ვაზისუბანში",
    },
    description: {
      en: "A thoughtfully scaled 10-story residence on Shandor Petefi Street combining accessible investment pricing with New Group's signature build quality, underground parking, and sunlit dual-aspect layouts.",
      ka: "10-სართულიანი თანამედროვე საცხოვრებელი კომპლექსი შანდორ პეტეფის ქუჩაზე, რომელიც აერთიანებს ხელმისაწვდომ საინვესტიციო ფასს, მაღალ სამშენებლო სტანდარტს და მიწისქვეშა პარკინგს.",
    },
    highlights: {
      en: [
        "51 smartly proportioned residences across 10 floors",
        "25 underground parking bays & secured entry",
        "White Frame delivery ready for bespoke interior design",
        "Rapid connection to Kakheti Highway & Varketili Metro",
      ],
      ka: [
        "51 ფუნქციურად დაგეგმარებული ბინა 10 სართულზე",
        "25 მიწისქვეშა პარკინგი და დაცული სადარბაზო",
        "თეთრი კარკასის კონდიცია",
        "მარტივი წვდომა კახეთის გზატკეცილთან და მეტროსთან",
      ],
    },
    mapCoords: [5.1, 2.64],
    nearbyLandmarks: [
      { label: { en: "Varketili Metro", ka: "მეტრო ვარკეთილი" }, distance: "6 min", type: "metro" },
      { label: { en: "Hualing Tbilisi Sea Plaza", ka: "ჰუალინგ პლაზა" }, distance: "5 min", type: "hub" },
    ],
    architecture: {
      style: "twin_modern",
      width: 3.0,
      depth: 2.2,
      accentColor: "#2A8CE6",
      facadeTone: "#202B3A",
      hasCrown: true,
      hasPodium: false,
      balconyDepth: 0.3,
    },
    heroImage:
      "https://res.cloudinary.com/drhuandie/image/upload/v1728408782/ffsj9hbjwbnonfvsc7sk.png",
    facadeMapImage:
      "https://res.cloudinary.com/drhuandie/image/upload/v1728408659/wg7e7qog8fzxvcbob2oj.png",
    gallery: [
      "https://res.cloudinary.com/drhuandie/image/upload/v1728408782/ffsj9hbjwbnonfvsc7sk.png",
      "https://res.cloudinary.com/drhuandie/image/upload/v1728408792/lufclavvncinmmjdgvf5.png",
      "https://res.cloudinary.com/drhuandie/image/upload/v1728408801/ulzsuucqyw0vjdm95qqo.png",
      "https://res.cloudinary.com/drhuandie/image/upload/v1728408811/z1ycf8unbjvcsbf1y6qm.png",
    ],
    featured: true,
  },
  {
    slug: "digomi2025",
    title: { en: "New Group Dighomi", ka: "ნიუ გრუპ დიღომი" },
    shortName: { en: "Dighomi 2027", ka: "დიღომი 2027" },
    status: "ACTIVE",
    district: "dighomi",
    districtLabel: { en: "Dighomi", ka: "დიღომი" },
    address: { en: "Dighomi District, Tbilisi", ka: "დიღომი, თბილისი" },
    startDate: "28.02.2026",
    endDate: "31.05.2027",
    deliveryCondition: "GREEN_FRAME",
    floors: 6,
    flats: 25,
    parkingSpaces: 12,
    soldPercentage: 40,
    priceFromPerSqmUsd: 1240,
    tagline: {
      en: "Low-rise boutique living in green, fast-growing Dighomi",
      ka: "დაბალსართულიანი ბუტიკური საცხოვრებელი კომპლექსი დიღომში",
    },
    description: {
      en: "A serene 6-story boutique residence with just 25 apartments — crafted for families seeking calm residential streets, low neighbor density, and immediate access to northern Tbilisi's green corridors.",
      ka: "მშვიდი 6-სართულიანი ბუტიკური პროექტი მხოლოდ 25 ბინით — იდეალურია ოჯახებისთვის, რომლებიც აფასებენ სიმყუდროვესა და ეკოლოგიურ გარემოს.",
    },
    highlights: {
      en: [
        "Intimate 6-story scale — only 25 residences total",
        "Green Frame delivery with modern facade insulation",
        "12 dedicated parking spaces + quiet residential street",
        "60% prime units currently open for reservation",
      ],
      ka: [
        "მშვიდი 6-სართულიანი ფორმატი — სულ 25 ბინა",
        "მწვანე კარკასი თანამედროვე ფასადის იზოლაციით",
        "12 პარკინგის ადგილი და მყუდრო უბანი",
        "ბინების 60% ამჟამად ხელმისაწვდომია დასაჯავშნად",
      ],
    },
    mapCoords: [-1.53, -5.67],
    nearbyLandmarks: [
      { label: { en: "Dighomi Forest Park", ka: "დიღმის ტყე-პარკი" }, distance: "4 min", type: "park" },
      { label: { en: "Tbilisi Mall", ka: "თბილისი მოლი" }, distance: "7 min", type: "hub" },
    ],
    architecture: {
      style: "garden_lowrise",
      width: 3.3,
      depth: 2.3,
      accentColor: "#22C58B",
      facadeTone: "#1E2A33",
      hasCrown: false,
      hasPodium: false,
      balconyDepth: 0.32,
    },
    heroImage:
      "https://res.cloudinary.com/drhuandie/image/upload/v1767896177/hlpqwwatgis6zfp4mnjt.png",
    facadeMapImage:
      "https://res.cloudinary.com/drhuandie/image/upload/v1767896165/yvrjoev82chzgjjlo0em.png",
    gallery: [
      "https://res.cloudinary.com/drhuandie/image/upload/v1767896177/hlpqwwatgis6zfp4mnjt.png",
      "https://res.cloudinary.com/drhuandie/image/upload/v1767896184/amendi1bt63rus6kawtu.png",
      "https://res.cloudinary.com/drhuandie/image/upload/v1767896191/qah4ebeevlkdcya6fz9f.png",
      "https://res.cloudinary.com/drhuandie/image/upload/v1767896211/yfwkpt6tt9tbor0ssx0o.png",
    ],
  },
  {
    slug: "kavtaradze19",
    title: { en: "New Group Qavtaradze 19", ka: "ნიუ გრუპ ქავთარაძე 19" },
    shortName: { en: "Qavtaradze 19", ka: "ქავთარაძე 19" },
    status: "ACTIVE",
    district: "saburtalo",
    districtLabel: { en: "Saburtalo", ka: "საბურთალო" },
    address: { en: "19 Peter Kavtaradze Street, Tbilisi", ka: "პეტრე ქავთარაძის ქ. #19, თბილისი" },
    startDate: "01.07.2024",
    endDate: "01.09.2025",
    deliveryCondition: "GREEN_FRAME",
    floors: 8,
    flats: 25,
    parkingSpaces: 11,
    soldPercentage: 96,
    priceFromPerSqmUsd: 1750,
    tagline: {
      en: "Final residence remaining in boutique Kavtaradze 19",
      ka: "ბოლო ბინა ბუტიკურ საცხოვრებელ კომპლექსში ქავთარაძის 19-ში",
    },
    description: {
      en: "An ultra-exclusive 25-unit Saburtalo building nearing turnkey handover. With 96% sold, only a rare final penthouse-level residence remains available.",
      ka: "ექსკლუზიური 25-ბინიანი პროექტი საბურთალოზე, რომელიც უკვე დასრულების ფაზაშია. გაყიდულია ბინების 96%.",
    },
    highlights: {
      en: [
        "96% sold — final rare residence remaining",
        "25-unit boutique density in central Saburtalo",
        "Walkable to Delisi & Vazha-Pshavela metro stations",
        "Immediate handover readiness",
      ],
      ka: [
        "96% გაყიდული — დარჩენილია ბოლო ექსკლუზიური ბინა",
        "მხოლოდ 25 ბინა ცენტრალურ საბურთალოზე",
        "მეტრო დელისთან და ვაჟა-ფშაველასთან ახლოს",
        "მზადაა სწრაფი გადაბარებისთვის",
      ],
    },
    mapCoords: [-2.76, -0.24],
    nearbyLandmarks: [
      { label: { en: "Delisi Metro", ka: "მეტრო დელისი" }, distance: "4 min", type: "metro" },
      { label: { en: "Central Park (Hippodrome)", ka: "ცენტრალური პარკი" }, distance: "6 min", type: "park" },
    ],
    architecture: {
      style: "boutique_vake",
      width: 2.8,
      depth: 2.1,
      accentColor: "#D9B682",
      facadeTone: "#232C3B",
      hasCrown: true,
      hasPodium: false,
      balconyDepth: 0.26,
    },
    heroImage:
      "https://res.cloudinary.com/drhuandie/image/upload/v1714504223/hxnlm8umovujqwqtdopu.png",
    facadeMapImage:
      "https://res.cloudinary.com/drhuandie/image/upload/v1714504222/d4ufiivbjfqmr6suamyx.png",
    gallery: [
      "https://res.cloudinary.com/drhuandie/image/upload/v1714504223/hxnlm8umovujqwqtdopu.png",
      "https://res.cloudinary.com/drhuandie/image/upload/v1714518064/rnrhvnhfvpcrdmqy33dl.jpg",
      "https://res.cloudinary.com/drhuandie/image/upload/v1714518072/jest8sayanelfdfnz2tp.jpg",
      "https://res.cloudinary.com/drhuandie/image/upload/v1714518081/bm6xzinwqi6ybnzii5mz.jpg",
      "https://res.cloudinary.com/drhuandie/image/upload/v1714518090/qnbsxwhvxtglhnzzbtcy.jpg",
    ],
  },
  {
    slug: "aleksidze",
    title: { en: "New Group Aleksidze", ka: "ნიუ გრუპ ალექსიძე" },
    shortName: { en: "Aleksidze #2", ka: "ალექსიძე #2" },
    status: "ACTIVE",
    district: "saburtalo",
    districtLabel: { en: "Saburtalo / Sports Palace", ka: "საბურთალო / სპორტის სასახლე" },
    address: { en: "2 Merab Aleksidze Street, Tbilisi", ka: "მერაბ ალექსიძის ქ. #2, თბილისი" },
    startDate: "31.08.2022",
    endDate: "08.06.2024",
    deliveryCondition: "GREEN_FRAME",
    floors: 11,
    flats: 53,
    parkingSpaces: 18,
    soldPercentage: 98,
    priceFromPerSqmUsd: 1880,
    tagline: {
      en: "Completed-phase urban tower by Technical University & Sports Palace",
      ka: "დასრულების ეტაპზე მყოფი 11-სართულიანი კომპლექსი ალექსიძის ქუჩაზე",
    },
    description: {
      en: "An 11-story contemporary landmark at Aleksidze #2, moments from Technical University Metro and the Mtkvari embankment. 98% sold with one signature residence remaining.",
      ka: "11-სართულიანი თანამედროვე კომპლექსი ალექსიძის #2-ში, მეტრო ტექნიკურ უნივერსიტეტთან ახლოს. გაყიდულია 98%.",
    },
    highlights: {
      en: [
        "98% sold — last move-in ready apartment available",
        "3-minute walk to Technical University Metro",
        "High rental-yield zone near universities & business hubs",
        "Completed architectural facade & lobby",
      ],
      ka: [
        "98% გაყიდული — დარჩენილია ბოლო ბინა",
        "მეტრო ტექნიკური უნივერსიტეტიდან 3 წუთის სავალზე",
        "მაღალი საინვესტიციო და გაქირავების პოტენციალი",
        "დასრულებული ფასადი და ლობი",
      ],
    },
    mapCoords: [-0.09, 0.39],
    nearbyLandmarks: [
      { label: { en: "Technical University Metro", ka: "მეტრო ტექ. უნივერსიტეტი" }, distance: "3 min", type: "metro" },
      { label: { en: "King David / Business District", ka: "ბიზნეს ცენტრების ზონა" }, distance: "2 min", type: "hub" },
    ],
    architecture: {
      style: "stepped_flagship",
      width: 3.0,
      depth: 2.2,
      accentColor: "#2A8CE6",
      facadeTone: "#1E2938",
      hasCrown: true,
      hasPodium: true,
      balconyDepth: 0.28,
    },
    heroImage:
      "https://res.cloudinary.com/drhuandie/image/upload/v1706181621/f54glt0ok6fzawxqnqgn.png",
    facadeMapImage:
      "https://res.cloudinary.com/drhuandie/image/upload/v1705098595/wapxecr4gltfmayxailw.jpg",
    gallery: [
      "https://res.cloudinary.com/drhuandie/image/upload/v1706181621/f54glt0ok6fzawxqnqgn.png",
      "https://res.cloudinary.com/drhuandie/image/upload/v1706604974/juh6nxfkgwfsqya8b53v.jpg",
      "https://res.cloudinary.com/drhuandie/image/upload/v1706604986/icntzkje99ilcdobjqzw.jpg",
      "https://res.cloudinary.com/drhuandie/image/upload/v1706604993/zz2gukmrg8vd2ph9kd5t.jpg",
    ],
  },

  // ================= COMPLETED PROJECTS (8) =================
  {
    slug: "dighmis-korpusi",
    title: { en: "New Group Dighomi (2024)", ka: "ნიუ გრუპ დიღომი (2024)" },
    shortName: { en: "Dighomi Residence", ka: "დიღომი 2024" },
    status: "COMPLETED",
    district: "dighomi",
    districtLabel: { en: "Dighomi", ka: "დიღომი" },
    address: { en: "Dighomi, Tbilisi", ka: "დიღომი, თბილისი" },
    startDate: "01.06.2023",
    endDate: "30.09.2024",
    deliveryCondition: "GREEN_FRAME",
    floors: 9,
    flats: 64,
    parkingSpaces: 28,
    soldPercentage: 100,
    priceFromPerSqmUsd: 1300,
    tagline: {
      en: "Delivered on schedule in September 2024 — fully occupied",
      ka: "ვადებში ჩაბარებული საცხოვრებელი კომპლექსი — სრულად შესახლებული",
    },
    description: {
      en: "Completed and handed over on schedule in 2024, this crisp Dighomi residential block exemplifies New Group's timely delivery and clean modern lines.",
      ka: "2024 წელს დათქმულ ვადაში დასრულებული და ჩაბარებული საცხოვრებელი კომპლექსი დიღომში.",
    },
    highlights: {
      en: ["Delivered ahead of timeline in 2024", "100% sold & occupied", "Landscaped resident courtyard"],
      ka: ["ჩაბარებულია 2024 წელს", "100% რეალიზებული და შესახლებული", "კეთილმოწყობილი ეზო"],
    },
    mapCoords: [-1.11, -4.84],
    nearbyLandmarks: [
      { label: { en: "Dighomi Park", ka: "დიღმის პარკი" }, distance: "5 min", type: "park" },
    ],
    architecture: {
      style: "urban_courtyard",
      width: 3.1,
      depth: 2.1,
      accentColor: "#94A3B8",
      facadeTone: "#232D3B",
      hasCrown: false,
      hasPodium: false,
      balconyDepth: 0.25,
    },
    heroImage:
      "https://res.cloudinary.com/drhuandie/image/upload/v1706604727/h011rpuxjzamgqki6y3f.jpg",
    gallery: [
      "https://res.cloudinary.com/drhuandie/image/upload/v1706604727/h011rpuxjzamgqki6y3f.jpg",
      "https://res.cloudinary.com/drhuandie/image/upload/v1706604734/uojiodg7k2tqx6otuv3w.jpg",
      "https://res.cloudinary.com/drhuandie/image/upload/v1706604843/cfuzcuze0slsmpczdvj0.jpg",
    ],
  },
  {
    slug: "gogoli",
    title: { en: "New Group Gogoli Street", ka: "ნიუ გრუპ გოგოლის ქუჩა" },
    shortName: { en: "Gogoli Street", ka: "გოგოლის ქუჩა" },
    status: "COMPLETED",
    district: "didube",
    districtLabel: { en: "Chugureti / Center", ka: "ჩუღურეთი / ცენტრი" },
    address: { en: "Gogoli Street, Tbilisi", ka: "გოგოლის ქუჩა, თბილისი" },
    startDate: "01.06.2023",
    endDate: "31.03.2024",
    deliveryCondition: "WHITE_FRAME",
    floors: 7,
    flats: 42,
    parkingSpaces: 14,
    soldPercentage: 100,
    priceFromPerSqmUsd: 1450,
    tagline: {
      en: "Completed central Tbilisi residential development",
      ka: "დასრულებული საცხოვრებელი კომპლექსი თბილისის ცენტრალურ უბანში",
    },
    description: {
      en: "Handed over in spring 2024 on Gogoli Street, offering central urban convenience with brick-and-glass contemporary architecture.",
      ka: "2024 წლის გაზაფხულზე ჩაბარებული საცხოვრებელი კორპუსი გოგოლის ქუჩაზე, თანამედროვე არქიტექტურული იერსახით.",
    },
    highlights: {
      en: ["Completed March 2024", "Central Tbilisi connectivity", "100% sold out"],
      ka: ["დასრულდა 2024 წლის მარტში", "ცენტრალური მდებარეობა", "100% რეალიზებული"],
    },
    mapCoords: [1.4, 0.83],
    nearbyLandmarks: [
      { label: { en: "Station Square Metro", ka: "სადგურის მოედანი" }, distance: "4 min", type: "metro" },
    ],
    architecture: {
      style: "boutique_vake",
      width: 2.9,
      depth: 2.0,
      accentColor: "#94A3B8",
      facadeTone: "#262B35",
      hasCrown: false,
      hasPodium: true,
      balconyDepth: 0.24,
    },
    heroImage:
      "https://res.cloudinary.com/drhuandie/image/upload/v1706603039/wcs16c1tg5dgwfcrvs5p.jpg",
    gallery: [
      "https://res.cloudinary.com/drhuandie/image/upload/v1706603039/wcs16c1tg5dgwfcrvs5p.jpg",
      "https://res.cloudinary.com/drhuandie/image/upload/v1706603047/wjp8ltec2mriis6jmlnn.jpg",
      "https://res.cloudinary.com/drhuandie/image/upload/v1706603054/ipepeicgytgtpmno1lhj.jpg",
    ],
  },
  {
    slug: "kavtaradze",
    title: { en: "New Group Qavtaradze 60", ka: "ნიუ გრუპ ქავთარაძე 60" },
    shortName: { en: "Qavtaradze 60 HQ", ka: "ქავთარაძე 60" },
    status: "COMPLETED",
    district: "saburtalo",
    districtLabel: { en: "Saburtalo", ka: "საბურთალო" },
    address: { en: "60 Peter Kavtaradze Street, Tbilisi", ka: "პეტრე ქავთარაძის ქ. #60, თბილისი" },
    startDate: "28.02.2019",
    endDate: "01.10.2020",
    deliveryCondition: "WHITE_FRAME",
    floors: 12,
    flats: 84,
    parkingSpaces: 36,
    soldPercentage: 100,
    priceFromPerSqmUsd: 1550,
    tagline: {
      en: "Completed landmark residence & home of New Group Headquarters",
      ka: "დასრულებული კომპლექსი და ნიუ გრუპის სათაო ოფისი",
    },
    description: {
      en: "Completed in 2020, Qavtaradze 60 anchors our Saburtalo presence and houses the New Group sales gallery and corporate headquarters.",
      ka: "2020 წელს დასრულებული კომპლექსი ქავთარაძის #60-ში, სადაც განთავსებულია ნიუ გრუპის გაყიდვების ოფისი.",
    },
    highlights: {
      en: ["Home of New Group Sales Gallery", "Delivered in 2020", "100% occupied community"],
      ka: ["ნიუ გრუპის სათაო ოფისი", "ჩაბარდა 2020 წელს", "100% შესახლებული"],
    },
    mapCoords: [-3.87, -0.09],
    nearbyLandmarks: [
      { label: { en: "City Mall", ka: "სითი მოლი" }, distance: "3 min", type: "hub" },
    ],
    architecture: {
      style: "twin_modern",
      width: 3.2,
      depth: 2.2,
      accentColor: "#94A3B8",
      facadeTone: "#202A36",
      hasCrown: true,
      hasPodium: true,
      balconyDepth: 0.26,
    },
    heroImage:
      "https://res.cloudinary.com/drhuandie/image/upload/v1705785351/nnz2i35naa9pm7on0wbf.jpg",
    gallery: [
      "https://res.cloudinary.com/drhuandie/image/upload/v1705785351/nnz2i35naa9pm7on0wbf.jpg",
    ],
  },
  {
    slug: "kavtaradze58",
    title: { en: "New Group Qavtaradze (2018)", ka: "ნიუ გრუპ ქავთარაძე (2018)" },
    shortName: { en: "Qavtaradze 2018", ka: "ქავთარაძე 2018" },
    status: "COMPLETED",
    district: "saburtalo",
    districtLabel: { en: "Saburtalo", ka: "საბურთალო" },
    address: { en: "58 Peter Kavtaradze Street, Tbilisi", ka: "პეტრე ქავთარაძის ქ. #58, თბილისი" },
    startDate: "01.02.2017",
    endDate: "01.01.2018",
    deliveryCondition: "WHITE_FRAME",
    floors: 10,
    flats: 60,
    parkingSpaces: 24,
    soldPercentage: 100,
    priceFromPerSqmUsd: 1450,
    tagline: {
      en: "Established Saburtalo residential block completed in 2018",
      ka: "2018 წელს ჩაბარებული საცხოვრებელი კორპუსი საბურთალოზე",
    },
    description: {
      en: "One of our earliest Saburtalo successes, delivering durable residential comfort and strong long-term value appreciation.",
      ka: "საბურთალოზე განხორციელებული ერთ-ერთი პირველი წარმატებული პროექტი.",
    },
    highlights: {
      en: ["Completed in 2018", "Proven structural durability", "100% inhabited"],
      ka: ["დასრულდა 2018 წელს", "გამოცდილი ხარისხი", "100% შესახლებული"],
    },
    mapCoords: [-3.64, -0.17],
    nearbyLandmarks: [
      { label: { en: "Vazha-Pshavela Metro", ka: "მეტრო ვაჟა-ფშაველა" }, distance: "4 min", type: "metro" },
    ],
    architecture: {
      style: "urban_courtyard",
      width: 3.0,
      depth: 2.1,
      accentColor: "#94A3B8",
      facadeTone: "#232D3B",
      hasCrown: false,
      hasPodium: false,
      balconyDepth: 0.24,
    },
    heroImage:
      "https://res.cloudinary.com/drhuandie/image/upload/v1705785671/g9b1uj1iy0swgmnniaja.jpg",
    gallery: [
      "https://res.cloudinary.com/drhuandie/image/upload/v1705785671/g9b1uj1iy0swgmnniaja.jpg",
      "https://res.cloudinary.com/drhuandie/image/upload/v1706621221/zdlynyruph8mwvcuo9ap.jpg",
      "https://res.cloudinary.com/drhuandie/image/upload/v1706621571/imb2wrxdtlbvna8brriw.jpg",
    ],
  },
  {
    slug: "digomimasivi",
    title: { en: "New Group Digmis Masivi", ka: "ნიუ გრუპ დიღმის მასივი" },
    shortName: { en: "Digmis Masivi", ka: "დიღმის მასივი" },
    status: "COMPLETED",
    district: "dighomi",
    districtLabel: { en: "Digmis Masivi", ka: "დიღმის მასივი" },
    address: { en: "Grigol Robakidze Avenue, Tbilisi", ka: "გრიგოლ რობაქიძის გამზირი, თბილისი" },
    startDate: "31.07.2016",
    endDate: "01.08.2017",
    deliveryCondition: "WHITE_FRAME",
    floors: 11,
    flats: 72,
    parkingSpaces: 25,
    soldPercentage: 100,
    priceFromPerSqmUsd: 1350,
    tagline: {
      en: "Completed avenue-facing complex on Robakidze Avenue",
      ka: "რობაქიძის გამზირზე განხორციელებული დასრულებული პროექტი",
    },
    description: {
      en: "Completed in 2017 along green Robakidze Avenue, offering generous family layouts and parkside proximity.",
      ka: "2017 წელს რობაქიძის გამზირზე დასრულებული პროექტი, გამწვანებული ინფრასტრუქტურითა და კომფორტული ბინებით.",
    },
    highlights: {
      en: ["Completed in 2017", "Robakidze Avenue green corridor", "100% sold & occupied"],
      ka: ["ჩაბარდა 2017 წელს", "რობაქიძის გამზირის მწვანე ზონა", "100% შესახლებული"],
    },
    mapCoords: [-0.72, -3.8],
    nearbyLandmarks: [
      { label: { en: "Mayakovsky Park", ka: "მაიაკოვსკის სკვერი" }, distance: "3 min", type: "park" },
    ],
    architecture: {
      style: "twin_modern",
      width: 3.1,
      depth: 2.1,
      accentColor: "#94A3B8",
      facadeTone: "#232D3B",
      hasCrown: false,
      hasPodium: true,
      balconyDepth: 0.24,
    },
    heroImage:
      "https://res.cloudinary.com/drhuandie/image/upload/v1705870074/g6mkbxgn2t6ez4rjvdjt.png",
    gallery: [
      "https://res.cloudinary.com/drhuandie/image/upload/v1705870074/g6mkbxgn2t6ez4rjvdjt.png",
      "https://res.cloudinary.com/drhuandie/image/upload/v1706621260/q7p4elbbm42hfzyhtlpd.png",
    ],
  },
  {
    slug: "marshalgelovani",
    title: { en: "Gelovani Avenue Residence", ka: "გელოვანის გამზირი" },
    shortName: { en: "Gelovani Ave", ka: "გელოვანის გამზ." },
    status: "COMPLETED",
    district: "dighomi",
    districtLabel: { en: "Saburtalo / Gelovani", ka: "საბურთალო / გელოვანი" },
    address: { en: "Marshal Gelovani Avenue, Tbilisi", ka: "მარშალ გელოვანის გამზირი, თბილისი" },
    startDate: "30.06.2015",
    endDate: "04.01.2017",
    deliveryCondition: "WHITE_FRAME",
    floors: 12,
    flats: 88,
    parkingSpaces: 30,
    soldPercentage: 100,
    priceFromPerSqmUsd: 1380,
    tagline: {
      en: "Completed gateway residence on Marshal Gelovani Avenue",
      ka: "მარშალ გელოვანის გამზირზე დასრულებული საცხოვრებელი კომპლექსი",
    },
    description: {
      en: "Strategically positioned on Marshal Gelovani Avenue and completed in early 2017, connecting Saburtalo directly to northern Tbilisi.",
      ka: "სტრატეგიულ ლოკაციაზე, მარშალ გელოვანის გამზირზე 2017 წელს დასრულებული პროექტი.",
    },
    highlights: {
      en: ["Completed January 2017", "Direct avenue transit access", "100% occupied"],
      ka: ["ჩაბარდა 2017 წლის იანვარში", "კომფორტული სატრანსპორტო კვანძი", "100% შესახლებული"],
    },
    mapCoords: [-1.11, -2.09],
    nearbyLandmarks: [
      { label: { en: "Agrohub / Gelovani Hub", ka: "აგროჰაბი / გელოვანი" }, distance: "3 min", type: "hub" },
    ],
    architecture: {
      style: "stepped_flagship",
      width: 3.1,
      depth: 2.1,
      accentColor: "#94A3B8",
      facadeTone: "#232D3B",
      hasCrown: false,
      hasPodium: false,
      balconyDepth: 0.24,
    },
    heroImage:
      "https://res.cloudinary.com/drhuandie/image/upload/v1705870729/ilikbdkb9hqs4fejyxwm.jpg",
    gallery: [
      "https://res.cloudinary.com/drhuandie/image/upload/v1705870729/ilikbdkb9hqs4fejyxwm.jpg",
      "https://res.cloudinary.com/drhuandie/image/upload/v1706621300/aqgsxsq2ylsyo6vcufd2.png",
    ],
  },
  {
    slug: "okroskidobani",
    title: { en: '"Golden Ark" Residence', ka: "„ოქროს კიდობანი“" },
    shortName: { en: "Golden Ark", ka: "ოქროს კიდობანი" },
    status: "COMPLETED",
    district: "didube",
    districtLabel: { en: "Didube / Tsabadze", ka: "დიდუბე / ცაბაძე" },
    address: { en: "8b Giorgi Tsabadze Street, Tbilisi", ka: "გიორგი ცაბაძის ქ. #8ბ, თბილისი" },
    startDate: "31.07.2015",
    endDate: "01.10.2016",
    deliveryCondition: "WHITE_FRAME",
    floors: 10,
    flats: 76,
    parkingSpaces: 22,
    soldPercentage: 100,
    priceFromPerSqmUsd: 1400,
    tagline: {
      en: "Iconic 2016 residential project on Tsabadze Street",
      ka: "2016 წელს დასრულებული გამორჩეული პროექტი ცაბაძის ქუჩაზე",
    },
    description: {
      en: "Delivered in 2016 beside Mushtaidi Park and Dinamo Arena — a foundational milestone in New Group's decade-long Tbilisi portfolio.",
      ka: "2016 წელს მუშთაიდის ბაღთან და დინამო არენასთან დასრულებული ერთ-ერთი გამორჩეული პროექტი.",
    },
    highlights: {
      en: ["Completed in 2016", "Adjacent to Mushtaidi Garden", "100% inhabited"],
      ka: ["ჩაბარდა 2016 წელს", "მუშთაიდის ბაღის სიახლოვეს", "100% შესახლებული"],
    },
    mapCoords: [0.64, -0.17],
    nearbyLandmarks: [
      { label: { en: "Mushtaidi Park", ka: "მუშთაიდის ბაღი" }, distance: "3 min", type: "park" },
    ],
    architecture: {
      style: "urban_courtyard",
      width: 3.0,
      depth: 2.1,
      accentColor: "#D9B682",
      facadeTone: "#232D3B",
      hasCrown: true,
      hasPodium: false,
      balconyDepth: 0.25,
    },
    heroImage:
      "https://res.cloudinary.com/drhuandie/image/upload/v1705872158/wduysxt0e0l368znzbct.jpg",
    gallery: [
      "https://res.cloudinary.com/drhuandie/image/upload/v1705872158/wduysxt0e0l368znzbct.jpg",
      "https://res.cloudinary.com/drhuandie/image/upload/v1705872164/wg0qpge3gqtgbjsomxon.jpg",
      "https://res.cloudinary.com/drhuandie/image/upload/v1705872171/vzocqepuwoe15ijvcccr.jpg",
    ],
  },
  {
    slug: "nutsubidze",
    title: { en: "Nutsubidze Plateau", ka: "ნუცუბიძის პლატო" },
    shortName: { en: "Nutsubidze III", ka: "ნუცუბიძე III" },
    status: "COMPLETED",
    district: "saburtalo",
    districtLabel: { en: "Saburtalo / Nutsubidze", ka: "საბურთალო / ნუცუბიძე" },
    address: { en: "Nutsubidze 3rd Plateau, Tbilisi", ka: "ნუცუბიძის მე-3 პლატო, თბილისი" },
    startDate: "31.07.2014",
    endDate: "01.04.2015",
    deliveryCondition: "WHITE_FRAME",
    floors: 9,
    flats: 54,
    parkingSpaces: 16,
    soldPercentage: 100,
    priceFromPerSqmUsd: 1300,
    tagline: {
      en: "Our heritage founding development on Nutsubidze 3rd Plateau",
      ka: "ჩვენი საფუძვლის ჩამყრელი პროექტი ნუცუბიძის მე-3 პლატოზე",
    },
    description: {
      en: "Completed in 2015, Nutsubidze 3rd Plateau launched the New Group architectural legacy with enduring quality and resident satisfaction.",
      ka: "2015 წელს დასრულებული პროექტი ნუცუბიძის მე-3 პლატოზე — კომპანიის წარმატებული ისტორიის საწყისი.",
    },
    highlights: {
      en: ["Completed April 2015", "Founding community of New Group", "100% sold & occupied"],
      ka: ["ჩაბარდა 2015 წლის აპრილში", "ნიუ გრუპის პირველი თემი", "100% შესახლებული"],
    },
    mapCoords: [-4.34, -0.99],
    nearbyLandmarks: [
      { label: { en: "Lisi Ridge", ka: "ლისის ქედი" }, distance: "6 min", type: "park" },
    ],
    architecture: {
      style: "terrace_plateau",
      width: 3.1,
      depth: 2.0,
      accentColor: "#94A3B8",
      facadeTone: "#232D3B",
      hasCrown: false,
      hasPodium: false,
      balconyDepth: 0.25,
    },
    heroImage:
      "https://res.cloudinary.com/drhuandie/image/upload/v1705871208/ssw5w1vyf8hkmiagixbe.jpg",
    gallery: [
      "https://res.cloudinary.com/drhuandie/image/upload/v1705871208/ssw5w1vyf8hkmiagixbe.jpg",
      "https://res.cloudinary.com/drhuandie/image/upload/v1705871214/roa2jebesj5c9ueuylvs.jpg",
      "https://res.cloudinary.com/drhuandie/image/upload/v1706621351/gojcd5gajpumucbv2vpn.jpg",
    ],
  },
];

// Official harvested units with authentic Sketchfab embeds & 2D renders from newgroup.ge
const OFFICIAL_UNITS: Record<string, Partial<ApartmentUnit>> = {
  "universiteti-19-159": {
    areaSqm: 121.42,
    livingSqm: 98.2,
    balconySqm: 23.22,
    rooms: 3,
    variantCode: "02",
    status: "AVAILABLE",
    officialFloorPlanUrl:
      "https://res.cloudinary.com/drhuandie/image/upload/v1773158302/lzpu6clbm3gdsytshpqy.png",
    officialRenderUrl:
      "https://res.cloudinary.com/drhuandie/image/upload/v1705440173/zhjtuicecfly0dksznpn.png",
    sketchfabEmbedUrl:
      "https://sketchfab.com/models/990e2ec73fac4e3bba50f0afa5b09a75/embed",
  },
  "universiteti-19-166": {
    areaSqm: 114.96,
    livingSqm: 94.1,
    balconySqm: 20.86,
    rooms: 3,
    variantCode: "12",
    status: "AVAILABLE",
    officialFloorPlanUrl:
      "https://res.cloudinary.com/drhuandie/image/upload/v1773158302/lzpu6clbm3gdsytshpqy.png",
    officialRenderUrl:
      "https://res.cloudinary.com/drhuandie/image/upload/v1705440550/ejtjzjelee6njfqn3gjh.png",
    sketchfabEmbedUrl:
      "https://sketchfab.com/models/94052fd2a8bb4e719b22456d6449f87e/embed",
  },
  "paliashvili-4-10": {
    areaSqm: 75.4,
    livingSqm: 62.6,
    balconySqm: 12.8,
    rooms: 2,
    variantCode: "PALIASHVILI-02",
    status: "AVAILABLE",
    officialRenderUrl:
      "https://res.cloudinary.com/drhuandie/image/upload/v1725008639/vvhbye2j5qtvgjcp07rp.png",
    sketchfabEmbedUrl:
      "https://sketchfab.com/models/a965257a565f466292edf8f23e067a2f/embed",
  },
};

// Floor plate templates (4, 6, or 8 units per floor)
const FLOOR_LAYOUTS: Record<
  4 | 6 | 8,
  {
    x: number;
    z: number;
    w: number;
    d: number;
    rooms: number;
    baseArea: number;
    balcony: number;
    orientation: ApartmentUnit["orientation"];
    viewLabel: { en: string; ka: string };
  }[]
> = {
  4: [
    { x: -0.52, z: -0.48, w: 0.92, d: 0.84, rooms: 3, baseArea: 112.4, balcony: 18.2, orientation: "NW", viewLabel: { en: "Lisi Hills & Sunset", ka: "ლისის გორები და მზის ჩასვლა" } },
    { x: 0.52, z: -0.48, w: 0.92, d: 0.84, rooms: 2, baseArea: 75.4, balcony: 12.8, orientation: "NE", viewLabel: { en: "Vake Park Canopy", ka: "ვაკის პარკის ხედი" } },
    { x: -0.52, z: 0.48, w: 0.92, d: 0.84, rooms: 3, baseArea: 104.8, balcony: 16.5, orientation: "SW", viewLabel: { en: "Mtatsminda Ridge", ka: "მთაწმინდის ქედი" } },
    { x: 0.52, z: 0.48, w: 0.92, d: 0.84, rooms: 2, baseArea: 82.6, balcony: 14.0, orientation: "SE", viewLabel: { en: "City Panorama", ka: "ქალაქის პანორამა" } },
  ],
  6: [
    { x: -0.66, z: -0.48, w: 0.62, d: 0.82, rooms: 3, baseArea: 98.5, balcony: 15.2, orientation: "NW", viewLabel: { en: "Mountain & Lisi", ka: "მთები და ლისი" } },
    { x: 0.0, z: -0.48, w: 0.6, d: 0.82, rooms: 1, baseArea: 52.4, balcony: 8.6, orientation: "N", viewLabel: { en: "Courtyard & Hills", ka: "ეზო და გორები" } },
    { x: 0.66, z: -0.48, w: 0.62, d: 0.82, rooms: 2, baseArea: 74.8, balcony: 11.4, orientation: "NE", viewLabel: { en: "Kura Valley", ka: "მტკვრის ხეობა" } },
    { x: -0.66, z: 0.48, w: 0.62, d: 0.82, rooms: 3, baseArea: 106.2, balcony: 17.0, orientation: "SW", viewLabel: { en: "Sunset Skyline", ka: "დასავლეთის პანორამა" } },
    { x: 0.0, z: 0.48, w: 0.6, d: 0.82, rooms: 2, baseArea: 66.5, balcony: 10.2, orientation: "S", viewLabel: { en: "Mtatsminda View", ka: "მთაწმინდის ხედი" } },
    { x: 0.66, z: 0.48, w: 0.62, d: 0.82, rooms: 2, baseArea: 78.9, balcony: 12.6, orientation: "SE", viewLabel: { en: "Old Tbilisi Horizon", ka: "თბილისის ჰორიზონტი" } },
  ],
  8: [
    { x: -0.74, z: -0.48, w: 0.46, d: 0.82, rooms: 3, baseArea: 114.96, balcony: 20.8, orientation: "NW", viewLabel: { en: "Lisi Lake & Sunset", ka: "ლისის ტბა და დაისი" } },
    { x: -0.25, z: -0.48, w: 0.44, d: 0.82, rooms: 2, baseArea: 71.2, balcony: 10.8, orientation: "N", viewLabel: { en: "Green Courtyard", ka: "მწვანე ეზო" } },
    { x: 0.25, z: -0.48, w: 0.44, d: 0.82, rooms: 1, baseArea: 48.6, balcony: 7.4, orientation: "N", viewLabel: { en: "Saburtalo Panorama", ka: "საბურთალოს ხედი" } },
    { x: 0.74, z: -0.48, w: 0.46, d: 0.82, rooms: 3, baseArea: 121.42, balcony: 23.2, orientation: "NE", viewLabel: { en: "Panoramic City & River", ka: "პანორამული ქალაქი" } },
    { x: -0.74, z: 0.48, w: 0.46, d: 0.82, rooms: 2, baseArea: 84.5, balcony: 14.1, orientation: "SW", viewLabel: { en: "University Gardens", ka: "უნივერსიტეტის გამწვანება" } },
    { x: -0.25, z: 0.48, w: 0.44, d: 0.82, rooms: 2, baseArea: 68.4, balcony: 9.8, orientation: "S", viewLabel: { en: "Mtatsminda Ridge", ka: "მთაწმინდის ქედი" } },
    { x: 0.25, z: 0.48, w: 0.44, d: 0.82, rooms: 1, baseArea: 54.0, balcony: 8.2, orientation: "S", viewLabel: { en: "Sunny South Aspect", ka: "მზიანი სამხრეთი" } },
    { x: 0.74, z: 0.48, w: 0.46, d: 0.82, rooms: 4, baseArea: 138.6, balcony: 26.4, orientation: "SE", viewLabel: { en: "Corner Sky Terrace", ka: "კუთხის ტერასა" } },
  ],
};

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

const inventoryCache = new Map<string, ApartmentUnit[]>();

/**
 * Generates deterministic, realistic floor-by-floor apartment inventory matching
 * each project's real floor count, soldPercentage, and injecting official harvested
 * units (including Sketchfab 3D embeds & official renders) on matching floors.
 */
export function getProjectInventory(slug: string): ApartmentUnit[] {
  if (inventoryCache.has(slug)) {
    return inventoryCache.get(slug)!;
  }

  const project = PROJECTS.find((p) => p.slug === slug);
  if (!project) return [];

  const unitsPerFloor: 4 | 6 | 8 =
    project.flats / Math.max(1, project.floors) >= 7
      ? 8
      : project.flats / Math.max(1, project.floors) >= 4.5
        ? 6
        : 4;

  const layout = FLOOR_LAYOUTS[unitsPerFloor];
  const units: ApartmentUnit[] = [];
  const startFloor = 2; // Floor 1 is commercial/lobby podium

  let slugHash = 0;
  for (let i = 0; i < slug.length; i++) {
    slugHash = (slugHash * 31 + slug.charCodeAt(i)) % 10000;
  }

  let runningFlatNumber = 1;
  for (let floor = startFloor; floor <= project.floors; floor++) {
    // Align real flat numbering on New Group University floor 19 (158..167) and Paliashvili floor 4 (10)
    if (slug === "universiteti" && floor === 19) {
      runningFlatNumber = 158;
    } else if (slug === "paliashvili" && floor === 4) {
      runningFlatNumber = 9;
    }

    for (let idx = 0; idx < layout.length; idx++) {
      const tpl = layout[idx];
      const flatNumber =
        slug === "universiteti" && floor === 19 && idx === 7
          ? 166
          : runningFlatNumber++;
      const key = `${slug}-${floor}-${flatNumber}`;
      const official = OFFICIAL_UNITS[key];

      const r = seededRandom(slugHash + floor * 97 + idx * 13);
      let status: UnitStatus;

      if (project.status === "COMPLETED" || project.soldPercentage >= 100) {
        status = "SOLD";
      } else if (official?.status) {
        status = official.status;
      } else {
        const soldRatio = project.soldPercentage / 100;
        if (r < soldRatio * 0.92) {
          status = "SOLD";
        } else if (r < soldRatio) {
          status = "RESERVED";
        } else {
          status = "AVAILABLE";
        }
      }

      // Floor elevation premium (+1.4% per floor above 2)
      const floorMultiplier = 1 + (floor - 2) * 0.014;
      const areaSqm =
        official?.areaSqm ??
        Number((tpl.baseArea + (seededRandom(slugHash + floor * 17 + idx) - 0.5) * 4).toFixed(2));
      const balconySqm = official?.balconySqm ?? tpl.balcony;
      const livingSqm = official?.livingSqm ?? Number((areaSqm - balconySqm).toFixed(2));
      const pricePerSqmUsd = Math.round(project.priceFromPerSqmUsd * floorMultiplier);
      const totalPriceUsd = Math.round(areaSqm * pricePerSqmUsd);

      // Attach official fallback Sketchfab/render on featured flagship sample units
      units.push({
        id: key,
        projectSlug: slug,
        floor,
        flatNumber,
        variantCode: official?.variantCode ?? `${slug.slice(0, 3).toUpperCase()}-0${idx + 1}`,
        rooms: official?.rooms ?? tpl.rooms,
        areaSqm,
        livingSqm,
        balconySqm,
        orientation: tpl.orientation,
        viewLabel: tpl.viewLabel,
        status,
        pricePerSqmUsd,
        totalPriceUsd,
        slot: { x: tpl.x, z: tpl.z, w: tpl.w, d: tpl.d },
        officialRenderUrl: official?.officialRenderUrl,
        officialFloorPlanUrl: official?.officialFloorPlanUrl,
        sketchfabEmbedUrl: official?.sketchfabEmbedUrl,
      });
    }
  }

  inventoryCache.set(slug, units);
  return units;
}

export function getAllAvailableUnits(): ApartmentUnit[] {
  return PROJECTS.filter((p) => p.status === "ACTIVE" && p.soldPercentage < 100).flatMap(
    (p) => getProjectInventory(p.slug).filter((u) => u.status === "AVAILABLE")
  );
}

export function getProjectBySlug(slug: string): ProjectData | undefined {
  return PROJECTS.find((p) => p.slug === slug);
}

export const USD_TO_GEL = 2.75;
