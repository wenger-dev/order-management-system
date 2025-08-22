import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import axios from 'axios';

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useContext(AuthContext);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const response = await axios.get('/orders', {
        headers: {
          'Authorization': `Bearer ${user.token}`
        }
      });
      setOrders(response.data);
      setLoading(false);
    } catch (err) {
      setError('Failed to fetch orders');
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">Loading orders...</div>;

  return (
    <div>
      <h2>My Orders</h2>
      {error && <div className="alert alert-error">{error}</div>}
      
      {orders.length === 0 ? (
        <div className="orders-list">
          <p>No orders found.</p>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map(order => (
            <div key={order._id} className="order-item">
              <h3>Order #{order._id.slice(-6)}</h3>
              <p><strong>Status:</strong> {order.status}</p>
              <p><strong>Total:</strong> ${order.total}</p>
              <p><strong>Date:</strong> {new Date(order.createdAt).toLocaleDateString()}</p>
              {order.items && order.items.length > 0 && (
                <div>
                  <strong>Items:</strong>
                  <ul>
                    {order.items.map(item => (
                      <li key={item._id}>
                        {item.product?.name || 'Unknown Product'} - Qty: {item.quantity} - ${item.price}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Orders;
