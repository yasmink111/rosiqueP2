import Header from "../components/Header";
import Footer from "../components/Footer";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./page-css/Checkout.css";
import { useAuth } from "../Context/AuthContext";

const API = "http://localhost:5000/api";

const Checkout = () => {
    const navigate = useNavigate();
    const { user } = useAuth();

    const [cartItems, setCartItems] = useState([]);
    const [loadingCart, setLoadingCart] = useState(true);

    const [fullName, setFullName] = useState("");
    const [address, setAddress] = useState("");
    const [city, setCity] = useState("");
    const [phone, setPhone] = useState("");
    const [cardNumber, setCardNumber] = useState("");
    const [expiry, setExpiry] = useState("");
    const [cvv, setCvv] = useState("");
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        const loadCart = async () => {
            if (!user?.id) {
                setCartItems([]);
                setLoadingCart(false);
                return;
            }

            try {
                const res = await fetch(`${API}/cart/${user.id}`);
                const data = await res.json();
                setCartItems(Array.isArray(data) ? data : []);
            } catch (err) {
                console.error("Failed to load cart for checkout:", err);
                setCartItems([]);
            } finally {
                setLoadingCart(false);
            }
        };

        loadCart();
    }, [user?.id]);

    const getUnitPrice = (item) => {
        const rawSale = item.sale_price ?? item.salePrice;
        const sale =
            rawSale !== undefined && rawSale !== null && rawSale !== ""
                ? Number(rawSale)
                : null;
        if (sale !== null && !Number.isNaN(sale)) {
            return sale;
        }
        return Number(item.price) || 0;
    };

    const itemsTotal = cartItems.reduce(
        (total, item) =>
            total + getUnitPrice(item) * (Number(item.quantity) || 1),
        0
    );

    const shipping = cartItems.length > 0 ? 10 : 0;
    const total = itemsTotal + shipping;

    const placeOrder = async () => {
        if (!user?.id) {
            alert("Please login before placing an order.");
            navigate("/login");
            return;
        }

        if (cartItems.length === 0) {
            alert("Your cart is empty.");
            return;
        }

        if (
            !fullName ||
            !address ||
            !city ||
            !phone ||
            !cardNumber ||
            !expiry ||
            !cvv
        ) {
            alert("Please fill all fields.");
            return;
        }

        setSubmitting(true);
        try {
            const res = await fetch(`${API}/orders`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    userId: user.id,
                    fullName,
                    address,
                    city,
                    phone,
                    items: cartItems,
                    itemsTotal,
                    shipping,
                    total,
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                alert(data.error || "Failed to place order.");
                return;
            }

            setCartItems([]);
            window.dispatchEvent(new CustomEvent("cartUpdated", { detail: [] }));

            alert("Order placed successfully");
            navigate("/");
        } catch (err) {
            console.error("Checkout error:", err);
            alert("Could not connect to server.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <>
            <Header />

            <div className="checkout-container">
                <div className="checkout-form">
                    <h2>Shipping Details</h2>

                    <input
                        type="text"
                        placeholder="Full Name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                    />

                    <input
                        type="text"
                        placeholder="Address"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                    />

                    <input
                        type="text"
                        placeholder="City"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                    />

                    <input
                        type="text"
                        placeholder="Phone Number"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                    />

                    <h2>Payment</h2>

                    <input
                        type="text"
                        placeholder="Card Number"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                    />

                    <div className="row">
                        <input
                            type="text"
                            placeholder="MM/YY"
                            value={expiry}
                            onChange={(e) => setExpiry(e.target.value)}
                        />

                        <input
                            type="text"
                            placeholder="CVV"
                            value={cvv}
                            onChange={(e) => setCvv(e.target.value)}
                        />
                    </div>

                    <button
                        onClick={placeOrder}
                        disabled={submitting || loadingCart}
                    >
                        {submitting ? "Placing Order..." : "Place Order"}
                    </button>
                </div>

                <div className="checkout-summary">
                    <h2>Order Summary</h2>

                    <p>Items: ${itemsTotal.toFixed(2)}</p>

                    <p>Shipping: ${shipping.toFixed(2)}</p>

                    <h3>Total: ${total.toFixed(2)}</h3>
                </div>
            </div>

            <Footer />
        </>
    );
};

export default Checkout;