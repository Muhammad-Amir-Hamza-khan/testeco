
import React, { useState, useEffect, createContext, useContext, useRef } from 'react';
import { HashRouter, Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, User as UserIcon, LogOut, Menu, X, Search, ShoppingBag, LayoutDashboard, Sparkles, Trash2, Plus, ArrowRight, ShieldCheck, Users, Package, Camera, Upload, RefreshCw, Star, Store } from 'lucide-react';
import { User, Product, CartItem, UserRole, Order, FilterState } from './types';
import { db } from './services/db';
import { CATEGORIES, BRANDS } from './constants';
import { getShoppingAdvice } from './services/gemini';

// --- Contexts ---
const AuthContext = createContext<{
  user: User | null;
  login: (email: string, password: string, role: UserRole) => void;
  logout: () => void;
} | undefined>(undefined);

const CartContext = createContext<{
  cart: CartItem[];
  addToCart: (product: Product) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  total: number;
} | undefined>(undefined);

// --- Components ---

const Navbar = () => {
  const auth = useContext(AuthContext);
  const cartCtx = useContext(CartContext);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navigate = useNavigate();

  // Added generic type <number> and optional chaining to ensure cart reduction works correctly with the context.
  const cartCount = cartCtx?.cart?.reduce<number>((acc, item) => acc + item.quantity, 0) || 0;

  return (
    <nav className="bg-white border-b sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <Link to="/" className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <ShoppingBag className="text-white w-5 h-5" />
            </div>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-violet-600">Lumina</span>
          </Link>

          <div className="hidden md:flex items-center space-x-8">
            <Link to="/" className="text-gray-600 hover:text-indigo-600 transition">Shop</Link>
            {auth?.user?.role === UserRole.SELLER && (
              <Link to="/dashboard" className="text-gray-600 hover:text-indigo-600 flex items-center gap-1 transition">
                <LayoutDashboard className="w-4 h-4" /> Dashboard
              </Link>
            )}
            {auth?.user?.role === UserRole.ADMIN && (
              <Link to="/admin" className="text-gray-600 hover:text-indigo-600 flex items-center gap-1 transition">
                <ShieldCheck className="w-4 h-4" /> Admin
              </Link>
            )}
            <Link to="/cart" className="relative group transition">
              <ShoppingCart className="w-6 h-6 text-gray-600 group-hover:text-indigo-600" />
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-indigo-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full ring-2 ring-white">
                  {cartCount}
                </span>
              )}
            </Link>
            {auth?.user ? (
              <div className="flex items-center space-x-4">
                <Link to="/profile" className="flex items-center space-x-2 text-gray-600 hover:text-indigo-600 transition">
                  <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden border border-gray-200">
                    {auth.user.profileImage ? <img src={auth.user.profileImage} alt="Profile" className="w-full h-full object-cover" /> : <UserIcon className="w-5 h-5 text-gray-500" />}
                  </div>
                  <span className="text-sm font-medium">{auth.user.name}</span>
                </Link>
                <button onClick={() => { auth.logout(); navigate('/'); }} className="text-gray-400 hover:text-red-500 transition">
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <Link to="/login" className="bg-indigo-600 text-white px-5 py-2 rounded-full font-medium hover:bg-indigo-700 transition">Sign In</Link>
            )}
          </div>

          <div className="md:hidden">
            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-2">
              {isMenuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </div>

      {isMenuOpen && (
        <div className="md:hidden bg-white border-t px-4 py-4 flex flex-col space-y-4">
          <Link to="/" onClick={() => setIsMenuOpen(false)}>Shop</Link>
          <Link to="/cart" onClick={() => setIsMenuOpen(false)}>Cart ({cartCount})</Link>
          {auth?.user?.role === UserRole.ADMIN && <Link to="/admin" onClick={() => setIsMenuOpen(false)}>Admin</Link>}
          {auth?.user ? (
            <>
              <Link to="/profile" onClick={() => setIsMenuOpen(false)}>Profile</Link>
              <button onClick={() => { auth.logout(); setIsMenuOpen(false); navigate('/'); }} className="text-left text-red-500">Sign Out</button>
            </>
          ) : (
            <Link to="/login" onClick={() => setIsMenuOpen(false)}>Sign In</Link>
          )}
        </div>
      )}
    </nav>
  );
};

