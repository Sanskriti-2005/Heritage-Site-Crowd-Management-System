
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  PrismaClient,
  SiteCategory,
} from "../src/generated/prisma/client";
import { allDestinations } from "../src/data/all-destinations";

const directUrl = process.env.DIRECT_URL;

if (!directUrl) {
  throw new Error("Missing DIRECT_URL in environment variables.");
}

const adapter = new PrismaPg({
  connectionString: directUrl,
});

const prisma = new PrismaClient({ adapter });

const coordinates: Record<string, [number, number]> = {
  "red-fort": [28.6562, 77.2410],
  "mysore-palace": [12.3052, 76.6552],
  "ajanta-caves": [20.5519, 75.7033],
  "hawa-mahal": [26.9239, 75.8267],
  "qutub-minar": [28.5245, 77.1855],
  "konark-sun-temple": [19.8876, 86.0945],
  "amber-fort": [26.9855, 75.8513],
  "mehrangarh-fort": [26.2971, 73.0189],
  "agra-fort": [27.1795, 78.0211],
  "brihadeeswarar-temple": [10.7828, 79.1318],
  "ellora-caves": [20.0268, 75.1790],
  "india-gate": [28.6129, 77.2295],
  "taj-mahal": [27.1751, 78.0421],
  "fatehpur-sikri": [27.0945, 77.6679],
  "humayuns-tomb": [28.5933, 77.2507],
  "sanchi-stupa": [23.4793, 77.7397],
  "khajuraho-temples": [24.8527, 79.9199],
  "elephanta-caves": [18.9633, 72.9315],
  "shore-temple": [12.6161, 80.1995],
  "rani-ki-vav": [23.8589, 72.1019],
};

function getCategory(category: string): SiteCategory {
  switch (category.toLowerCase()) {
    case "forts":
      return SiteCategory.FORT;
    case "palaces":
      return SiteCategory.PALACE;
    case "temples":
      return SiteCategory.TEMPLE;
    case "monuments":
      return SiteCategory.MONUMENT;
    default:
      return SiteCategory.OTHER;
  }
}

function createSlug(name: string) {
  return name
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function seedSites() {
  console.log("Starting HeritageFlow destination seeding...");

  for (const destination of allDestinations) {
    const slug = createSlug(destination.name);
    const location = coordinates[slug];

    if (!location) {
      throw new Error(`Coordinates missing for ${destination.name}`);
    }

    const [latitude, longitude] = location;
    const image = destination.image || null;

    const site = await prisma.heritageSite.upsert({
      where: { slug },

      // Preserve existing operational settings and relationships.
      update: {
        name: destination.name,
        category: getCategory(destination.category),
        description: destination.description,
        coverImage: image,
        images: image ? [image] : [],
      },

      create: {
        name: destination.name,
        slug,
        category: getCategory(destination.category),
        description: destination.description,
        address: `${destination.name}, ${destination.location}`,
        city: destination.location,
        state: destination.state,
        country: "India",
        latitude,
        longitude,
        coverImage: image,
        images: image ? [image] : [],
        openingTime: "09:00",
        closingTime: "17:00",
        closedDays: [],
        maxCapacity: 1000,
      },
    });

    console.log(`Configured: ${site.name}`);
  }

  console.log("All 20 destinations have been configured.");
}

seedSites()
  .catch((error) => {
    console.error("Destination seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
