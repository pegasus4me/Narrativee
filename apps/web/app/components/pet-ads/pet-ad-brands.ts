// Brands in the public pet ad gallery (/pet-ads). Slugs must match
// apps/backend/src/pet-ad-gallery/pet-ad-brands.ts, which holds each brand's Facebook page.

/** A pet brand with its own gallery page. Notes describe the brand, never claims about its ads. */
export interface PetAdBrand {
  readonly slug: string;
  readonly name: string;
  readonly pets: "Dogs" | "Cats" | "Dogs and cats";
  readonly category: string;
  readonly about: string;
  /** Angles a smaller brand in the same category could test, as our own advice. */
  readonly anglesToTry: readonly string[];
}

export const PET_AD_BRANDS = [
  {
    slug: "the-farmers-dog",
    name: "The Farmer's Dog",
    pets: "Dogs",
    category: "Fresh dog food",
    about:
      "The Farmer's Dog sells fresh, pre-portioned dog food by subscription, delivered to the door. A premium price against kibble means its creative has to justify the cost every time.",
    anglesToTry: [
      "Before and after: a picky eater who finally finishes the bowl.",
      "Ingredients you can see, set against a scoop of kibble.",
      "Price per day instead of price per box.",
    ],
  },
  {
    slug: "chewy",
    name: "Chewy",
    pets: "Dogs and cats",
    category: "Online pet retailer",
    about:
      "Chewy is a US online pet store covering food, treats, supplies and pharmacy. As a retailer it advertises convenience, range and Autoship more than any single product.",
    anglesToTry: [
      "Never run out: subscribe-and-save shown as a calendar, not a discount.",
      "One hero product with the price and delivery promise on the image.",
      "Customer-service moments owners talk about, told as a quote.",
    ],
  },
  {
    slug: "barkbox",
    name: "BarkBox",
    pets: "Dogs",
    category: "Dog toy and treat subscription",
    about:
      "BarkBox sends a monthly themed box of dog toys and treats. The product is fun by design, so the creative can be playful in a way most pet brands can't.",
    anglesToTry: [
      "This month's theme, shown as a flat-lay of everything in the box.",
      "The dog's reaction as the headline, the box as the proof.",
      "First-box offer with a clear number on the image.",
    ],
  },
  {
    slug: "spot-and-tango",
    name: "Spot & Tango",
    pets: "Dogs",
    category: "Fresh and dry dog food",
    about:
      "Spot & Tango makes fresh dog food and a dry 'UnKibble' line, sold by subscription with plans personalized to each dog.",
    anglesToTry: [
      "A plan built for one named dog, with breed, weight and age on screen.",
      "Fresh versus dry, side by side, for owners not ready for fresh.",
      "Ingredient close-ups with one plain-language claim each.",
    ],
  },
  {
    slug: "smalls",
    name: "Smalls",
    pets: "Cats",
    category: "Fresh cat food",
    about:
      "Smalls sells fresh and freeze-dried cat food by subscription. Cat owners are a different audience from dog owners, and the brand speaks to them directly.",
    anglesToTry: [
      "Picky-cat humor: the cat that ignores everything except this bowl.",
      "Litter box, coat and energy as the proof points owners notice first.",
      "A trial box offer framed as low risk for fussy eaters.",
    ],
  },
  {
    slug: "wild-one",
    name: "Wild One",
    pets: "Dogs",
    category: "Dog accessories",
    about:
      "Wild One designs leashes, harnesses, collars and other dog gear with a strong color and design identity. The product is the visual, so photography carries the ad.",
    anglesToTry: [
      "Colorway grid: every color of one product in a single image.",
      "Kit bundles shown as one walk-ready set with a bundle price.",
      "Durability proof: the gear after a muddy month.",
    ],
  },
  {
    slug: "open-farm",
    name: "Open Farm",
    pets: "Dogs and cats",
    category: "Ethically sourced pet food",
    about:
      "Open Farm makes dog and cat food built around ingredient sourcing and traceability, sold online and in pet stores.",
    anglesToTry: [
      "Trace one ingredient from farm to bowl in a single frame.",
      "Retail availability: 'now at your local pet store' with the bag front and center.",
      "Mix-in and topper products as an easy first purchase.",
    ],
  },
  {
    slug: "petlab-co",
    name: "PetLab Co.",
    pets: "Dogs",
    category: "Dog supplements",
    about:
      "PetLab Co. sells dog supplements such as chews for joints, skin and gut health, mostly direct to consumer on subscription.",
    anglesToTry: [
      "One problem per ad: itchy skin, stiff joints or bad breath.",
      "Older dog, more energy: owner testimonial with a clear timeframe.",
      "Chew-as-treat framing for dogs that refuse pills.",
    ],
  },
  {
    slug: "native-pet",
    name: "Native Pet",
    pets: "Dogs",
    category: "Dog supplements",
    about:
      "Native Pet makes dog supplements and food toppers with short, simple ingredient lists, sold online and through retailers.",
    anglesToTry: [
      "Short ingredient list shown in full on the image.",
      "Topper poured over the dog's usual food: no switch needed.",
      "Vet or expert quote paired with one product.",
    ],
  },
  {
    slug: "jinx",
    name: "Jinx",
    pets: "Dogs",
    category: "Dog food and treats",
    about:
      "Jinx sells dog kibble, treats and chews with bold, youthful branding, online and in large retailers.",
    anglesToTry: [
      "Bag and bowl on a bright brand color with one big claim.",
      "Price comparison against premium brands, kept factual.",
      "Treat flavors as a lineup, one dog reacting to each.",
    ],
  },
] as const satisfies readonly PetAdBrand[];

/** Finds a gallery brand by its URL slug. */
export function findPetAdBrand(slug: string): PetAdBrand | undefined {
  return PET_AD_BRANDS.find((brand) => brand.slug === slug);
}
