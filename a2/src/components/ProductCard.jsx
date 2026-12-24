import "./comp-css/ProductCard.css";

import Button from "./Button";
import WishlistBtn from "./WishlistBtn";
import { addToCart } from "./cartfuncts";
import { useAuth } from "../Context/AuthContext";

const ProductCard = ({ product }) => {
    const { user } = useAuth();

    const name = product.NAME ?? product.name ?? "";
    const description =
        product.DESCRIPTION ??
        product.description ??
        product.desc ??
        product.details ??
        "";

    const rawSale =
        product.sale_price ?? product.salePrice ?? product.SALE_PRICE;
    const hasSalePrice =
        rawSale !== undefined && rawSale !== null && rawSale !== "";
    const price = product.price ?? product.PRICE ?? 0;
    const image = product.image ?? product.IMAGE ?? "";
    const brand = product.brand ?? product.BRAND ?? "";

    return (
        <div className="card">
            <WishlistBtn product={product} />

            <img
                src={`${process.env.PUBLIC_URL}${image}`}
                alt={name}
                className="product-image"
            />

            <div className="product-info">
                {name && <h2>{name}</h2>}

                <p className="brand-name">{brand}</p>

                {description && (
                    <p className="product-description">{description}</p>
                )}

                <div className="price-container">
                    {hasSalePrice ? (
                        <>
                            <p className="old-price">${price}</p>
                            <p className="sale-price">${rawSale}</p>
                        </>
                    ) : (
                        <p className="price">${price}</p>
                    )}
                </div>

                <Button
                    text={"Add To Cart"}
                    bgcolor={"#d8b4b8"}
                    tcolor={"#800020"}
                    onClick={() => addToCart(product, user?.id)}
                />
            </div>
        </div>
    );
};

export default ProductCard;