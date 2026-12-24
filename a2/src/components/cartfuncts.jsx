const API = "http://localhost:5000/api";

const dispatchCartUpdated = (updatedCart) => {
  window.dispatchEvent(
    new CustomEvent("cartUpdated", { detail: updatedCart })
  );
};

const addToCart = async (product, userId) => {
  if (!userId) {
    alert("Please login to add items to your cart.");
    return [];
  }

  const isBundle = Boolean(product?.isBundle || product?.bundle_id);
  const rawId = isBundle
    ? (product?.bundle_id ?? product?.id)
    : (product?.product_id ?? product?.id);

  if (!rawId) return [];

  try {
    const res = await fetch(`${API}/cart`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId,
        productId: isBundle ? null : rawId,
        bundleId: isBundle ? rawId : null,
        isBundle,
        quantity: 1,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "Could not add item to cart.");
      return [];
    }

    const updatedCart = Array.isArray(data) ? data : data.cart || [];
    dispatchCartUpdated(updatedCart);
    return updatedCart;
  } catch (err) {
    console.error("Failed to add to cart:", err);
    return [];
  }
};

const updateCartQuantity = async (item, nextQuantity, userId) => {
  if (!userId || !item) return [];

  const isBundle = Boolean(item.isBundle || item.bundle_id);
  const rawId = isBundle
    ? (item.bundle_id ?? item.id)
    : (item.product_id ?? item.id);

  if (!rawId) return [];

  try {
    const res = await fetch(`${API}/cart`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId,
        productId: isBundle ? null : rawId,
        bundleId: isBundle ? rawId : null,
        isBundle,
        quantity: Number(nextQuantity),
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      console.error("Failed to update cart quantity:", data.error);
      return [];
    }

    const updatedCart = Array.isArray(data) ? data : data.cart || [];
    dispatchCartUpdated(updatedCart);
    return updatedCart;
  } catch (err) {
    console.error("Failed to update cart quantity:", err);
    return [];
  }
};

const removeFromCart = async (itemOrId, userId, isBundleArg = false) => {
  if (!userId) return [];

  const isObject = typeof itemOrId === "object" && itemOrId !== null;
  const isBundle = isObject
    ? Boolean(itemOrId.isBundle || itemOrId.bundle_id)
    : Boolean(isBundleArg);
  const itemId = isObject
    ? (isBundle ? (itemOrId.bundle_id ?? itemOrId.id) : (itemOrId.product_id ?? itemOrId.id))
    : itemOrId;

  if (!itemId) return [];

  try {
    const res = await fetch(
      `${API}/cart/${userId}/${itemId}?isBundle=${isBundle}`,
      { method: "DELETE" }
    );

    const data = await res.json();
    if (!res.ok) {
      console.error("Failed to remove from cart:", data.error);
      return [];
    }

    const updatedCart = Array.isArray(data) ? data : data.cart || [];
    dispatchCartUpdated(updatedCart);
    return updatedCart;
  } catch (err) {
    console.error("Failed to remove from cart:", err);
    return [];
  }
};

export { addToCart, updateCartQuantity, removeFromCart };