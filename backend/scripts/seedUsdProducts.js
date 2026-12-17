const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const mongoose = require("mongoose");
const { cloudinary } = require("../config/cloudinary");
const Product = require("../models/Product");
const Vendor = require("../models/Vendor");

const MONGO_URI = process.env.MONGO_URI || process.env.ATLAS_URI || "mongodb://127.0.0.1:27017/oscpets";
const BRAND_DIR = path.resolve(__dirname, "../../frontend/public/brand");

const CATALOG = [
  // Food (4)
  {
    name: "Premium Natural Dry Dog Food – 15 lb",
    category: "Food",
    price: 34.99,
    stock: 40,
    imgFile: "product-0.webp",
    description:
      "Complete balanced nutrition crafted with real deboned chicken, brown rice, omega fatty acids, and essential vitamins to support lean muscle and a glossy coat.",
  },
  {
    name: "Crunchy Peanut Butter & Oats Dog Treats – 16 oz",
    category: "Food",
    price: 11.99,
    stock: 60,
    imgFile: "product-7.webp",
    description:
      "Oven-baked natural dog biscuits made with real peanut butter, rolled oats, and flaxseed. No artificial colors, flavors, or preservatives.",
  },
  {
    name: "Grain-Free Salmon & Chicken Cat Kibble – 7 lb",
    category: "Food",
    price: 26.99,
    stock: 35,
    imgFile: "product-10.webp",
    description:
      "High-protein indoor cat formula enriched with taurine, omega-3s, and prebiotic fiber for healthy digestion and hairball control.",
  },
  {
    name: "Freeze-Dried Chicken Training Treats – 8 oz",
    category: "Food",
    price: 14.99,
    stock: 50,
    imgFile: "product-11.webp",
    description:
      "Single-ingredient 100% pure freeze-dried chicken breast bites—bite-sized, low-calorie rewards ideal for obedience training.",
  },

  // Toys (3)
  {
    name: "Interactive Feather & Catnip Cat Toy Set",
    category: "Toys",
    price: 12.99,
    stock: 55,
    imgFile: "product-1.webp",
    description:
      "Engaging feather teaser wand and organic catnip mice designed to stimulate natural hunting instincts and daily indoor exercise.",
  },
  {
    name: "Heavy-Duty Rubber Chew & Fetch Ball for Dogs",
    category: "Toys",
    price: 14.49,
    stock: 48,
    imgFile: "product-12.webp",
    description:
      "Ultra-durable, puncture-resistant natural rubber ball built for aggressive chewers, bouncy fetch games, and dental gum massage.",
  },
  {
    name: "Plush Squeaky Tug Rope & Bone Toy",
    category: "Toys",
    price: 16.99,
    stock: 42,
    imgFile: "product-13.webp",
    description:
      "Reinforced cotton rope and soft plush squeaker combo for interactive tug-of-war play and cozy cuddling.",
  },

  // Accessories (5)
  {
    name: "Reflective Nylon Dog Leash & Padded Collar Set",
    category: "Accessories",
    price: 19.99,
    stock: 45,
    imgFile: "product-2.webp",
    description:
      "6-foot heavy-duty reflective walking leash with neoprene-padded handle and matching quick-release adjustable collar for safe night walks.",
  },
  {
    name: "Starter Glass Aquarium Kit with LED Filter – 10 Gal",
    category: "Accessories",
    price: 64.99,
    stock: 18,
    imgFile: "product-3.webp",
    description:
      "Crystal-clear 10-gallon freshwater aquarium complete with quiet cascade filter, energy-efficient LED hood, and water conditioner.",
  },
  {
    name: "Ventilated Travel Pet Crate & Airline Carrier",
    category: "Accessories",
    price: 49.99,
    stock: 25,
    imgFile: "product-5.webp",
    description:
      "Sturdy 360-degree ventilated hard-shell travel carrier with secure steel-wire door latch and ergonomic top carry handle.",
  },
  {
    name: "Orthopedic Washable Memory Foam Pet Bed – Large",
    category: "Accessories",
    price: 44.99,
    stock: 30,
    imgFile: "product-6.webp",
    description:
      "Supportive egg-crate orthopedic memory foam bed with bolstered edges, non-slip bottom, and machine-washable zippered plush cover.",
  },
  {
    name: "Odor-Control Clumping Cat Litter & Scoop Kit",
    category: "Accessories",
    price: 22.99,
    stock: 38,
    imgFile: "product-8.webp",
    description:
      "99% dust-free fast-clumping natural clay cat litter with activated charcoal odor lock and durable stainless-steel sifting scoop.",
  },

  // Grooming (2)
  {
    name: "Deshedding Brush & Gentle Coat Grooming Kit",
    category: "Grooming",
    price: 18.99,
    stock: 44,
    imgFile: "product-4.webp",
    description:
      "Stainless-steel self-cleaning slicker brush and undercoat deshedding comb that reduces loose shedding by up to 90% without irritating skin.",
  },
  {
    name: "Soothing Oatmeal & Aloe Pet Shampoo – 16 fl oz",
    category: "Grooming",
    price: 13.99,
    stock: 52,
    imgFile: "product-14.webp",
    description:
      "Veterinarian-formulated soap-free shampoo with colloidal oatmeal, organic aloe vera, and vitamin E to calm dry, itchy skin.",
  },

  // Health (2)
  {
    name: "Daily Multivitamin & Hip-Joint Soft Chews (90 Count)",
    category: "Health",
    price: 27.99,
    stock: 36,
    imgFile: "product-9.webp",
    description:
      "Chewable daily health supplement with glucosamine, chondroitin, MSM, and omega-3 fish oil to support mobility, skin, and heart health.",
  },
  {
    name: "Probiotic Digestive & Immune Support Supplement",
    category: "Health",
    price: 24.99,
    stock: 34,
    imgFile: "product-15.webp",
    description:
      "5-billion CFU multi-strain probiotic soft chews with pumpkin and digestive enzymes to promote gut balance and strong immunity.",
  },
];

async function main() {
  console.log("Connecting to MongoDB...");
  await mongoose.connect(MONGO_URI);
  console.log("Connected to MongoDB.");

  const vendor = await Vendor.findOne().lean();
  if (!vendor) {
    throw new Error("No Vendor document found in MongoDB to associate products with.");
  }
  console.log(`Using vendor: ${vendor.name} (${vendor._id})`);

  let inserted = 0;
  for (const item of CATALOG) {
    const filePath = path.join(BRAND_DIR, item.imgFile);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Missing image file: ${filePath}`);
    }

    const publicId = `ilp_${item.imgFile.replace(/\.[^.]+$/, "")}`;
    const cloud = await cloudinary.uploader.upload(filePath, {
      folder: "ilovepets-products",
      public_id: publicId,
      overwrite: true,
      unique_filename: false,
      resource_type: "image",
      quality: "auto",
      fetch_format: "auto",
    });

    await Product.updateOne(
      { name: item.name },
      {
        $set: {
          vendorId: vendor._id,
          name: item.name,
          description: item.description,
          category: item.category,
          price: item.price,
          stock: item.stock,
          imageUrl: cloud.secure_url,
          images: [{ url: cloud.secure_url, public_id: cloud.public_id }],
          isActive: true,
        },
      },
      { upsert: true }
    );
    inserted++;
    console.log(`[${inserted}/${CATALOG.length}] ${item.category.padEnd(11)} | $${item.price.toFixed(2).padStart(5)} | ${item.name}`);
  }

  const total = await Product.countDocuments();
  console.log(`\nDone! Total USD products in MongoDB: ${total}`);
  await mongoose.connection.close();
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
