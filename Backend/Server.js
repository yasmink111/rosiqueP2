require("dotenv").config();
const cors = require("cors");
const express = require("express");
const mysql = require("mysql");

const app = express();
app.use(cors());
app.use(express.json());

const db = mysql.createConnection({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "rosique",
  port: process.env.DB_PORT || 3306,
});

db.connect((err) => {
  if (err) {
    console.error("MySQL connection failed:", err.message);
    return;
  }
  console.log("Connected to MySQL database:", process.env.DB_NAME || "rosique");
});

// Simple RBAC middleware (checks userId and verifies admin role from DB)
function requireAdmin(req, res, next) {
  const userId = req.headers["x-user-id"] || req.body?.userId;
  if (!userId) {
    return res.status(401).json({ error: "Authentication required." });
  }

  db.query("SELECT role FROM users WHERE id = ?", [userId], (err, rows) => {
    if (err) {
      console.error("RBAC check error:", err.sqlMessage || err);
      return res.status(500).json({ error: "Authorization check failed." });
    }
    if (rows.length === 0 || rows[0].role !== "admin") {
      return res.status(403).json({ error: "Access denied. Admins only." });
    }
    next();
  });
}

// GET /api/store-data
app.get("/api/store-data", (req, res) => {
  db.query("SELECT * FROM products", (err, products) => {
    if (err) {
      console.error("Store products error:", err.sqlMessage || err);
      return res.status(500).json({ error: err.sqlMessage || "Failed to fetch products." });
    }

    const saleProducts = products.filter((p) => {
      const sp = p.sale_price ?? p.salePrice;
      return sp !== null && sp !== undefined && Number(sp) > 0;
    });

    db.query("SELECT * FROM brand_cards", (brandErr, brands) => {
      if (brandErr) {
        console.error("Brand cards error:", brandErr.sqlMessage || brandErr);
        brands = [];
      }

      db.query("SELECT * FROM productbundles", (bundleErr, bundleRows) => {
        if (bundleErr) {
          console.error("Product bundles error:", bundleErr.sqlMessage || bundleErr);
          bundleRows = [];
        }

        const buyMoreProducts = bundleRows.map((bundle) => ({
          ...bundle,
          name: bundle.NAME || bundle.name,
          isBundle: true,
        }));

        return res.json({
          products,
          brands,
          saleProducts,
          buyMoreProducts,
        });
      });
    });
  });
});

// POST /api/register
app.post("/api/register", (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: "Please fill all fields." });
  }

  db.query("SELECT id FROM users WHERE email = ?", [email], (err, existing) => {
    if (err) {
      console.error("Register check error:", err.sqlMessage || err);
      return res.status(500).json({ error: err.sqlMessage || "Registration failed." });
    }
    if (existing.length > 0) {
      return res.status(409).json({ error: "Email already registered." });
    }

    db.query(
      "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, 'user')",
      [name, email, password],
      (insertErr, result) => {
        if (insertErr) {
          console.error("Register insert error:", insertErr.sqlMessage || insertErr);
          return res.status(500).json({ error: insertErr.sqlMessage || "Registration failed." });
        }
        res.status(201).json({
          user: { id: result.insertId, name, email, role: "user" },
        });
      }
    );
  });
});

// POST /api/login
app.post("/api/login", (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: "Please fill all fields." });
  }

  db.query(
    "SELECT id, name, email, role FROM users WHERE email = ? AND password = ?",
    [email, password],
    (err, rows) => {
      if (err) {
        console.error("Login error:", err.sqlMessage || err);
        return res.status(500).json({ error: err.sqlMessage || "Login failed." });
      }
      if (rows.length === 0) {
        return res.status(401).json({ error: "Account does not exist or wrong password." });
      }
      res.json({ user: rows[0] });
    }
  );
});

// POST /api/contact
app.post("/api/contact", (req, res) => {
  const { name, email, subject, message } = req.body || {};
  if (!name || !email || !subject || !message) {
    return res.status(400).json({ error: "Please fill all fields." });
  }

  db.query(
    "INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)",
    [name, email, subject, message],
    (err) => {
      if (err) {
        console.error("Contact error:", err.sqlMessage || err);
        return res.status(500).json({ error: err.sqlMessage || "Failed to send message." });
      }
      res.status(201).json({ message: "Message sent successfully!" });
    }
  );
});

