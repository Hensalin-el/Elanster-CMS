import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import type { Ref } from "./framerrefs";

/* BUSINESS TYPES: "What is your business?" in plain words, so a person who is not a designer finds designs for a gardener, a cake shop or a tailor
   among 8,000 templates without knowing words like "SaaS" or "landing page". A template belongs to a type when its own name or address says so
   (Framer, Webflow and ThemeForest name their templates after the trade: "GardenCare", "Bakery Co.", "Plumbzo"). Words are matched whole, so "studio"
   alone does not make a music template and "velvet" is not a vet. A type can also take a whole gallery group (restaurant, church, real estate…).
   Nothing is invented: a type with no matching template shows 0 and asks the person to pick a close type or paste a website they like. */
export type BizType = { key: string; label: string; words: RegExp; groups?: string[]; hint: string };
/** A smaller group inside a type ("Pizza" inside Restaurant), matched on the template's name, address and the description its marketplace gives. */
export type SubType = { key: string; label: string; words: RegExp };

const w = (...parts: string[]) => new RegExp(`(?:^|[^a-z])(?:${parts.join("|")})(?=$|[^a-z])`, "i");

export const BIZ_TYPES: BizType[] = [
  { key: "gardening", label: "Gardening & landscaping", words: w("gardens?", "gardening", "gardener", "landscap\\w*", "lawns?", "plants?", "nursery", "greenhouse", "florists?", "flowers?", "floral", "floris"), hint: "Gardeners, landscapers, plant nurseries, florists" },
  { key: "agriculture", label: "Farming & agriculture", words: w("agri\\w*", "farms?", "farming", "farmers?", "organic", "harvest", "crops?", "dairy", "agro\\w*"), hint: "Farms, organic produce, agri businesses" },
  { key: "cleaning", label: "Cleaning services", words: w("cleaning", "cleaners?", "cleanup", "maids?", "laundry", "janitorial", "housekeeping", "washing"), hint: "House cleaning, laundry, office cleaning" },
  { key: "bakery", label: "Cake shop & bakery", words: w("bak\\w*", "cakes?", "pastr\\w*", "desserts?", "patisserie", "cupcakes?", "donuts?", "sweets"), hint: "Cake shops, bakeries, dessert bars" },
  { key: "cafe", label: "Café & coffee shop", words: w("caf[eé]s?", "coffee", "espresso", "tea", "teahouse", "brew\\w*", "latte", "roast\\w*"), hint: "Cafés, coffee shops, tea rooms" },
  { key: "restaurant", label: "Restaurant & food", words: w("restaurants?", "food", "kitchen", "bistro", "pizza\\w*", "burgers?", "sushi", "grill", "dine", "dining", "menu", "chef"), groups: ["restaurant"], hint: "Restaurants, takeaways, catering" },
  { key: "tailor", label: "Tailor & fashion design", words: w("tailor\\w*", "fashion", "boutique", "apparel", "clothing", "stitch\\w*", "sewing", "couture", "atelier", "garments?", "wear"), hint: "Tailors, fashion designers, boutiques" },
  { key: "salon", label: "Salon, spa & beauty", words: w("salons?", "spa", "beauty", "barbers?", "barbershop", "hair\\w*", "nails?", "makeup", "lashes", "skincare", "cosmetics?", "medspa"), hint: "Hair salons, barbers, spas, beauty" },
  { key: "fitness", label: "Gym, yoga & fitness", words: w("gym\\w*", "fitness", "yoga", "pilates", "crossfit", "trainers?", "workout", "boxing", "martial", "sports?"), hint: "Gyms, yoga studios, personal trainers" },
  { key: "health", label: "Doctor, dentist & clinic", words: w("dental", "dentists?", "clinics?", "doctors?", "medical", "health\\w*", "hospital", "therapy", "therapist", "physio\\w*", "care"), groups: ["health"], hint: "Clinics, dentists, therapists" },
  { key: "homeservice", label: "Plumber, electrician & repairs", words: w("plumb\\w*", "electric\\w*", "handyman", "roof\\w*", "hvac", "repairs?", "renovat\\w*", "construct\\w*", "builders?", "painting", "contractors?"), hint: "Plumbers, electricians, builders, roofers" },
  { key: "auto", label: "Car service & garage", words: w("cars?", "auto\\w*", "garage", "mechanics?", "detailing", "motors?", "tyres?", "tires?", "vehicles?"), hint: "Garages, car wash, detailing, dealers" },
  { key: "pets", label: "Pets & vet", words: w("pets?", "dogs?", "cats?", "vets?", "veterinar\\w*", "grooming", "puppy", "animals?"), hint: "Vets, pet shops, grooming, dog walkers" },
  { key: "photography", label: "Photographer & video", words: w("photo\\w*", "wedding", "videograph\\w*", "film\\w*", "camera"), hint: "Photographers, wedding films, videographers" },
  { key: "podcast", label: "Podcast & broadcasting", words: w("podcasts?", "broadcast\\w*", "radio", "episodes?", "show", "talk", "voice\\w*", "narrat\\w*", "audio"), hint: "Podcasts, radio, voice artists" },
  { key: "music", label: "Music, DJ & sound mixing", words: w("music\\w*", "musicians?", "dj", "djs", "bands?", "beats?", "mix\\w*", "sound", "records?", "recording", "songs?", "concerts?", "artists?"), hint: "Musicians, DJs, sound engineers, studios" },
  { key: "church", label: "Church & faith", words: w("church\\w*", "ministry", "worship", "faith", "gospel", "parish", "mosque", "temple"), groups: ["church"], hint: "Churches, ministries, faith groups" },
  { key: "school", label: "School, tutor & courses", words: w("schools?", "kids", "kindergarten", "preschool", "tutor\\w*", "courses?", "academy", "learning", "education", "classes"), groups: ["education"], hint: "Schools, tutors, online courses" },
  { key: "realestate", label: "Real estate & property", words: w("real ?estate", "realtor", "property", "properties", "apartments?", "housing", "rentals?"), groups: ["real-estate"], hint: "Estate agents, property, rentals" },
  { key: "hotel", label: "Hotel, travel & tours", words: w("hotels?", "resorts?", "villas?", "hostel", "travel\\w*", "tours?", "trips?", "airbnb", "camping", "retreat"), groups: ["travel"], hint: "Hotels, homestays, tour operators" },
  { key: "events", label: "Events & weddings", words: w("events?", "weddings?", "party", "parties", "conference", "festival", "planners?", "venue"), groups: ["events"], hint: "Event planners, venues, weddings" },
  { key: "law", label: "Lawyer & consultant", words: w("law", "lawyers?", "legal", "attorneys?", "advocates?", "consult\\w*", "accounting", "accountants?", "tax"), hint: "Lawyers, accountants, consultants" },
  { key: "shop", label: "Online shop", words: w("shop", "store", "commerce", "ecommerce", "market"), groups: ["ecommerce"], hint: "Any shop that sells online" },
  { key: "jewellery", label: "Jewellery & gifts", words: w("jewel\\w*", "gold", "rings?", "gifts?", "handmade", "crafts?", "candles?"), hint: "Jewellers, gift shops, handmade crafts" },
  { key: "art", label: "Art gallery & artist", words: w("art", "arts", "gallery", "galleries", "artists?", "painting", "museum", "exhibit\\w*", "sculpt\\w*"), hint: "Artists, galleries, museums" },
  { key: "interior", label: "Interior & architecture", words: w("interiors?", "architect\\w*", "furniture", "decor", "design studio", "home decor"), hint: "Interior designers, architects, furniture" },
  { key: "charity", label: "Charity & non-profit", words: w("charity", "charities", "nonprofit", "non-profit", "ngo", "foundation", "donat\\w*", "volunteer\\w*"), hint: "Charities, NGOs, foundations" },
  { key: "agency", label: "Agency & studio", words: w("agency", "agencies", "studio", "creative", "marketing", "digital"), groups: ["agency"], hint: "Design, marketing and digital agencies" },
  { key: "portfolio", label: "Personal & portfolio", words: w("portfolio", "resume", "cv", "personal", "freelancer?"), groups: ["portfolio", "personal"], hint: "Freelancers, personal websites" },
  { key: "tech", label: "Software & app", words: w("saas", "app", "software", "startup", "ai", "tech"), groups: ["saas", "ai"], hint: "Apps, software, startups" },
  // more trades, so most small businesses find their own word in the list
  { key: "florist", label: "Florist & flower shop", words: w("florists?", "flowers?", "floral", "bouquets?", "blooms?", "petals?"), hint: "Flower shops, bouquets, wedding flowers" },
  { key: "catering", label: "Catering & home food", words: w("catering", "caterers?", "meals?", "tiffin", "lunch\\w*", "bbq", "barbecue", "food ?trucks?"), hint: "Caterers, meal delivery, food trucks" },
  { key: "bar", label: "Bar, pub & nightlife", words: w("bars?", "pubs?", "cocktails?", "wine\\w*", "winery", "brewery", "beer", "lounge", "nightclub", "club"), hint: "Bars, pubs, wineries, clubs" },
  { key: "dance", label: "Dance & performing arts", words: w("dance\\w*", "ballet", "theatre", "theater", "drama", "choir", "acting"), hint: "Dance schools, theatre groups, choirs" },
  { key: "tattoo", label: "Tattoo & piercing", words: w("tattoo\\w*", "piercing", "ink"), hint: "Tattoo studios, piercing" },
  { key: "kids", label: "Kids, daycare & nursery", words: w("kids?", "child\\w*", "daycare", "nursery", "preschool", "kindergarten", "baby", "toys?", "montessori"), hint: "Daycare, preschools, kids' classes, toy shops" },
  { key: "driving", label: "Driving school & taxi", words: w("driving", "driver", "taxi", "cab", "chauffeur", "limo\\w*", "rides?"), hint: "Driving schools, taxis, chauffeurs" },
  { key: "moving", label: "Moving, delivery & logistics", words: w("moving", "movers?", "logistic\\w*", "deliver\\w*", "courier", "cargo", "shipping", "freight", "transport\\w*", "trucking"), hint: "Movers, couriers, transport" },
  { key: "finance", label: "Finance, insurance & banking", words: w("financ\\w*", "insurance", "bank\\w*", "loans?", "invest\\w*", "wealth", "mortgage", "fintech", "crypto"), groups: ["finance"], hint: "Accountants, insurance, loans, advisers" },
  { key: "energy", label: "Solar & energy", words: w("solar", "energy", "renewable", "eco", "green ?tech", "power", "ev", "charging"), hint: "Solar installers, energy, EV charging" },
  { key: "security", label: "Security & CCTV", words: w("security", "cctv", "guards?", "alarm\\w*", "locksmith", "cyber\\w*"), hint: "Security guards, CCTV, locksmiths" },
  { key: "nutrition", label: "Nutrition & wellness", words: w("nutrition\\w*", "diet\\w*", "wellness", "wellbeing", "meditation", "mindful\\w*", "ayurved\\w*", "holistic", "coach\\w*"), hint: "Dietitians, wellness coaches, meditation" },
  { key: "writer", label: "Writer, blog & magazine", words: w("blogs?", "magazine", "news\\w*", "journal\\w*", "writers?", "authors?", "books?", "publish\\w*", "editorial"), groups: ["blog"], hint: "Authors, bloggers, magazines, news" },
  { key: "coworking", label: "Coworking & office space", words: w("coworking", "co-working", "workspace", "office ?space", "hub"), hint: "Coworking spaces, shared offices" },
  { key: "printing", label: "Printing & signs", words: w("print\\w*", "signs?", "signage", "stationery", "merch\\w*", "packaging"), hint: "Print shops, signs, merchandise" },
  { key: "optician", label: "Optician & pharmacy", words: w("optic\\w*", "eyewear", "glasses", "lens\\w*", "pharma\\w*", "chemist", "drugstore"), hint: "Opticians, pharmacies" },
  { key: "sports", label: "Sports club & team", words: w("football", "soccer", "cricket", "tennis", "golf", "basketball", "club", "league", "teams?", "esports?"), hint: "Sports clubs, teams, leagues" },
  { key: "manufacturing", label: "Factory & industry", words: w("factory", "industr\\w*", "manufactur\\w*", "machin\\w*", "engineering", "steel", "textile\\w*"), hint: "Manufacturers, factories, engineering" },
];

