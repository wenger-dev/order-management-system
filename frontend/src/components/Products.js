import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import axios from 'axios';

const Products = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { user } = useContext(AuthContext);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await axios.get('/products');
      setProducts(response.data);
      setLoading(false);
    } catch (err) {
      setError('Failed to fetch products');
      setLoading(false);
    }
  };

  const addToOrder = async (productId) => {
    try {
      const response = await axios.post('/orders', {
        productId,
        quantity: 1
      }, {
        headers: {
          'Authorization': `Bearer ${user.token}`
        }
      });

      setSuccess('Product added to order successfully!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add product to order');
      setTimeout(() => setError(''), 3000);
    }
  };

  if (loading) return <div className="loading">Loading products...</div>;

  return (
    <div>
      <h2>Products</h2>
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}
      
      <div className="products-grid">
        {products.map(product => (
          <div key={product._id} className="product-card">
            <h3>{product.name}</h3>
            <p>{product.description}</p>
            <div className="price">${product.price}</div>
            <button 
              className="btn" 
              onClick={() => addToOrder(product._id)}
            >
              Add to Order
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Products;