// POST /api/orders
app.post("/api/orders", (req, res) => {
  const { userId, total, items } = req.body || {};
  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Cart items are required." });
  }

  db.query(
    "INSERT INTO orders (user_id, total) VALUES (?, ?)",
    [userId || null, total || 0],
    (err, orderRes) => {
      if (err) {
        console.error("Order insert error:", err.sqlMessage || err);
        return res.status(500).json({ error: err.sqlMessage || "Failed to place order." });
      }

      const orderId = orderRes.insertId;
      const values = items.map((item) => [
        orderId,
        String(item.product_id ?? item.id),
        Number(item.quantity) || 1,
        Number(item.unit_price ?? item.sale_price ?? item.salePrice ?? item.price) || 0,
      ]);

      db.query(
        "INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES ?",
        [values],
        (itemErr) => {
          if (itemErr) {
            console.error("Order items insert error:", itemErr.sqlMessage || itemErr);
            return res.status(500).json({ error: itemErr.sqlMessage || "Failed to save order items." });
          }

          if (userId) {
            db.query("DELETE FROM cart WHERE user_id = ?", [userId], (delErr) => {
              if (delErr) {
                console.error("Failed to clear cart after order:", delErr.sqlMessage || delErr);
              }
              return res.status(201).json({ orderId, message: "Order placed successfully!" });
            });
          } else {
            return res.status(201).json({ orderId, message: "Order placed successfully!" });
          }
        }
      );
    }
  );
});

// Get wishlist items (products + bundles) for a user
app.get("/api/wishlist/:userId", (req, res) => {
  const { userId } = req.params;
  const sql = `
    SELECT
      w.id AS wishlist_id,
      w.product_id,
      w.bundle_id,
      (w.bundle_id IS NOT NULL) AS isBundle,
      COALESCE(p.id, b.id) AS id,
      COALESCE(p.name, b.NAME) AS name,
      COALESCE(p.brand, b.brand) AS brand,
      COALESCE(p.description, b.description) AS description,
      COALESCE(p.image, b.image) AS image,
      COALESCE(p.price, b.price) AS price,
      COALESCE(p.sale_price, b.sale_price) AS sale_price,
      COALESCE(p.border_color, b.border_color) AS border_color
    FROM wishlist w
    LEFT JOIN products p ON w.product_id = p.id
    LEFT JOIN productbundles b ON w.bundle_id = b.id
    WHERE w.user_id = ?
  `;

  db.query(sql, [userId], (err, results) => {
    if (err) {
      console.error("Error fetching wishlist:", err.sqlMessage || err);
      return res.status(500).json({ error: err.sqlMessage || "Database error" });
    }
    res.json(results);
  });
});

// Toggle a product or bundle in wishlist
app.post("/api/wishlist/toggle", (req, res) => {
  const body = req.body || {};
  const userId = body.userId ?? body.user_id;
  const isBundle = Boolean(body.isBundle || body.bundleId || body.bundle_id);
  const productId = isBundle ? null : (body.productId ?? body.product_id);
  const bundleId = isBundle
    ? (body.bundleId ?? body.bundle_id ?? body.productId ?? body.product_id)
    : null;

  if (!userId || (!productId && !bundleId)) {
    return res.status(400).json({ error: "userId and productId or bundleId are required" });
  }

  const col = isBundle ? "bundle_id" : "product_id";
  const val = isBundle ? Number(bundleId) : String(productId);

  const checkSql = `SELECT id FROM wishlist WHERE user_id = ? AND ${col} = ?`;
  db.query(checkSql, [userId, val], (err, existing) => {
    if (err) {
      console.error("Wishlist check error:", err.sqlMessage || err);
      return res.status(500).json({ error: err.sqlMessage || "Database error" });
    }

    if (existing.length > 0) {
      db.query(
        `DELETE FROM wishlist WHERE user_id = ? AND ${col} = ?`,
        [userId, val],
        (delErr) => {
          if (delErr) {
            console.error("Error removing from wishlist:", delErr.sqlMessage || delErr);
            return res.status(500).json({ error: delErr.sqlMessage || "Database error" });
          }
          return res.json({ wishlisted: false, productId, bundleId, isBundle });
        }
      );
    } else {
      db.query(
        "INSERT INTO wishlist (user_id, product_id, bundle_id) VALUES (?, ?, ?)",
        [userId, productId, bundleId],
        (insErr) => {
          if (insErr) {
            console.error("Error adding to wishlist:", insErr.sqlMessage || insErr);
            return res.status(500).json({ error: insErr.sqlMessage || "Database error" });
          }
          return res.status(201).json({ wishlisted: true, productId, bundleId, isBundle });
        }
      );
    }
  });
});

