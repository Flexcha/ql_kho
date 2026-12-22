import { useCallback, useEffect, useState } from 'react';
import { Ban, Check, ChevronLeft, ChevronRight, Eye, Package, Pencil, Plus, ReceiptText, RefreshCw, Search, Trash2 } from 'lucide-react';
import api from '../services/api';
import Modal from '../components/ui/Modal';
import ConfirmationModal from '../components/ui/ConfirmationModal';

const statuses = {
  pending: { label: 'Chờ xử lý', color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200' },
  paid: { label: 'Đã thanh toán', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200' },
  shipped: { label: 'Đang giao', color: 'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-200' },
  completed: { label: 'Hoàn thành', color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200' },
  cancelled: { label: 'Đã hủy', color: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-200' }
};

const nextStatuses = {
  pending: ['paid', 'shipped', 'completed', 'cancelled'],
  paid: ['shipped', 'completed', 'cancelled'],
  shipped: ['completed', 'cancelled'],
  completed: [],
  cancelled: []
};

const emptyContact = { customer_name: '', phone: '', email: '', address: '' };
const inputClass = 'glass-input w-full rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-slate-400';
const buttonClass = 'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50';
const primaryClass = buttonClass + ' bg-black text-white hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-slate-200';
const secondaryClass = buttonClass + ' border border-slate-300 bg-white/60 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700';
const money = value => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(Number(value) || 0) + ' đ';
const messageOf = (error, fallback) => error.response?.data?.error || fallback;

function dateLabel(value) {
  if (!value) return '—';
  const date = new Date(value.includes('T') ? value : value.replace(' ', 'T') + 'Z');
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh'
  }).format(date);
}

function StatusBadge({ status }) {
  const info = statuses[status];
  return <span className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${info?.color || 'bg-slate-100 text-slate-700'}`}>{info?.label || status}</span>;
}

function ContactFields({ value, onChange }) {
  const fields = [
    ['customer_name', 'Tên khách hàng', 'text', 120],
    ['phone', 'Số điện thoại', 'tel', 25],
    ['email', 'Email', 'email', 254],
    ['address', 'Địa chỉ giao hàng', 'text', 500]
  ];
  return <div className="grid gap-3 sm:grid-cols-2">
    {fields.map(([key, label, type, max]) => <label key={key} className={`space-y-1.5 text-sm font-semibold ${key === 'address' ? 'sm:col-span-2' : ''}`}>
      <span>{label}</span>
      <input className={inputClass} type={type} maxLength={max} required value={value[key]}
        onChange={event => onChange({ ...value, [key]: event.target.value })} />
    </label>)}
  </div>;
}

function ProductPicker({ selected, onAdd }) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ products: [], totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [needsLogin, setNeedsLogin] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      setNeedsLogin(false);
      try {
        const response = await api.get('/products', { params: { search, page, limit: 8 } });
        if (!Array.isArray(response.data?.products)) throw new Error('Invalid product list');
        if (active) setResult(response.data);
      } catch (err) {
        if (active) {
          const signInRequired = err.response?.status === 403;
          setNeedsLogin(signInRequired);
          setError(signInRequired
            ? 'Phiên đăng nhập có thể đã hết hạn. Vui lòng đăng nhập lại.'
            : 'Không tải được sản phẩm. Vui lòng thử lại.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [search, page, attempt]);

  return <div className="space-y-3">
    <div className="relative">
      <Search size={17} className="absolute left-3 top-3 text-slate-500" />
      <input aria-label="Tìm sản phẩm" className={inputClass + ' pl-10'} placeholder="Tìm theo mã hoặc tên sản phẩm"
        value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} />
    </div>
    {error && <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-rose-600">
      <span>{error}</span>
      {needsLogin && <a href="/login" className="font-bold underline">Đăng nhập lại</a>}
      <button type="button" className={secondaryClass + ' px-2 py-1'} onClick={() => setAttempt(value => value + 1)}>
        <RefreshCw size={15} /> Thử lại
      </button>
    </div>}
    {loading ? <p className="py-3 text-sm text-slate-500">Đang tải sản phẩm…</p> : !error &&
      <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700">
        {result.products.map(product => {
          const added = selected.some(item => item.id === product.id);
          return <div key={product.id} className="flex items-center justify-between gap-3 border-b border-slate-200/70 px-3 py-2 last:border-0 dark:border-slate-700">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{product.name}</p>
              <p className="text-xs text-slate-500">{product.id} · {money(product.price)}</p>
            </div>
            <button type="button" disabled={added || selected.length >= 100} onClick={() => onAdd(product)}
              className={secondaryClass + ' shrink-0 px-2 py-1.5'}>
              {added ? <><Check size={15} /> Đã chọn</> : <><Plus size={15} /> Thêm</>}
            </button>
          </div>;
        })}
        {!result.products.length && <p className="p-3 text-sm text-slate-500">Không tìm thấy sản phẩm.</p>}
      </div>}
    {!error && result.totalPages > 1 && <div className="flex items-center justify-end gap-2 text-xs">
      <button type="button" aria-label="Trang sản phẩm trước" className={secondaryClass + ' p-1.5'} disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft size={16} /></button>
      <span>{page} / {result.totalPages}</span>
      <button type="button" aria-label="Trang sản phẩm sau" className={secondaryClass + ' p-1.5'} disabled={page >= result.totalPages} onClick={() => setPage(page + 1)}><ChevronRight size={16} /></button>
    </div>}
  </div>;
}

function OrderForm({ editing, onClose, onSaved }) {
  const [contact, setContact] = useState(() => editing ? {
    customer_name: editing.customer_name, phone: editing.phone, email: editing.email, address: editing.address
  } : { ...emptyContact });
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const total = items.reduce((sum, item) => sum + Number(item.price) * (Number(item.quantity) || 0), 0);

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    if (!editing && (!items.length || items.some(item => !Number.isSafeInteger(Number(item.quantity)) || Number(item.quantity) < 1 || Number(item.quantity) > 1000000))) {
      setError('Vui lòng chọn sản phẩm và nhập số lượng nguyên từ 1 đến 1.000.000.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (editing) await api.put(`/orders/${editing.id}`, contact);
      else await api.post('/orders', { ...contact, items: items.map(item => ({ product_id: item.id, quantity: Number(item.quantity) })) });
      onSaved();
    } catch (err) {
      setError(messageOf(err, 'Không lưu được đơn hàng.'));
    } finally {
      setSaving(false);
    }
  }

  return <Modal isOpen onClose={saving ? () => {} : onClose} title={editing ? `Sửa thông tin đơn #${editing.id}` : 'Tạo đơn hàng'} maxWidth="2xl">
    <form onSubmit={submit} className="space-y-5 p-5 sm:p-6">
      <section className="space-y-3">
        <h4 className="font-bold">Thông tin giao hàng</h4>
        <ContactFields value={contact} onChange={setContact} />
      </section>
      {!editing && <section className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-700">
        <h4 className="font-bold">Sản phẩm</h4>
        <ProductPicker selected={items} onAdd={product => setItems(previous => [...previous, { ...product, quantity: 1 }])} />
        {items.length > 0 && <div className="space-y-2">
          <p className="text-sm font-semibold">Đã chọn {items.length} sản phẩm</p>
          {items.map(item => <div key={item.id} className="flex items-center gap-2 rounded-xl bg-slate-100/70 p-2.5 dark:bg-slate-800">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{item.name}</p>
              <p className="text-xs text-slate-500">{money(item.price)} / sản phẩm</p>
            </div>
            <input aria-label={`Số lượng ${item.name}`} className={inputClass.replace('w-full ', '') + ' w-20'} type="number" min="1" max="1000000" step="1" required value={item.quantity}
              onChange={event => setItems(previous => previous.map(line => line.id === item.id ? { ...line, quantity: event.target.value } : line))} />
            <button type="button" aria-label={`Xóa ${item.name}`} className="rounded-lg p-2 text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-900"
              onClick={() => setItems(previous => previous.filter(line => line.id !== item.id))}><Trash2 size={17} /></button>
          </div>)}
        </div>}
        <div className="flex justify-between rounded-xl bg-slate-100 p-3 font-bold dark:bg-slate-800"><span>Tạm tính</span><span>{money(total)}</span></div>
      </section>}
      {error && <p role="alert" className="text-sm font-semibold text-rose-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className={secondaryClass} disabled={saving} onClick={onClose}>Đóng</button>
        <button type="submit" className={primaryClass} disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu đơn hàng'}</button>
      </div>
    </form>
  </Modal>;
}

function OrderDetail({ id, onClose, onEdit, onStatus, busy }) {
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api.get(`/orders/${id}`).then(response => {
      if (active) setOrder(response.data);
    }).catch(err => {
      if (active) setError(messageOf(err, 'Không tải được chi tiết đơn hàng.'));
    });
    return () => { active = false; };
  }, [id]);

  return <Modal isOpen onClose={onClose} title={`Chi tiết đơn #${id}`} maxWidth="2xl">
    <div className="space-y-5 p-5 sm:p-6">
      {error && <p role="alert" className="text-rose-600">{error}</p>}
      {!order && !error && <p className="text-slate-500">Đang tải chi tiết…</p>}
      {order && <>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <StatusBadge status={order.status} />
          <span className="text-sm text-slate-500">{dateLabel(order.created_at)}</span>
        </div>
        <section className="space-y-2 rounded-xl bg-slate-100/70 p-4 dark:bg-slate-800">
          <h4 className="font-bold">Thông tin giao hàng</h4>
          <p className="text-sm">{order.customer_name} · {order.phone}</p>
          <p className="break-all text-sm">{order.email}</p>
          <p className="text-sm">{order.address}</p>
          {['pending', 'paid'].includes(order.status) && <button type="button" className={secondaryClass + ' mt-2'} onClick={() => onEdit(order)}><Pencil size={15} /> Sửa thông tin</button>}
        </section>
        <section className="space-y-2">
          <h4 className="font-bold">Sản phẩm trong đơn</h4>
          {order.items.map(item => <div key={item.id} className="flex justify-between gap-3 border-b border-slate-200 py-2 text-sm dark:border-slate-700">
            <div><p className="font-semibold">{item.product_name}</p><p className="text-xs text-slate-500">{item.product_id} · {money(item.price)} × {item.quantity}</p></div>
            <span className="whitespace-nowrap font-semibold">{money(item.price * item.quantity)}</span>
          </div>)}
          <div className="flex justify-between pt-2 font-bold"><span>Tổng tiền</span><span>{money(order.total_amount)}</span></div>
        </section>
        <section className="space-y-2">
          <h4 className="font-bold">Cập nhật trạng thái</h4>
          <div className="flex flex-wrap gap-2">
            {(nextStatuses[order.status] || []).map(status => <button type="button" key={status} disabled={busy}
              className={secondaryClass + (status === 'cancelled' ? ' text-rose-600 dark:text-rose-400' : '')}
              onClick={() => onStatus(order.id, status)}>{status === 'cancelled' ? <Ban size={15} /> : <Check size={15} />}{statuses[status].label}</button>)}
            {!(nextStatuses[order.status] || []).length && <p className="text-sm text-slate-500">Đơn hàng đã kết thúc.</p>}
          </div>
        </section>
      </>}
    </div>
  </Modal>;
}

export default function OrdersPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ orders: [], totalCount: 0, totalPages: 1, currentPage: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState(null);
  const [detailId, setDetailId] = useState(null);
  const [cancelId, setCancelId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);

  const reload = useCallback(() => setRevision(value => value + 1), []);
  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const response = await api.get('/orders', { params: { search, status, page, limit: 10 } });
        if (active) setData(response.data);
      } catch (err) {
        if (active) setError(messageOf(err, 'Không tải được danh sách đơn hàng.'));
      } finally {
        if (active) setLoading(false);
      }
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [search, status, page, revision]);

  async function changeStatus(id, next) {
    if (next === 'cancelled' && cancelId === null) {
      setCancelId(id);
      return;
    }
    setBusy(true);
    setError('');
    try {
      await api.put(`/orders/${id}/status`, { status: next });
      setNotice('Đã cập nhật trạng thái đơn hàng.');
      setDetailId(null);
      reload();
    } catch (err) {
      setError(messageOf(err, 'Không cập nhật được trạng thái.'));
      setDetailId(null);
    } finally {
      setBusy(false);
      setCancelId(null);
    }
  }

  function saved() {
    setNotice(form?.id ? 'Đã lưu thông tin đơn hàng.' : 'Đã tạo đơn hàng.');
    setForm(null);
    if (!form?.id) {
      setSearch('');
      setStatus('');
      setPage(1);
    }
    reload();
  }

  return <div className="space-y-5">
    <div className="glass-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5 sm:p-6">
      <div className="flex items-center gap-4">
        <div className="rounded-2xl bg-black p-3 text-white dark:bg-white dark:text-black"><ReceiptText size={25} /></div>
        <div><h2 className="text-xl font-black tracking-tight">Quản lý đơn hàng</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Theo dõi, tạo và xử lý đơn giao hàng.</p></div>
      </div>
      <button className={primaryClass} onClick={() => setForm({})}><Plus size={18} /> Tạo đơn hàng</button>
    </div>
    {notice && <div role="status" className="flex items-center justify-between rounded-xl bg-emerald-100 p-3 text-sm font-semibold text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100">
      {notice}<button className="px-2" onClick={() => setNotice('')} aria-label="Đóng thông báo">×</button>
    </div>}
    {error && <div role="alert" className="rounded-xl bg-rose-100 p-3 text-sm text-rose-800 dark:bg-rose-900 dark:text-rose-100">{error}</div>}
    <div className="glass-card space-y-4 rounded-3xl p-4 sm:p-5">
      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-48 flex-1">
          <Search size={18} className="absolute left-3 top-3 text-slate-500" />
          <input aria-label="Tìm đơn hàng" className={inputClass + ' pl-10'} placeholder="Tìm mã đơn, tên hoặc số điện thoại"
            value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} />
        </div>
        <select aria-label="Lọc trạng thái" className={inputClass.replace('w-full ', '') + ' w-auto'} value={status}
          onChange={event => { setStatus(event.target.value); setPage(1); }}>
          <option value="">Tất cả trạng thái</option>
          {Object.entries(statuses).map(([key, info]) => <option key={key} value={key}>{info.label}</option>)}
        </select>
        <button aria-label="Tải lại danh sách" className={secondaryClass} onClick={reload}><RefreshCw size={17} /></button>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-100/80 text-xs uppercase tracking-wide text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <tr>{['Mã đơn', 'Khách hàng', 'Ngày tạo', 'Số lượng', 'Tổng tiền', 'Trạng thái', 'Thao tác'].map(label => <th key={label} className="whitespace-nowrap px-4 py-3">{label}</th>)}</tr>
          </thead>
          <tbody>
            {loading ? <tr><td colSpan="7" className="p-6 text-center text-slate-500">Đang tải đơn hàng…</td></tr> :
              data.orders.map(order => <tr key={order.id} className="border-t border-slate-200 dark:border-slate-700">
                <td className="whitespace-nowrap px-4 py-3 font-bold">#{order.id}</td>
                <td className="px-4 py-3"><p className="font-semibold">{order.customer_name}</p><p className="text-xs text-slate-500">{order.phone}</p></td>
                <td className="whitespace-nowrap px-4 py-3">{dateLabel(order.created_at)}</td>
                <td className="px-4 py-3"><span className="inline-flex items-center gap-1"><Package size={14} /> {order.total_quantity}</span></td>
                <td className="whitespace-nowrap px-4 py-3 font-semibold">{money(order.total_amount)}</td>
                <td className="px-4 py-3"><StatusBadge status={order.status} /></td>
                <td className="px-4 py-3"><button className={secondaryClass + ' whitespace-nowrap px-3 py-1.5'} onClick={() => setDetailId(order.id)}><Eye size={15} /> Chi tiết</button></td>
              </tr>)}
            {!loading && !data.orders.length && <tr><td colSpan="7" className="p-6 text-center text-slate-500">Không có đơn hàng phù hợp.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <span className="text-slate-500">Tổng {data.totalCount} đơn hàng</span>
        <div className="flex items-center gap-2">
          <button className={secondaryClass + ' p-2'} aria-label="Trang trước" disabled={data.currentPage <= 1} onClick={() => setPage(data.currentPage - 1)}><ChevronLeft size={16} /></button>
          <span>{data.currentPage} / {data.totalPages}</span>
          <button className={secondaryClass + ' p-2'} aria-label="Trang sau" disabled={data.currentPage >= data.totalPages} onClick={() => setPage(data.currentPage + 1)}><ChevronRight size={16} /></button>
        </div>
      </div>
    </div>
    {form && <OrderForm key={form.id || 'new'} editing={form.id ? form : null} onClose={() => setForm(null)} onSaved={saved} />}
    {detailId && <OrderDetail key={detailId} id={detailId} busy={busy} onClose={() => setDetailId(null)}
      onEdit={order => { setDetailId(null); setForm(order); }} onStatus={changeStatus} />}
    <ConfirmationModal isOpen={cancelId !== null} onClose={() => { if (!busy) setCancelId(null); }}
      onConfirm={() => changeStatus(cancelId, 'cancelled')} title="Hủy đơn hàng" message={`Bạn có chắc muốn hủy đơn #${cancelId}? Thao tác này không thể hoàn tác.`}
      confirmText="Hủy đơn" cancelText="Quay lại" type="danger" />
  </div>;
}
