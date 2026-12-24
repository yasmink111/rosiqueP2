import { useEffect, useState } from "react";
import "./comp-css/WishlistBtn.css";
import { useAuth } from "../Context/AuthContext";

const API = "http://localhost:5000/api";

function WishlistBtn({ product }) {
    const { user } = useAuth();
    const [isWishlisted, setIsWishlisted] = useState(false);
    const [toggling, setToggling] = useState(false);

    const isBundle = Boolean(product?.isBundle || product?.bundle_id);
    const itemId = isBundle
        ? (product?.bundle_id ?? product?.id)
        : (product?.product_id ?? product?.id);

    useEffect(() => {
        let active = true;

        async function checkWishlist() {
            if (!user?.id || !itemId) {
                if (active) setIsWishlisted(false);
                return;
            }

            try {
                const res = await fetch(`${API}/wishlist/${user.id}`);
                if (!res.ok) {
                    throw new Error(`HTTP ${res.status}`);
                }
                const wishlist = await res.json();
                if (active && Array.isArray(wishlist)) {
                    const exists = wishlist.some((item) => {
                        const itemIsBundle = Boolean(item?.isBundle || item?.bundle_id);
                        const id = itemIsBundle
                            ? (item?.bundle_id ?? item?.id)
                            : (item?.product_id ?? item?.id);
                        return (
                            itemIsBundle === isBundle &&
                            id !== undefined &&
                            String(id) === String(itemId)
                        );
                    });
                    setIsWishlisted(exists);
                }
            } catch (err) {
                console.error("Failed to check wishlist:", err);
            }
        }

        checkWishlist();
        window.addEventListener("wishlistUpdated", checkWishlist);

        return () => {
            active = false;
            window.removeEventListener("wishlistUpdated", checkWishlist);
        };
    }, [itemId, isBundle, user?.id]);

    async function toggleWishlist(e) {
        e?.stopPropagation?.();

        if (!user?.id) {
            alert("Please login to save items to your wishlist.");
            return;
        }

        if (!itemId || toggling) return;

        setToggling(true);

        try {
            const res = await fetch(`${API}/wishlist/toggle`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    userId: user.id,
                    productId: isBundle ? null : itemId,
                    bundleId: isBundle ? itemId : null,
                    isBundle,
                }),
            });

            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data.error || `HTTP ${res.status}`);
            }

            setIsWishlisted(Boolean(data.wishlisted));
            window.dispatchEvent(new Event("wishlistUpdated"));
        } catch (err) {
            console.error("Failed to toggle wishlist:", err);
        } finally {
            setToggling(false);
        }
    }

    return (
        <button
            type="button"
            className={`wishlist-btn ${isWishlisted ? "active wishlisted" : ""}`}
            disabled={toggling}
            onClick={toggleWishlist}
        >
            {isWishlisted ? "❤" : "♡"}
        </button>
    );
}

export default WishlistBtn;