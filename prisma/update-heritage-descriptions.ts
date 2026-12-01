/**
 * Updates only the description and history fields for existing heritage sites.
 * This script does NOT create sites or modify bookings, tickets, crowd data,
 * images, opening hours, capacity, or any other operational fields.
 *
 * Run from the project root with:
 *   npx tsx prisma/update-heritage-descriptions.ts
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const directUrl = process.env.DIRECT_URL;

if (!directUrl) {
  throw new Error("Missing DIRECT_URL in environment variables.");
}

const adapter = new PrismaPg({ connectionString: directUrl });
const prisma = new PrismaClient({ adapter });

const descriptions: Record<string, { description: string; history: string }> = {

  "red-fort": {
    description: "A UNESCO World Heritage Site in the heart of Old Delhi, the Red Fort is one of India's most recognisable monuments. Its massive red sandstone walls enclose palaces, audience halls, gardens and ceremonial spaces that reveal the scale and sophistication of Mughal imperial life. Visitors can explore landmarks such as the Lahore Gate, Diwan-i-Aam, Diwan-i-Khas and Rang Mahal, while the fort's museums offer further insight into India's past.",
    history: "Emperor Shah Jahan commissioned the Red Fort after moving his Mughal capital from Agra to Shahjahanabad. Construction began in 1638, and the fort was inaugurated in 1648. It served as the principal residence of Mughal emperors for generations and later passed through periods of Persian, Maratha and British control. On 15 August 1947, India's first Prime Minister raised the national flag here, establishing a tradition that continues each Independence Day.",
  },

  "mysore-palace": {
    description: "Mysore Palace, also known as Amba Vilas Palace, is a celebrated royal landmark in the city of Mysuru. Its Indo-Saracenic design combines Hindu, Islamic, Rajput and Gothic influences, with ornate arches, domes, towers, stained glass and richly decorated interiors. The Durbar Hall, Kalyana Mantapa and royal collections give visitors a glimpse into the ceremonies and artistic traditions of the Wadiyar court. The palace is especially striking when illuminated during the Dasara festival.",
    history: "The Wadiyar dynasty made Mysuru its capital and developed a succession of royal residences on this site. The earlier wooden palace was destroyed by fire in 1897. The present structure was designed by British architect Henry Irwin and completed in 1912 under the reign of Krishnaraja Wadiyar IV. It reflects the wealth, cultural patronage and changing architectural tastes of the Mysore kingdom in the late nineteenth and early twentieth centuries.",
  },

  "ajanta-caves": {
    description: "The Ajanta Caves are a group of rock-cut Buddhist monuments set into a horseshoe-shaped gorge in Maharashtra. The complex includes prayer halls and monasteries carved directly into the rock, along with celebrated murals, sculptures and decorative details. Their paintings portray events from the life of the Buddha and stories associated with his earlier births. The caves are admired for their artistic expression, careful composition and the remarkable preservation of ancient Indian painting traditions.",
    history: "The caves were created in two broad phases, beginning around the second century BCE and continuing with major activity in the fifth and sixth centuries CE. They developed as a Buddhist monastic and devotional centre supported by patrons, including rulers and wealthy donors. The site was largely abandoned after Buddhism declined in the region and was brought to wider attention again in 1819, when it was encountered by a British hunting party. Ajanta was inscribed on the UNESCO World Heritage List in 1983.",
  },

  "hawa-mahal": {
    description: "Hawa Mahal, or the Palace of Winds, is one of Jaipur's most distinctive landmarks. Its five-storey pink sandstone façade contains hundreds of small windows and screened balconies arranged in a delicate honeycomb pattern. These openings allowed royal women to observe street processions while maintaining the privacy required by court custom. The building's narrow passages, jharokhas and airy design make it an outstanding example of the city's architectural character.",
    history: "Hawa Mahal was commissioned in 1799 by Maharaja Sawai Pratap Singh of the Kachwaha Rajput dynasty. Architect Lal Chand Ustad is traditionally credited with its design, which is said to have drawn inspiration from the form of Krishna's crown. The palace formed part of the City Palace complex and was designed primarily as an extension through which women of the royal household could view public life and festivities without being seen.",
  },

  "qutub-minar": {
    description: "Qutub Minar rises above the Qutb complex in Delhi and is among the finest surviving examples of early Indo-Islamic architecture in India. The tapering tower is built mainly of red sandstone, with bands of inscriptions, fluting and projecting balconies that mark its storeys. The surrounding complex includes the Quwwat-ul-Islam Mosque, the Iron Pillar and other structures that document the changing architectural styles of medieval Delhi.",
    history: "Construction of the minaret was begun around 1199 by Qutb al-Din Aibak, founder of the Delhi Sultanate, and continued by his successor Iltutmish. Later rulers repaired and altered parts of the structure after damage from lightning and earthquakes. The tower is associated with the establishment of Sultanate power in northern India and has served variously as a landmark and a call-to-prayer minaret. The Qutb complex became a UNESCO World Heritage Site in 1993.",
  },

  "konark-sun-temple": {
    description: "The Konark Sun Temple is an extraordinary thirteenth-century temple on the Odisha coast, conceived as the monumental stone chariot of Surya, the Sun God. Its sculpted wheels, horses, carved figures and richly decorated stone surfaces demonstrate the skill of the region's artisans. Although much of the original structure is no longer standing, the surviving Jagamohana and sculptural programme convey the ambition of the original design. The temple is a major achievement of Kalinga architecture.",
    history: "The temple was built during the reign of King Narasimhadeva I of the Eastern Ganga dynasty in the thirteenth century, generally dated to around 1250 CE. Its chariot form symbolises the Sun God's journey across the heavens. The complex later suffered structural damage and gradual decline, and the main sanctuary collapsed or was lost over time. Konark was inscribed as a UNESCO World Heritage Site in 1984 for its artistic and architectural significance.",
  },

  "amber-fort": {
    description: "Amber Fort stands on a hill overlooking Maota Lake near Jaipur. Built from pale yellow and pink sandstone with marble details, the complex combines Rajput planning with decorative influences from Mughal architecture. Its courtyards lead to audience halls, gateways, gardens and palace apartments. Notable spaces include the Diwan-i-Aam, Ganesh Pol and Sheesh Mahal, whose mirror work and intricate ornamentation reveal the craftsmanship of the royal workshops.",
    history: "The fort's development is closely associated with Raja Man Singh I, a Kachwaha ruler and general in the Mughal emperor Akbar's service, who began major construction in the late sixteenth century. Successive rulers expanded and embellished the complex over the following decades. Amber served as the Kachwaha capital before the court shifted to Jaipur in the eighteenth century. The fort forms part of the UNESCO-listed Hill Forts of Rajasthan, inscribed in 2013.",
  },

  "mehrangarh-fort": {
    description: "Mehrangarh Fort rises dramatically above Jodhpur from a rocky hill, with thick defensive walls enclosing palaces, courtyards and galleries. Its elevated position offers sweeping views across the city's blue-painted houses. Inside, visitors can see richly decorated spaces such as the Moti Mahal, Phool Mahal and Sheesh Mahal, as well as collections of arms, textiles, paintings and royal objects that illuminate the history of Marwar.",
    history: "Rao Jodha, the Rathore ruler who founded Jodhpur, began building Mehrangarh in 1459 after establishing his new capital. Later rulers enlarged the fort and added palaces reflecting changing tastes and political circumstances. Its architecture records centuries of Rathore rule, regional warfare, diplomacy and courtly life. The fort remains one of the most important historic landmarks of Rajasthan and continues to be maintained as a cultural institution.",
  },

  "agra-fort": {
    description: "Agra Fort is a vast red sandstone fortress on the banks of the Yamuna River, close to the Taj Mahal. Its high defensive walls surround a complex of palaces, halls, mosques and courtyards. Structures such as Jahangiri Mahal, Khas Mahal, Diwan-i-Aam and the marble audience spaces illustrate the evolution of Mughal architecture from Akbar's robust sandstone buildings to the more refined marble work of later emperors.",
    history: "Emperor Akbar began rebuilding the fort in 1565, transforming an earlier fortification into a major Mughal imperial residence and military centre. His successors, particularly Jahangir and Shah Jahan, added palaces and other structures. Shah Jahan spent the final years of his life under confinement in the fort, traditionally associated with a view of the Taj Mahal across the river. Agra Fort was inscribed on the UNESCO World Heritage List in 1983.",
  },

  "brihadeeswarar-temple": {
    description: "Brihadeeswarar Temple in Thanjavur is a monumental Shiva temple and one of the finest achievements of Chola architecture. Its vast courtyard, axial layout, sculpted Nandi and towering vimana create a powerful sense of scale and symmetry. The granite structure is known for its precise engineering, inscriptions and sculptural programme. The temple remains an active place of worship as well as an important destination for understanding South India's medieval art and architecture.",
    history: "Raja Raja Chola I commissioned the temple, which was completed around 1010 CE during the height of the Chola Empire. Known historically as Rajarajesvaram, it expressed the ruler's devotion to Shiva as well as the political and economic strength of his kingdom. Its inscriptions record gifts, land grants, temple administration and the work of musicians and dancers. The temple forms part of the UNESCO-listed Great Living Chola Temples, inscribed in 1987.",
  },

  "ellora-caves": {
    description: "Ellora is a remarkable complex of rock-cut monuments extending along a basalt escarpment in Maharashtra. Its 34 principal caves include Buddhist monasteries and prayer halls, Hindu temples and Jain sanctuaries, demonstrating the presence of multiple religious traditions in the region. The Kailasa temple, carved from a single mass of rock, is the complex's most celebrated monument and an extraordinary example of planning, sculpture and rock-cut engineering.",
    history: "The caves were excavated over several centuries, broadly from the sixth to the tenth century CE, under the patronage of different rulers and communities. Their sequence and variety reveal periods of artistic exchange and the coexistence of Buddhist, Hindu and Jain traditions. The Kailasa temple is generally associated with the Rashtrakuta ruler Krishna I in the eighth century. Ellora was inscribed on the UNESCO World Heritage List in 1983.",
  },

  "india-gate": {
    description: "India Gate is a prominent sandstone war memorial at the ceremonial heart of New Delhi. Designed as a monumental arch, it stands along the Kartavya Path axis amid landscaped lawns and broad avenues. The names inscribed on the memorial commemorate soldiers of the British Indian Army who died in the First World War and the Third Anglo-Afghan War. The site is a major public landmark and a place for remembrance and national ceremonies.",
    history: "The memorial was designed by architect Sir Edwin Lutyens and its foundation stone was laid in 1921. It was inaugurated in 1931 as the All India War Memorial. The Amar Jawan Jyoti, an eternal flame added beneath the arch in 1972, became an important symbol of remembrance for Indian soldiers. The flame was later integrated with the National War Memorial complex in 2022, while India Gate continues to stand as a historic memorial.",
  },

  "taj-mahal": {
    description: "The Taj Mahal in Agra is a white-marble mausoleum celebrated for its balanced composition, delicate inlay work and formal Mughal gardens. Its central dome, four minarets, calligraphy and symmetrical layout create one of the world's most recognisable architectural ensembles. Visitors can explore the main mausoleum, the mosque and jawab buildings, the gateway and the charbagh garden, while the changing light gives the marble different tones throughout the day.",
    history: "Mughal emperor Shah Jahan commissioned the Taj Mahal in memory of his wife Mumtaz Mahal, who died in 1631. Construction began soon after and the principal mausoleum was substantially completed by 1648, with the wider complex finished in the following years. Artisans and materials were brought from different parts of the empire and beyond. The Taj Mahal became a UNESCO World Heritage Site in 1983 and is widely regarded as a masterpiece of Mughal architecture.",
  },

  "fatehpur-sikri": {
    description: "Fatehpur Sikri is a planned Mughal city built from red sandstone on a ridge near Agra. Its carefully arranged courtyards and buildings include the Diwan-i-Khas, Panch Mahal, Jodha Bai's Palace, Jama Masjid and the monumental Buland Darwaza. The city's architecture brings together Persian, Central Asian and regional Indian elements, offering a vivid picture of imperial planning and courtly life in the sixteenth century.",
    history: "Emperor Akbar developed Fatehpur Sikri as his imperial capital in the 1570s, near the residence of the Sufi saint Salim Chishti. The city served as the Mughal capital for a relatively short period before the court moved away, commonly linked to strategic and water-supply considerations. Its buildings survived as an unusually complete record of Akbar's political vision and architectural patronage. Fatehpur Sikri was inscribed on the UNESCO World Heritage List in 1986.",
  },

  "humayuns-tomb": {
    description: "Humayun's Tomb is a landmark of Mughal garden-tomb architecture in Delhi. Set within a formal charbagh garden divided by pathways and water channels, the mausoleum combines red sandstone with white marble details. Its high central dome, arched façades and carefully proportioned chambers create an elegant composition. The surrounding complex includes other tombs and structures that help visitors understand the development of early Mughal architecture.",
    history: "The tomb was commissioned by Humayun's widow, Empress Bega Begum, after the emperor's death in 1556, and was completed in the 1570s. Persian architect Mirak Mirza Ghiyas is traditionally associated with its design. The building introduced or refined features that later became central to Mughal imperial architecture, including the garden setting and monumental double dome. It was inscribed on the UNESCO World Heritage List in 1993.",
  },

  "sanchi-stupa": {
    description: "The Buddhist monuments at Sanchi are set on a hill in Madhya Pradesh and include stupas, monasteries, temples and elaborately carved gateways. The Great Stupa is the best-known structure, with a solid hemispherical dome, a harmika and a stone umbrella symbolising spiritual authority. Its four toranas are covered with scenes from the life of the Buddha and Jataka stories, expressed through some of India's finest early stone carving.",
    history: "Emperor Ashoka commissioned the earliest core of the Great Stupa in the third century BCE, when Buddhism received strong royal support. The monument was enlarged and embellished in later centuries, particularly with the addition of its carved gateways around the first century BCE. Sanchi developed as an important Buddhist centre and preserves evidence of the religion's artistic and architectural traditions across many centuries. It became a UNESCO World Heritage Site in 1989.",
  },

  "khajuraho-temples": {
    description: "The Khajuraho Group of Monuments is renowned for its finely carved Hindu and Jain temples, built mainly from sandstone. Their elevated platforms, clustered towers and richly sculpted façades create a distinctive architectural skyline. The carvings depict deities, celestial beings, musicians, dancers, everyday activities and symbolic themes, including the celebrated erotic sculptures. The temples are admired for the technical skill and expressive detail of their sculptors.",
    history: "The temples were built mainly between the tenth and twelfth centuries under the patronage of the Chandela dynasty, which ruled parts of central India. Originally, the complex included many more temples than survive today. As political centres shifted, the site gradually became less prominent and many structures were absorbed by vegetation before being documented again in the nineteenth century. Khajuraho was inscribed on the UNESCO World Heritage List in 1986.",
  },

  "elephanta-caves": {
    description: "The Elephanta Caves are a group of rock-cut sanctuaries on Elephanta Island in Mumbai Harbour. The principal cave contains a remarkable collection of Shaiva sculptures, including the monumental three-faced image known as Trimurti or Maheshmurti, along with panels depicting episodes associated with Shiva. The sculptural programme, pillars and carved halls transform the natural rock into a dramatic sacred space.",
    history: "The caves are generally dated to the mid-first millennium CE, although their precise patronage and chronology remain debated. They developed as an important centre of Shaiva worship and reflect the artistic traditions of western India during the early medieval period. Portuguese visitors later gave the island the name Elephanta, after a large stone elephant that once stood near the landing place. The caves became a UNESCO World Heritage Site in 1987.",
  },

  "shore-temple": {
    description: "The Shore Temple at Mahabalipuram stands beside the Bay of Bengal and is one of the most recognisable monuments of the Pallava period. Its stone towers, shrines and carved details form a compact temple complex overlooking the sea. Unlike the earlier rock-cut monuments at Mahabalipuram, the Shore Temple is a structural stone temple, making it especially important in the development of South Indian temple architecture.",
    history: "The temple is generally dated to the early eighth century CE and is associated with the Pallava ruler Narasimhavarman II, also known as Rajasimha. It formed part of the Pallava port and sacred landscape at Mahabalipuram, which contains cave temples, monolithic rathas and sculpted reliefs. The Shore Temple and the wider group of monuments were inscribed on the UNESCO World Heritage List in 1984 as the Group of Monuments at Mahabalipuram.",
  },

  "rani-ki-vav": {
    description: "Rani ki Vav is an intricately carved stepwell in Patan, Gujarat, designed as a monumental descent toward an underground water source. Its multi-level galleries, pillars, stairways and hundreds of sculptural panels make it both a practical water structure and an elaborate work of sacred art. The carvings include numerous images of Vishnu and other deities, alongside figures and motifs that reflect the artistic sophistication of the Solanki period.",
    history: "The stepwell is traditionally understood to have been commissioned in the eleventh century by Queen Udayamati in memory of her husband, King Bhimdev I of the Chaulukya, or Solanki, dynasty. Over time it was buried by silt, which helped preserve much of its sculptural detail. Archaeological excavation brought the monument back into view. Rani ki Vav was inscribed on the UNESCO World Heritage List in 2014.",
  },

};

async function main() {
  console.log("Starting heritage description update...");
  let updated = 0;
  let missing = 0;

  for (const [slug, content] of Object.entries(descriptions)) {
    const result = await prisma.heritageSite.updateMany({
      where: { slug },
      data: {
        description: content.description,
        history: content.history,
      },
    });

    if (result.count === 0) {
      missing += 1;
      console.warn(`NOT FOUND: ${slug} (no record was created)`);
    } else {
      updated += result.count;
      console.log(`Updated descriptions: ${slug}`);
    }
  }

  console.log("\nUpdate finished.");
  console.log(`Records updated: ${updated}`);
  console.log(`Slugs not found: ${missing}`);
  console.log("Only description and history fields were changed.");
}

main()
  .catch((error) => {
    console.error("Heritage description update failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
