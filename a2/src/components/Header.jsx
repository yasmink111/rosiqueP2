import { useCallback, useEffect, useState } from "react";

import logo from "../logo.png";

import "./comp-css/Header.css";

import SideMenu from "./SideMenu";

import Search from "./Search";

import CartSidebar from "./CartSideBar";
import Button from "./Button";
import { useAuth } from "../Context/AuthContext";

const API = "http://localhost:5000/api";

const Header = () => {
    const { user } = useAuth();

    const [searchOpen, setSearchOpen] = useState(false);
    const [cartOpen, setCartOpen] = useState(false);
    const [cartItems, setCartItems] = useState([]);
    const [cartCount, setCartCount] = useState(0);

    const syncCartState = useCallback((items) => {
        const list = Array.isArray(items) ? items : [];
        setCartItems(list);
        const totalQty = list.reduce(
            (sum, item) => sum + (Number(item.quantity) || 1),
            0
        );
        setCartCount(totalQty);
    }, []);

    const fetchCart = useCallback(async () => {
        if (!user?.id) {
            syncCartState([]);
            return;
        }

        try {
            const res = await fetch(`${API}/cart/${user.id}`);
            const data = await res.json();
            syncCartState(data);
        } catch (err) {
            console.error("Failed to load cart:", err);
        }
    }, [user?.id, syncCartState]);

    useEffect(() => {
        fetchCart();
    }, [fetchCart]);

    useEffect(() => {
        const handleCartUpdated = (event) => {
            if (Array.isArray(event?.detail)) {
                syncCartState(event.detail);
            } else {
                fetchCart();
            }
        };

        window.addEventListener("cartUpdated", handleCartUpdated);
        return () => {
            window.removeEventListener("cartUpdated", handleCartUpdated);
        };
    }, [fetchCart, syncCartState]);

    const resolveCartTarget = (itemOrId, explicitIsBundle = false) => {
        if (typeof itemOrId === "object" && itemOrId !== null) {
            const isBundle = Boolean(itemOrId.isBundle || itemOrId.bundle_id);
            const id = isBundle
                ? (itemOrId.bundle_id ?? itemOrId.id)
                : (itemOrId.product_id ?? itemOrId.id);
            return { isBundle, id };
        }

        const matched = cartItems.find(
            (c) =>
                String(c.id) === String(itemOrId) ||
                String(c.bundle_id) === String(itemOrId) ||
                String(c.product_id) === String(itemOrId)
        );
        const isBundle = Boolean(
            explicitIsBundle || matched?.isBundle || matched?.bundle_id
        );
        const id = isBundle
            ? (matched?.bundle_id ?? itemOrId)
            : (matched?.product_id ?? itemOrId);

        return { isBundle, id };
    };

    const handleUpdateQuantity = async (itemOrId, nextQuantity, explicitIsBundle = false) => {
        if (!user?.id) return;

        const { isBundle, id } = resolveCartTarget(itemOrId, explicitIsBundle);
        if (!id) return;

        try {
            const res = await fetch(`${API}/cart`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    userId: user.id,
                    productId: isBundle ? null : id,
                    bundleId: isBundle ? id : null,
                    isBundle,
                    quantity: nextQuantity,
                }),
            });
            const updatedCart = await res.json();
            if (res.ok) {
                syncCartState(updatedCart);
            }
        } catch (err) {
            console.error("Failed to update quantity:", err);
        }
    };

    const handleRemoveItem = async (itemOrId, explicitIsBundle = false) => {
        if (!user?.id) return;

        const { isBundle, id } = resolveCartTarget(itemOrId, explicitIsBundle);
        if (!id) return;

        try {
            const res = await fetch(
                `${API}/cart/${user.id}/${id}?isBundle=${isBundle}`,
                { method: "DELETE" }
            );
            const updatedCart = await res.json();
            if (res.ok) {
                syncCartState(updatedCart);
            }
        } catch (err) {
            console.error("Failed to remove cart item:", err);
        }
    };

    const handleMoveToWishlist = async (item) => {
        if (!user?.id || !item) return;

        const { isBundle, id } = resolveCartTarget(item);
        if (!id) return;

        try {
            const res = await fetch(`${API}/wishlist/toggle`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    userId: user.id,
                    productId: isBundle ? null : id,
                    bundleId: isBundle ? id : null,
                    isBundle,
                }),
            });
            if (res.ok) {
                window.dispatchEvent(new Event("wishlistUpdated"));
                await handleRemoveItem(item);
            }
        } catch (err) {
            console.error("Failed to move item to wishlist:", err);
        }
    };

    const toggleSearch = () => {
        setSearchOpen(!searchOpen);
        if (cartOpen) {
            setCartOpen(false);
        }
    };

    const toggleCart = () => {
        setCartOpen(!cartOpen);
        if (searchOpen) {
            setSearchOpen(false);
        }
    };

    return (
        <div>
            <div className="banner">Welcome to Rosique Beauty!</div>

            <header className="header">
                <SideMenu />

                <img src={logo} alt="Rosique Logo" className="logo" />

                <div className="header-icons">
                    <Button
                        text={"🔍"}
                        bgcolor={"transparent"}
                        tcolor={"#800020"}
                        onClick={toggleSearch}
                    />

                    <div className="cart-icon-wrapper" onClick={toggleCart}>
                        <Button
                            text={"🛒"}
                            bgcolor={"transparent"}
                            tcolor={"#800020"}
                        />

                        {cartCount > 0 && (
                            <div className="cart-count">{cartCount}</div>
                        )}
                    </div>
                </div>
            </header>

            <Search searchOpen={searchOpen} setSearchOpen={setSearchOpen} />

            <CartSidebar
                open={cartOpen}
                setOpen={setCartOpen}
                cartItems={cartItems}
                setCartItems={setCartItems}
                user={user}
                onUpdateQuantity={handleUpdateQuantity}
                onRemoveItem={handleRemoveItem}
                onMoveToWishlist={handleMoveToWishlist}
            />
        </div>
    );
};

export default Header;