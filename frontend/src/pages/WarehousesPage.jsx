import React, { useState, useEffect, useCallback } from 'react';
import {
  Warehouse,
  Plus,
  Search,
  Eye,
  Edit,
  Trash2,
  X,
  MapPin,
  Package,
  ArrowRightLeft,
  CheckCircle,
  XCircle,
  Clock,
  LayoutGrid,
  List,
  Activity,
  PlusCircle,
  Loader2,
  BoxSelect
} from 'lucide-react';
import api from '../services/api';
import { useTheme } from '../context/ThemeContext';
import ConfirmationModal from '../components/ui/ConfirmationModal';

const WarehousesPage = () => {
  const { isDarkMode } = useTheme();
  const [warehouses, setWarehouses] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState('list');
  const [searchTerm, setSearchTerm] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [warehouseToDelete, setWarehouseToDelete] = useState(null);
  const [selectedWarehouse, setSelectedWarehouse] = useState(null);
  const [warehouseProducts, setWarehouseProducts] = useState([]);
  const [availableProducts, setAvailableProducts] = useState([]);
  
  const [transferData, setTransferData] = useState({
    from_warehouse_id: '',
    to_warehouse_id: '',
    notes: '',
  });
  const [transferItems, setTransferItems] = useState([]);

  const [formData, setFormData] = useState({
    custom_id: '',
    name: '',
    capacity: '',
    location: ''
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [whRes, transRes] = await Promise.all([
        api.get('/warehouses'),
        api.get('/transfers', { params: { limit: 20 } })
      ]);
      setWarehouses(whRes.data);
      setTransfers(transRes.data);
    } catch (error) {
      console.error('Error fetching warehouse data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const fetchProductsForTransfer = async () => {
      if (transferData.from_warehouse_id) {
        try {
          const response = await api.get(`/warehouses/${transferData.from_warehouse_id}/products`);
          setAvailableProducts(response.data);
          setTransferItems([]);
        } catch (error) {
          console.error('Error fetching warehouse products:', error);
          setAvailableProducts([]);
        }
      } else {
        setAvailableProducts([]);
        setTransferItems([]);
      }
    };
    fetchProductsForTransfer();
  }, [transferData.from_warehouse_id]);

  const handleAddEdit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload = {
        ...formData,
        capacity: Number(formData.capacity)
      };
      if (selectedWarehouse) {
        await api.put(`/warehouses/${selectedWarehouse.custom_id}`, payload);
      } else {
        await api.post('/warehouses', payload);
      }
      setIsModalOpen(false);
      resetForm();
      fetchData();
    } catch (error) {
      alert('Lỗi: ' + (error.response?.data?.error || error.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDelete = (wh) => {
    setWarehouseToDelete(wh);
    setIsDeleteModalOpen(true);
  };

  const handleDelete = async () => {
    if (!warehouseToDelete) return;
    try {
      await api.delete(`/warehouses/${warehouseToDelete.custom_id}`);
      fetchData();
    } catch (error) {
      alert('Lỗi khi xóa kho: ' + (error.response?.data?.error || error.message));
    }
  };

  const openEditModal = (wh) => {
    setSelectedWarehouse(wh);
    setFormData({
      custom_id: wh.custom_id,
      name: wh.name,
      capacity: wh.capacity,
      location: wh.location || ''
    });
    setIsModalOpen(true);
  };

  const openDetail = async (wh) => {
    setSelectedWarehouse(wh);
    setIsDetailOpen(true);
    try {
      const response = await api.get(`/warehouses/${wh.custom_id}/products`);
      setWarehouseProducts(response.data);
    } catch (error) {
      console.error('Error fetching warehouse products:', error);
    }
  };

  const resetForm = () => {
    setFormData({ custom_id: '', name: '', capacity: '', location: '' });
    setSelectedWarehouse(null);
  };

  const updateTransferStatus = async (id, status) => {
    try {
      await api.put(`/transfers/${id}/status`, { status });
      fetchData();
    } catch (error) {
      alert('Lỗi cập nhật trạng thái: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleCreateTransfer = async (e) => {
    e.preventDefault();
    if (transferItems.length === 0) {
      alert('Vui lòng thêm ít nhất một sản phẩm để điều chuyển');
      return;
    }
    
    const items = transferItems.map(item => ({
      product_id: item.product_id,
      quantity: item.quantity
    }));

    setIsSubmitting(true);
    try {
      await api.post('/transfers', {
        from_warehouse_id: transferData.from_warehouse_id,
        to_warehouse_id: transferData.to_warehouse_id,
        notes: transferData.notes,
        items
      });
      setIsTransferModalOpen(false);
      setTransferData({ from_warehouse_id: '', to_warehouse_id: '', notes: '' });
      setTransferItems([]);
      setActiveTab('transfers');
      fetchData();
    } catch (error) {
      alert('Lỗi tạo phiếu điều chuyển: ' + (error.response?.data?.error || error.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  const addTransferItem = () => {
    setTransferItems([...transferItems, { product_id: '', quantity: 1, max_quantity: 0 }]);
  };

  const removeTransferItem = (index) => {
    const newItems = [...transferItems];
    newItems.splice(index, 1);
    setTransferItems(newItems);
  };

  const handleTransferItemChange = (index, field, value) => {
    const newItems = [...transferItems];
    if (field === 'product_id') {
      const product = availableProducts.find(p => p.id === value);
      newItems[index] = { 
        ...newItems[index], 
        product_id: value, 
        max_quantity: product ? product.quantity : 0,
        quantity: 1
      };
    } else if (field === 'quantity') {
      const numValue = parseInt(value) || 0;
      newItems[index] = { 
        ...newItems[index], 
        quantity: Math.min(Math.max(1, numValue), newItems[index].max_quantity)
      };
    }
    setTransferItems(newItems);
  };

  const getStatusBadge = (status) => {
    const styles = {
      completed: isDarkMode ? 'bg-green-900/30 text-green-400' : 'bg-green-100 text-green-700',
      in_progress: isDarkMode ? 'bg-yellow-900/30 text-yellow-400' : 'bg-yellow-100 text-yellow-700',
      pending: isDarkMode ? 'bg-[#000000]/10 text-[#ffffff]' : 'bg-[#000000]/12 text-[#000000]',
      cancelled: isDarkMode ? 'bg-red-900/30 text-red-400' : 'bg-red-100 text-red-700'
    };
    const labels = {
      completed: 'Hoàn thành',
      in_progress: 'Đang xử lý',
      pending: 'Chờ xử lý',
      cancelled: 'Đã hủy'
    };
    return <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[status] || 'bg-gray-100'}`}>{labels[status] || status}</span>;
  };

  const stats = {
    total: warehouses.length,
    capacity: warehouses.reduce((sum, w) => sum + w.capacity, 0),
    usage: warehouses.reduce((sum, w) => sum + w.current_usage, 0)
  };

  const filteredWarehouses = warehouses.filter(w =>
    w.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    w.custom_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (w.location && w.location.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDelete}
        title="Xóa kho hàng"
        message={`Bạn có chắc chắn muốn xóa kho "${warehouseToDelete?.name}"? Hành động này không thể hoàn tác.`}
        confirmText="Xóa vĩnh viễn"
      />

      
      <div className={`p-6 rounded-2xl border shadow-sm grid grid-cols-1 md:grid-cols-3 gap-6 transition-colors duration-300 ${isDarkMode ? 'bg-slate-900/80 backdrop-blur-2xl border border-white/10 shadow-2xl shadow-black/40' : 'bg-white/85 backdrop-blur-2xl border border-white/60 shadow-2xl shadow-slate-200/50'}`}>
        <div className={`flex items-center gap-5 px-4`}>
          <div className={`p-4 rounded-2xl ${isDarkMode ? 'bg-[#000000]/10 text-[#ffffff]' : 'bg-[#000000]/8 text-[#000000]'}`}>
            <Warehouse size={32} strokeWidth={2.5} />
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-xs text-slate-500 font-black uppercase tracking-widest">Tổng số kho</p>
            <h3 className={`text-4xl font-black leading-none tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{stats.total}</h3>
          </div>
        </div>

        <div className={`flex items-center gap-5 px-4 md:border-l ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
          <div className={`p-4 rounded-2xl ${isDarkMode ? 'bg-[#000000]/10 text-[#ffffff]' : 'bg-[#000000]/8 text-[#000000]'}`}>
            <LayoutGrid size={32} strokeWidth={2.5} />
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-xs text-slate-500 font-black uppercase tracking-widest">Sức chứa</p>
            <h3 className={`text-4xl font-black leading-none tracking-tight ${isDarkMode ? 'text-[#ffffff]' : 'text-[#000000]'}`}>
              {stats.capacity.toLocaleString()} <span className="text-sm font-bold text-slate-400">SP</span>
            </h3>
          </div>
        </div>

        <div className={`flex items-center gap-5 px-4 md:border-l ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
          <div className={`p-4 rounded-2xl ${isDarkMode ? 'bg-emerald-900/20 text-emerald-400' : 'bg-emerald-50 text-emerald-600'}`}>
            <Activity size={32} strokeWidth={2.5} />
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-xs text-slate-500 font-black uppercase tracking-widest">Lấp đầy</p>
            <h3 className={`text-4xl font-black leading-none tracking-tight ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`}>
              {stats.usage.toLocaleString()} <span className="text-sm font-bold text-slate-400">({stats.capacity > 0 ? Math.round((stats.usage/stats.capacity)*100) : 0}%)</span>
            </h3>
          </div>
        </div>
      </div>

      
      <div className={`flex flex-col xl:flex-row xl:items-center justify-between gap-6 p-4 rounded-2xl border shadow-sm transition-colors duration-300 ${isDarkMode ? 'bg-slate-900/80 backdrop-blur-2xl border border-white/10 shadow-2xl shadow-black/40' : 'bg-white/85 backdrop-blur-2xl border border-white/60 shadow-2xl shadow-slate-200/50'}`}>
        <div className={`flex p-1.5 rounded-xl w-fit ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`}>
          <button
            onClick={() => setActiveTab('list')}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-black transition-all ${activeTab === 'list' ? (isDarkMode ? 'bg-[#000000] text-white shadow-lg' : 'bg-white text-[#000000] shadow-sm') : 'text-slate-500 hover:text-slate-700'}`}
          >
            <LayoutGrid size={18} /> Danh sách kho
          </button>
          <button
            onClick={() => setActiveTab('transfers')}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-black transition-all ${activeTab === 'transfers' ? (isDarkMode ? 'bg-[#000000] text-white shadow-lg' : 'bg-white text-[#000000] shadow-sm') : 'text-slate-500 hover:text-slate-700'}`}
          >
            <ArrowRightLeft size={18} /> Điều chuyển hàng
          </button>
        </div>

          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 sm:gap-4">
            <div className="relative group flex-1 sm:min-w-[300px]">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#000000] transition-colors" size={20} />
              <input
                type="text"
                placeholder="Tìm kiếm tên kho, vị trí, mã kho..."
                className={`pl-12 pr-4 py-3 border rounded-xl outline-none focus:ring-2 focus:ring-[#000000] w-full transition-all font-medium text-sm ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white focus:bg-slate-700' : 'bg-slate-50 border-slate-200 text-slate-900 focus:bg-white'}`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => { resetForm(); setIsModalOpen(true); }}
                className={`flex items-center justify-center gap-2 sm:gap-3 px-5 sm:px-6 py-3 rounded-xl hover:bg-[#000000] transition-all font-black shadow-lg active:scale-95 text-xs sm:text-sm ${isDarkMode ? 'bg-[#000000] text-white shadow-[#000000]/20' : 'bg-[#000000] text-white shadow-[#000000]/10'}`}
              >
                <Plus size={20} strokeWidth={3} /> THÊM KHO
              </button>
              <button
                onClick={() => setIsTransferModalOpen(true)}
                className={`flex items-center justify-center gap-2 sm:gap-3 px-5 sm:px-6 py-3 rounded-xl hover:bg-emerald-700 transition-all font-black shadow-lg active:scale-95 text-xs sm:text-sm ${isDarkMode ? 'bg-emerald-600 text-white shadow-emerald-900/20' : 'bg-emerald-600 text-white shadow-emerald-100'}`}
              >
                <PlusCircle size={20} strokeWidth={3} /> ĐIỀU CHUYỂN
              </button>
            </div>
          </div>
      </div>

      {activeTab === 'list' ? (
        <div className={`rounded-2xl shadow-sm border overflow-hidden transition-colors duration-300 ${isDarkMode ? 'bg-slate-900/80 backdrop-blur-2xl border border-white/10 shadow-2xl shadow-black/40' : 'bg-white/85 backdrop-blur-2xl border border-white/60 shadow-2xl shadow-slate-200/50'}`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className={`border-b ${isDarkMode ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-50/80 border-slate-100'}`}>
                  <th className="px-8 py-5 text-[11px] font-black text-slate-500 uppercase tracking-widest">Kho</th>
                  <th className="px-8 py-5 text-[11px] font-black text-slate-500 uppercase tracking-widest">Vị trí</th>
                  <th className="px-8 py-5 text-[11px] font-black text-slate-500 uppercase tracking-widest text-right">Sức chứa</th>
                  <th className="px-8 py-5 text-[11px] font-black text-slate-500 uppercase tracking-widest text-right">Hiện có</th>
                  <th className="px-8 py-5 text-[11px] font-black text-slate-500 uppercase tracking-widest">Tỷ lệ lấp đầy</th>
                  <th className="px-8 py-5 text-[11px] font-black text-slate-500 uppercase tracking-widest text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDarkMode ? 'divide-slate-800' : 'divide-slate-100'}`}>
                {loading ? (
                  Array(5).fill(0).map((_, idx) => (
                    <tr key={idx} className="animate-pulse">
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-lg ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`}></div>
                          <div className="space-y-2">
                            <div className={`h-4 w-24 rounded ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`}></div>
                            <div className={`h-3 w-12 rounded ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`}></div>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <div className={`h-4 w-32 rounded ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`}></div>
                      </td>
                      <td className="px-8 py-5">
                        <div className={`h-4 w-16 rounded ml-auto ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`}></div>
                      </td>
                      <td className="px-8 py-5">
                        <div className={`h-4 w-16 rounded ml-auto ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`}></div>
                      </td>
                      <td className="px-8 py-5">
                        <div className={`h-4 w-24 rounded ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`}></div>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex justify-center gap-2">
                          <div className={`w-8 h-8 rounded ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`}></div>
                          <div className={`w-8 h-8 rounded ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`}></div>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : filteredWarehouses.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-8 py-20 text-center">
                      <div className="flex flex-col items-center gap-4">
                        <div className={`p-6 rounded-3xl ${isDarkMode ? 'bg-slate-800' : 'bg-slate-50'}`}>
                          <BoxSelect size={48} className="text-slate-300" />
                        </div>
                        <div>
                          <p className={`text-lg font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Không tìm thấy kho hàng</p>
                          <p className="text-sm text-slate-500 font-medium">Thử thay đổi từ khóa tìm kiếm hoặc thêm kho mới</p>
                        </div>
                      </div>
                    </td>
                  </tr>
                ) : filteredWarehouses.map((wh, idx) => (
                  <tr key={wh.custom_id || idx} className={`transition-all group border-b ${isDarkMode ? 'border-slate-800/60 hover:bg-[#000000]/5 hover:border-[#000000]/20' : 'border-slate-100 hover:bg-[#000000]/5 hover:border-[#000000]/20'}`}>
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${isDarkMode ? 'bg-[#000000]/10 text-[#ffffff]' : 'bg-[#000000]/8 text-[#000000]'}`}>
                          <Warehouse size={18} />
                        </div>
                        <div>
                          <p className={`text-sm font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{wh.name}</p>
                          <p className="text-[10px] font-bold text-[#000000] uppercase">{wh.custom_id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-2 text-sm text-slate-500 font-bold">
                        <MapPin size={14} className="text-slate-400" /> {wh.location || 'Chưa xác định'}
                      </div>
                    </td>
                    <td className={`px-8 py-5 text-sm font-black text-right ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                      {wh.capacity.toLocaleString()} <span className="text-[10px] text-slate-400">SP</span>
                    </td>
                    <td className="px-8 py-5 text-sm font-black text-emerald-600 text-right">
                      {wh.current_usage.toLocaleString()} <span className="text-[10px] text-slate-400">SP</span>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-3 min-w-[120px]">
                        <div className={`flex-1 rounded-full h-2 overflow-hidden border ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200'}`}>
                          <div
                            className={`h-full rounded-full transition-all duration-1000 ${wh.current_usage/wh.capacity > 0.9 ? 'bg-rose-500' : 'bg-[#000000]'}`}
                            style={{ width: `${Math.min((wh.current_usage / wh.capacity) * 100, 100)}%` }}
                          />
                        </div>
                        <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${wh.current_usage/wh.capacity > 0.9 ? (isDarkMode ? 'bg-rose-900/20 text-rose-400' : 'bg-rose-100 text-rose-700') : (isDarkMode ? 'bg-[#000000]/10 text-[#ffffff]' : 'bg-[#000000]/12 text-[#000000]')}`}>
                          {Math.round((wh.current_usage / wh.capacity) * 100)}%
                        </span>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex justify-center gap-2">
                        <button onClick={() => openDetail(wh)} className={`p-2 rounded-lg transition-all ${isDarkMode ? 'text-[#ffffff] hover:bg-[#000000]/10' : 'text-[#000000] hover:bg-[#000000]/8'}`} title="Chi tiết">
                          <Eye size={18} />
                        </button>
                        <button onClick={() => openEditModal(wh)} className={`p-2 rounded-lg transition-all ${isDarkMode ? 'text-amber-400 hover:bg-amber-900/20' : 'text-amber-600 hover:bg-amber-50'}`} title="Sửa">
                          <Edit size={18} />
                        </button>
                        <button onClick={() => confirmDelete(wh)} className={`p-2 rounded-lg transition-all ${isDarkMode ? 'text-rose-400 hover:bg-rose-900/20' : 'text-rose-600 hover:bg-rose-50'}`} title="Xóa">
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className={`rounded-2xl shadow-sm border overflow-hidden transition-colors duration-300 ${isDarkMode ? 'bg-slate-900/80 backdrop-blur-2xl border border-white/10 shadow-2xl shadow-black/40' : 'bg-white/85 backdrop-blur-2xl border border-white/60 shadow-2xl shadow-slate-200/50'}`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className={`border-b ${isDarkMode ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-50/80 border-slate-100'}`}>
                  <th className="px-8 py-5 text-[11px] font-black text-slate-500 uppercase tracking-widest">Mã phiếu</th>
                  <th className="px-8 py-5 text-[11px] font-black text-slate-500 uppercase tracking-widest text-center">Hành trình</th>
                  <th className="px-8 py-5 text-[11px] font-black text-slate-500 uppercase tracking-widest">Sản phẩm</th>
                  <th className="px-8 py-5 text-[11px] font-black text-slate-500 uppercase tracking-widest text-right">Tổng SP</th>
                  <th className="px-8 py-5 text-[11px] font-black text-slate-500 uppercase tracking-widest text-center">Trạng thái</th>
                  <th className="px-8 py-5 text-[11px] font-black text-slate-500 uppercase tracking-widest text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDarkMode ? 'divide-slate-800' : 'divide-slate-100'}`}>
                {transfers.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-8 py-20 text-center">
                      <div className="flex flex-col items-center gap-4">
                        <div className={`p-6 rounded-3xl ${isDarkMode ? 'bg-slate-800' : 'bg-slate-50'}`}>
                          <ArrowRightLeft size={48} className="text-slate-300" />
                        </div>
                        <div>
                          <p className={`text-lg font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Chưa có phiếu điều chuyển</p>
                          <p className="text-sm text-slate-500 font-medium">Nhấn nút "Điều chuyển" để tạo phiếu mới</p>
                        </div>
                      </div>
                    </td>
                  </tr>
                ) : transfers.map(t => (
                  <tr key={t.id || t.code} className={`transition-colors group ${isDarkMode ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50/50'}`}>
                    <td className="px-8 py-5">
                      <div className="space-y-1">
                        <div className={`px-3 py-1.5 rounded-xl w-fit border text-xs font-black flex items-center gap-2 ${isDarkMode ? 'bg-slate-800 text-white border-slate-700 shadow-sm' : 'bg-white text-slate-900 border-slate-200 shadow-sm'}`}>
                          <ArrowRightLeft size={14} className="text-emerald-500" />
                          {t.code}
                        </div>
                        <p className="text-[10px] font-bold text-slate-400 flex items-center gap-1 mt-2">
                          <Clock size={12} /> {t.date}
                        </p>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex items-center justify-center gap-4">
                        <div className={`flex flex-col items-end gap-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                          <span className="text-sm font-bold max-w-[120px] truncate" title={t.from_warehouse}>{t.from_warehouse}</span>
                          <span className="text-[10px] font-black text-rose-500 uppercase tracking-widest flex items-center gap-1"><div className="w-1.5 h-1.5 bg-rose-500 rounded-full"></div> Kho xuất</span>
                        </div>
                        <div className={`p-2 rounded-full border border-dashed ${isDarkMode ? 'bg-slate-800/50 text-slate-500 border-slate-600' : 'bg-slate-50 text-slate-400 border-slate-300'}`}>
                          <ArrowRightLeft size={16} />
                        </div>
                        <div className={`flex flex-col items-start gap-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                          <span className="text-sm font-bold max-w-[120px] truncate" title={t.to_warehouse}>{t.to_warehouse}</span>
                          <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest flex items-center gap-1"><div className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></div> Kho nhập</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-2">
                        <div className={`p-1.5 rounded-lg ${isDarkMode ? 'bg-[#000000]/10 text-[#ffffff]' : 'bg-[#000000]/8 text-[#000000]'}`}>
                          <Package size={14} />
                        </div>
                        <span className={`text-sm font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-600'} line-clamp-2 max-w-[200px] leading-snug`} title={t.product_names}>
                          {t.product_names || 'N/A'}
                        </span>
                      </div>
                    </td>
                    <td className={`px-8 py-5 text-sm font-black text-right ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                      <span className="text-lg text-emerald-600">{t.item_count || 0}</span> <span className="text-[10px] text-slate-400">SP</span>
                    </td>
                    <td className="px-8 py-5 text-center">
                       <div className="flex justify-center">{getStatusBadge(t.status)}</div>
                    </td>
                    <td className="px-8 py-5">
                      {t.status === 'pending' && (
                        <div className="flex justify-center gap-3">
                          <button onClick={() => updateTransferStatus(t.id, 'completed')} className={`group/btn relative p-2.5 rounded-xl transition-all shadow-sm active:scale-90 ${isDarkMode ? 'text-emerald-400 bg-emerald-900/20 hover:bg-emerald-600 hover:text-white' : 'text-emerald-600 bg-emerald-50 hover:bg-emerald-600 hover:text-white'}`}>
                            <CheckCircle size={18} strokeWidth={2.5} />
                            <span className="absolute -top-10 left-1/2 -translate-x-1/2 opacity-0 group-hover/btn:opacity-100 transition-opacity bg-slate-800 text-white text-[10px] font-bold py-1 px-2 rounded-lg whitespace-nowrap pointer-events-none z-10 shadow-xl">Xác nhận hoàn thành</span>
                          </button>
                          <button onClick={() => updateTransferStatus(t.id, 'cancelled')} className={`group/btn relative p-2.5 rounded-xl transition-all shadow-sm active:scale-90 ${isDarkMode ? 'text-rose-400 bg-rose-900/20 hover:bg-rose-600 hover:text-white' : 'text-rose-600 bg-rose-50 hover:bg-rose-600 hover:text-white'}`}>
                            <XCircle size={18} strokeWidth={2.5} />
                            <span className="absolute -top-10 left-1/2 -translate-x-1/2 opacity-0 group-hover/btn:opacity-100 transition-opacity bg-slate-800 text-white text-[10px] font-bold py-1 px-2 rounded-lg whitespace-nowrap pointer-events-none z-10 shadow-xl">Hủy điều chuyển</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className={`rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden border transition-all ${isDarkMode ? 'bg-slate-900/80 backdrop-blur-2xl border border-white/10 shadow-2xl shadow-black/40' : 'bg-white/85 backdrop-blur-2xl border border-white/60 shadow-2xl shadow-slate-200/50'}`}>
            <div className={`flex items-center justify-between p-6 border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
              <div className="flex items-center gap-3">
                <div className="bg-[#000000] p-2 rounded-xl text-white shadow-lg shadow-[#000000]/20">
                  <Warehouse size={20} strokeWidth={3} />
                </div>
                <h3 className={`text-xl font-black tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{selectedWarehouse ? 'Chỉnh sửa kho' : 'Thêm kho mới'}</h3>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors text-slate-400">
                <X size={20} strokeWidth={3} />
              </button>
            </div>
            <form onSubmit={handleAddEdit} className="p-8 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Mã định danh kho *</label>
                  <input
                    type="text" required
                    disabled={!!selectedWarehouse}
                    className={`w-full px-4 py-3 border rounded-xl outline-none focus:ring-4 focus:ring-[#000000]/10 transition-all font-bold ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white disabled:opacity-50' : 'bg-slate-50 border-slate-200 text-slate-900 disabled:bg-slate-100 disabled:text-slate-400'}`}
                    value={formData.custom_id}
                    onChange={(e) => setFormData({...formData, custom_id: e.target.value})}
                    placeholder="Vd: WH-001"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Tên gọi kho hàng *</label>
                  <input
                    type="text" required
                    className={`w-full px-4 py-3 border rounded-xl outline-none focus:ring-4 focus:ring-[#000000]/10 transition-all font-bold ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    placeholder="Vd: Kho Tổng Miền Bắc"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Sức chứa tối đa (SP) *</label>
                  <input
                    type="number" required min="1"
                    className={`w-full px-4 py-3 border rounded-xl outline-none focus:ring-4 focus:ring-[#000000]/10 transition-all font-bold ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                    value={formData.capacity}
                    onChange={(e) => setFormData({...formData, capacity: e.target.value})}
                    placeholder="1000"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Địa điểm / Vị trí</label>
                  <input
                    type="text"
                    className={`w-full px-4 py-3 border rounded-xl outline-none focus:ring-4 focus:ring-[#000000]/10 transition-all font-bold ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                    value={formData.location}
                    onChange={(e) => setFormData({...formData, location: e.target.value})}
                    placeholder="Vd: Hà Nội, KCN Quang Minh..."
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-transparent">
                <button type="button" onClick={() => setIsModalOpen(false)} className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${isDarkMode ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-500 hover:bg-slate-50'}`}>Hủy bỏ</button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-10 py-3 bg-[#000000] text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-[#000000] shadow-xl shadow-[#000000]/20 transition-all active:scale-95 disabled:opacity-50 disabled:scale-100 flex items-center gap-3"
                >
                  {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle size={16} strokeWidth={3} />}
                  Xác nhận lưu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      
      {isTransferModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className={`rounded-[32px] shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden border flex flex-col transition-all ${isDarkMode ? 'bg-slate-900/80 backdrop-blur-2xl border border-white/10 shadow-2xl shadow-black/40' : 'bg-white/85 backdrop-blur-2xl border border-white/60 shadow-2xl shadow-slate-200/50'}`}>
            <div className={`flex items-center justify-between p-6 border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
              <div className="flex items-center gap-3">
                <div className="bg-emerald-600 p-2 rounded-xl text-white shadow-lg shadow-emerald-600/20">
                  <ArrowRightLeft size={20} strokeWidth={3} />
                </div>
                <h3 className={`text-xl font-black tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Tạo phiếu điều chuyển</h3>
              </div>
              <button onClick={() => setIsTransferModalOpen(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors text-slate-400">
                <X size={20} strokeWidth={3} />
              </button>
            </div>
            
            <form onSubmit={handleCreateTransfer} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-8 overflow-y-auto custom-scrollbar flex-1 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Kho xuất (Nguồn) *</label>
                    <select
                      required
                      className={`w-full px-4 py-3 border rounded-xl outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all font-bold ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                      value={transferData.from_warehouse_id}
                      onChange={(e) => setTransferData({ ...transferData, from_warehouse_id: e.target.value })}
                    >
                      <option value="">-- Chọn kho xuất --</option>
                      {warehouses.map(w => (
                        <option key={w.custom_id} value={w.custom_id}>{w.name} ({w.custom_id})</option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Kho nhập (Đích) *</label>
                    <select
                      required
                      className={`w-full px-4 py-3 border rounded-xl outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all font-bold ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                      value={transferData.to_warehouse_id}
                      onChange={(e) => setTransferData({ ...transferData, to_warehouse_id: e.target.value })}
                    >
                      <option value="">-- Chọn kho nhập --</option>
                      {warehouses.filter(w => w.custom_id !== transferData.from_warehouse_id).map(w => (
                        <option key={w.custom_id} value={w.custom_id}>{w.name} ({w.custom_id})</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Sản phẩm điều chuyển *</label>
                    <button 
                      type="button" 
                      onClick={addTransferItem}
                      disabled={!transferData.from_warehouse_id}
                      className="text-xs font-bold text-emerald-600 flex items-center gap-1 hover:text-emerald-700 disabled:opacity-50"
                    >
                      <Plus size={14} /> Thêm sản phẩm
                    </button>
                  </div>
                  
                  {transferItems.length === 0 ? (
                    <div className={`p-6 text-center border border-dashed rounded-xl ${isDarkMode ? 'border-slate-700 text-slate-500' : 'border-slate-300 text-slate-400'}`}>
                      {transferData.from_warehouse_id ? 'Chưa có sản phẩm nào. Nhấn "Thêm sản phẩm" để bắt đầu.' : 'Vui lòng chọn kho xuất trước khi thêm sản phẩm.'}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {transferItems.map((item, index) => (
                        <div key={index} className={`flex items-end gap-3 p-3 rounded-xl border ${isDarkMode ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                          <div className="flex-1">
                            <label className="block text-[10px] font-bold text-slate-500 mb-1">Sản phẩm</label>
                            <select
                              required
                              className={`w-full px-3 py-2 border rounded-lg outline-none text-sm font-medium ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
                              value={item.product_id}
                              onChange={(e) => handleTransferItemChange(index, 'product_id', e.target.value)}
                            >
                              <option value="">-- Chọn SP --</option>
                              {availableProducts.map(p => (
                                <option key={p.id} value={p.id} disabled={transferItems.some((ti, i) => i !== index && ti.product_id === p.id)}>
                                  {p.name} (Tồn: {p.quantity})
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="w-24">
                            <label className="block text-[10px] font-bold text-slate-500 mb-1">Số lượng</label>
                            <input
                              type="number"
                              required min="1" max={item.max_quantity || 1}
                              className={`w-full px-3 py-2 border rounded-lg outline-none text-sm font-medium ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
                              value={item.quantity}
                              onChange={(e) => handleTransferItemChange(index, 'quantity', e.target.value)}
                            />
                          </div>
                          <button 
                            type="button" 
                            onClick={() => removeTransferItem(index)}
                            className={`p-2 rounded-lg mb-0.5 transition-colors ${isDarkMode ? 'text-rose-400 hover:bg-rose-900/30' : 'text-rose-500 hover:bg-rose-50'}`}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Ghi chú</label>
                  <textarea
                    className={`w-full px-4 py-3 border rounded-xl outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all font-medium text-sm ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                    rows="3"
                    value={transferData.notes}
                    onChange={(e) => setTransferData({ ...transferData, notes: e.target.value })}
                    placeholder="Lý do điều chuyển, ghi chú thêm..."
                  ></textarea>
                </div>
              </div>
              
              <div className={`p-6 border-t flex justify-end gap-3 ${isDarkMode ? 'bg-slate-800/50 border-slate-800' : 'bg-slate-50 border-slate-100'}`}>
                <button type="button" onClick={() => setIsTransferModalOpen(false)} className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${isDarkMode ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-500 hover:bg-slate-100'}`}>
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || transferItems.length === 0 || !transferData.from_warehouse_id || !transferData.to_warehouse_id}
                  className="px-8 py-3 bg-emerald-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-emerald-700 shadow-xl shadow-emerald-600/20 transition-all active:scale-95 disabled:opacity-50 disabled:scale-100 flex items-center gap-3"
                >
                  {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle size={16} strokeWidth={3} />}
                  Tạo phiếu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      
      {isDetailOpen && selectedWarehouse && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className={`rounded-[32px] shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden border flex flex-col transition-all ${isDarkMode ? 'bg-slate-900/80 backdrop-blur-2xl border border-white/10 shadow-2xl shadow-black/40' : 'bg-white/85 backdrop-blur-2xl border border-white/60 shadow-2xl shadow-slate-200/50'}`}>
            <div className={`flex items-center justify-between p-8 border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
              <div className="flex items-center gap-4">
                <div className="bg-[#000000] p-3 rounded-2xl text-white shadow-lg shadow-[#000000]/20">
                  <Warehouse size={24} strokeWidth={2.5} />
                </div>
                <h3 className={`text-2xl font-black tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                  Chi tiết kho: {selectedWarehouse.name}
                </h3>
              </div>
              <button onClick={() => setIsDetailOpen(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors text-slate-400">
                <X size={24} strokeWidth={3} />
              </button>
            </div>

            <div className="p-10 overflow-y-auto flex-1 custom-scrollbar">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10 mb-10">
                <div className={`p-6 rounded-2xl space-y-4 border ${isDarkMode ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50 border-slate-100'}`}>
                  <h4 className={`text-[10px] font-black uppercase tracking-[0.2em] border-b pb-3 mb-4 ${isDarkMode ? 'text-slate-400 border-slate-700' : 'text-slate-500 border-slate-200'}`}>Thông tin cơ bản</h4>
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-400">Mã định danh:</span>
                    <span className={`text-sm font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{selectedWarehouse.custom_id}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-400">Tên kho hàng:</span>
                    <span className={`text-sm font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{selectedWarehouse.name}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-400">Sức chứa tối đa:</span>
                    <span className="text-sm font-black text-[#000000]">{selectedWarehouse.capacity.toLocaleString()} SP</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-400">Hiện tại sử dụng:</span>
                    <span className="text-sm font-black text-emerald-500">{selectedWarehouse.current_usage.toLocaleString()} SP</span>
                  </div>
                </div>

                <div className="flex flex-col justify-center items-center p-6 rounded-2xl border border-transparent">
                  <div className="relative w-40 h-40 mb-6">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                      <circle cx="18" cy="18" r="16" fill="none" className={`${isDarkMode ? 'text-slate-800' : 'text-slate-100'}`} stroke="currentColor" strokeWidth="3.5" />
                      <circle
                        cx="18" cy="18" r="16" fill="none"
                        className={`${selectedWarehouse.current_usage/selectedWarehouse.capacity > 0.9 ? 'text-rose-500' : 'text-[#000000]'}`}
                        stroke="currentColor" strokeWidth="3.5" strokeDasharray="100"
                        strokeDashoffset={100 - Math.min((selectedWarehouse.current_usage/selectedWarehouse.capacity)*100, 100)}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className={`text-3xl font-black tracking-tighter ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{Math.round((selectedWarehouse.current_usage/selectedWarehouse.capacity)*100)}%</span>
                      <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Đã lấp đầy</span>
                    </div>
                  </div>
                  <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Tỷ lệ không gian khả dụng</p>
                </div>
              </div>

              <div>
                <h4 className={`text-sm font-black mb-6 flex items-center gap-3 uppercase tracking-wider ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                  <div className="w-8 h-8 rounded-lg bg-[#000000]/80/10 flex items-center justify-center text-[#000000]">
                    <Package size={16} strokeWidth={2.5} />
                  </div>
                  Danh mục hàng hóa hiện có
                </h4>
                <div className={`rounded-2xl border overflow-hidden transition-colors ${isDarkMode ? 'bg-slate-800/30 border-slate-800' : 'bg-white/85 backdrop-blur-2xl border border-white/60 shadow-2xl shadow-slate-200/50'}`}>
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className={`border-b ${isDarkMode ? 'bg-slate-800/50 border-slate-800' : 'bg-slate-50 border-slate-100'}`}>
                        <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Sản phẩm</th>
                        <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Mã vạch/Mã SP</th>
                        <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Tồn thực tế</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${isDarkMode ? 'divide-slate-800' : 'divide-slate-100'}`}>
                      {warehouseProducts.length === 0 ? (
                        <tr>
                          <td colSpan="3" className="px-6 py-12 text-center">
                            <div className="flex flex-col items-center gap-2">
                              <Package className="text-slate-700/20" size={32} />
                              <p className="text-[11px] font-black text-slate-500 uppercase tracking-widest">Kho đang trống</p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        warehouseProducts.map((p, idx) => (
                          <tr key={idx} className={`transition-colors ${isDarkMode ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50'}`}>
                            <td className={`px-6 py-4 text-sm font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-700'}`}>{p.name}</td>
                            <td className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-tighter">{p.code}</td>
                            <td className={`px-6 py-4 text-sm font-black text-right tabular-nums ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{p.quantity.toLocaleString()}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className={`p-8 border-t flex justify-end transition-colors ${isDarkMode ? 'bg-slate-800/50 border-slate-800' : 'bg-slate-50 border-slate-100'}`}>
              <button onClick={() => setIsDetailOpen(false)} className={`px-10 py-4 rounded-xl text-xs font-black uppercase tracking-widest transition-all active:scale-95 ${isDarkMode ? 'bg-[#000000] text-white hover:bg-[#000000] shadow-xl shadow-[#000000]/20' : 'bg-[#000000] text-white hover:bg-[#000000] shadow-xl shadow-[#000000]/10'}`}>Đóng cửa sổ</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WarehousesPage;
