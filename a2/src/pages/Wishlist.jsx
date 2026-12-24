import { useCallback, useEffect, useState } from "react";
import "./page-css/Wishlist.css";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { addToCart } from "../components/cartfuncts";
import { useAuth } from "../Context/AuthContext";
import { useNavigate } from "react-router-dom";

const API = "http://localhost:5000/api";

const getItemMeta = (item) => {
    const isBundle = Boolean(item?.isBundle || item?.bundle_id);
    const targetId = isBundle
        ? (item?.bundle_id ?? item?.id)
        : (item?.product_id ?? item?.id);
    const key = `${isBundle ? "bundle" : "product"}-${targetId}`;
    return { isBundle, targetId, key };
};

const Wishlist = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [wishlist, setWishlist] = useState([]);
    const [busyIds, setBusyIds] = useState({});

    const fetchWishlist = useCallback(async () => {
        if (!user?.id) {
            setWishlist([]);
            return;
        }

        try {
            const res = await fetch(`${API}/wishlist/${user.id}`);
            if (!res.ok) {
                throw new Error(`HTTP ${res.status}`);
            }
            const data = await res.json();
            setWishlist(
                Array.isArray(data)
                    ? data.filter((item) => {
                          const { targetId } = getItemMeta(item);
                          return item && targetId !== undefined && targetId !== null;
                      })
                    : []
            );
        } catch (err) {
            console.error("Failed to load wishlist:", err);
        }
    }, [user?.id]);

    useEffect(() => {
        fetchWishlist();
        window.addEventListener("wishlistUpdated", fetchWishlist);

        return () => {
            window.removeEventListener("wishlistUpdated", fetchWishlist);
        };
    }, [fetchWishlist]);

    async function removeWishlist(item) {
        const { isBundle, targetId, key } = getItemMeta(item);
        if (!user?.id || !targetId || busyIds[key]) return;

        setBusyIds((prev) => ({ ...prev, [key]: true }));

        try {
            const res = await fetch(`${API}/wishlist/toggle`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    userId: user.id,
                    productId: isBundle ? null : targetId,
                    bundleId: isBundle ? targetId : null,
                    isBundle,
                }),
            });

            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data.error || `HTTP ${res.status}`);
            }

            setWishlist((prev) =>
                prev.filter((entry) => getItemMeta(entry).key !== key)
            );
            window.dispatchEvent(new Event("wishlistUpdated"));
        } catch (err) {
            console.error("Failed to remove from wishlist:", err);
        } finally {
            setBusyIds((prev) => ({ ...prev, [key]: false }));
        }
    }

    async function handleAddToCart(item) {
        const { isBundle, targetId, key } = getItemMeta(item);
        if (!user?.id || !targetId || busyIds[key]) return;

        setBusyIds((prev) => ({ ...prev, [key]: true }));

        try {
            const normalizedItem = {
                ...item,
                id: targetId,
                product_id: isBundle ? null : targetId,
                bundle_id: isBundle ? targetId : null,
                isBundle,
            };

            await addToCart(normalizedItem, user.id);
            window.dispatchEvent(new Event("cartUpdated"));

            const res = await fetch(`${API}/wishlist/toggle`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    userId: user.id,
                    productId: isBundle ? null : targetId,
                    bundleId: isBundle ? targetId : null,
                    isBundle,
                }),
            });

            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data.error || `HTTP ${res.status}`);
            }

            setWishlist((prev) =>
                prev.filter((entry) => getItemMeta(entry).key !== key)
            );
            window.dispatchEvent(new Event("wishlistUpdated"));
        } catch (err) {
            console.error("Failed to move item to cart:", err);
        } finally {
            setBusyIds((prev) => ({ ...prev, [key]: false }));
        }
    }

    return (
        <div>
            <Header />

            <div className="wishlist-page">
                <h1>My Wishlist</h1>

                {!user ? (
                    <p className="empty-message">
                        Please{" "}
                        <span
                            style={{ textDecoration: "underline", cursor: "pointer" }}
                            onClick={() => navigate("/login")}
                        >
                            login
                        </span>{" "}
                        to view your wishlist ♡
                    </p>
                ) : wishlist.length === 0 ? (
                    <p className="empty-message">
                        Your wishlist is empty ♡
                    </p>
                ) : (
                    <div className="wishlist-items">
                        {wishlist.map((item) => {
                            const { key } = getItemMeta(item);
                            const isBusy = Boolean(busyIds[key]);
                            const rawSale = item.salePrice ?? item.sale_price;
                            const priceToShow =
                                rawSale !== undefined && rawSale !== null && rawSale !== ""
                                    ? rawSale
                                    : item.price;

                            return (
                                <div className="wishlist-item" key={key}>
                                    <img
                                        src={`${process.env.PUBLIC_URL}${item.image}`}
                                        alt={item.name}
                                        className="wishlist-img"
                                    />

                                    <div className="wishlist-info">
                                        <h2>{item.name}</h2>

                                        <p className="wishlist-brand">
                                            {item.brand}
                                        </p>

                                        <p className="wishlist-price">
                                            ${priceToShow}
                                        </p>

                                        <div className="wishlist-actions">
                                            <button
                                                type="button"
                                                className="cart-btn"
                                                disabled={isBusy}
                                                onClick={() => handleAddToCart(item)}
                                            >
                                                Add To Cart
                                            </button>

                                            <button
                                                type="button"
                                                className="remove-btn"
                                                disabled={isBusy}
                                                onClick={() => removeWishlist(item)}
                                            >
                                                ✕
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <Footer />
        </div>
    );
};

export default Wishlist;