// Helper to fetch joined cart items (products + bundles) for a user
function getCartByUser(userId, res) {
  const sql = `
    SELECT
      c.id AS cart_id,
      c.user_id,
      c.product_id,
      c.bundle_id,
      c.quantity,
      (c.bundle_id IS NOT NULL) AS isBundle,
      COALESCE(p.id, b.id) AS id,
      COALESCE(p.name, b.NAME) AS name,
      COALESCE(p.brand, b.brand) AS brand,
      COALESCE(p.description, b.description) AS description,
      COALESCE(p.image, b.image) AS image,
      COALESCE(p.price, b.price) AS price,
      COALESCE(p.sale_price, b.sale_price) AS sale_price,
      COALESCE(p.border_color, b.border_color) AS border_color
    FROM cart c
    LEFT JOIN products p ON c.product_id = p.id
    LEFT JOIN productbundles b ON c.bundle_id = b.id
    WHERE c.user_id = ?
  `;

  db.query(sql, [userId], (err, rows) => {
    if (err) {
      console.error("Error fetching cart:", err.sqlMessage || err);
      return res.status(500).json({ error: err.sqlMessage || "Database error" });
    }
    res.json(rows);
  });
}

// Get cart items for a user
app.get("/api/cart/:userId", (req, res) => {
  const { userId } = req.params;
  getCartByUser(userId, res);
});

// Add or increment product or bundle in cart
app.post("/api/cart", (req, res) => {
  const body = req.body || {};
  const userId = body.userId ?? body.user_id;
  const isBundle = Boolean(body.isBundle);
  const rawId = isBundle
    ? (body.bundleId ?? body.bundle_id ?? body.productId ?? body.product_id)
    : (body.productId ?? body.product_id);
  const qty = Math.max(1, Number(body.quantity) || 1);

  if (!userId || !rawId) {
    return res.status(400).json({ error: "userId and item ID are required" });
  }

  if (isBundle) {
    const bundleId = Number(rawId);
    db.query(
      "SELECT id, quantity FROM cart WHERE user_id = ? AND bundle_id = ?",
      [userId, bundleId],
      (findErr, existing) => {
        if (findErr) {
          console.error("Error checking bundle in cart:", findErr.sqlMessage || findErr);
          return res.status(500).json({ error: findErr.sqlMessage || "Database error" });
        }

        if (existing.length > 0) {
          db.query(
            "UPDATE cart SET quantity = quantity + ? WHERE id = ?",
            [qty, existing[0].id],
            (updErr) => {
              if (updErr) {
                console.error("Error updating bundle quantity:", updErr.sqlMessage || updErr);
                return res.status(500).json({ error: updErr.sqlMessage || "Database error" });
              }
              getCartByUser(userId, res);
            }
          );
        } else {
          db.query(
            "INSERT INTO cart (user_id, product_id, bundle_id, quantity) VALUES (?, NULL, ?, ?)",
            [userId, bundleId, qty],
            (insErr) => {
              if (insErr) {
                console.error("Error adding bundle to cart:", insErr.sqlMessage || insErr);
                return res.status(500).json({ error: insErr.sqlMessage || "Database error" });
              }
              getCartByUser(userId, res);
            }
          );
        }
      }
    );
    return;
  }

  const productId = String(rawId);
  db.query(
    "SELECT id, quantity FROM cart WHERE user_id = ? AND product_id = ?",
    [userId, productId],
    (findErr, existing) => {
      if (findErr) {
        console.error("Error checking product in cart:", findErr.sqlMessage || findErr);
        return res.status(500).json({ error: findErr.sqlMessage || "Database error" });
      }

      if (existing.length > 0) {
        db.query(
          "UPDATE cart SET quantity = quantity + ? WHERE id = ?",
          [qty, existing[0].id],
          (updErr) => {
            if (updErr) {
              console.error("Error updating product quantity:", updErr.sqlMessage || updErr);
              return res.status(500).json({ error: updErr.sqlMessage || "Database error" });
            }
            getCartByUser(userId, res);
          }
        );
      } else {
        db.query(
          "INSERT INTO cart (user_id, product_id, bundle_id, quantity) VALUES (?, ?, NULL, ?)",
          [userId, productId, qty],
          (insErr) => {
            if (insErr) {
              console.error("Error adding product to cart:", insErr.sqlMessage || insErr);
              return res.status(500).json({ error: insErr.sqlMessage || "Database error" });
            }
            getCartByUser(userId, res);
          }
        );
      }
    }
  );
});

