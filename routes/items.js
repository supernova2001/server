const express = require('express');
const router = express.Router();
const Item = require('../models/Item');
const { body, validationResult } = require('express-validator');
const Fuse = require('fuse.js');

// GET /api/items - Get all items with pagination and sorting
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const sortBy = req.query.sortBy || 'relevance';
    const skip = (page - 1) * limit;

    // Determine sort order
    let sortOrder = {};
    switch (sortBy) {
      case 'price-low':
        sortOrder = { price: 1 };
        break;
      case 'price-high':
        sortOrder = { price: -1 };
        break;
      case 'name':
        sortOrder = { name: 1 };
        break;
      case 'newest':
        sortOrder = { createdAt: -1 };
        break;
      case 'relevance':
      default:
        sortOrder = { name: 1 };
        break;
    }

    const items = await Item.find()
      .sort(sortOrder)
      .skip(skip)
      .limit(limit);

    const total = await Item.countDocuments();
    const totalPages = Math.ceil(total / limit);

    res.json({
      items,
      pagination: {
        currentPage: page,
        totalPages,
        totalItems: total,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      },
      sortBy
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/items/search - Search items with fuzzy search and advanced filtering
router.get('/search', async (req, res) => {
  try {
    const { 
      q, 
      page = 1, 
      limit = 10, 
      category, 
      priceRange, 
      inStock, 
      sortBy = 'relevance' 
    } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Build base filter query (non-text filters)
    let filterQuery = {};

    // Apply filters
    if (category) {
      filterQuery.category = { $regex: category, $options: 'i' };
    }

    if (priceRange) {
      switch (priceRange) {
        case 'under-25':
          filterQuery.price = { $lt: 25 };
          break;
        case 'under-50':
          filterQuery.price = { $lt: 50 };
          break;
        case 'under-100':
          filterQuery.price = { $lt: 100 };
          break;
        case 'under-200':
          filterQuery.price = { $lt: 200 };
          break;
        case 'under-500':
          filterQuery.price = { $lt: 500 };
          break;
        case '25-50':
          filterQuery.price = { $gte: 25, $lt: 50 };
          break;
        case '50-100':
          filterQuery.price = { $gte: 50, $lt: 100 };
          break;
        case '100-200':
          filterQuery.price = { $gte: 100, $lt: 200 };
          break;
        case '200-500':
          filterQuery.price = { $gte: 200, $lt: 500 };
          break;
        case 'over-500':
          filterQuery.price = { $gte: 500 };
          break;
      }
    }

    if (inStock === 'true') {
      filterQuery.inStock = true;
    }

    // Get all items that match the filters first
    let allItems = await Item.find(filterQuery);

    let items = [];
    let total = 0;

    if (q && q.trim() !== '') {
      // Configure Fuse.js for fuzzy search
      const fuseOptions = {
        keys: [
          { name: 'name', weight: 0.4 },
          { name: 'description', weight: 0.3 },
          { name: 'category', weight: 0.2 },
          { name: 'imageName', weight: 0.1 }
        ],
        threshold: 0.4, // Lower threshold = more strict matching
        includeScore: true,
        includeMatches: true,
        minMatchCharLength: 2,
        ignoreLocation: true,
        findAllMatches: true
      };

      // Check if the search query is a number for price search
      const numericValue = parseFloat(q);
      if (!isNaN(numericValue)) {
        // Add price-based results
        const priceResults = allItems.filter(item => {
          const exactMatch = item.price === numericValue;
          const rangeMatch = Math.abs(item.price - numericValue) <= 50;
          return exactMatch || rangeMatch;
        });
        
        // Add price results with high relevance
        priceResults.forEach(item => {
          item._fuseScore = 0.1; // High relevance for price matches
        });
      }

      // Perform fuzzy search
      const fuse = new Fuse(allItems, fuseOptions);
      const searchResults = fuse.search(q);

      // Combine price results with fuzzy search results
      const allResults = [...allItems.filter(item => item._fuseScore), ...searchResults.map(result => result.item)];
      
      // Remove duplicates and sort by relevance
      const uniqueResults = allResults.filter((item, index, self) => 
        index === self.findIndex(t => t._id.toString() === item._id.toString())
      );

      // Sort by relevance (lower score = better match)
      uniqueResults.sort((a, b) => {
        const scoreA = a._fuseScore || 1;
        const scoreB = b._fuseScore || 1;
        return scoreA - scoreB;
      });

      total = uniqueResults.length;
      items = uniqueResults.slice(skip, skip + parseInt(limit));
    } else {
      // No text search, just apply sorting to filtered results
      let sortOrder = {};
      switch (sortBy) {
        case 'price-low':
          sortOrder = { price: 1 };
          break;
        case 'price-high':
          sortOrder = { price: -1 };
          break;
        case 'name':
          sortOrder = { name: 1 };
          break;
        case 'newest':
          sortOrder = { createdAt: -1 };
          break;
        case 'relevance':
        default:
          sortOrder = { name: 1 };
          break;
      }

      // Apply sorting
      allItems.sort((a, b) => {
        switch (sortBy) {
          case 'price-low':
            return a.price - b.price;
          case 'price-high':
            return b.price - a.price;
          case 'name':
            return a.name.localeCompare(b.name);
          case 'newest':
            return new Date(b.createdAt) - new Date(a.createdAt);
          default:
            return a.name.localeCompare(b.name);
        }
      });

      total = allItems.length;
      items = allItems.slice(skip, skip + parseInt(limit));
    }

    const totalPages = Math.ceil(total / parseInt(limit));

    res.json({
      items,
      pagination: {
        currentPage: parseInt(page),
        totalPages,
        totalItems: total,
        hasNextPage: parseInt(page) < totalPages,
        hasPrevPage: parseInt(page) > 1
      },
      filters: {
        category,
        priceRange,
        inStock: inStock === 'true'
      },
      sortBy
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/items - Create new item
router.post('/', [
  body('name').trim().isLength({ min: 1, max: 100 }).withMessage('Name is required and must be less than 100 characters'),
  body('description').trim().isLength({ min: 1 }).withMessage('Description is required'),
  body('price').isNumeric().withMessage('Price must be a number'),
  body('image').trim().isURL().withMessage('Image must be a valid URL'),
  body('category').trim().isLength({ min: 1, max: 50 }).withMessage('Category is required and must be less than 50 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const item = new Item(req.body);
    await item.save();
    res.status(201).json(item);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/items/:id - Update item
router.put('/:id', [
  body('name').optional().trim().isLength({ min: 1, max: 100 }).withMessage('Name must be less than 100 characters'),
  body('description').optional().trim().isLength({ min: 1 }).withMessage('Description must not be empty'),
  body('price').optional().isNumeric().withMessage('Price must be a number'),
  body('image').optional().trim().isURL().withMessage('Image must be a valid URL'),
  body('category').optional().trim().isLength({ min: 1, max: 50 }).withMessage('Category must be less than 50 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const item = await Item.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }

    res.json(item);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/items/:id - Delete item
router.delete('/:id', async (req, res) => {
  try {
    const item = await Item.findByIdAndDelete(req.params.id);
    
    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }

    res.json({ message: 'Item deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/items/all - Get all items (for similarity search)
router.get('/all', async (req, res) => {
  try {
    const items = await Item.find().select('-__v');
    res.json({ items });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/items/:id - Get single item
router.get('/:id', async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    
    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }

    res.json(item);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/items/upload - Upload multiple items
router.post('/upload', [
  body('items').isArray().withMessage('Items must be an array'),
  body('items.*.name').trim().isLength({ min: 1, max: 100 }).withMessage('Each item must have a name'),
  body('items.*.description').trim().isLength({ min: 1 }).withMessage('Each item must have a description'),
  body('items.*.price').isNumeric().withMessage('Each item must have a valid price'),
  body('items.*.image').trim().isURL().withMessage('Each item must have a valid image URL'),
  body('items.*.category').trim().isLength({ min: 1, max: 50 }).withMessage('Each item must have a category')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { items } = req.body;
    
    // Insert new items (append to existing items)
    const insertedItems = await Item.insertMany(items);
    
    res.status(201).json({
      message: `Successfully uploaded ${insertedItems.length} items`,
      count: insertedItems.length,
      items: insertedItems
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/items/clear - Clear all items
router.delete('/clear', async (req, res) => {
  try {
    await Item.deleteMany({});
    res.json({ message: 'All items cleared successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/items/seed - Seed database with sample data
router.post('/seed', async (req, res) => {
  try {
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
      }
    ];

    // Clear existing items
    await Item.deleteMany({});
    
    // Insert sample items
    const insertedItems = await Item.insertMany(sampleItems);
    
    res.status(201).json({
      message: `Successfully seeded database with ${insertedItems.length} sample items`,
      count: insertedItems.length
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/items/:id - Update an item
router.put('/:id', [
  body('name').notEmpty().withMessage('Name is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('price').isNumeric().withMessage('Price must be a number'),
  body('category').notEmpty().withMessage('Category is required'),
  body('inStock').isBoolean().withMessage('InStock must be a boolean')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const updateData = req.body;

    const item = await Item.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }

    res.json({
      message: 'Item updated successfully',
      item
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/items/:id - Delete an item
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const item = await Item.findByIdAndDelete(id);

    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }

    res.json({
      message: 'Item deleted successfully',
      item
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
