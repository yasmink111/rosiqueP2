require("dotenv").config();
const cors = require("cors");
const express = require("express");
const mysql = require("mysql");
const nodemailer = require("nodemailer");
const twilio = require("twilio");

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

// --- EMAIL & SMS NOTIFICATION SETUP ---
const mailTransporter =
  process.env.EMAIL_USER && process.env.EMAIL_PASS
    ? nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      })
    : null;

const smsClient =
  process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN
    ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
    : null;

async function sendOrderNotifications(userEmail, userPhone, orderId, total) {
  // 1. Send Email
  if (mailTransporter && userEmail) {
    try {
      await mailTransporter.sendMail({
        from: `"Rosique" <${process.env.EMAIL_USER}>`,
        to: userEmail,
        subject: `Rosique Order Confirmation #${orderId}`,
        html: `
          <h2>Thank you for your order!</h2>
          <p>Your order <strong>#${orderId}</strong> has been received.</p>
          <p><strong>Total:</strong> $${Number(total).toFixed(2)}</p>
          <p>We will notify you when it ships!</p>
        `,
      });
      console.log(`Order confirmation email sent to ${userEmail}`);
    } catch (err) {
      console.error("Email send error:", err.message);
    }
  }

  // 2. Send SMS
  if (smsClient && userPhone && process.env.TWILIO_PHONE) {
    try {
      await smsClient.messages.create({
        body: `Rosique: Your order #${orderId} ($${Number(total).toFixed(2)}) is confirmed!`,
        from: process.env.TWILIO_PHONE,
        to: userPhone,
      });
      console.log(`Order confirmation SMS sent to ${userPhone}`);
    } catch (err) {
      console.error("SMS send error:", err.message);
    }
  }
}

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
  const { name, email, password, phone } = req.body || {};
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
      "INSERT INTO users (name, email, password, phone, role) VALUES (?, ?, ?, ?, 'user')",
      [name, email, password, phone || null],
      (insertErr, result) => {
        if (insertErr) {
          console.error("Register insert error:", insertErr.sqlMessage || insertErr);
          return res.status(500).json({ error: insertErr.sqlMessage || "Registration failed." });
        }
        res.status(201).json({
          user: { id: result.insertId, name, email, phone: phone || null, role: "user" },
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
    "SELECT id, name, email, phone, role FROM users WHERE email = ? AND password = ?",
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
  const { userId, total, items, email, phone } = req.body || {};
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
            // Trigger Email & SMS notifications
            db.query("SELECT email, phone FROM users WHERE id = ?", [userId], (uErr, uRows) => {
              if (!uErr && uRows.length > 0) {
                sendOrderNotifications(
                  email || uRows[0].email,
                  phone || uRows[0].phone,
                  orderId,
                  total || 0
                );
              }
            });

            // Clear user's cart
            db.query("DELETE FROM cart WHERE user_id = ?", [userId], (delErr) => {
              if (delErr) {
                console.error("Failed to clear cart after order:", delErr.sqlMessage || delErr);
              }
              return res.status(201).json({ orderId, message: "Order placed successfully!" });
            });
          } else {
            sendOrderNotifications(email, phone, orderId, total || 0);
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

// --- USER DASHBOARD ROUTES ---

// GET /api/orders/user/:userId
app.get("/api/orders/user/:userId", (req, res) => {
  db.query(
    "SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC",
    [req.params.userId],
    (err, rows) => {
      if (err) {
        console.error("User orders error:", err.sqlMessage || err);
        return res.status(500).json({ error: "Failed to fetch orders." });
      }
      res.json(rows);
    }
  );
});

// PUT /api/users/:userId (Update name / phone)
app.put("/api/users/:userId", (req, res) => {
  const { name, phone } = req.body || {};
  if (!name) return res.status(400).json({ error: "Name is required." });

  db.query(
    "UPDATE users SET name = ?, phone = ? WHERE id = ?",
    [name, phone || null, req.params.userId],
    (err) => {
      if (err) {
        console.error("Update user error:", err.sqlMessage || err);
        return res.status(500).json({ error: "Failed to update profile." });
      }
      res.json({ message: "Profile updated.", name, phone: phone || null });
    }
  );
});

// --- ADMIN-ONLY ROUTES (RBAC) ---

// GET /api/admin/stats (Admin dashboard summary)
app.get("/api/admin/stats", requireAdmin, (req, res) => {
  const sql = `
    SELECT
      (SELECT COUNT(*) FROM users) AS totalUsers,
      (SELECT COUNT(*) FROM products) AS totalProducts,
      (SELECT COUNT(*) FROM orders) AS totalOrders,
      (SELECT COALESCE(SUM(total), 0) FROM orders) AS totalRevenue,
      (SELECT COUNT(*) FROM contact_messages) AS totalMessages
  `;
  db.query(sql, (err, rows) => {
    if (err) {
      console.error("Admin stats error:", err.sqlMessage || err);
      return res.status(500).json({ error: "Failed to fetch stats." });
    }
    res.json(rows[0]);
  });
});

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

// PUT /api/admin/orders/:id/status (Admin only)
// PUT /api/admin/orders/:id/status (Admin only + sends email notification)
app.put("/api/admin/orders/:id/status", requireAdmin, (req, res) => {
  const { status } = req.body || {};
  const allowed = ["Pending", "Shipped", "Delivered", "Cancelled"];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: "Invalid status." });
  }

  const orderId = req.params.id;

  db.query("UPDATE orders SET status = ? WHERE id = ?", [status, orderId], (err) => {
    if (err) {
      console.error("Admin order status error:", err.sqlMessage || err);
      return res.status(500).json({ error: "Failed to update status." });
    }

    // Look up the customer's email for this order and send a status update
    if (mailTransporter) {
      const sql = `
        SELECT u.email, u.name
        FROM orders o
        JOIN users u ON o.user_id = u.id
        WHERE o.id = ?
      `;
      db.query(sql, [orderId], async (uErr, rows) => {
        if (!uErr && rows.length > 0 && rows[0].email) {
          try {
            await mailTransporter.sendMail({
              from: `"Rosique" <${process.env.EMAIL_USER}>`,
              to: rows[0].email,
              subject: `Rosique Order #${orderId} Update: ${status}`,
              html: `
                <h2>Order Status Updated</h2>
                <p>Hi ${rows[0].name || "there"},</p>
                <p>Your order <strong>#${orderId}</strong> is now marked as <strong>${status}</strong>.</p>
                <p>Thank you for shopping with Rosique!</p>
              `,
            });
            console.log(`Status email (${status}) sent to ${rows[0].email}`);
          } catch (mailErr) {
            console.error("Status email send error:", mailErr.message);
          }
        }
      });
    }

    res.json({ message: "Order status updated." });
  });
});

// GET /api/admin/messages (Admin only)
app.get("/api/admin/messages", requireAdmin, (req, res) => {
  db.query("SELECT * FROM contact_messages ORDER BY id DESC", (err, rows) => {
    if (err) {
      console.error("Admin messages error:", err.sqlMessage || err);
      return res.status(500).json({ error: "Failed to fetch messages." });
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
// GET /api/users/:userId (Always fetch fresh user + role from DB)
app.get("/api/users/:userId", (req, res) => {
  db.query(
    "SELECT id, name, email, phone, role FROM users WHERE id = ?",
    [req.params.userId],
    (err, rows) => {
      if (err) {
        console.error("Fetch user error:", err.sqlMessage || err);
        return res.status(500).json({ error: "Failed to fetch user." });
      }
      if (rows.length === 0) {
        return res.status(404).json({ error: "User not found." });
      }
      res.json(rows[0]);
    }
  );
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Connected to the backend on port ${PORT}`);
});