/* data/type-picks.json (scripts/sync-types.ts): templates the marketplace's own search lists for a trade AND whose own description names it, e.g.
   "Clenix", a cleaning-company template whose name alone does not say so. Re-read when the file changes. */
const PICKS_FILE = path.join(process.cwd(), "data", "type-picks.json");
let picks: { at: number; sets: Record<string, Set<string>> } | null = null;
let checked = { when: 0, at: 0 };
function picked(key: string, slug: string) {
  // the file's date is read at most once a second: this runs for every template and every type (400,000 times per page load)
  if (Date.now() - checked.when > 1000) { let at = 0; try { at = statSync(PICKS_FILE).mtimeMs; } catch { /* no file yet */ } checked = { when: Date.now(), at }; }
  const at = checked.at; if (!at) return false;
  if (!picks || picks.at !== at) { let j: Record<string, string[]> = {}; try { j = JSON.parse(readFileSync(PICKS_FILE, "utf8")); } catch { /* none */ } picks = { at, sets: Object.fromEntries(Object.entries(j).map(([k, v]) => [k, new Set(v)])) }; }
  return !!picks.sets[key]?.has(slug);
}

/** Does this template belong to the business type? Its name or address names the trade, the marketplace's search lists it for that trade, or it is in one of the type's gallery groups. */
export function inType(r: Ref, t: BizType): boolean {
  if (t.groups?.some((g) => r.categories.includes(g))) return true;
  if (picked(t.key, r.slug)) return true;
  return t.words.test(`${r.name} ${r.slug.replace(/^(wf|tf|link)-/, "").replace(/-/g, " ")}`);
}
export const typeByKey = (k: string) => BIZ_TYPES.find((t) => t.key === k) ?? null;

