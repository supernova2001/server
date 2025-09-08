const mongoose = require('mongoose');
const Item = require('../models/Item');
require('dotenv').config();

const sampleItems = [
  {
    name: "Samsung Galaxy S24 Ultra",
    description: "Latest flagship smartphone with advanced camera system, S Pen, and powerful performance. Features a 6.8-inch Dynamic AMOLED display and titanium construction.",
    price: 1199.99,
    image: "https://images.samsung.com/us/smartphones/galaxy-s24-ultra/images/galaxy-s24-ultra-highlights-kv.jpg",
    category: "Electronics",
    inStock: true,
    rating: 4.8,
    reviews: 1250
  },
  {
    name: "Apple MacBook Pro 16-inch",
    description: "Professional laptop with M3 Pro chip, 16GB RAM, and 512GB SSD. Perfect for creative professionals and developers.",
    price: 2499.99,
    image: "https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/mbp16-spacegray-select-202310?wid=904&hei=840&fmt=jpeg&qlt=90&.v=1697230830200",
    category: "Electronics",
    inStock: true,
    rating: 4.9,
    reviews: 890
  },
  {
    name: "Nike Air Max 270",
    description: "Comfortable running shoes with Max Air cushioning and breathable mesh upper. Perfect for daily wear and light exercise.",
    price: 150.00,
    image: "https://static.nike.com/a/images/t_PDP_1728_v1/f_auto,q_auto:eco/b7d9211c-26e7-431a-ac24-b0540fb3c00f/air-max-270-mens-shoes-KkLcGR.png",
    category: "Fashion",
    inStock: true,
    rating: 4.5,
    reviews: 2100
  },
  {
    name: "Instant Pot Duo 7-in-1",
    description: "7-quart electric pressure cooker that replaces 7 kitchen appliances. Cook rice, steam, slow cook, and more with one device.",
    price: 99.95,
    image: "https://m.media-amazon.com/images/I/71hHdGQZxmL._AC_SL1500_.jpg",
    category: "Home & Kitchen",
    inStock: true,
    rating: 4.7,
    reviews: 3200
  },
  {
    name: "Sony WH-1000XM5 Headphones",
    description: "Industry-leading noise canceling wireless headphones with 30-hour battery life and crystal clear hands-free calling.",
    price: 399.99,
    image: "https://m.media-amazon.com/images/I/71SUj2jKoEL._AC_SL1500_.jpg",
    category: "Electronics",
    inStock: true,
    rating: 4.6,
    reviews: 1800
  },
  {
    name: "KitchenAid Stand Mixer",
    description: "5-quart stand mixer with 10 speeds and multiple attachments. Perfect for baking bread, mixing dough, and whipping cream.",
    price: 329.99,
    image: "https://m.media-amazon.com/images/I/81KqBw2x8EL._AC_SL1500_.jpg",
    category: "Home & Kitchen",
    inStock: false,
    rating: 4.8,
    reviews: 4500
  },
  {
    name: "Adidas Ultraboost 22",
    description: "Running shoes with responsive Boost midsole and Primeknit+ upper. Designed for maximum energy return and comfort.",
    price: 180.00,
    image: "https://assets.adidas.com/images/h_840,f_auto,q_auto,fl_lossy,c_fill,g_auto/fbaf991a78bc4896a3e9ad7800abcec6_9366/Ultraboost_22_Shoes_Black_GZ0127_01_standard.jpg",
    category: "Fashion",
    inStock: true,
    rating: 4.4,
    reviews: 1200
  },
  {
    name: "Dyson V15 Detect Vacuum",
    description: "Cordless vacuum with laser dust detection and powerful suction. Up to 60 minutes of runtime and advanced filtration.",
    price: 749.99,
    image: "https://dyson-h.assetsdysoncdn.com/is/image/dysonprod/dyson-v15-detect-cordless-vacuum-363353-01",
    category: "Home & Kitchen",
    inStock: true,
    rating: 4.7,
    reviews: 950
  },
  {
    name: "Levi's 501 Original Jeans",
    description: "Classic straight-fit jeans made from 100% cotton denim. Timeless style that never goes out of fashion.",
    price: 89.50,
    image: "https://lsco.scene7.com/is/image/lsco/Levi%27s/lsco/005010100-dynamic.jpg",
    category: "Fashion",
    inStock: true,
    rating: 4.3,
    reviews: 2800
  },
  {
    name: "iPad Pro 12.9-inch",
    description: "Professional tablet with M2 chip, Liquid Retina XDR display, and Apple Pencil support. Perfect for creative work and productivity.",
    price: 1099.99,
    image: "https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/ipad-pro-12-select-wifi-spacegray-202210?wid=940&hei=1112&fmt=p-jpg&qlt=95&.v=1664411202794",
    category: "Electronics",
    inStock: true,
    rating: 4.8,
    reviews: 1100
  },
  {
    name: "Nespresso Vertuo Coffee Machine",
    description: "Single-serve coffee machine that brews both coffee and espresso. Includes welcome set with 12 coffee capsules.",
    price: 199.99,
    image: "https://www.nespresso.com/shared_res/mos/free_html/vertuo/vertuo-next/vertuo-next-machines/vertuo-next-deluxe-silver/vertuo-next-deluxe-silver.png",
    category: "Home & Kitchen",
    inStock: true,
    rating: 4.5,
    reviews: 1600
  },
  {
    name: "Patagonia Better Sweater Fleece",
    description: "Sustainable fleece jacket made from recycled polyester. Warm, comfortable, and environmentally conscious.",
    price: 99.00,
    image: "https://www.patagonia.com/dw/image/v2/BDJB_PRD/on/demandware.static/-/Sites-patagonia-master/default/dw8a8b8b8b/images/hi-res/25500_NAVY_1.jpg",
    category: "Fashion",
    inStock: false,
    rating: 4.6,
    reviews: 800
  },
  {
    name: "Dell XPS 13 Laptop",
    description: "Ultra-thin laptop with 13.4-inch InfinityEdge display, Intel Core i7 processor, and 16GB RAM. Perfect for professionals on the go.",
    price: 1299.99,
    image: "https://i.dell.com/is/image/DellContent/content/dam/ss2/product-images/dell-client-products/notebooks/xps-notebooks/xps-13-9320/media-gallery/notebook-xps-13-9320-ntb-gallery-1.psd",
    category: "Electronics",
    inStock: true,
    rating: 4.4,
    reviews: 750
  },
  {
    name: "All-Clad Stainless Steel Cookware Set",
    description: "10-piece cookware set with tri-ply construction for even heat distribution. Professional-grade cookware for home chefs.",
    price: 399.99,
    image: "https://www.all-clad.com/dw/image/v2/AAJB_PRD/on/demandware.static/-/Sites-all-clad-master-catalog/default/dw8a8b8b8b/images/hi-res/4202-10pc-set-1.jpg",
    category: "Home & Kitchen",
    inStock: true,
    rating: 4.9,
    reviews: 2200
  },
  {
    name: "Converse Chuck Taylor All Star",
    description: "Classic canvas sneakers that never go out of style. Available in multiple colors and perfect for casual wear.",
    price: 65.00,
    image: "https://www.converse.com/dw/image/v2/BCZC_PRD/on/demandware.static/-/Sites-cnv-master-catalog/default/dw8a8b8b8b/images/hi-res/162050C_1H.jpg",
    category: "Fashion",
    inStock: true,
    rating: 4.2,
    reviews: 3500
  }
];

const seedDatabase = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb+srv://janakiramrvk_db_user:j3O9dxeEOquBt49z@cluster0.cxi2cdi.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0');
    console.log('Connected to MongoDB');

    // Clear existing items
    await Item.deleteMany({});
    console.log('Cleared existing items');

    // Insert sample items
    await Item.insertMany(sampleItems);
    console.log(`Inserted ${sampleItems.length} sample items`);

    console.log('Database seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

seedDatabase();