// Update exact quantity for a product or bundle in cart
app.put("/api/cart", (req, res) => {
  const body = req.body || {};
  const userId = body.userId ?? body.user_id;
  const isBundle = Boolean(body.isBundle);
  const rawId = isBundle
    ? (body.bundleId ?? body.bundle_id ?? body.productId ?? body.product_id)
    : (body.productId ?? body.product_id);
  const nextQty = Number(body.quantity);

  if (!userId || !rawId || Number.isNaN(nextQty)) {
    return res.status(400).json({ error: "userId, item ID, and quantity are required" });
  }

  const whereClause = isBundle
    ? "WHERE user_id = ? AND bundle_id = ?"
    : "WHERE user_id = ? AND product_id = ?";
  const idParam = isBundle ? Number(rawId) : String(rawId);

  if (nextQty <= 0) {
    db.query(`DELETE FROM cart ${whereClause}`, [userId, idParam], (err) => {
      if (err) {
        console.error("Error deleting cart item:", err.sqlMessage || err);
        return res.status(500).json({ error: err.sqlMessage || "Database error" });
      }
      getCartByUser(userId, res);
    });
    return;
  }

  db.query(`UPDATE cart SET quantity = ? ${whereClause}`, [nextQty, userId, idParam], (err) => {
    if (err) {
      console.error("Error updating cart quantity:", err.sqlMessage || err);
      return res.status(500).json({ error: err.sqlMessage || "Database error" });
    }
    getCartByUser(userId, res);
  });
});

// Remove a product or bundle from user's cart
app.delete("/api/cart/:userId/:itemId", (req, res) => {
  const { userId, itemId } = req.params;
  const isBundle = req.query.isBundle === "true";

  const sql = isBundle
    ? "DELETE FROM cart WHERE user_id = ? AND bundle_id = ?"
    : "DELETE FROM cart WHERE user_id = ? AND product_id = ?";
  const idParam = isBundle ? Number(itemId) : String(itemId);

  db.query(sql, [userId, idParam], (err) => {
    if (err) {
      console.error("Error removing cart item:", err.sqlMessage || err);
      return res.status(500).json({ error: err.sqlMessage || "Database error" });
    }
    getCartByUser(userId, res);
  });
});

// --- ADMIN-ONLY ROUTES (RBAC) ---

// GET /api/admin/orders (Admin only)
app.get("/api/admin/orders", requireAdmin, (req, res) => {
  db.query("SELECT * FROM orders ORDER BY id DESC", (err, rows) => {
    if (err) {
      console.error("Admin orders error:", err.sqlMessage || err);
      return res.status(500).json({ error: "Failed to fetch orders." });
    }
    res.json(rows);
  });
});

// DELETE /api/admin/products/:id (Admin only)
app.delete("/api/admin/products/:id", requireAdmin, (req, res) => {
  db.query("DELETE FROM products WHERE id = ?", [req.params.id], (err) => {
    if (err) {
      console.error("Admin delete product error:", err.sqlMessage || err);
      return res.status(500).json({ error: "Failed to delete product." });
    }
    res.json({ message: "Product deleted successfully." });
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Connected to the backend on port ${PORT}`);
});