import { useEffect, useState } from "react";
import ProductCard from "./ProductCard";
import "./comp-css/Search.css";

const Search = ({
    searchOpen,
    setSearchOpen
}) => {
    const [products, setProducts] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");

    useEffect(() => {
        fetch("http://localhost:5000/api/store-data")
            .then((res) => {
                if (!res.ok) {
                    throw new Error(`HTTP ${res.status}`);
                }
                return res.json();
            })
            .then((data) => setProducts(data.products || []))
            .catch((err) => console.error("Failed to load products for search:", err));
    }, []);

    const query = searchTerm.toLowerCase();

    const filteredProducts = products.filter(
        (product) =>
            (product.name || "").toLowerCase().includes(query) ||
            (product.brand || "").toLowerCase().includes(query) ||
            (product.category || product.type || "").toLowerCase().includes(query)
    );

    return (
        <>
            {searchOpen && (
                <div
                    className="search-overlay"
                    onClick={() => setSearchOpen(false)}
                ></div>
            )}

            <div className={`search-sidebar ${searchOpen ? "open" : ""}`}>
                <div className="search-header">
                    <h2>Search</h2>

                    <button
                        className="close-search"
                        onClick={() => setSearchOpen(false)}
                    >
                        ✕
                    </button>
                </div>

                <input
                    type="text"
                    placeholder="Search products, brands..."
                    className="search-input"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />

                <div className="search-results">
                    {filteredProducts.length > 0 ? (
                        filteredProducts.map((product) => (
                            <ProductCard
                                key={product.id}
                                product={product}
                            />
                        ))
                    ) : (
                        <p className="no-results">
                            No products found ✨
                        </p>
                    )}
                </div>

                <div className="search-footer">
                    {filteredProducts.length} Products Found
                </div>
            </div>
        </>
    );
};

export default Search;