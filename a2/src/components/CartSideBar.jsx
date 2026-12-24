import { useNavigate } from "react-router-dom";
import "./comp-css/CartSide.css";
import { useAuth } from "../Context/AuthContext";

const API = "http://localhost:5000/api";

const CartSidebar = ({
    open,
    setOpen,
    cartItems = [],
    setCartItems,
    user: userProp,
    onUpdateQuantity,
    onRemoveItem,
    onMoveToWishlist,
}) => {
    const navigate = useNavigate();
    const { user: authUser } = useAuth();
    const user = userProp || authUser;

    const syncCart = (updatedCart) => {
        if (setCartItems) {
            setCartItems(updatedCart);
        }
        window.dispatchEvent(
            new CustomEvent("cartUpdated", { detail: updatedCart })
        );
    };

    const removeItem = async (productId) => {
        if (onRemoveItem) {
            await onRemoveItem(productId);
            return;
        }
        if (!user?.id) return;

        const res = await fetch(`${API}/cart/${user.id}/${productId}`, {
            method: "DELETE",
        });
        const updatedCart = await res.json();
        syncCart(Array.isArray(updatedCart) ? updatedCart : []);
    };

    const increaseQuantity = async (item) => {
        const nextQty = (Number(item.quantity) || 1) + 1;
        if (onUpdateQuantity) {
            await onUpdateQuantity(item.id, nextQty);
            return;
        }
        if (!user?.id) return;

        const res = await fetch(`${API}/cart`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                userId: user.id,
                productId: item.id,
                quantity: nextQty,
            }),
        });
        const updatedCart = await res.json();
        syncCart(Array.isArray(updatedCart) ? updatedCart : []);
    };

    const decreaseQuantity = async (item) => {
        const currentQty = Number(item.quantity) || 1;
        if (currentQty <= 1) return;
        const nextQty = currentQty - 1;

        if (onUpdateQuantity) {
            await onUpdateQuantity(item.id, nextQty);
            return;
        }
        if (!user?.id) return;

        const res = await fetch(`${API}/cart`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                userId: user.id,
                productId: item.id,
                quantity: nextQty,
            }),
        });
        const updatedCart = await res.json();
        syncCart(Array.isArray(updatedCart) ? updatedCart : []);
    };

    const moveToWishlist = async (product) => {
        if (onMoveToWishlist) {
            await onMoveToWishlist(product);
            return;
        }
        if (!user?.id) {
            alert("Please login to save items to your wishlist.");
            return;
        }

        await fetch(`${API}/wishlist/toggle`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                userId: user.id,
                productId: product.id,
            }),
        });
        window.dispatchEvent(new Event("wishlistUpdated"));
        await removeItem(product.id);
    };

    const goToCheckout = () => {
        if (!user) {
            alert("Please login before checkout.");
            setOpen(false);
            navigate("/login");
            return;
        }

        setOpen(false);
        navigate("/checkout");
    };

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

    const totalPrice = cartItems.reduce(
        (total, item) =>
            total + getUnitPrice(item) * (Number(item.quantity) || 1),
        0
    );

    return (
        <>
            {open && (
                <div
                    className="cart-overlay"
                    onClick={() => setOpen(false)}
                ></div>
            )}

            <div className={`cart-sidebar ${open ? "open" : ""}`}>
                <div className="cart-header">
                    <h2>Your Cart</h2>
                    <button
                        className="close-cart"
                        onClick={() => setOpen(false)}
                    >
                        ✕
                    </button>
                </div>

                {cartItems.length === 0 ? (
                    <div className="empty-cart">
                        <p>Your cart is empty.</p>
                    </div>
                ) : (
                    <>
                        <div className="cart-products">
                            {cartItems.map((item) => {
                                const unitPrice = getUnitPrice(item);
                                const qty = Number(item.quantity) || 1;

                                return (
                                    <div className="cart-item" key={item.id}>
                                        <img src={`${process.env.PUBLIC_URL}${item.image}`} alt={item.name} />

                                        <div className="cart-info">
                                            <h3>{item.name}</h3>
                                            <p>{item.brand}</p>
                                            <span>${unitPrice.toFixed(2)}</span>

                                            <div className="quantity-controls">
                                                <button
                                                    onClick={() =>
                                                        decreaseQuantity(item)
                                                    }
                                                >
                                                    −
                                                </button>
                                                <p>{qty}</p>
                                                <button
                                                    onClick={() =>
                                                        increaseQuantity(item)
                                                    }
                                                >
                                                    +
                                                </button>
                                            </div>

                                            <button
                                                className="move-btn"
                                                onClick={() =>
                                                    moveToWishlist(item)
                                                }
                                            >
                                                Move To Wishlist ♡
                                            </button>
                                        </div>

                                        <button
                                            className="remove-item"
                                            onClick={() => removeItem(item.id)}
                                        >
                                            ✕
                                        </button>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="cart-footer">
                            <h3>Total: ${totalPrice.toFixed(2)}</h3>

                            <button
                                className="checkout-btn"
                                onClick={goToCheckout}
                            >
                                Checkout
                            </button>
                        </div>
                    </>
                )}
            </div>
        </>
    );
};

export default CartSidebar;