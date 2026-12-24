import { useEffect, useState } from "react";
import ProductCard from "./ProductCard";
import "./comp-css/CategoryFilter.css";

const CategoryFilter = ({ category }) => {
    const [products, setProducts] = useState([]);

    useEffect(() => {
        fetch("http://localhost:5000/api/store-data")
            .then((res) => res.json())
            .then((data) => setProducts(data.products || []))
            .catch((err) => console.error("Failed to load products for category:", err));
    }, []);

    return (
        <div className="category-filter">
            {products
                .filter((product) => product.category === category)
                .map((product) => (
                    <ProductCard
                        key={product.id}
                        product={product}
                    />
                ))}
        </div>
    );
};

export default CategoryFilter;