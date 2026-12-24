import Button from "./Button";
import "./comp-css/OnSaleCard.css";
import WishListBtn from "./WishlistBtn";
import { addToCart } from "./cartfuncts";
import { useAuth } from "../Context/AuthContext";

const OnSaleCard = ({ products }) => {
    const { user } = useAuth();

    return (
        <>
            {products.map((card) => {
                const name = card.NAME ?? card.name ?? "";
                const description = card.DESCRIPTION ?? card.description ?? "";
                const regularPrice = Number(card.price ?? card.PRICE) || 0;

                const rawSalePrice = card.sale_price ?? card.salePrice;
                const parsedSalePrice =
                    rawSalePrice !== undefined &&
                    rawSalePrice !== null &&
                    rawSalePrice !== ""
                        ? Number(rawSalePrice)
                        : null;

                const salePrice =
                    parsedSalePrice !== null &&
                    !Number.isNaN(parsedSalePrice) &&
                    parsedSalePrice > 0
                        ? parsedSalePrice
                        : null;

                return (
                    <div
                        className="sale-card"
                        style={{
                            borderColor: card.borderColor || card.border_color,
                        }}
                        key={`${card.isBundle || card.bundle_id ? "bundle" : "product"}-${card.id}`}
                    >
                        <WishListBtn product={card} />

                        <img
                            src={`${process.env.PUBLIC_URL}${card.image}`}
                            alt={name}
                        />

                        <h3>{name}</h3>

                        <p className="sale-brand">
                            {card.brand}
                        </p>

                        <p>{description}</p>

                        {salePrice !== null ? (
                            <>
                                <span
                                    className="bprice"
                                    style={{ textDecoration: "line-through" }}
                                >
                                    ${regularPrice.toFixed(2)}
                                </span>
                                <span className="sale-price">
                                    ${salePrice.toFixed(2)}
                                </span>
                            </>
                        ) : (
                            <span className="bprice">
                                ${regularPrice.toFixed(2)}
                            </span>
                        )}

                        <Button
                            text={"Add To Cart"}
                            bgcolor={"#d8b4b8"}
                            tcolor={"#4a1f2c"}
                            onClick={() => addToCart(card, user?.id)}
                        />
                    </div>
                );
            })}
        </>
    );
};

export default OnSaleCard;