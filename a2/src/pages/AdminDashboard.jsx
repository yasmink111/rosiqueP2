import React, { useEffect, useState } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { useAuth } from "../Context/AuthContext";

const API_URL = "http://localhost:5000";

function AdminDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const authHeaders = {
    "Content-Type": "application/json",
    "x-user-id": String(user?.id || ""),
  };

  useEffect(() => {
    if (!user || user.role !== "admin") {
      setError("Access denied. Admins only.");
      setLoading(false);
      return;
    }

    const fetchAll = async () => {
      try {
        const [statsRes, ordersRes, msgRes] = await Promise.all([
          fetch(`${API_URL}/api/admin/stats`, { headers: authHeaders }),
          fetch(`${API_URL}/api/admin/orders`, { headers: authHeaders }),
          fetch(`${API_URL}/api/admin/messages`, { headers: authHeaders }),
        ]);

        if (!statsRes.ok || !ordersRes.ok || !msgRes.ok) {
          setError("Failed to load admin data. Make sure you are logged in as an admin.");
          setLoading(false);
          return;
        }

        const [statsData, ordersData, msgData] = await Promise.all([
          statsRes.json(),
          ordersRes.json(),
          msgRes.json(),
        ]);

        setStats(statsData);
        setOrders(Array.isArray(ordersData) ? ordersData : []);
        setMessages(Array.isArray(msgData) ? msgData : []);
      } catch {
        setError("Server error while loading admin dashboard.");
      } finally {
        setLoading(false);
      }
    };

    fetchAll();
  }, [user]);

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      const res = await fetch(`${API_URL}/api/admin/orders/${orderId}/status`, {
        method: "PUT",
        headers: authHeaders,
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
        );
      } else {
        alert("Failed to update order status.");
      }
    } catch {
      alert("Server error while updating status.");
    }
  };

  if (loading) {
    return (
      <div>
        <Header />
        <div style={{ padding: "60px 20px", textAlign: "center" }}>
          Loading Admin Dashboard...
        </div>
        <Footer />
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <Header />
        <div style={{ padding: "60px 20px", textAlign: "center", color: "red" }}>
          <h2>{error}</h2>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div>
      <Header />
      <div style={{ maxWidth: "1100px", margin: "40px auto", padding: "20px" }}>
        <h1>Admin Dashboard</h1>

        {/* Stats Cards */}
        {stats && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "16px",
              marginBottom: "30px",
            }}
          >
            <div style={cardStyle}>
              <h3>Users</h3>
              <p style={statNumber}>{stats.totalUsers}</p>
            </div>
            <div style={cardStyle}>
              <h3>Products</h3>
              <p style={statNumber}>{stats.totalProducts}</p>
            </div>
            <div style={cardStyle}>
              <h3>Orders</h3>
              <p style={statNumber}>{stats.totalOrders}</p>
            </div>
            <div style={cardStyle}>
              <h3>Revenue</h3>
              <p style={statNumber}>${Number(stats.totalRevenue || 0).toFixed(2)}</p>
            </div>
            <div style={cardStyle}>
              <h3>Messages</h3>
              <p style={statNumber}>{stats.totalMessages}</p>
            </div>
          </div>
        )}

        {/* Orders Table */}
        <div style={sectionStyle}>
          <h2>Manage Orders</h2>
          {orders.length === 0 ? (
            <p>No orders yet.</p>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid #ddd", textAlign: "left" }}>
                  <th style={{ padding: "8px" }}>Order ID</th>
                  <th style={{ padding: "8px" }}>User ID</th>
                  <th style={{ padding: "8px" }}>Total</th>
                  <th style={{ padding: "8px" }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id} style={{ borderBottom: "1px solid #eee" }}>
                    <td style={{ padding: "8px" }}>#{order.id}</td>
                    <td style={{ padding: "8px" }}>{order.user_id || "Guest"}</td>
                    <td style={{ padding: "8px" }}>${Number(order.total || 0).toFixed(2)}</td>
                    <td style={{ padding: "8px" }}>
                      <select
                        value={order.status || "Pending"}
                        onChange={(e) => handleStatusChange(order.id, e.target.value)}
                        style={{ padding: "4px 8px" }}
                      >
                        <option value="Pending">Pending</option>
                        <option value="Shipped">Shipped</option>
                        <option value="Delivered">Delivered</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Contact Messages Table */}
        <div style={sectionStyle}>
          <h2>Contact Messages</h2>
          {messages.length === 0 ? (
            <p>No messages yet.</p>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid #ddd", textAlign: "left" }}>
                  <th style={{ padding: "8px" }}>Name</th>
                  <th style={{ padding: "8px" }}>Email</th>
                  <th style={{ padding: "8px" }}>Subject</th>
                  <th style={{ padding: "8px" }}>Message</th>
                </tr>
              </thead>
              <tbody>
                {messages.map((msg) => (
                  <tr key={msg.id} style={{ borderBottom: "1px solid #eee" }}>
                    <td style={{ padding: "8px" }}>{msg.name}</td>
                    <td style={{ padding: "8px" }}>{msg.email}</td>
                    <td style={{ padding: "8px" }}>{msg.subject}</td>
                    <td style={{ padding: "8px" }}>{msg.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}

const cardStyle = {
  border: "1px solid #ddd",
  borderRadius: "8px",
  padding: "16px",
  textAlign: "center",
  background: "#fafafa",
};

const statNumber = {
  fontSize: "24px",
  fontWeight: "bold",
  margin: "8px 0 0",
};

const sectionStyle = {
  border: "1px solid #ddd",
  borderRadius: "8px",
  padding: "20px",
  marginBottom: "30px",
};

export default AdminDashboard;