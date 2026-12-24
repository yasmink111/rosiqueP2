import React, { useEffect, useState } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { useAuth } from "../Context/AuthContext";

const API_URL = "http://localhost:5000";

function UserDashboard() {
  const { user, login } = useAuth();
  const [orders, setOrders] = useState([]);
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    setName(user.name || "");
    setPhone(user.phone || "");

    fetch(`${API_URL}/api/orders/user/${user.id}`)
      .then((res) => res.json())
      .then((data) => {
        setOrders(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [user]);

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setMessage("");
    try {
      const res = await fetch(`${API_URL}/api/users/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage("Profile updated successfully!");
        login({ ...user, name: data.name, phone: data.phone });
      } else {
        setMessage(data.error || "Failed to update profile.");
      }
    } catch {
      setMessage("Server error. Please try again.");
    }
  };

  if (!user) {
    return (
      <div>
        <Header />
        <div style={{ padding: "60px 20px", textAlign: "center" }}>
          <h2>Please log in to view your dashboard.</h2>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div>
      <Header />
      <div style={{ maxWidth: "900px", margin: "40px auto", padding: "20px" }}>
        <h1>My Dashboard</h1>

        {/* Profile Update Form */}
        <div style={{ border: "1px solid #ddd", borderRadius: "8px", padding: "20px", marginBottom: "30px" }}>
          <h2>Profile Details</h2>
          <form onSubmit={handleProfileUpdate} style={{ display: "grid", gap: "12px", maxWidth: "400px" }}>
            <label>
              Name
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                style={{ width: "100%", padding: "8px", marginTop: "4px" }}
              />
            </label>
            <label>
              Email (cannot be changed)
              <input
                type="email"
                value={user.email}
                disabled
                style={{ width: "100%", padding: "8px", marginTop: "4px", background: "#f5f5f5" }}
              />
            </label>
            <label>
              Phone (for SMS order notifications)
              <input
                type="text"
                placeholder="+961XXXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                style={{ width: "100%", padding: "8px", marginTop: "4px" }}
              />
            </label>
            <button type="submit" style={{ padding: "10px 16px", cursor: "pointer" }}>
              Save Profile
            </button>
            {message && (
              <p style={{ margin: 0, color: message.includes("success") ? "green" : "red" }}>
                {message}
              </p>
            )}
          </form>
        </div>

        {/* Order History */}
        <div style={{ border: "1px solid #ddd", borderRadius: "8px", padding: "20px" }}>
          <h2>Order History</h2>
          {loading ? (
            <p>Loading orders...</p>
          ) : orders.length === 0 ? (
            <p>You have not placed any orders yet.</p>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid #ddd", textAlign: "left" }}>
                  <th style={{ padding: "8px" }}>Order ID</th>
                  <th style={{ padding: "8px" }}>Total</th>
                  <th style={{ padding: "8px" }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id} style={{ borderBottom: "1px solid #eee" }}>
                    <td style={{ padding: "8px" }}>#{order.id}</td>
                    <td style={{ padding: "8px" }}>${Number(order.total).toFixed(2)}</td>
                    <td style={{ padding: "8px" }}>
                      <strong>{order.status || "Pending"}</strong>
                    </td>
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

export default UserDashboard;