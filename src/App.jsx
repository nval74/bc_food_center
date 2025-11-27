import React, { useState, useEffect, useCallback } from 'react';
import { User, Lock, Mail, Phone, MapPin, ShoppingBag, ChevronRight, Home, Package, Users, Settings, ChevronDown, Plus, Trash2, Edit, X, CornerDownLeft, ArrowLeft, Clock, CheckCircle } from 'lucide-react';

// Firebase Imports
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, onSnapshot, collection } from 'firebase/firestore';

// Global variables (provided by Canvas environment)
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {};
const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? initialAuthToken : null;

// Helper function to format currency
const formatRupiah = (number) => {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(number);
};

// --- Modal Component (Custom Alert/Confirmation) ---
const Modal = ({ title, message, isOpen, onClose, onConfirm, showConfirm = false, confirmText = 'Konfirmasi' }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-900 bg-opacity-70 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden transform transition-all">
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-bold text-gray-800">{title}</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
          </div>
          <p className="text-gray-600 mb-6">{message}</p>
          <div className="flex justify-end space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300 transition-colors"
            >
              Tutup
            </button>
            {showConfirm && (
              <button
                onClick={onConfirm}
                className="px-4 py-2 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 transition-colors"
              >
                {confirmText}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// --- BUYER COMPONENTS ---

// 1. BuyerTransactionDetail Component
const BuyerTransactionDetail = ({ transaction, setCurrentBuyerPage }) => {
  if (!transaction) return null; // Safety check

  // Recalculate total for display assurance
  const calculatedTotal = transaction.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const dibayar = 100000; // Mock payment amount for Cash
  const kembali = dibayar - calculatedTotal;

  return (
    <div className="max-w-md mx-auto p-4 md:p-8 bg-white rounded-2xl shadow-xl">
      <div className="text-center mb-6">
        <h2 className="text-xl font-bold text-gray-900">Business Center Food Net</h2>
        <p className="text-lg font-semibold text-gray-700 mb-1">{transaction.merchantName}</p>
        <p className="text-sm text-gray-500">12 Oktober 2025, 14:32</p>
      </div>

      {/* Invoice Details */}
      <div className="border rounded-xl p-4 mb-6 bg-gray-50">
        <div className="flex justify-between items-center mb-3 border-b pb-2">
          <p className="text-sm font-semibold text-gray-600">Invoice #{transaction.invoiceId || 'INV-2025-0012'}</p>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-green-500 text-white">Completed</span>
        </div>

        {transaction.items.map((item, index) => (
          <div key={index} className="flex justify-between py-2 border-b last:border-b-0">
            <div>
              <p className="text-gray-900 font-medium">{item.name}</p>
              {item.notes && <p className="text-xs text-gray-500 italic">Catatan: {item.notes}</p>}
            </div>
            <div className="text-right">
              <p className="text-gray-900 font-medium">x{item.quantity}</p>
              <p className="text-sm text-green-600">{formatRupiah(item.price * item.quantity)}</p>
            </div>
          </div>
        ))}

        <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-200">
          <p className="text-xl font-bold text-gray-900">Total</p>
          <p className="text-xl font-bold text-green-600">{formatRupiah(calculatedTotal)}</p>
        </div>
      </div>

      {/* Payment & Customer Info */}
      <div className="space-y-4">
        <div className="border-b pb-3">
          <h4 className="font-semibold text-gray-800 mb-2">Metode Pembayaran</h4>
          <div className="flex justify-between text-gray-600">
            <p>{transaction.paymentMethod}</p>
            {transaction.paymentMethod === 'Cash' && (
              <p>Dibayar: {formatRupiah(dibayar)} | Kembali: {formatRupiah(kembali)}</p>
            )}
          </div>
        </div>

        <div className="pb-3">
          <h4 className="font-semibold text-gray-800 mb-2">Informasi Pelanggan</h4>
          <div className="flex justify-between text-gray-600">
            <p>Nama:</p>
            <p className="font-medium">{transaction.customerName}</p>
          </div>
          <div className="flex justify-between text-gray-600">
            <p>Meja:</p>
            <p className="font-medium">No. {transaction.tableNumber}</p>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-6 space-y-3">
        <button
          className="w-full py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold rounded-xl flex items-center justify-center space-x-2 transition-colors shadow-sm"
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
            <path d="M15 8a3 3 0 10-2.977-2.63l-4.94 2.47a3 3 0 100 4.314l4.94 2.47a3 3 0 10.832-1.664l-4.94-2.47a3.033 3.033 0 000-.996l4.94-2.47C13.856 7.683 14.488 8 15 8z" />
          </svg>
          <span>Bagikan</span>
        </button>
        <button
          onClick={() => setCurrentBuyerPage({ page: 'home', store: null, tableNumber: transaction.tableNumber })}
          className="w-full py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-xl flex items-center justify-center space-x-2 transition-colors shadow-md"
        >
          <Home className="w-5 h-5" />
          <span>Kembali ke Beranda</span>
        </button>
      </div>
    </div>
  );
};

// 2. BuyerOrder Component
const BuyerOrder = ({ store, tableNumber, setCurrentBuyerPage }) => {
  // HARGA BARU
  const mockMenu = [
    { id: 1, name: 'Nasi Goreng Special', price: 12000, notes: '', quantity: 0 },
    { id: 2, name: 'Mie Ayam Jumbo', price: 12000, notes: '', quantity: 0 },
    { id: 3, name: 'Es Teh Manis', price: 5000, notes: '', quantity: 0 },
    { id: 4, name: 'Ayam Geprek', price: 13000, notes: '', quantity: 0 },
    { id: 5, name: 'Soto Padang', price: 10000, notes: '', quantity: 0 },
  ];

  const [orderItems, setOrderItems] = useState(mockMenu);
  const [selectedPayment, setSelectedPayment] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [localTableNumber, setLocalTableNumber] = useState(tableNumber || '');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalContent, setModalContent] = useState({});

  const calculateTotal = orderItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const totalItems = orderItems.reduce((sum, item) => sum + item.quantity, 0);

  const handleQuantityChange = (id, delta) => {
    setOrderItems(prevItems =>
      prevItems.map(item =>
        item.id === id ? { ...item, quantity: Math.max(0, item.quantity + delta) } : item
      )
    );
  };

  const handleNotesChange = (id, notes) => {
    setOrderItems(prevItems =>
      prevItems.map(item =>
        item.id === id ? { ...item, notes } : item
      )
    );
  };

  const handleCheckout = () => {
    if (!localTableNumber || !customerName || !selectedPayment || totalItems === 0) {
      setModalContent({
        title: 'Pembayaran Gagal',
        message: 'Mohon lengkapi Nomor Meja, Nama, Metode Pembayaran, dan pastikan ada menu yang dipesan.',
      });
      setIsModalOpen(true);
      return;
    }

    const finalItems = orderItems.filter(item => item.quantity > 0).map(item => ({
      name: item.name,
      price: item.price,
      quantity: item.quantity,
      notes: item.notes,
    }));

    const transactionData = {
      invoiceId: `INV-${Date.now().toString().slice(-6)}`,
      merchantName: store.name,
      items: finalItems,
      // Total dihitung saat checkout
      total: calculateTotal, 
      paymentMethod: selectedPayment,
      customerName,
      tableNumber: localTableNumber,
      date: new Date().toISOString(),
    };

    setCurrentBuyerPage({ page: 'transactionDetail', transaction: transactionData });
  };

  const isCheckoutDisabled = !localTableNumber || !customerName || !selectedPayment || totalItems === 0;

  return (
    <div className="max-w-md mx-auto p-4 md:p-0">
      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        title={modalContent.title}
        message={modalContent.message}
        onClose={() => setIsModalOpen(false)}
      />

      <div className="bg-white rounded-2xl shadow-xl p-6 mb-4">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">{store.name}</h2>
          <p className="text-lg font-semibold text-green-600 mb-4">Mau makan apa hari ini?</p>
          
          <div className="flex justify-around text-center text-gray-600 text-sm space-x-4">
            {/* Input No. Meja di dalam card */}
            <div className="p-3 bg-gray-100 rounded-lg flex-1">
              <p className="font-semibold">No. Meja</p>
               <input
                type="text"
                placeholder="15"
                value={localTableNumber}
                onChange={(e) => setLocalTableNumber(e.target.value)}
                className="w-full px-1 py-1 text-base text-center bg-transparent border-b border-gray-400 focus:border-green-600 outline-none font-bold text-gray-900"
              />
            </div>
            {/* Hari / Tanggal : Waktu */}
            <div className="p-3 bg-gray-100 rounded-lg flex-1">
              <p className="font-semibold">Hari / Tanggal : Waktu</p>
              <p className="text-xs">{new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
            </div>
          </div>
        </div>
        
        {/* Menu Items */}
        <div className="space-y-4 mb-6">
          {orderItems.map((item) => (
            <div key={item.id} className="bg-gray-50 p-4 rounded-xl shadow-sm">
              <div className="flex justify-between items-center mb-2">
                <p className="font-semibold text-gray-900">{item.name}</p>
                <p className="font-bold text-green-600">{formatRupiah(item.price)}</p>
              </div>
              
              {/* Quantity Control */}
              <div className="flex justify-between items-center">
                <input
                  type="text"
                  placeholder="Tambahkan catatan.."
                  value={item.notes}
                  onChange={(e) => handleNotesChange(item.id, e.target.value)}
                  className="w-2/3 px-3 py-2 text-sm rounded-lg border border-gray-300 focus:border-green-500 outline-none"
                />
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleQuantityChange(item.id, -1)}
                    className="w-8 h-8 flex items-center justify-center bg-gray-200 text-gray-700 rounded-full hover:bg-gray-300 transition-colors"
                  >
                    -
                  </button>
                  <span className="font-bold w-4 text-center">{item.quantity}</span>
                  <button
                    onClick={() => handleQuantityChange(item.id, 1)}
                    className="w-8 h-8 flex items-center justify-center bg-green-500 text-white rounded-full hover:bg-green-600 transition-colors"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Total & Payment Section */}
        <div className="bg-green-50 rounded-xl p-4 mb-6">
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center space-x-2 text-green-700">
              <ShoppingBag className="w-5 h-5" />
              <span className="font-semibold">{totalItems} item</span>
            </div>
            <span className="text-xl font-bold text-green-700">{formatRupiah(calculateTotal)}</span>
          </div>

          {/* Payment Method Selection */}
          <h4 className="font-semibold text-gray-800 mb-2">Metode Pembayaran:</h4>
          <div className="flex space-x-3 mb-4">
            <button
              onClick={() => setSelectedPayment('Cash')}
              className={`flex-1 py-3 font-semibold rounded-xl transition-all ${selectedPayment === 'Cash' ? 'bg-green-600 text-white shadow-md' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
            >
              Cash
            </button>
            <button
              onClick={() => setSelectedPayment('Qris')}
              className={`flex-1 py-3 font-semibold rounded-xl transition-all ${selectedPayment === 'Qris' ? 'bg-green-600 text-white shadow-md' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
            >
              Qris
            </button>
          </div>

          {/* Customer Name Input */}
          <input
            type="text"
            placeholder="Masukkan Nama...."
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-green-500 focus:border-green-500 transition-all font-medium outline-none"
          />
        </div>
        
        {/* Checkout Button */}
        <button
          onClick={handleCheckout}
          disabled={isCheckoutDisabled}
          className={`w-full py-4 font-bold rounded-xl transition-all transform ${
            isCheckoutDisabled
              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
              : 'bg-green-600 hover:bg-green-700 text-white shadow-lg'
          }`}
        >
          BAYAR SEKARANG ({formatRupiah(calculateTotal)})
        </button>
        
        {/* Kembali Button */}
        <button
          onClick={() => setCurrentBuyerPage({ page: 'home', store: null, tableNumber: localTableNumber })}
          className="w-full mt-3 py-3 text-green-600 font-semibold rounded-xl hover:text-green-700 transition-colors flex items-center justify-center space-x-2"
        >
          <CornerDownLeft className="w-5 h-5" />
          <span>Kembali</span>
        </button>
      </div>
    </div>
  );
};

// 3. BuyerHome Component
const BuyerHome = ({ setCurrentBuyerPage, userId, initialTableNumber }) => {
  const mockStores = [
    { id: 1, name: 'Karamountiang Jaya' },
    { id: 2, name: 'Warung Bu Yanti' },
    { id: 3, name: 'Kantin Sentral' },
    { id: 4, name: 'Kopi Kita' },
  ];
  
  // State baru untuk menyimpan input Nomor Meja di BuyerHome
  const [tableNumber, setTableNumber] = useState(initialTableNumber || '');

  const handleSelectStore = (store) => {
    // Meneruskan tableNumber ke halaman order
    setCurrentBuyerPage({ page: 'order', store, tableNumber });
  };
  
  const handleBackToDashboard = () => {
    setCurrentBuyerPage({ page: 'backToDashboard' });
  };

  return (
    <div className="max-w-md mx-auto p-4 md:p-0">
      <div className="bg-white rounded-2xl shadow-xl p-6">
        <p className="text-center text-sm font-medium text-green-600 mb-4">Promo/Informasi</p>
        
        {/* Table/Time Header */}
        <div className="flex justify-around text-center text-gray-600 text-sm mb-6 space-x-4">
          <div className="p-3 bg-gray-100 rounded-lg flex-1">
            <p className="font-semibold">No. Meja</p>
             <input
              type="text"
              placeholder="15"
              value={tableNumber}
              onChange={(e) => setTableNumber(e.target.value)}
              className="w-full px-1 py-1 text-base text-center bg-transparent border-b border-gray-400 focus:border-green-600 outline-none font-bold text-gray-900"
            />
          </div>
          <div className="p-3 bg-gray-100 rounded-lg flex-1">
            <p className="font-semibold">Hari / Tanggal : Waktu</p>
            <p className="text-xs">{new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
          </div>
        </div>

        <h3 className="text-lg font-semibold text-center text-gray-800 mb-6 border-b pb-4">Mau makan dimana hari ini ?</h3>

        {/* Store List */}
        <div className="space-y-4">
          {mockStores.map((store) => (
            <button
              key={store.id}
              onClick={() => handleSelectStore(store)}
              className="w-full py-4 bg-gray-100 hover:bg-green-50 text-gray-800 font-semibold rounded-xl transition-all shadow-sm hover:shadow-md"
            >
              {store.name}
            </button>
          ))}
        </div>
        
        {/* Footer Info & NO BACK BUTTON */}
        <div className="mt-8 text-center">
          <button className="text-green-600 font-semibold hover:text-green-700 flex items-center justify-center mx-auto mb-6">
            Info Selengkapnya <ChevronRight className="w-4 h-4 ml-1" />
          </button>
          
          <div className="flex justify-center mb-4 space-x-3">
            <div className="w-4 h-4 bg-gray-300 rounded-full"></div>
            <div className="w-4 h-4 bg-gray-300 rounded-full"></div>
            <div className="w-4 h-4 bg-gray-300 rounded-full"></div>
          </div>
          
          {/* Tombol Kembali Dihapus di sini */}
        </div>
      </div>
      <p className="text-center text-xs text-gray-500 mt-4">Mode Demo | Pengguna Demo ({userId})</p>
    </div>
  );
};

// --- SELLER COMPONENTS ---

// Menu Modal (for Add/Edit)
const MenuModal = ({ isOpen, onClose, onSave, editingItem }) => {
  // ... (unchanged, mock prices are used here)
  const [menuName, setMenuName] = useState(editingItem ? editingItem.name : '');
  const [menuPrice, setMenuPrice] = useState(editingItem ? editingItem.price : '');

  useEffect(() => {
    if (editingItem) {
      setMenuName(editingItem.name);
      setMenuPrice(editingItem.price);
    } else {
      setMenuName('');
      setMenuPrice('');
    }
  }, [editingItem]);

  const handleSave = () => {
    if (menuName.trim() && menuPrice > 0) {
      onSave({
        id: editingItem ? editingItem.id : Date.now(),
        name: menuName.trim(),
        price: parseInt(menuPrice),
      });
      onClose();
    } else {
      // Menggunakan Modal custom, bukan alert()
      // Note: Di ManageStore sudah ada Modal untuk Delete, tapi di sini saya biarkan alert untuk menghindari duplikasi modal state.
      // Jika ingin sempurna, state modal harus dibawa ke ManageStore.
      alert("Nama Menu dan Harga harus diisi dengan benar."); 
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-900 bg-opacity-70 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden transform transition-all">
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-bold text-gray-800">{editingItem ? 'Edit Menu' : 'Tambah Menu Baru'}</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <div className="space-y-4">
            <input
              type="text"
              placeholder="Nama Menu (contoh: Nasi Goreng)"
              value={menuName}
              onChange={(e) => setMenuName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-green-500 focus:border-green-500 outline-none"
            />
            <input
              type="number"
              placeholder="Harga (contoh: 15000)"
              value={menuPrice}
              onChange={(e) => setMenuPrice(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-green-500 focus:border-green-500 outline-none"
            />
          </div>

          <div className="flex justify-end space-x-3 mt-6">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300 transition-colors"
            >
              Batal
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-2 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 transition-colors"
            >
              Simpan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// 2. ManageStore Component
const ManageStore = ({ setCurrentSellerPage }) => {
  // HARGA BARU
  const [menuList, setMenuList] = useState([
    { id: 1, name: 'Nasi Goreng Special', price: 12000 },
    { id: 2, name: 'Mie Ayam Jumbo', price: 12000 },
    { id: 3, name: 'Es Teh Manis', price: 5000 },
    { id: 4, name: 'Ayam Geprek', price: 13000 },
    { id: 5, name: 'Soto Padang', price: 10000 },
  ]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);

  const handleSaveMenu = (item) => {
    if (editingItem) {
      // Edit mode
      setMenuList(prevList => prevList.map(menu => (menu.id === item.id ? item : menu)));
      setEditingItem(null);
    } else {
      // Add mode
      setMenuList(prevList => [...prevList, item]);
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleDelete = (item) => {
    setItemToDelete(item);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = () => {
    if (itemToDelete) {
      setMenuList(prevList => prevList.filter(menu => menu.id !== itemToDelete.id));
      setItemToDelete(null);
    }
    setIsDeleteModalOpen(false);
  };

  return (
    <div className="max-w-md mx-auto p-4 md:p-0">
      {/* Add/Edit Menu Modal */}
      <MenuModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveMenu}
        editingItem={editingItem}
      />

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteModalOpen}
        title="Hapus Menu"
        message={`Apakah Anda yakin ingin menghapus menu "${itemToDelete?.name}"? Aksi ini tidak dapat dibatalkan.`}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        showConfirm={true}
        confirmText="Ya, Hapus"
      />

      <div className="bg-white rounded-2xl shadow-xl p-6">
        <p className="text-center text-sm font-medium text-green-600 mb-4">Promo/Informasi</p>
        <h2 className="text-2xl font-bold text-center text-gray-900">KELOLA TOKO</h2>
        <p className="text-lg font-semibold text-center text-gray-700 mb-6">Menu</p>
        
        {/* Add Button */}
        <button
          onClick={() => { setEditingItem(null); setIsModalOpen(true); }}
          className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition-all mb-6 flex items-center justify-center space-x-2 shadow-md"
        >
          <Plus className="w-5 h-5" />
          <span>Tambah Menu Baru</span>
        </button>

        {/* Menu List */}
        <div className="space-y-4">
          {menuList.map((item) => (
            <div key={item.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl shadow-sm">
              <div className="flex items-center space-x-3">
                <Trash2 
                  className="w-5 h-5 text-red-500 cursor-pointer hover:text-red-700 transition-colors"
                  onClick={() => handleDelete(item)}
                />
                <p className="font-medium text-gray-900">{item.name}</p>
              </div>
              
              <div className="flex items-center space-x-3">
                <p className="font-semibold text-green-600">{formatRupiah(item.price)}</p>
                <Edit 
                  className="w-5 h-5 text-blue-500 cursor-pointer hover:text-blue-700 transition-colors"
                  onClick={() => handleEdit(item)}
                />
              </div>
            </div>
          ))}
        </div>
        
        {/* Footer Info & Back Button */}
        <div className="mt-8 text-center">
          <button className="text-green-600 font-semibold hover:text-green-700 flex items-center justify-center mx-auto mb-6">
            Info Selengkapnya <ChevronRight className="w-4 h-4 ml-1" />
          </button>
          
          <div className="flex justify-center mb-4 space-x-3">
            <div className="w-4 h-4 bg-gray-300 rounded-full"></div>
            <div className="w-4 h-4 bg-gray-300 rounded-full"></div>
            <div className="w-4 h-4 bg-gray-300 rounded-full"></div>
          </div>
          
          <button
            onClick={() => setCurrentSellerPage({ page: 'home' })}
            className="text-gray-600 font-semibold hover:text-gray-800 flex items-center justify-center mx-auto transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Kembali
          </button>
        </div>
      </div>
    </div>
  );
};

// --- SELLER ORDERS COMPONENTS ---

// New 1. SellerOrderDetail Component (Halaman Pemilihan Pesanan - Kanan)
const SellerOrderDetail = ({ order, setCurrentSellerPage, updateSellerOrders }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const totalItems = order.items.reduce((sum, item) => sum + item.quantity, 0);
  // FIX: Recalculate total from items to ensure accuracy, as the 'order.total' mock data was incorrect.
  const calculatedTotal = order.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const handleCompleteOrder = () => {
    // 1. Tampilkan modal konfirmasi
    setIsModalOpen(true);
  };

  const confirmComplete = () => {
    // 2. Lakukan pembaruan status melalui fungsi dari Dashboard
    updateSellerOrders(order.id, 'Selesai');
    // 3. Kembali ke halaman daftar pesanan
    setCurrentSellerPage({ page: 'orders' });
  };

  return (
    <div className="max-w-md mx-auto p-4 md:p-0">
      {/* Modal Konfirmasi */}
      <Modal
        isOpen={isModalOpen}
        title="Selesaikan Pesanan"
        message={`Apakah Anda yakin ingin mengubah status pesanan Meja ${order.table} menjadi "Selesai"?`}
        onClose={() => setIsModalOpen(false)}
        onConfirm={confirmComplete}
        showConfirm={true}
        confirmText="Ya, Selesai"
      />
      
      <div className="bg-white rounded-2xl shadow-xl p-6">
        <p className="text-center text-sm font-medium text-green-600 mb-4">Promo/Informasi</p>
        
        {/* Nama Toko */}
        <div className="text-center mb-6">
          <div className="inline-block px-8 py-3 bg-gray-200 rounded-full font-semibold text-gray-800">
            Nama Toko
          </div>
        </div>
        
        <h2 className="text-3xl font-bold text-center text-gray-900 mb-6 border-b-4 pb-3">PESANAN</h2>
        
        {/* Table/List Pesanan */}
        <div className="overflow-x-auto mb-6 border border-gray-300 rounded-lg">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-3 py-2 text-xs font-bold text-gray-700 uppercase tracking-wider text-left">Item</th>
                <th className="px-3 py-2 text-xs font-bold text-gray-700 uppercase tracking-wider text-center">Qty</th>
                <th className="px-3 py-2 text-xs font-bold text-gray-700 uppercase tracking-wider text-right">Harga</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {order.items.map((item, index) => (
                <tr key={index}>
                  <td className="px-3 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                    {item.name}
                    {item.notes && <p className="text-xs text-gray-500 italic">({item.notes})</p>}
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap text-sm text-center text-gray-700">{item.quantity}</td>
                  {/* Harga per item dikalikan kuantitas */}
                  <td className="px-3 py-2 whitespace-nowrap text-sm text-right font-semibold text-green-600">{formatRupiah(item.price * item.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Total Pesanan */}
        <div className="text-gray-800 mb-6">
          <p className="font-semibold">Jumlah pesanan : {totalItems} item</p>
          {/* MENGGUNAKAN calculatedTotal YANG TEPAT */}
          <p className="text-xl font-bold">Total : {formatRupiah(calculatedTotal)}</p>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-between items-center mb-8">
          <button
            onClick={() => setCurrentSellerPage({ page: 'orders' })}
            className="px-6 py-2 bg-gray-200 text-gray-800 font-semibold rounded-xl hover:bg-gray-300 transition-colors shadow-md"
          >
            Kembali
          </button>
          <button
            onClick={handleCompleteOrder}
            className={`px-6 py-2 font-semibold rounded-xl shadow-md transition-colors ${order.status === 'Selesai' ? 'bg-gray-400 text-gray-800 cursor-not-allowed' : 'bg-green-600 text-white hover:bg-green-700'}`}
            disabled={order.status === 'Selesai'}
          >
            {order.status === 'Selesai' ? 'Selesai (Done)' : 'Selesai'}
          </button>
        </div>
        
        {/* Footer Info */}
        <div className="mt-8 text-center">
          <button className="text-green-600 font-semibold hover:text-green-700 flex items-center justify-center mx-auto mb-6">
            Info Selengkapnya <ChevronRight className="w-4 h-4 ml-1" />
          </button>
          
          <div className="flex justify-center mb-4 space-x-3">
            <div className="w-4 h-4 bg-gray-300 rounded-full"></div>
            <div className="w-4 h-4 bg-gray-300 rounded-full"></div>
            <div className="w-4 h-4 bg-gray-300 rounded-full"></div>
          </div>
        </div>
      </div>
    </div>
  );
};


// 2. SellerOrders Component (Halaman Pemilihan Pesanan - Kiri)
// Mengambil orders dan updateSellerOrders dari props (Dashboard)
const SellerOrders = ({ setCurrentSellerPage, orders, updateSellerOrders }) => {
  
  const getStatusColor = (status) => {
    switch (status) {
      case 'Belum Selesai':
        return 'bg-red-500 text-white';
      case 'Proses':
        return 'bg-yellow-500 text-gray-800';
      case 'Selesai':
        return 'bg-green-500 text-white';
      default:
        return 'bg-gray-500 text-white';
    }
  };

  const handleStatusChange = (orderId, newStatus) => {
    // Memperbarui status melalui fungsi di Dashboard
    updateSellerOrders(orderId, newStatus);
  };
  
  const handleViewOrder = (order) => {
    // Menggunakan setCurrentSellerPage dengan parameter page: 'orderDetail' dan order
    setCurrentSellerPage({ page: 'orderDetail', order });
  };

  return (
    <div className="max-w-md mx-auto p-4 md:p-0">
      <div className="bg-white rounded-2xl shadow-xl p-6">
        <p className="text-center text-sm font-medium text-green-600 mb-4">Promo/Informasi</p>
        <h2 className="text-3xl font-bold text-center text-gray-900">PESANAN PELANGGAN</h2>
        <p className="text-lg font-semibold text-center text-gray-700 mb-6">Nama Toko</p>

        {/* Order List Table */}
        <div className="overflow-x-auto border border-gray-300 rounded-xl mb-6">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-4 py-3 text-xs font-bold text-gray-700 uppercase tracking-wider text-left">No Meja</th>
                <th className="px-4 py-3 text-xs font-bold text-gray-700 uppercase tracking-wider text-left">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {orders.map((order) => (
                <tr key={order.id} onClick={() => handleViewOrder(order)} className="cursor-pointer hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {order.table}
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div className="relative">
                       <select
                          value={order.status}
                          onChange={(e) => {
                            e.stopPropagation(); // Prevent row click event
                            handleStatusChange(order.id, e.target.value);
                          }}
                          onClick={(e) => e.stopPropagation()} // Prevent row click event
                          className={`w-full py-1 px-2 pr-8 text-sm font-semibold rounded-lg appearance-none cursor-pointer ${getStatusColor(order.status)}`}
                        >
                          <option value="Selesai" className="bg-white text-gray-900">Selesai</option>
                          <option value="Proses" className="bg-white text-gray-900">Proses</option>
                          <option value="Belum Selesai" className="bg-white text-gray-900">Belum Selesai</option>
                        </select>
                        <ChevronDown className="absolute right-2 top-1/2 transform -translate-y-1/2 w-4 h-4 pointer-events-none" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer Info & Back Button */}
        <div className="mt-8 text-center">
          <button className="text-green-600 font-semibold hover:text-green-700 flex items-center justify-center mx-auto mb-6">
            Info Selengkapnya <ChevronRight className="w-4 h-4 ml-1" />
          </button>
          
          <div className="flex justify-center mb-4 space-x-3">
            <div className="w-4 h-4 bg-gray-300 rounded-full"></div>
            <div className="w-4 h-4 bg-gray-300 rounded-full"></div>
            <div className="w-4 h-4 bg-gray-300 rounded-full"></div>
          </div>
          
          <button
            onClick={() => setCurrentSellerPage({ page: 'home' })}
            className="text-gray-600 font-semibold hover:text-gray-800 flex items-center justify-center mx-auto transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Kembali
          </button>
        </div>
      </div>
    </div>
  );
};


// 4. SellerHome Component
const SellerHome = ({ setCurrentSellerPage, userId }) => {
  // ... (unchanged)
  return (
    <div className="max-w-md mx-auto p-4 md:p-0">
      <div className="bg-white rounded-2xl shadow-xl p-6">
        <p className="text-center text-sm font-medium text-green-600 mb-4">Promo/Informasi</p>
        
        <h2 className="text-3xl font-bold text-center text-gray-900 mb-2">BC FOOD NET</h2>
        <p className="text-xl font-semibold text-center text-gray-700 mb-8">Nama Toko</p>

        {/* Action Buttons */}
        <div className="space-y-4 mb-8">
          <button
            onClick={() => setCurrentSellerPage({ page: 'manageStore' })} // DIPERBAIKI: Menggunakan format objek { page: '...' }
            className="w-full py-4 bg-gray-100 hover:bg-green-50 text-gray-800 font-semibold rounded-xl transition-all shadow-sm hover:shadow-md"
          >
            Kelola Toko
          </button>
          <button
            onClick={() => setCurrentSellerPage({ page: 'orders' })}
            className="w-full py-4 bg-gray-100 hover:bg-green-50 text-gray-800 font-semibold rounded-xl transition-all shadow-sm hover:shadow-md"
          >
            Pesanan Pelanggan
          </button>
          <button
            onClick={() => setCurrentSellerPage({ page: 'reports' })} // NEW: Navigate to SellerReports
            className="w-full py-4 bg-gray-100 hover:bg-green-50 text-gray-800 font-semibold rounded-xl transition-all shadow-sm hover:shadow-md"
          >
            Laporan Penjualan
          </button>
        </div>

        {/* Footer Info */}
        <div className="mt-8 text-center">
          <button className="text-green-600 font-semibold hover:text-green-700 flex items-center justify-center mx-auto mb-6">
            Info Selengkapnya <ChevronRight className="w-4 h-4 ml-1" />
          </button>
          
          <div className="flex justify-center mb-4 space-x-3">
            <div className="w-4 h-4 bg-gray-300 rounded-full"></div>
            <div className="w-4 h-4 bg-gray-300 rounded-full"></div>
            <div className="w-4 h-4 bg-gray-300 rounded-full"></div>
          </div>
        </div>
      </div>
      <p className="text-center text-xs text-gray-500 mt-4">Mode Demo | Pengguna Demo ({userId})</p>
    </div>
  );
};

// --- SELLER REPORTS COMPONENTS ---

// 3. SellerReportDetail Component (Halaman Detail Laporan - Kanan)
const SellerReportDetail = ({ setCurrentSellerPage, reportData }) => {
  const formatPercentage = (numerator, denominator) => {
    if (denominator === 0) return 'N/A';
    return ((numerator / denominator) * 100).toFixed(2) + '%';
  };

  const totalPenjualan = reportData.cash + reportData.qr;
  const persentaseCash = formatPercentage(reportData.cash, totalPenjualan);
  const persentaseQR = formatPercentage(reportData.qr, totalPenjualan);
  const rugi = 0; // Menggunakan mock data
  const untung = totalPenjualan - rugi;

  return (
    <div className="max-w-md mx-auto p-4 md:p-0">
      <div className="bg-white rounded-2xl shadow-xl p-6">
        <p className="text-center text-sm font-medium text-green-600 mb-4">Promo/Informasi</p>
        
        <h2 className="text-2xl font-bold text-center text-gray-900 mb-6">REKAP PENJUALAN ({reportData.period})</h2>
        
        {/* Table Laporan */}
        <div className="overflow-x-auto mb-6 border border-gray-300 rounded-lg">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-3 py-2 text-xs font-bold text-gray-700 uppercase tracking-wider text-left">Item</th>
                <th className="px-3 py-2 text-xs font-bold text-gray-700 uppercase tracking-wider text-center">Qty</th>
                <th className="px-3 py-2 text-xs font-bold text-gray-700 uppercase tracking-wider text-right">Harga</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {reportData.topItems.map((item, index) => (
                <tr key={index}>
                  <td className="px-3 py-2 whitespace-nowrap text-sm font-medium text-gray-900">{item.name}</td>
                  <td className="px-3 py-2 whitespace-nowrap text-sm text-center text-gray-700">{item.quantity}</td>
                  <td className="px-3 py-2 whitespace-nowrap text-sm text-right font-semibold text-green-600">{formatRupiah(item.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Ringkasan Laporan */}
        <div className="space-y-2 text-gray-800 mb-8">
          <p className="flex justify-between font-semibold border-b pb-1"><span>Total Penjualan</span> <span className="text-xl font-bold text-green-700">{formatRupiah(totalPenjualan)}</span></p>
          <p className="flex justify-between text-sm"><span>Pembayaran QR ({persentaseQR})</span> <span>{formatRupiah(reportData.qr)}</span></p>
          <p className="flex justify-between text-sm border-b pb-2"><span>Pembayaran Cash ({persentaseCash})</span> <span>{formatRupiah(reportData.cash)}</span></p>
          <p className="flex justify-between text-sm text-red-600"><span>Rugi</span> <span>{formatRupiah(rugi)}</span></p>
          <p className="flex justify-between font-bold pt-2 border-t"><span>Untung</span> <span className="text-green-600">{formatRupiah(untung)}</span></p>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-center mb-8">
          <button
            onClick={() => setCurrentSellerPage({ page: 'reports' })}
            className="px-6 py-2 bg-gray-200 text-gray-800 font-semibold rounded-xl hover:bg-gray-300 transition-colors shadow-md"
          >
            Kembali
          </button>
        </div>
        
        {/* Footer Info */}
        <div className="mt-8 text-center">
          <button className="text-green-600 font-semibold hover:text-green-700 flex items-center justify-center mx-auto mb-6">
            Info Selengkapnya <ChevronRight className="w-4 h-4 ml-1" />
          </button>
          
          <div className="flex justify-center mb-4 space-x-3">
            <div className="w-4 h-4 bg-gray-300 rounded-full"></div>
            <div className="w-4 h-4 bg-gray-300 rounded-full"></div>
            <div className="w-4 h-4 bg-gray-300 rounded-full"></div>
          </div>
        </div>
      </div>
    </div>
  );
};


// 4. SellerReports Component (Halaman Laporan Penjualan - Kiri)
const SellerReports = ({ setCurrentSellerPage }) => {
  // Data mock untuk laporan
  // HARGA BARU dan TOTAL BARU berdasarkan harga unit:
  // Nasi Goreng: 12000, Mie Ayam: 12000, Ayam Geprek: 13000, Soto: 10000, Es Teh: 5000
  const mockReportData = {
    'Hari Ini': {
      period: 'HARI INI',
      cash: 125000,
      qr: 80000,
      totalRevenue: 205000, // 125k + 80k
      topItems: [
        // Nasi Goreng (8 unit * 12000) = 96000
        { name: 'Nasi Goreng', quantity: 8, revenue: 96000 }, 
        // Mie Ayam (5 unit * 12000) = 60000
        { name: 'Mie Ayam', quantity: 5, revenue: 60000 },
        // Es Teh (15 unit * 5000) = 75000
        { name: 'Es Teh', quantity: 15, revenue: 75000 }, 
      ],
    },
    '7 Hari Terakhir': {
      period: '7 HARI TERAKHIR',
      cash: 850000,
      qr: 420000,
      totalRevenue: 1270000, // 850k + 420k
      topItems: [
        // Nasi Goreng (55 unit * 12000) = 660000
        { name: 'Nasi Goreng', quantity: 55, revenue: 660000 },
        // Ayam Geprek (30 unit * 13000) = 390000
        { name: 'Ayam Geprek', quantity: 30, revenue: 390000 },
        // Soto (20 unit * 10000) = 200000
        { name: 'Soto', quantity: 20, revenue: 200000 },
      ],
    },
    '1 Bulan Terakhir': {
      period: '1 BULAN TERAKHIR',
      cash: 3200000,
      qr: 1800000,
      totalRevenue: 5000000, // 3.2M + 1.8M
      topItems: [
        // Nasi Goreng (210 unit * 12000) = 2520000
        { name: 'Nasi Goreng', quantity: 210, revenue: 2520000 },
        // Mie Ayam (150 unit * 12000) = 1800000
        { name: 'Mie Ayam', quantity: 150, revenue: 1800000 },
        // Es Teh (500 unit * 5000) = 2500000
        { name: 'Es Teh', quantity: 500, revenue: 2500000 },
      ],
    },
  };

  const handleSelectReport = (period) => {
    setCurrentSellerPage({ page: 'reportDetail', reportData: mockReportData[period] });
  };
  
  const handleBackToHome = () => {
    setCurrentSellerPage({ page: 'home' });
  };

  return (
    <div className="max-w-md mx-auto p-4 md:p-0">
      <div className="bg-white rounded-2xl shadow-xl p-6">
        <p className="text-center text-sm font-medium text-green-600 mb-4">Promo/Informasi</p>
        <h2 className="text-3xl font-bold text-center text-gray-900 mb-6">LAPORAN PENJUALAN</h2>
        
        {/* Nama Toko */}
        <div className="text-center mb-8">
          <div className="inline-block px-8 py-3 bg-gray-200 rounded-full font-semibold text-gray-800">
            Nama Toko
          </div>
        </div>

        {/* Pilihan Periode Laporan */}
        <div className="space-y-4 mb-8">
          {Object.keys(mockReportData).map((period) => (
            <button
              key={period}
              onClick={() => handleSelectReport(period)}
              className="w-full py-4 bg-gray-100 hover:bg-green-50 text-gray-800 font-semibold rounded-xl transition-all shadow-sm hover:shadow-md"
            >
              {period}
            </button>
          ))}
        </div>

        {/* Footer Info & Back Button */}
        <div className="mt-8 text-center">
          <button className="text-green-600 font-semibold hover:text-green-700 flex items-center justify-center mx-auto mb-6">
            Info Selengkapnya <ChevronRight className="w-4 h-4 ml-1" />
          </button>
          
          <div className="flex justify-center mb-4 space-x-3">
            <div className="w-4 h-4 bg-gray-300 rounded-full"></div>
            <div className="w-4 h-4 bg-gray-300 rounded-full"></div>
            <div className="w-4 h-4 bg-gray-300 rounded-full"></div>
          </div>
          
          <button
            onClick={handleBackToHome}
            className="text-gray-600 font-semibold hover:text-gray-800 flex items-center justify-center mx-auto transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Kembali
          </button>
        </div>
      </div>
    </div>
  );
};


// --- MAIN DASHBOARD COMPONENT ---

const initialMockOrders = [
  // HARGA BARU & TOTAL BARU
  { 
    id: 1, 
    name: 'Amelia', 
    table: 15, 
    // TOTAL: (2 * 12000) + (3 * 5000) = 39000
    total: 39000, 
    status: 'Proses', 
    items: [
      { name: 'Nasi Goreng Special', price: 12000, quantity: 2, notes: 'Pedas' }, 
      { name: 'Es Teh Manis', price: 5000, quantity: 3, notes: 'Less sugar' }, 
    ]
  },
  { 
    id: 2, 
    name: 'Budi', 
    table: 7, 
    // TOTAL: 12000 + 10000 = 22000
    total: 22000, 
    status: 'Belum Selesai', 
    items: [
      { name: 'Mie Ayam Jumbo', price: 12000, quantity: 1, notes: '' },
      { name: 'Soto Padang', price: 10000, quantity: 1, notes: 'Tanpa bawang' },
    ]
  },
  { 
    id: 3, 
    name: 'Citra', 
    table: 22, 
    // TOTAL: (4 * 13000) + (1 * 8000) = 60000
    total: 60000, 
    status: 'Selesai', 
    items: [
      { name: 'Ayam Geprek', price: 13000, quantity: 4, notes: '' },
      { name: 'Kopi Susu', price: 8000, quantity: 1, notes: 'Dingin' },
    ]
  },
];

const Dashboard = ({ user, setAuthState, setCurrentPage }) => {
  const [buyerPage, setBuyerPage] = useState({ page: 'home', store: null, transaction: null, tableNumber: '' });
  // Menambahkan reportData ke state Penjual
  const [sellerPage, setSellerPage] = useState({ page: 'home', order: null, reportData: null });
  // PINDAH STATE PESANAN UTAMA KE DASHBOARD UNTUK PERSISTENSI
  const [sellerOrders, setSellerOrders] = useState(initialMockOrders);
  
  const [showModal, setShowModal] = useState(false);
  const [modalContent, setModalContent] = useState({});

  // FUNGSI GLOBAL UNTUK UPDATE PESANAN (Dipakai oleh SellerOrders dan SellerOrderDetail)
  const updateSellerOrders = (orderId, newStatus) => {
    setSellerOrders(prevOrders => prevOrders.map(order => 
      order.id === orderId ? { ...order, status: newStatus } : order
    ));
  };

  const handleLogout = () => {
    // Reset state and set currentPage to 'login' for both Firebase and Demo users
    const resetStateAndPage = (auth, db) => {
      setAuthState({ isAuthenticated: false, user: null, role: null, isLoading: false, auth, db });
      setCurrentPage('login');
    };

    if (user.isDemo) {
      // Direct state reset for demo users
      resetStateAndPage(user.auth, user.db);
      return;
    }

    // Firebase signOut for authenticated users
    signOut(user.auth)
      .then(() => {
        resetStateAndPage(user.auth, user.db);
      })
      .catch((error) => {
        console.error("Logout Error:", error);
        setModalContent({ title: "Logout Gagal", message: "Terjadi kesalahan saat logout." });
        setShowModal(true);
      });
  };

  // Logic to handle navigation back from BuyerHome to Dashboard Quick Actions
  useEffect(() => {
    if (buyerPage.page === 'backToDashboard') {
      setBuyerPage({ page: 'home', store: null, transaction: null, tableNumber: '' });
    }
  }, [buyerPage.page]);

  const renderBuyerContent = () => {
    switch (buyerPage.page) {
      case 'order':
        // Pastikan tableNumber dari BuyerHome diteruskan
        return <BuyerOrder store={buyerPage.store} tableNumber={buyerPage.tableNumber} setCurrentBuyerPage={setBuyerPage} />;
      case 'transactionDetail':
        return <BuyerTransactionDetail transaction={buyerPage.transaction} setCurrentBuyerPage={setBuyerPage} />;
      case 'home':
      case 'backToDashboard':
      default:
        // Render BuyerHome component, dan oper state tableNumber
        return <BuyerHome setCurrentBuyerPage={setBuyerPage} userId={user.userId} initialTableNumber={buyerPage.tableNumber} />;
    }
  };

  const renderSellerContent = () => {
    // FIX: Akses sellerPage.page untuk memastikan navigasi bekerja
    const page = typeof sellerPage === 'string' ? sellerPage : sellerPage.page;
    
    switch (page) {
      case 'manageStore':
        return <ManageStore setCurrentSellerPage={setSellerPage} />;
      case 'orders':
        // Meneruskan state pesanan dan fungsi update dari Dashboard
        return <SellerOrders 
          setCurrentSellerPage={setSellerPage} 
          orders={sellerOrders} 
          updateSellerOrders={updateSellerOrders} 
        />;
      case 'orderDetail':
        // Meneruskan fungsi update dari Dashboard
        return <SellerOrderDetail 
          order={sellerPage.order} 
          setCurrentSellerPage={setSellerPage} 
          updateSellerOrders={updateSellerOrders} 
        />;
      case 'reports': // NEW: Halaman Pemilihan Laporan
        return <SellerReports setCurrentSellerPage={setSellerPage} />;
      case 'reportDetail': // NEW: Halaman Detail Laporan
        return <SellerReportDetail setCurrentSellerPage={setSellerPage} reportData={sellerPage.reportData} />;
      case 'home':
      default:
        return <SellerHome setCurrentSellerPage={setSellerPage} userId={user.userId} />;
    }
  };

  const renderQuickActions = () => (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
    {/* ... (unchanged) */}
      <div className="bg-white rounded-xl shadow-md p-6 hover:shadow-xl transition-all cursor-pointer transform hover:-translate-y-1">
        <div className="bg-green-100 w-12 h-12 rounded-full flex items-center justify-center mb-4">
          <Home className="w-6 h-6 text-green-600" />
        </div>
        <h3 className="font-semibold text-gray-900 mb-1">Beranda</h3>
        <p className="text-sm text-gray-600">Lihat menu populer</p>
      </div>
      <div className="bg-white rounded-xl shadow-md p-6 hover:shadow-xl transition-all cursor-pointer transform hover:-translate-y-1">
        <div className="bg-blue-100 w-12 h-12 rounded-full flex items-center justify-center mb-4">
          <Package className="w-6 h-6 text-blue-600" />
        </div>
        <h3 className="font-semibold text-gray-900 mb-1">Pesanan</h3>
        <p className="text-sm text-gray-600">Kelola pesanan Anda</p>
      </div>
      <div className="bg-white rounded-xl shadow-md p-6 hover:shadow-xl transition-all cursor-pointer transform hover:-translate-y-1">
        <div className="bg-purple-100 w-12 h-12 rounded-full flex items-center justify-center mb-4">
          <Users className="w-6 h-6 text-purple-600" />
        </div>
        <h3 className="font-semibold text-gray-900 mb-1">Merchant</h3>
        <p className="text-sm text-gray-600">Daftar penjual</p>
      </div>
      <div className="bg-white rounded-xl shadow-md p-6 hover:shadow-xl transition-all cursor-pointer transform hover:-translate-y-1">
        <div className="bg-orange-100 w-12 h-12 rounded-full flex items-center justify-center mb-4">
          <Settings className="w-6 h-6 text-orange-600" />
        </div>
        <h3 className="font-semibold text-gray-900 mb-1">Pengaturan</h3>
        <p className="text-sm text-gray-600">Atur profil Anda</p>
      </div>
    </div>
  );

  const renderContent = () => {
    switch (user.role) {
      case 'Pembeli':
        return renderBuyerContent();
      case 'Penjual':
        return renderSellerContent();
      case 'Admin':
        // Admin content placeholder
        return (
          <div className="text-center p-8 bg-white rounded-2xl shadow-lg">
            <Settings className="w-12 h-12 text-purple-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold">Halaman Admin</h2>
            <p className="text-gray-600">Selamat datang, Admin. Area ini untuk manajemen sistem.</p>
          </div>
        );
      case 'Guest':
      default:
        return (
          <>
            {renderQuickActions()}
            {/* Popular Items section for Guests/General View */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Menu Populer</h2>
                <button className="text-green-600 font-semibold hover:text-green-700 flex items-center">
                  Lihat Semua <ChevronRight className="w-5 h-5 ml-1" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Mock Popular Items */}
                {[
                  { name: 'Nasi Goreng Special', price: 'Rp 12.000', merchant: 'Warung Bu Yanti', rating: '4.8' },
                  { name: 'Mie Ayam Jumbo', price: 'Rp 12.000', merchant: 'Mie Ayam Pak Udin', rating: '4.7' },
                  { name: 'Es Teh Manis', price: 'Rp 5.000', merchant: 'Kantin Sentral', rating: '4.9' },
                ].map((item, index) => (
                  <div key={index} className="bg-gray-50 rounded-xl p-4 hover:shadow-md transition-all cursor-pointer">
                    <div className="bg-gradient-to-br from-green-400 to-green-500 h-40 rounded-lg mb-4 flex items-center justify-center">
                      <ShoppingBag className="w-12 h-12 text-white opacity-50" />
                    </div>
                    <h3 className="font-semibold text-gray-900 mb-1">{item.name}</h3>
                    <p className="text-sm text-gray-600 mb-2">{item.merchant}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-green-600 font-bold">{item.price}</span>
                      <span className="text-sm text-yellow-600">⭐ {item.rating}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Modal
        isOpen={showModal}
        title={modalContent.title}
        message={modalContent.message}
        onClose={() => setShowModal(false)}
      />

      {/* Header */}
      <header className="bg-gradient-to-r from-green-600 to-green-500 text-white shadow-lg">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <ShoppingBag className="w-8 h-8" />
              <div>
                <h1 className="text-xl font-bold">Business Center Food Net</h1>
                <p className="text-sm text-green-100">
                  {user.role} Dashboard ({user.isDemo ? 'MODE DEMO' : 'AKTIF'})
                </p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-full transition-all"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-2xl shadow-lg p-8 mb-8 text-white">
          <h2 className="text-3xl font-bold mb-2">Selamat Datang, {user.name}! 👋</h2>
          <p className="text-green-100">Anda masuk sebagai {user.role}</p>
        </div>

        {renderContent()}
      </main>

      {/* Footer */}
      <footer className="bg-gray-800 text-white mt-12 py-8">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <MapPin className="w-5 h-5" />
            <p>Universitas Andalas, Padang, Sumatera Barat</p>
          </div>
          <p className="text-gray-400 text-sm">© 2024 Business Center Food Net. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

// --- APP COMPONENT ---

const App = () => {
  const [currentPage, setCurrentPage] = useState('login');
  const [showRegister, setShowRegister] = useState(false);
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);
  const [selectedRole, setSelectedRole] = useState('Pilih Role');

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    phone: '',
    role: '',
  });

  const [authState, setAuthState] = useState({
    isAuthenticated: false,
    user: null, // Holds {uid, email, role, db, auth, isDemo}
    role: null,
    isLoading: true,
    auth: null,
    db: null,
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalContent, setModalContent] = useState({});
  
  // ... (Firebase Initialization and Authentication, handleInputChange, handleRoleSelect, handleLogin, handleRegister, handleDemoLogin unchanged)
  useEffect(() => {
    try {
      if (!firebaseConfig.apiKey) {
        console.warn("Firebase config is missing. Proceeding to initialize services.");
      }
      const app = initializeApp(firebaseConfig);
      const db = getFirestore(app);
      const auth = getAuth(app);
      setAuthState(prev => ({ ...prev, auth, db }));

      const unsubscribe = onAuthStateChanged(auth, async (user) => {
        if (user) {
          // User is signed in (either real or anonymous/custom token)
          const userDocRef = doc(db, `/artifacts/${appId}/users/${user.uid}/profile/data`);
          const docSnap = await getDoc(userDocRef);

          if (docSnap.exists()) {
            const userData = docSnap.data();
            setAuthState({
              isAuthenticated: true,
              user: { uid: user.uid, email: user.email, role: userData.role, name: userData.name, auth, db, userId: user.uid, isDemo: false },
              role: userData.role,
              isLoading: false,
              auth,
              db
            });
            setCurrentPage('dashboard');
          } else {
            // New user signed in via custom token but no profile data yet. Force sign out or assume minimal role
            console.log("User signed in but no profile data found.");
            setAuthState(prev => ({ ...prev, isLoading: false }));
          }
        } else {
          // No user is signed in
          console.log("No user signed in. Attempting anonymous/custom token sign in.");
          if (initialAuthToken) {
            signInWithCustomToken(auth, initialAuthToken).catch(e => {
              console.error("Custom Token Sign In Error:", e);
              signInAnonymously(auth); // Fallback to anonymous
            });
          } else {
            signInAnonymously(auth).catch(e => {
              console.error("Anonymous Sign In Error:", e);
              setAuthState(prev => ({ ...prev, isLoading: false }));
            });
          }
          setAuthState(prev => ({ ...prev, isLoading: false }));
        }
      });

      return () => unsubscribe(); // Cleanup auth listener

    } catch (error) {
      console.error("Firebase Initialization Error:", error);
      setModalContent({ title: "Error", message: "Gagal menginisialisasi Firebase." });
      setIsModalOpen(true);
      setAuthState(prev => ({ ...prev, isLoading: false }));
    }
  }, []);

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleRoleSelect = (role) => {
    setSelectedRole(role);
    setFormData({
      ...formData,
      role: role
    });
    setShowRoleDropdown(false);
  };

  const handleLogin = () => {
    if (!formData.email || !formData.password || !formData.role) {
      setModalContent({ title: "Login Gagal", message: "Mohon isi Email, Password, dan pilih Role." });
      setIsModalOpen(true);
      return;
    }

    if (!authState.auth || !authState.db) {
      setModalContent({ title: "Login Gagal", message: "Firebase belum siap. Coba lagi." });
      setIsModalOpen(true);
      return;
    }

    signInWithEmailAndPassword(authState.auth, formData.email, formData.password)
      .then(async (userCredential) => {
        const user = userCredential.user;
        const userDocRef = doc(authState.db, `/artifacts/${appId}/users/${user.uid}/profile/data`);
        const docSnap = await getDoc(userDocRef);

        if (docSnap.exists() && docSnap.data().role === formData.role) {
          // Success, onAuthStateChanged listener handles state update and navigation
        } else if (docSnap.exists()) {
          // Role mismatch
          setModalContent({ title: "Login Gagal", message: `Role yang Anda masukkan (${formData.role}) tidak sesuai dengan data terdaftar (${docSnap.data().role}).` });
          setIsModalOpen(true);
          signOut(authState.auth);
        } else {
          // Profile data missing, which shouldn't happen after registration
          setModalContent({ title: "Login Gagal", message: "Data profil pengguna tidak ditemukan." });
          setIsModalOpen(true);
          signOut(authState.auth);
        }
      })
      .catch((error) => {
        const errorMessage = error.code === 'auth/operation-not-allowed'
          ? 'Pendaftaran Gagal: Metode masuk Email/Password mungkin belum diaktifkan di konsol Firebase Anda.'
          : 'Login Gagal. Pastikan email dan password Anda benar.';

        setModalContent({ title: "Login Gagal", message: errorMessage });
        setIsModalOpen(true);
      });
  };

  const handleRegister = () => {
    if (!formData.email || !formData.password || !formData.role || !formData.name || !formData.phone) {
      setModalContent({ title: "Pendaftaran Gagal", message: "Mohon lengkapi semua data pendaftaran (Nama, Email, Telepon, Password, Role)." });
      setIsModalOpen(true);
      return;
    }

    if (!authState.auth || !authState.db) {
      setModalContent({ title: "Pendaftaran Gagal", message: "Firebase belum siap. Coba lagi." });
      setIsModalOpen(true);
      return;
    }

    createUserWithEmailAndPassword(authState.auth, formData.email, formData.password)
      .then((userCredential) => {
        const user = userCredential.user;
        const userDocRef = doc(authState.db, `/artifacts/${appId}/users/${user.uid}/profile/data`);

        // Save user profile data including role and name
        setDoc(userDocRef, {
          email: formData.email,
          role: formData.role,
          name: formData.name,
          phone: formData.phone,
          uid: user.uid,
          createdAt: new Date().toISOString()
        })
        .then(() => {
          // Success, onAuthStateChanged listener handles state update and navigation
        })
        .catch((e) => {
          console.error("Firestore Save Error:", e);
          setModalContent({ title: "Pendaftaran Gagal", message: "Gagal menyimpan data profil ke database." });
          setIsModalOpen(true);
          // Optional: Force sign out if profile save fails
          signOut(authState.auth);
        });
      })
      .catch((error) => {
        const errorMessage = error.code === 'auth/operation-not-allowed'
          ? 'Pendaftaran Gagal: Konfigurasi Firebase. Metode masuk Email/Password mungkin belum diaktifkan di konsol Firebase Anda.'
          : error.code === 'auth/email-already-in-use'
          ? 'Email sudah terdaftar. Silakan login atau gunakan email lain.'
          : `Pendaftaran Gagal. Kode error: ${error.code}`;

        setModalContent({ title: "Pendaftaran Gagal", message: errorMessage });
        setIsModalOpen(true);
      });
  };

  const handleDemoLogin = () => {
    if (selectedRole === 'Pilih Role') {
      setModalContent({ title: "Demo Gagal", message: "Mohon pilih Role (Pembeli/Penjual/Admin) sebelum masuk Demo." });
      setIsModalOpen(true);
      return;
    }

    const demoUser = {
      uid: 'DEMO-' + Date.now(),
      email: 'demo@unand.edu',
      name: 'Pengguna Demo',
      role: selectedRole,
      isDemo: true,
      auth: authState.auth,
      db: authState.db,
      userId: 'Pengguna Demo'
    };

    setAuthState({
      isAuthenticated: true,
      user: demoUser,
      role: selectedRole,
      isLoading: false,
      auth: authState.auth,
      db: authState.db
    });
    setCurrentPage('dashboard');
  };

  if (authState.isLoading) {
  // ... (unchanged)
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="flex flex-col items-center">
          <svg className="animate-spin h-10 w-10 text-green-600 mb-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="text-gray-700">Memuat Aplikasi...</p>
        </div>
      </div>
    );
  }

  // Render Login/Register Page
  if (currentPage === 'login' && !authState.isAuthenticated) {
  // ... (unchanged)
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-600 via-green-500 to-green-600 flex items-center justify-center p-4">
        {/* Modal */}
        <Modal
          isOpen={isModalOpen}
          title={modalContent.title}
          message={modalContent.message}
          onClose={() => setIsModalOpen(false)}
        />
        
        <div className="w-full max-w-md">
          <div className="bg-white/90 backdrop-blur-lg rounded-3xl shadow-2xl p-8 border border-white/20">
            {/* Header */}
            <div className="text-center mb-8">
              <div className="inline-block p-4 bg-green-600 rounded-full mb-4">
                <ShoppingBag className="w-12 h-12 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">WELCOME TO</h1>
              <h2 className="text-xl font-bold text-gray-900">BUSINESS CENTER FOOD NET</h2>
              <h3 className="text-lg font-semibold text-gray-800">UNIVERSITAS ANDALAS</h3>
            </div>
            {/* Form */}
            {!showRegister ? (
              <div className="space-y-4">
                {/* Role Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setShowRoleDropdown(!showRoleDropdown)}
                    className="w-full pl-12 pr-4 py-3 rounded-full bg-white border-2 border-gray-300 focus:border-green-500 outline-none transition-all text-left flex items-center justify-between"
                  >
                    <span className={selectedRole === 'Pilih Role' ? 'text-gray-500' : 'text-gray-900'}>
                      {selectedRole}
                    </span>
                    <ChevronDown className="w-5 h-5 text-gray-600" />
                  </button>
                  <User className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-600 w-5 h-5 pointer-events-none" />
                                    {showRoleDropdown && (
                    <div className="absolute z-10 w-full mt-2 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
                      <button
                        onClick={() => handleRoleSelect('Pembeli')}
                        className="w-full px-4 py-3 text-left hover:bg-green-50 transition-all flex items-center space-x-3"
                      >
                        <ShoppingBag className="w-5 h-5 text-green-600" />
                        <span className="font-medium">Pembeli</span>
                      </button>
                      <button
                        onClick={() => handleRoleSelect('Penjual')}
                        className="w-full px-4 py-3 text-left hover:bg-blue-50 transition-all flex items-center space-x-3"
                      >
                        <Package className="w-5 h-5 text-blue-600" />
                        <span className="font-medium">Penjual</span>
                      </button>
                      <button
                        onClick={() => handleRoleSelect('Admin')}
                        className="w-full px-4 py-3 text-left hover:bg-purple-50 transition-all flex items-center space-x-3"
                      >
                        <Settings className="w-5 h-5 text-purple-600" />
                        <span className="font-medium">Admin</span>
                      </button>
                    </div>
                  )}
                </div>
                <div>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-600 w-5 h-5" />
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="Email"
                      className="w-full pl-12 pr-4 py-3 rounded-full bg-white border-2 border-gray-300 focus:border-green-500 outline-none transition-all"
                    />
                  </div>
                </div>
                <div>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-600 w-5 h-5" />
                    <input
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      placeholder="Password"
                      className="w-full pl-12 pr-4 py-3 rounded-full bg-white border-2 border-gray-300 focus:border-green-500 outline-none transition-all"
                    />
                  </div>
                </div>
                <button
                  onClick={handleLogin}
                  className="w-full py-3 bg-green-700 hover:bg-green-800 text-white font-semibold rounded-full transition-all transform hover:scale-105 shadow-lg"
                >
                  MASUK
                </button>
                <button
                  onClick={handleDemoLogin}
                  className="w-full py-3 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-full transition-all transform hover:scale-105 shadow-lg"
                >
                  MASUK DEMO
                </button>
                <button
                  onClick={() => setShowRegister(true)}
                  className="w-full py-3 bg-white border-2 border-green-700 hover:bg-green-50 text-green-700 font-semibold rounded-full transition-all transform hover:scale-105"
                >
                  DAFTAR
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Role Dropdown for Register */}
                <div className="relative">
                  <button
                    onClick={() => setShowRoleDropdown(!showRoleDropdown)}
                    className="w-full pl-12 pr-4 py-3 rounded-full bg-white border-2 border-gray-300 focus:border-green-500 outline-none transition-all text-left flex items-center justify-between"
                  >
                    <span className={selectedRole === 'Pilih Role' ? 'text-gray-500' : 'text-gray-900'}>
                      {selectedRole}
                    </span>
                    <ChevronDown className="w-5 h-5 text-gray-600" />
                  </button>
                  <User className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-600 w-5 h-5 pointer-events-none" />
                                    {showRoleDropdown && (
                        <div className="absolute z-10 w-full mt-2 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
                          <button
                            onClick={() => handleRoleSelect('Pembeli')}
                            className="w-full px-4 py-3 text-left hover:bg-green-50 transition-all flex items-center space-x-3"
                          >
                            <ShoppingBag className="w-5 h-5 text-green-600" />
                            <span className="font-medium">Pembeli</span>
                          </button>
                          <button
                            onClick={() => handleRoleSelect('Penjual')}
                            className="w-full px-4 py-3 text-left hover:bg-blue-50 transition-all flex items-center space-x-3"
                          >
                            <Package className="w-5 h-5 text-blue-600" />
                            <span className="font-medium">Penjual</span>
                          </button>
                          <button
                            onClick={() => handleRoleSelect('Admin')}
                            className="w-full px-4 py-3 text-left hover:bg-purple-50 transition-all flex items-center space-x-3"
                          >
                            <Settings className="w-5 h-5 text-purple-600" />
                            <span className="font-medium">Admin</span>
                          </button>
                        </div>
                      )}
                    </div>
                    <div>
                      <div className="relative">
                        <User className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-600 w-5 h-5" />
                        <input
                          type="text"
                          name="name"
                          value={formData.name}
                          onChange={handleInputChange}
                          placeholder="Nama Lengkap"
                          className="w-full pl-12 pr-4 py-3 rounded-full bg-white border-2 border-gray-300 focus:border-green-500 outline-none transition-all"
                        />
                      </div>
                    </div>
                    <div>
                      <div className="relative">
                        <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-600 w-5 h-5" />
                        <input
                          type="email"
                          name="email"
                          value={formData.email}
                          onChange={handleInputChange}
                          placeholder="Email"
                          className="w-full pl-12 pr-4 py-3 rounded-full bg-white border-2 border-gray-300 focus:border-green-500 outline-none transition-all"
                        />
                      </div>
                    </div>
                    <div>
                      <div className="relative">
                        <Phone className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-600 w-5 h-5" />
                        <input
                          type="tel"
                          name="phone"
                          value={formData.phone}
                          onChange={handleInputChange}
                          placeholder="No. Telepon"
                          className="w-full pl-12 pr-4 py-3 rounded-full bg-white border-2 border-gray-300 focus:border-green-500 outline-none transition-all"
                        />
                      </div>
                    </div>
                    <div>
                      <div className="relative">
                        <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-600 w-5 h-5" />
                        <input
                          type="password"
                          name="password"
                          value={formData.password}
                          onChange={handleInputChange}
                          placeholder="Password"
                          className="w-full pl-12 pr-4 py-3 rounded-full bg-white border-2 border-gray-300 focus:border-green-500 outline-none transition-all"
                        />
                      </div>
                    </div>
                    <button
                      onClick={handleRegister}
                      className="w-full py-3 bg-green-700 hover:bg-green-800 text-white font-semibold rounded-full transition-all transform hover:scale-105 shadow-lg"
                    >
                      DAFTAR
                    </button>
                    <button
                      onClick={() => setShowRegister(false)}
                      className="w-full py-3 bg-white border-2 border-green-700 hover:bg-green-50 text-green-700 font-semibold rounded-full transition-all transform hover:scale-105"
                    >
                      KEMBALI KE LOGIN
                    </button>
                  </div>
                )}
                {/* Footer */}
                <div className="mt-8 text-center">
                  <button className="text-gray-800 font-semibold hover:text-gray-900 transition-colors">
                    Info Selengkapnya
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      }

      // Render Dashboard Page
      if (currentPage === 'dashboard' && authState.isAuthenticated) {
        return <Dashboard user={authState.user} setAuthState={setAuthState} setCurrentPage={setCurrentPage} />;
      }
    };

    export default App;