const ProductCard: React.FC<{ product: Product }> = ({ product }) => {
  const cartCtx = useContext(CartContext);
  return (
    <div className="group bg-white rounded-2xl overflow-hidden border border-gray-100 hover:shadow-xl transition-all duration-300">
      <div className="block relative aspect-square overflow-hidden bg-gray-100">
        <img 
          src={product.imageUrl} 
          alt={product.title} 
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
        />
        <div className="absolute top-2 right-2 flex flex-col items-end gap-1">
          <div className="bg-white/90 backdrop-blur-sm px-2 py-1 rounded-lg text-[10px] font-bold text-indigo-600 shadow-sm uppercase tracking-wider">
            {product.category}
          </div>
        </div>
      </div>
      <div className="p-4">
        <div className="mb-2">
          <div className="flex items-center gap-1 text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">
            <Store className="w-3 h-3" />
            <span>Sold by: {product.sellerName || 'Unknown Seller'}</span>
          </div>
          <div className="flex justify-between items-start">
            <h3 className="font-semibold text-gray-900 group-hover:text-indigo-600 transition truncate pr-4">{product.title}</h3>
            <p className="text-indigo-600 font-bold">${product.price.toFixed(2)}</p>
          </div>
        </div>
        <p className="text-gray-500 text-sm line-clamp-2 mb-4 h-10">{product.description}</p>
        <div className="flex items-center justify-between mt-auto">
          <div className="flex items-center text-yellow-500 bg-yellow-50 px-2 py-1 rounded-lg">
            <Star className="w-3 h-3 fill-current mr-1" />
            <span className="text-xs font-bold text-yellow-700">{product.rating}</span>
          </div>
          <button 
            onClick={(e) => { e.preventDefault(); cartCtx?.addToCart(product); }}
            className="p-2 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-600 hover:text-white transition-colors duration-200"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

const AIAssistant = ({ products }: { products: Product[] }) => {
  const [query, setQuery] = useState('');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    const advice = await getShoppingAdvice(query, products);
    setResponse(advice || "Something went wrong.");
    setLoading(false);
  };

  return (
    <div className="fixed bottom-6 right-6 z-40">
      {isOpen ? (
        <div className="bg-white rounded-3xl shadow-2xl w-80 md:w-96 overflow-hidden border border-gray-100 animate-in slide-in-from-bottom-4 duration-300">
          <div className="bg-indigo-600 p-4 text-white flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5" />
              <span className="font-bold">Lumina Assistant</span>
            </div>
            <button onClick={() => setIsOpen(false)}><X className="w-5 h-5" /></button>
          </div>
          <div className="p-4 h-96 flex flex-col">
            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4 mb-4">
              <div className="bg-indigo-50 text-indigo-800 p-3 rounded-2xl rounded-tl-none text-sm">
                Hi! I'm Lumina. Tell me what you're looking for, or ask for a recommendation!
              </div>
              {response && (
                <div className="bg-gray-50 border p-3 rounded-2xl rounded-tr-none text-sm whitespace-pre-line">
                  {response}
                </div>
              )}
              {loading && <div className="text-gray-400 text-xs animate-pulse">Lumina is thinking...</div>}
            </div>
            <form onSubmit={handleAsk} className="relative">
              <input 
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ask Lumina anything..."
                className="w-full pl-4 pr-12 py-3 bg-gray-100 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:bg-white transition"
              />
              <button disabled={loading} className="absolute right-2 top-1.5 p-1.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50">
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      ) : (
        <button 
          onClick={() => setIsOpen(true)}
          className="w-14 h-14 bg-indigo-600 rounded-full flex items-center justify-center shadow-lg hover:shadow-indigo-500/50 hover:scale-110 transition-all duration-300 group"
        >
          <Sparkles className="text-white w-6 h-6 group-hover:rotate-12 transition-transform" />
        </button>
      )}
    </div>
  );
};

// --- Pages ---

const HomePage = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [filters, setFilters] = useState<FilterState>({
    category: [],
    priceRange: [0, 1000],
    brand: [],
    searchQuery: ''
  });

  useEffect(() => {
    setProducts(db.getProducts());
  }, []);

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.title.toLowerCase().includes(filters.searchQuery.toLowerCase()) || 
                         p.description.toLowerCase().includes(filters.searchQuery.toLowerCase());
    const matchesCategory = filters.category.length === 0 || filters.category.includes(p.category);
    const matchesBrand = filters.brand.length === 0 || filters.brand.includes(p.brand);
    const matchesPrice = p.price >= filters.priceRange[0] && p.price <= filters.priceRange[1];
    return matchesSearch && matchesCategory && matchesBrand && matchesPrice;
  });

  const toggleCategory = (cat: string) => {
    setFilters(prev => ({
      ...prev,
      category: prev.category.includes(cat) ? prev.category.filter(c => c !== cat) : [...prev.category, cat]
    }));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row gap-8">
        {/* Sidebar */}
        <div className="w-full md:w-64 space-y-8 shrink-0">
          <div>
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4">Search</h3>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input 
                type="text" 
                placeholder="Find items..."
                className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition"
                value={filters.searchQuery}
                onChange={(e) => setFilters(prev => ({ ...prev, searchQuery: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4">Categories</h3>
            <div className="space-y-2">
              {CATEGORIES.map(cat => (
                <label key={cat} className="flex items-center space-x-3 cursor-pointer group">
                  <input 
                    type="checkbox" 
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-gray-300"
                    checked={filters.category.includes(cat)}
                    onChange={() => toggleCategory(cat)}
                  />
                  <span className="text-gray-600 group-hover:text-indigo-600 transition">{cat}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4">Price Range</h3>
            <div className="space-y-4">
               <input 
                  type="range" 
                  min="0" 
                  max="1000" 
                  step="10"
                  className="w-full accent-indigo-600"
                  value={filters.priceRange[1]}
                  onChange={(e) => setFilters(prev => ({ ...prev, priceRange: [0, parseInt(e.target.value)] }))}
               />
               <div className="flex justify-between text-sm text-gray-500 font-medium">
                 <span>$0</span>
                 <span>${filters.priceRange[1]}</span>
               </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold text-gray-900">Recommended for You</h2>
            <p className="text-gray-500 text-sm font-medium">{filteredProducts.length} items found</p>
          </div>

          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <Search className="w-8 h-8 text-gray-300" />
              </div>
              <h3 className="text-lg font-bold text-gray-900">No products found</h3>
              <p className="text-gray-500">Try adjusting your filters or search terms.</p>
              <button onClick={() => setFilters({ category: [], priceRange: [0, 1000], brand: [], searchQuery: '' })} className="mt-4 text-indigo-600 font-bold hover:underline">Clear all filters</button>
            </div>
          )}
        </div>
      </div>
      <AIAssistant products={products} />
    </div>
  );
};

const CartPage = () => {
  const cartCtx = useContext(CartContext);
  const auth = useContext(AuthContext);
  const navigate = useNavigate();

  if (!cartCtx?.cart.length) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-6">
          <ShoppingCart className="w-10 h-10 text-indigo-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Your cart is empty</h2>
        <p className="text-gray-500 mb-8">Looks like you haven't added anything to your cart yet.</p>
        <Link to="/" className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-indigo-700 transition inline-block">Start Shopping</Link>
      </div>
    );
  }

  const handleCheckout = () => {
    if (!auth?.user) {
      navigate('/login');
      return;
    }
    const newOrder: Order = {
      id: Math.random().toString(36).substr(2, 9),
      buyerId: auth.user.id,
      items: cartCtx.cart,
      total: cartCtx.total,
      status: 'completed', // For demo auto-complete so user can rate
      createdAt: new Date().toISOString(),
      shippingAddress: '123 Lumina St, Dream City',
      isRated: false
    };
    db.addOrder(newOrder);
    cartCtx.clearCart();
    alert('Order placed successfully!');
    navigate('/profile');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Shopping Cart</h1>
      <div className="flex flex-col lg:flex-row gap-12">
        <div className="flex-1 space-y-6">
          {cartCtx.cart.map(item => (
            <div key={item.id} className="flex items-center gap-6 p-4 bg-white rounded-2xl border border-gray-100 shadow-sm">
              <img src={item.imageUrl} alt={item.title} className="w-24 h-24 object-cover rounded-xl" />
              <div className="flex-1">
                <h3 className="font-bold text-lg">{item.title}</h3>
                <div className="flex items-center gap-2 text-xs text-gray-400 mb-1">
                  <Store className="w-3 h-3" />
                  <span>{item.sellerName}</span>
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-indigo-600 font-bold">${item.price.toFixed(2)}</p>
                  <p className="text-gray-500 text-sm">Qty: {item.quantity}</p>
                </div>
              </div>
              <button onClick={() => cartCtx.removeFromCart(item.id)} className="p-2 text-gray-400 hover:text-red-500 transition">
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          ))}
        </div>
        <div className="w-full lg:w-96">
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-xl sticky top-24">
            <h2 className="text-xl font-bold mb-6">Order Summary</h2>
            <div className="space-y-4 mb-6">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>${cartCtx.total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Shipping</span>
                <span className="text-green-600 font-medium">Free</span>
              </div>
              <div className="border-t pt-4 flex justify-between font-bold text-lg text-gray-900">
                <span>Total</span>
                <span>${cartCtx.total.toFixed(2)}</span>
              </div>
            </div>
            <button 
              onClick={handleCheckout}
              className="w-full bg-indigo-600 text-white py-4 rounded-xl font-bold hover:bg-indigo-700 transition shadow-lg shadow-indigo-200"
            >
              Checkout
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const SellerDashboard = () => {
  const auth = useContext(AuthContext);
  const [products, setProducts] = useState<Product[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newProduct, setNewProduct] = useState<Partial<Product>>({
    title: '', description: '', price: 0, category: CATEGORIES[0], stock: 0, imageUrl: ''
  });
  const [isCameraActive, setIsCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setProducts(db.getProducts().filter(p => p.sellerId === auth?.user?.id));
  }, [auth]);

  const handleAdd = () => {
    if (!newProduct.imageUrl) {
      alert("Please provide a product image");
      return;
    }
    const p: Product = {
      ...newProduct as Product,
      id: Math.random().toString(36).substr(2, 9),
      sellerId: auth?.user?.id || '',
      sellerName: auth?.user?.name || 'Store',
      brand: 'Lumina',
      rating: 5.0,
      ratingCount: 1
    };
    db.saveProduct(p);
    setProducts([...products, p]);
    setIsAdding(false);
    setNewProduct({ title: '', description: '', price: 0, category: CATEGORIES[0], stock: 0, imageUrl: '' });
  };

  const startCamera = async () => {
    setIsCameraActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera error:", err);
      alert("Could not access camera");
      setIsCameraActive(false);
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        const dataUrl = canvasRef.current.toDataURL('image/jpeg');
        setNewProduct({ ...newProduct, imageUrl: dataUrl });
        stopCamera();
      }
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewProduct({ ...newProduct, imageUrl: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDelete = (id: string) => {
    db.deleteProduct(id);
    setProducts(products.filter(p => p.id !== id));
  };

  if (auth?.user?.role !== UserRole.SELLER) return <Navigate to="/" />;

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Seller Dashboard</h1>
        <button 
          onClick={() => setIsAdding(true)}
          className="bg-indigo-600 text-white px-6 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-indigo-700 transition"
        >
          <Plus className="w-5 h-5" /> Add Product
        </button>
      </div>

      {isAdding && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 w-full max-w-lg shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold mb-6">List New Product</h2>
            <div className="space-y-4">
              <div className="relative aspect-video bg-gray-100 rounded-2xl overflow-hidden border-2 border-dashed border-gray-200 flex items-center justify-center">
                {isCameraActive ? (
                  <div className="relative w-full h-full">
                    <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                    <button onClick={capturePhoto} className="absolute bottom-4 left-1/2 -translate-x-1/2 p-4 bg-white rounded-full shadow-lg hover:scale-110 transition active:scale-95">
                      <Camera className="w-6 h-6 text-indigo-600" />
                    </button>
                    <button onClick={stopCamera} className="absolute top-4 right-4 p-2 bg-black/50 text-white rounded-full">
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                ) : newProduct.imageUrl ? (
                  <div className="relative w-full h-full">
                    <img src={newProduct.imageUrl} className="w-full h-full object-cover" />
                    <button onClick={() => setNewProduct({ ...newProduct, imageUrl: '' })} className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full">
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-4 text-gray-400 p-8 text-center">
                    <div className="flex gap-4">
                      <button onClick={startCamera} className="p-4 bg-white rounded-2xl shadow-sm border border-gray-100 hover:border-indigo-600 transition flex flex-col items-center gap-2 text-gray-600">
                        <Camera className="w-6 h-6 text-indigo-600" />
                        <span className="text-xs font-bold">Camera</span>
                      </button>
                      <button onClick={() => fileInputRef.current?.click()} className="p-4 bg-white rounded-2xl shadow-sm border border-gray-100 hover:border-indigo-600 transition flex flex-col items-center gap-2 text-gray-600">
                        <Upload className="w-6 h-6 text-indigo-600" />
                        <span className="text-xs font-bold">Upload</span>
                      </button>
                    </div>
                    <p className="text-sm">Provide a clear image of your product</p>
                    <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileUpload} />
                    <canvas ref={canvasRef} className="hidden" />
                  </div>
                )}
              </div>

              <input placeholder="Title" className="w-full p-3 bg-gray-50 border rounded-xl" value={newProduct.title} onChange={e => setNewProduct({...newProduct, title: e.target.value})} />
              <textarea placeholder="Description" className="w-full p-3 bg-gray-50 border rounded-xl" value={newProduct.description} onChange={e => setNewProduct({...newProduct, description: e.target.value})} />
              <div className="grid grid-cols-2 gap-4">
                <input type="number" placeholder="Price" className="p-3 bg-gray-50 border rounded-xl" value={newProduct.price || ''} onChange={e => setNewProduct({...newProduct, price: parseFloat(e.target.value)})} />
                <input type="number" placeholder="Stock" className="p-3 bg-gray-50 border rounded-xl" value={newProduct.stock || ''} onChange={e => setNewProduct({...newProduct, stock: parseInt(e.target.value)})} />
              </div>
              <select className="w-full p-3 bg-gray-50 border rounded-xl" value={newProduct.category} onChange={e => setNewProduct({...newProduct, category: e.target.value})}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="flex gap-4 mt-8">
              <button onClick={() => setIsAdding(false)} className="flex-1 py-3 font-bold text-gray-500 hover:text-gray-700 transition">Cancel</button>
              <button onClick={handleAdd} className="flex-1 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition shadow-lg shadow-indigo-100">Create Listing</button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Product</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Stock</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Price</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {products.map(p => (
              <tr key={p.id}>
                <td className="px-6 py-4 flex items-center gap-4">
                  <img src={p.imageUrl} className="w-12 h-12 rounded-lg object-cover" alt="" />
                  <span className="font-medium text-gray-900">{p.title}</span>
                </td>
                <td className="px-6 py-4 text-gray-600">{p.stock} units</td>
                <td className="px-6 py-4 font-bold text-indigo-600">${p.price.toFixed(2)}</td>
                <td className="px-6 py-4">
                  <button onClick={() => handleDelete(p.id)} className="text-red-400 hover:text-red-600 p-2 rounded-lg hover:bg-red-50 transition">
                    <Trash2 className="w-5 h-5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {products.length === 0 && <div className="p-20 text-center text-gray-400">No products listed yet.</div>}
      </div>
    </div>
  );
};

const AdminDashboard = () => {
  const auth = useContext(AuthContext);
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [activeTab, setActiveTab] = useState<'orders' | 'users'>('orders');

  useEffect(() => {
    setOrders(db.getOrders());
    setUsers(db.getUsers());
  }, []);

  if (auth?.user?.role !== UserRole.ADMIN) return <Navigate to="/" />;

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-8">Admin Oversight Panel</h1>
      
      <div className="flex gap-4 mb-8">
        <button 
          onClick={() => setActiveTab('orders')}
          className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition ${activeTab === 'orders' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'bg-white text-gray-500 hover:bg-gray-50'}`}
        >
          <Package className="w-5 h-5" /> Orders ({orders.length})
        </button>
        <button 
          onClick={() => setActiveTab('users')}
          className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition ${activeTab === 'users' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'bg-white text-gray-500 hover:bg-gray-50'}`}
        >
          <Users className="w-5 h-5" /> Users ({users.length})
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        {activeTab === 'orders' ? (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Order ID</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Buyer</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Total</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orders.map(o => {
                const buyer = users.find(u => u.id === o.buyerId);
                return (
                  <tr key={o.id}>
                    <td className="px-6 py-4 font-mono font-bold text-gray-600">#{o.id}</td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-medium text-gray-900">{buyer?.name || 'Unknown'}</span>
                        <span className="text-xs text-gray-400">{buyer?.email || o.buyerId}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-bold text-indigo-600">${o.total.toFixed(2)}</td>
                    <td className="px-6 py-4 text-gray-500 text-sm">{new Date(o.createdAt).toLocaleDateString()}</td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-yellow-50 text-yellow-700 rounded-lg text-xs font-bold">{o.status.toUpperCase()}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">User</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Email</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Role</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map(u => (
                <tr key={u.id}>
                  <td className="px-6 py-4 font-medium text-gray-900">{u.name}</td>
                  <td className="px-6 py-4 text-gray-600">{u.email}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-lg text-xs font-bold ${
                      u.role === UserRole.ADMIN ? 'bg-purple-50 text-purple-700' :
                      u.role === UserRole.SELLER ? 'bg-orange-50 text-orange-700' :
                      'bg-indigo-50 text-indigo-700'
                    }`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-green-600 font-medium text-sm">Active</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {(activeTab === 'orders' ? orders.length : users.length) === 0 && (
          <div className="p-20 text-center text-gray-400">No data to display.</div>
        )}
      </div>
    </div>
  );
};

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>(UserRole.BUYER);
  const auth = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      alert("Password is required");
      return;
    }
    auth?.login(email, password, role);
    navigate('/');
  };

  return (
    <div className="max-w-md mx-auto mt-20 p-8 bg-white rounded-3xl border border-gray-100 shadow-2xl">
      <div className="text-center mb-8">
        <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <ShoppingBag className="text-white w-8 h-8" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900">Welcome Back</h1>
        <p className="text-gray-500">Sign in to Lumina Marketplace</p>
      </div>
      <form onSubmit={handleLogin} className="space-y-6">
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">Email Address</label>
          <input 
            type="email" 
            required 
            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-600 focus:bg-white transition"
            placeholder="name@example.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">Password</label>
          <input 
            type="password" 
            required 
            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-600 focus:bg-white transition"
            placeholder="••••••••"
            value={password}
            onChange={e => setPassword(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">I am a...</label>
          <div className="grid grid-cols-3 gap-2">
            <button 
              type="button"
              onClick={() => setRole(UserRole.BUYER)}
              className={`py-3 rounded-xl border-2 font-bold transition text-xs ${role === UserRole.BUYER ? 'border-indigo-600 bg-indigo-50 text-indigo-600' : 'border-gray-100 bg-gray-50 text-gray-400'}`}
            >
              Buyer
            </button>
            <button 
              type="button"
              onClick={() => setRole(UserRole.SELLER)}
              className={`py-3 rounded-xl border-2 font-bold transition text-xs ${role === UserRole.SELLER ? 'border-indigo-600 bg-indigo-50 text-indigo-600' : 'border-gray-100 bg-gray-50 text-gray-400'}`}
            >
              Seller
            </button>
            <button 
              type="button"
              onClick={() => setRole(UserRole.ADMIN)}
              className={`py-3 rounded-xl border-2 font-bold transition text-xs ${role === UserRole.ADMIN ? 'border-indigo-600 bg-indigo-50 text-indigo-600' : 'border-gray-100 bg-gray-50 text-gray-400'}`}
            >
              Admin
            </button>
          </div>
        </div>
        <button type="submit" className="w-full bg-indigo-600 text-white py-4 rounded-xl font-bold hover:bg-indigo-700 transition shadow-lg shadow-indigo-200">
          Sign In
        </button>
      </form>
    </div>
  );
};

const ProfilePage = () => {
  const auth = useContext(AuthContext);
  const [orders, setOrders] = useState<Order[]>([]);
  const [ratingOrder, setRatingOrder] = useState<Order | null>(null);
  const [currentRating, setCurrentRating] = useState<Record<string, number>>({});

  useEffect(() => {
    refreshOrders();
  }, [auth]);

  const refreshOrders = () => {
    if (auth?.user) {
      setOrders(db.getOrders().filter(o => o.buyerId === auth.user?.id));
    }
  };

  const handleRatingSubmit = (order: Order) => {
    Object.entries(currentRating).forEach(([productId, rating]) => {
      db.updateProductRating(productId, rating);
    });
    db.markOrderAsRated(order.id);
    setRatingOrder(null);
    setCurrentRating({});
    refreshOrders();
    alert("Thanks for your feedback!");
  };

  if (!auth?.user) return <Navigate to="/login" />;

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm mb-12 flex items-center gap-8">
        <div className="w-24 h-24 rounded-full bg-indigo-100 flex items-center justify-center border-4 border-indigo-50 overflow-hidden">
          {auth.user.profileImage ? <img src={auth.user.profileImage} alt="" className="w-full h-full object-cover" /> : <UserIcon className="w-10 h-10 text-indigo-400" />}
        </div>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{auth.user.name}</h1>
          <p className="text-gray-500 font-medium">{auth.user.email}</p>
          <span className="mt-2 inline-block px-3 py-1 bg-indigo-100 text-indigo-700 text-xs font-bold rounded-full">{auth.user.role}</span>
        </div>
      </div>

      <h2 className="text-2xl font-bold mb-6">Order History</h2>
      <div className="space-y-6">
        {orders.length > 0 ? orders.map(order => (
          <div key={order.id} className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
            <div className="p-6 border-b flex justify-between items-center bg-gray-50/50">
              <div className="flex gap-8">
                <div>
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Order ID</p>
                  <p className="font-mono font-bold text-gray-900">#{order.id}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Date</p>
                  <p className="text-sm font-bold text-gray-700">{new Date(order.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
              <div className="text-right flex flex-col items-end gap-2">
                <span className="px-2 py-1 bg-green-50 text-green-700 text-[10px] font-bold rounded uppercase tracking-wider">{order.status}</span>
                {!order.isRated && order.status === 'completed' && (
                  <button 
                    onClick={() => setRatingOrder(order)}
                    className="flex items-center gap-1 text-indigo-600 font-bold text-xs hover:underline"
                  >
                    <Star className="w-3 h-3" /> Rate items
                  </button>
                )}
                {order.isRated && (
                  <div className="flex items-center gap-1 text-gray-400 font-bold text-xs">
                    <Star className="w-3 h-3 fill-current" /> Rated
                  </div>
                )}
              </div>
            </div>
            <div className="p-6">
              {order.items.map(item => (
                <div key={item.id} className="flex items-center gap-4 mb-4 last:mb-0">
                  <img src={item.imageUrl} className="w-12 h-12 rounded-lg object-cover" alt="" />
                  <div className="flex-1">
                    <p className="font-bold text-gray-900">{item.title}</p>
                    <div className="flex items-center gap-2 text-[10px] text-gray-400">
                      <Store className="w-3 h-3" />
                      <span>{item.sellerName}</span>
                      <span className="mx-1">•</span>
                      <span>Qty: {item.quantity}</span>
                    </div>
                  </div>
                  <p className="font-bold text-gray-900">${(item.price * item.quantity).toFixed(2)}</p>
                </div>
              ))}
            </div>
            <div className="p-6 bg-gray-50/30 border-t flex justify-between items-center">
              <span className="text-gray-500 font-medium">Total Amount</span>
              <span className="text-xl font-bold text-indigo-600">${order.total.toFixed(2)}</span>
            </div>
          </div>
        )) : (
          <div className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-gray-100">
             <ShoppingBag className="w-12 h-12 text-gray-200 mx-auto mb-4" />
             <p className="text-gray-400 font-medium">No orders found.</p>
          </div>
        )}
      </div>

      {/* Rating Modal */}
      {ratingOrder && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 w-full max-w-lg shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Rate Your Experience</h2>
              <button onClick={() => setRatingOrder(null)} className="p-2 hover:bg-gray-100 rounded-full transition"><X className="w-5 h-5" /></button>
            </div>
            <p className="text-gray-500 mb-6">How was your experience with these items and sellers?</p>
            
            <div className="space-y-6 mb-8 max-h-[50vh] overflow-y-auto pr-2 custom-scrollbar">
              {ratingOrder.items.map(item => (
                <div key={item.id} className="space-y-3">
                  <div className="flex items-center gap-3">
                    <img src={item.imageUrl} className="w-10 h-10 rounded-lg object-cover" alt="" />
                    <div>
                      <p className="font-bold text-sm text-gray-900">{item.title}</p>
                      <p className="text-[10px] text-indigo-600 font-bold uppercase tracking-wider">{item.sellerName}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button 
                        key={star}
                        onClick={() => setCurrentRating(prev => ({ ...prev, [item.id]: star }))}
                        className={`p-2 rounded-xl transition-all ${
                          (currentRating[item.id] || 0) >= star 
                            ? 'text-yellow-500 bg-yellow-50 scale-110' 
                            : 'text-gray-300 bg-gray-50 hover:bg-gray-100'
                        }`}
                      >
                        <Star className={`w-6 h-6 ${(currentRating[item.id] || 0) >= star ? 'fill-current' : ''}`} />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <button 
              disabled={Object.keys(currentRating).length === 0}
              onClick={() => handleRatingSubmit(ratingOrder)}
              className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold hover:bg-indigo-700 transition disabled:opacity-50"
            >
              Submit Reviews
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// --- App Root ---

const App = () => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('lumina_current_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('lumina_cart');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    db.init();
  }, []);

  useEffect(() => {
    localStorage.setItem('lumina_cart', JSON.stringify(cart));
  }, [cart]);

  const login = (email: string, password: string, role: UserRole) => {
    const users = db.getUsers();
    let found = users.find((u: User) => u.email === email && u.role === role);
    
    if (found) {
      if (found.password !== password) {
        alert("Incorrect password");
        return;
      }
    } else {
      found = { 
        id: Math.random().toString(36).substr(2, 9), 
        name: email.split('@')[0], 
        email, 
        password, 
        role 
      };
      const currentUsers = JSON.parse(localStorage.getItem('lumina_users') || '[]');
      localStorage.setItem('lumina_users', JSON.stringify([...currentUsers, found]));
    }
    
    setUser(found);
    localStorage.setItem('lumina_current_user', JSON.stringify(found));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('lumina_current_user');
  };

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const clearCart = () => setCart([]);

  // Fix: Explicitly provide the generic type <number> to reduce to avoid 'unknown' type errors during compilation.
  const total = cart.reduce<number>((acc, item) => acc + (item.price * item.quantity), 0);

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      <CartContext.Provider value={{ cart, addToCart, removeFromCart, clearCart, total }}>
        <HashRouter>
          <div className="min-h-screen flex flex-col">
            <Navbar />
            <main className="flex-1 bg-gray-50/30">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/dashboard" element={<SellerDashboard />} />
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="*" element={<Navigate to="/" />} />
              </Routes>
            </main>
            <footer className="bg-white border-t py-12">
              <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-4 gap-12">
                <div className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
                      <ShoppingBag className="text-white w-5 h-5" />
                    </div>
                    <span className="text-xl font-bold">Lumina</span>
                  </div>
                  <p className="text-gray-500 text-sm">Elevating your shopping experience with curated products and AI-powered discovery.</p>
                </div>
                <div>
                  <h4 className="font-bold mb-4">Shop</h4>
                  <ul className="space-y-2 text-sm text-gray-500">
                    <li><Link to="/">All Products</Link></li>
                    <li><Link to="/">Featured</Link></li>
                    <li><Link to="/">New Arrivals</Link></li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-bold mb-4">Support</h4>
                  <ul className="space-y-2 text-sm text-gray-500">
                    <li><a href="#">Shipping Policy</a></li>
                    <li><a href="#">Returns</a></li>
                    <li><a href="#">FAQ</a></li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-bold mb-4">Newsletter</h4>
                  <p className="text-sm text-gray-500 mb-4">Join our list for exclusive drops.</p>
                  <div className="flex gap-2">
                    <input className="flex-1 bg-gray-50 border rounded-lg px-3 py-2 text-sm" placeholder="Email" />
                    <button className="bg-black text-white px-4 py-2 rounded-lg text-sm font-bold">Join</button>
                  </div>
                </div>
              </div>
              <div className="max-w-7xl mx-auto px-4 pt-12 mt-12 border-t text-center text-gray-400 text-xs">
                © 2024 Lumina Marketplace. All rights reserved.
              </div>
            </footer>
          </div>
        </HashRouter>
      </CartContext.Provider>
    </AuthContext.Provider>
  );
};

export default App;