/** Admin dashboards and app UI kits are not websites for a business: they never count for a type. */
const NOT_A_SITE = /\b(admin|dashboard|ui kit|wordpress theme|react native|mobile app ui)\b/i;
/** inType, without admin dashboards and app kits. */
export const fitsType = (r: Ref, t: BizType) => !NOT_A_SITE.test(r.name) && inType(r, t);

/* SMALLER GROUPS INSIDE A TYPE: after "Restaurant & food", the person narrows to "Pizza" or "Indian"; after "Salon", to "Barber" or "Nails".
   A template is in a group when its own name, address or marketplace description says so. A group with no template is not shown. */
const S = (key: string, label: string, ...parts: string[]): SubType => ({ key, label, words: w(...parts) });
export const SUBS: Record<string, SubType[]> = {
  gardening: [S("landscaping", "Landscaping", "landscap\\w*"), S("lawn", "Lawn care & mowing", "lawns?", "mow\\w*", "turf"), S("nursery", "Plant nursery", "nursery", "plants?", "greenhouse"), S("florist", "Florist", "florists?", "flowers?", "floral"), S("tree", "Tree care", "trees?", "arborist")],
  agriculture: [S("farm", "Farm", "farms?", "farming", "farmers?"), S("organic", "Organic food", "organic", "fresh produce"), S("dairy", "Dairy & poultry", "dairy", "milk", "poultry", "eggs?"), S("agritech", "Agri-tech", "agritech", "agri ?tech", "smart farm\\w*")],
  cleaning: [S("home", "House cleaning", "house", "home", "residential", "maids?"), S("office", "Office & commercial", "office", "commercial"), S("laundry", "Laundry & dry cleaning", "laundry", "dry ?clean\\w*", "wash\\w*"), S("carpet", "Carpet & window", "carpets?", "windows?"), S("pest", "Pest control", "pest\\w*")],
  bakery: [S("cakes", "Cake shop", "cakes?", "cupcakes?"), S("bread", "Bakery & bread", "bak\\w*", "bread", "sourdough"), S("pastry", "Pastry & desserts", "pastr\\w*", "desserts?", "patisserie", "macarons?"), S("donut", "Donuts & sweets", "donuts?", "sweets", "candy", "chocolate\\w*"), S("icecream", "Ice cream", "ice ?cream", "gelato")],
  cafe: [S("coffee", "Coffee shop", "coffee", "espresso", "roast\\w*"), S("tea", "Tea house", "tea", "teahouse", "matcha"), S("juice", "Juice & smoothie", "juice\\w*", "smoothies?"), S("brunch", "Brunch café", "brunch", "breakfast")],
  restaurant: [S("pizza", "Pizza", "pizza\\w*"), S("burger", "Burgers & fast food", "burgers?", "fast ?food", "fries"), S("sushi", "Sushi & Asian", "sushi", "ramen", "asian", "thai", "chinese", "japanese"), S("indian", "Indian", "indian", "curry", "biryani", "tandoori"), S("italian", "Italian", "italian", "pasta", "trattoria"), S("fine", "Fine dining", "fine dining", "gourmet", "michelin"), S("grill", "Grill & BBQ", "grill", "bbq", "barbecue", "steak\\w*"), S("seafood", "Seafood", "seafood", "fish"), S("vegan", "Vegan & healthy", "vegan", "vegetarian", "healthy", "salads?")],
  tailor: [S("tailor", "Tailor & alterations", "tailor\\w*", "alteration\\w*", "stitch\\w*", "sewing"), S("boutique", "Boutique", "boutique"), S("bridal", "Bridal & ethnic wear", "bridal", "saree", "lehenga", "ethnic"), S("designer", "Fashion designer", "fashion", "designer", "couture", "atelier"), S("kids", "Kids clothing", "kids", "baby")],
  salon: [S("hair", "Hair salon", "hair\\w*"), S("barber", "Barber", "barbers?", "barbershop"), S("spa", "Spa & massage", "spa", "massage"), S("nails", "Nails", "nails?", "manicure"), S("makeup", "Makeup & bridal", "makeup", "bridal", "lashes", "brows?"), S("skin", "Skin care", "skin\\w*", "facial", "medspa", "aesthetic\\w*")],
  fitness: [S("gym", "Gym", "gym\\w*"), S("yoga", "Yoga & pilates", "yoga", "pilates"), S("trainer", "Personal trainer", "trainers?", "coach\\w*"), S("boxing", "Boxing & martial arts", "boxing", "martial", "karate", "mma", "kickbox\\w*"), S("crossfit", "CrossFit", "crossfit"), S("swim", "Swimming", "swim\\w*")],
  health: [S("dental", "Dentist", "dental", "dentists?", "teeth", "orthodont\\w*"), S("clinic", "Clinic & doctor", "clinics?", "doctors?", "medical"), S("therapy", "Therapy & counselling", "therap\\w*", "counsel\\w*", "psycholog\\w*", "mental"), S("physio", "Physio & chiro", "physio\\w*", "chiro\\w*", "rehab\\w*"), S("hospital", "Hospital", "hospital"), S("eldercare", "Elder & home care", "elder\\w*", "senior", "home care", "nursing")],
  homeservice: [S("plumber", "Plumber", "plumb\\w*"), S("electrician", "Electrician", "electric\\w*"), S("roofing", "Roofing", "roof\\w*"), S("handyman", "Handyman & repairs", "handyman", "repairs?", "fix\\w*"), S("builder", "Builder & construction", "construct\\w*", "builders?", "renovat\\w*"), S("painter", "Painter", "paint\\w*"), S("hvac", "AC & heating", "hvac", "air ?condition\\w*", "heating", "cooling")],
  auto: [S("repair", "Car repair & garage", "repairs?", "mechanics?", "garage"), S("wash", "Car wash & detailing", "wash\\w*", "detailing"), S("dealer", "Car dealer", "dealers?", "dealership"), S("rental", "Car rental", "rental", "rent"), S("bike", "Bikes & motorcycles", "bikes?", "motorcycles?", "scooters?")],
  pets: [S("vet", "Vet clinic", "vets?", "veterinar\\w*"), S("grooming", "Pet grooming", "groom\\w*"), S("petshop", "Pet shop", "shop", "store", "pet food"), S("dogs", "Dog training & walking", "dogs?", "training", "walk\\w*"), S("boarding", "Pet boarding", "boarding", "daycare")],
  photography: [S("wedding", "Wedding photography", "wedding"), S("portrait", "Portrait & family", "portraits?", "family", "newborn"), S("video", "Video & film", "video\\w*", "film\\w*", "cinema\\w*"), S("product", "Product & commercial", "product", "commercial"), S("drone", "Drone", "drone")],
  podcast: [S("podcast", "Podcast", "podcasts?", "episodes?"), S("radio", "Radio station", "radio", "fm"), S("voice", "Voice-over artist", "voice\\w*", "narrat\\w*"), S("show", "Talk show", "talk", "show")],
  music: [S("musician", "Musician & band", "musicians?", "bands?", "singers?"), S("dj", "DJ", "dj", "djs"), S("studio", "Recording & mixing studio", "studio", "record\\w*", "mix\\w*", "mastering"), S("label", "Record label", "label", "records"), S("school", "Music school", "lessons?", "school", "academy")],
  church: [S("church", "Church", "church\\w*"), S("ministry", "Ministry", "ministry", "worship", "gospel"), S("mosque", "Mosque", "mosque", "islamic"), S("temple", "Temple", "temple")],
  school: [S("preschool", "Preschool & kindergarten", "preschool", "kindergarten", "kids"), S("school", "School", "schools?"), S("tutor", "Tutor & coaching", "tutor\\w*", "coaching"), S("online", "Online courses", "courses?", "online", "lms", "learning"), S("university", "College & university", "college", "university", "campus")],
  realestate: [S("agent", "Estate agent", "agents?", "realtor", "agency"), S("rental", "Rentals & apartments", "rentals?", "apartments?", "rent"), S("luxury", "Luxury homes", "luxury", "villas?", "mansion"), S("commercial", "Commercial property", "commercial", "office"), S("builder", "Property developer", "developers?", "developments?", "construction")],
  hotel: [S("hotel", "Hotel & resort", "hotels?", "resorts?"), S("homestay", "Homestay & villa", "villas?", "homestay", "airbnb", "cabins?"), S("tours", "Tours & travel agency", "tours?", "travel", "trips?"), S("camping", "Camping & adventure", "camping", "adventure", "hiking", "safari")],
  events: [S("wedding", "Wedding planner", "weddings?", "bridal"), S("venue", "Event venue", "venue", "hall"), S("conference", "Conference", "conference", "summit", "meetup"), S("festival", "Festival & party", "festival", "party", "parties", "concert")],
  law: [S("lawyer", "Lawyer & law firm", "law", "lawyers?", "legal", "attorneys?"), S("accounting", "Accountant & tax", "accounting", "accountants?", "tax", "bookkeeping"), S("consulting", "Consultant", "consult\\w*", "advis\\w*")],
  shop: [S("fashion", "Clothes", "fashion", "clothing", "apparel"), S("electronics", "Electronics", "electronics", "gadgets?"), S("grocery", "Grocery", "grocery", "supermarket"), S("furniture", "Furniture & home", "furniture", "homeware"), S("beauty", "Beauty products", "beauty", "cosmetics?", "skincare"), S("books", "Books", "books?", "bookstore")],
  jewellery: [S("jewellery", "Jewellery", "jewel\\w*", "gold", "rings?", "diamonds?"), S("gifts", "Gift shop", "gifts?"), S("handmade", "Handmade & crafts", "handmade", "crafts?", "pottery", "candles?")],
  art: [S("artist", "Artist", "artists?", "painter", "painting"), S("gallery", "Art gallery", "gallery", "galleries"), S("museum", "Museum", "museum", "exhibit\\w*"), S("sculpture", "Sculpture & craft", "sculpt\\w*", "ceramic\\w*", "pottery")],
  interior: [S("interior", "Interior designer", "interiors?"), S("architect", "Architect", "architect\\w*"), S("furniture", "Furniture", "furniture"), S("decor", "Home decor", "decor")],
  charity: [S("charity", "Charity", "charity", "charities", "donat\\w*"), S("ngo", "NGO & foundation", "ngo", "foundation", "nonprofit"), S("volunteer", "Volunteers", "volunteer\\w*")],
  bar: [S("bar", "Bar & cocktails", "bars?", "cocktails?", "lounge"), S("pub", "Pub & beer", "pubs?", "beer", "brewery"), S("wine", "Wine & winery", "wine\\w*", "winery", "vineyard"), S("club", "Nightclub", "nightclub")],
  kids: [S("daycare", "Daycare", "daycare", "child ?care"), S("preschool", "Preschool", "preschool", "kindergarten", "montessori", "nursery"), S("toys", "Toy shop", "toys?"), S("classes", "Kids classes", "classes", "camps?", "activities")],
  moving: [S("movers", "Movers & packers", "moving", "movers?", "packers?"), S("courier", "Courier & delivery", "courier", "deliver\\w*"), S("logistics", "Logistics & freight", "logistic\\w*", "freight", "cargo", "shipping", "trucking")],
  finance: [S("insurance", "Insurance", "insurance"), S("bank", "Bank & loans", "bank\\w*", "loans?", "mortgage"), S("invest", "Investment & wealth", "invest\\w*", "wealth", "trading"), S("crypto", "Crypto", "crypto\\w*", "blockchain", "web3")],
  writer: [S("blog", "Blog", "blogs?"), S("magazine", "Magazine & news", "magazine", "news\\w*", "journal\\w*"), S("author", "Author & books", "authors?", "books?", "writers?")],
  nutrition: [S("diet", "Dietitian & nutrition", "nutrition\\w*", "diet\\w*"), S("wellness", "Wellness & retreat", "wellness", "wellbeing", "retreat"), S("meditation", "Meditation & mindfulness", "meditation", "mindful\\w*"), S("coach", "Life & health coach", "coach\\w*")],
};
/** The template's own words: name, address and marketplace description. */
const ownText = (r: Ref) => `${r.name} ${r.slug.replace(/^(wf|tf|link)-/, "").replace(/-/g, " ")} ${r.description}`;
export const inSub = (r: Ref, s: SubType) => s.words.test(ownText(r));
