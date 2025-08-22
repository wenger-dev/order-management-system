import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, Navigate } from 'react-router-dom';
import Register from './components/Register';
import Login from './components/Login';
import Products from './components/Products';
import Orders from './components/Orders';
import { AuthContext } from './context/AuthContext';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));

  useEffect(() => {
    if (token) {
      // Verify token and set user
      setUser({ token });
    }
  }, [token]);

  const login = (userData, authToken) => {
    setUser(userData);
    setToken(authToken);
    localStorage.setItem('token', authToken);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      <div className="App">
        <nav className="navbar">
          <div className="container">
            <h1>Order Management System</h1>
            {user ? (
              <>
                <Link to="/products">Products</Link>
                <Link to="/orders">My Orders</Link>
                <button onClick={logout} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}>
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/register">Register</Link>
                <Link to="/login">Login</Link>
              </>
            )}
          </div>
        </nav>

        <div className="container">
          <Routes>
            <Route path="/" element={<Navigate to={user ? "/products" : "/login"} />} />
            <Route path="/register" element={!user ? <Register /> : <Navigate to="/products" />} />
            <Route path="/login" element={!user ? <Login /> : <Navigate to="/products" />} />
            <Route path="/products" element={user ? <Products /> : <Navigate to="/login" />} />
            <Route path="/orders" element={user ? <Orders /> : <Navigate to="/login" />} />
          </Routes>
        </div>
      </div>
    </AuthContext.Provider>
  );
}

export default App;
