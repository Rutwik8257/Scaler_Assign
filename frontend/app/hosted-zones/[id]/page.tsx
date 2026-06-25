'use client';
import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import { toast } from '@/components/Toast';

interface DNSRecord {
  id: string;
  name: string;
  type: string;
  ttl: number | null;
  routing_policy: string;
  alias: boolean;
  value: string;
}

const RECORD_TYPES = ['A', 'AAAA', 'CNAME', 'TXT', 'MX', 'NS', 'PTR', 'SRV', 'CAA'];

export default function ZoneRecordsPage() {
  const { id } = useParams();
  const zoneId = id as string;
  const router = useRouter();
  const { user } = useAuth();
  const [zone, setZone] = useState<any>(null);
  const [records, setRecords] = useState<DNSRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState<DNSRecord | null>(null);
  const [showDelete, setShowDelete] = useState(false);
  const [recordForm, setRecordForm] = useState({ name: '', type: 'A', ttl: 300, routing_policy: 'Simple', alias: false, value: '' });
  const [submitting, setSubmitting] = useState(false);
  const PAGE_SIZE = 20;

  useEffect(() => {
    if (!user) router.push('/login');
  }, [user, router]);

  useEffect(() => {
    if (!zoneId) return;
    api.zones.get(zoneId).then(setZone).catch(() => router.push('/hosted-zones'));
  }, [zoneId, router]);

  const fetchRecords = useCallback(async () => {
    if (!zoneId) return;
    setLoading(true);
    try {
      const data = await api.records.list(zoneId, search, typeFilter, page, PAGE_SIZE);
      setRecords(data.items || []);
      setTotal(data.total || 0);
    } finally {
      setLoading(false);
    }
  }, [zoneId, search, typeFilter, page]);

  useEffect(() => { fetchRecords(); }, [fetchRecords]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selected.size === records.length) setSelected(new Set());
    else setSelected(new Set(records.map((r) => r.id)));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = await api.records.create(zoneId, recordForm);
      if (data.detail) {
        toast(data.detail, 'error');
      } else {
        toast('Record created successfully');
        setShowCreate(false);
        setRecordForm({ name: '', type: 'A', ttl: 300, routing_policy: 'Simple', alias: false, value: '' });
        fetchRecords();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showEdit) return;
    setSubmitting(true);
    try {
      const { type, ...updateData } = recordForm;
      const data = await api.records.update(zoneId, showEdit.id, updateData);
      if (data.detail) {
        toast(data.detail, 'error');
      } else {
        toast('Record updated');
        setShowEdit(null);
        fetchRecords();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSelected = async () => {
    setSubmitting(true);
    try {
      await Promise.all([...selected].map((id) => api.records.delete(zoneId, id)));
      toast(`Deleted ${selected.size} record(s)`);
      setSelected(new Set());
      setShowDelete(false);
      fetchRecords();
    } finally {
      setSubmitting(false);
    }
  };

  if (!zone) return null;

  return (
    <main className="p-6 max-w-7xl mx-auto">
      <div className="mb-4">
        <button onClick={() => router.push('/hosted-zones')} className="text-[#0073bb] hover:underline text-sm mb-2">
          &larr; Back to hosted zones
        </button>
        <h1 className="text-2xl font-semibold text-gray-900">{zone.name}</h1>
        <p className="text-sm text-gray-500 mt-1">Hosted zone ID: {zone.id}</p>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        {/* Toolbar */}
        <div className="flex items-center gap-3 p-4 border-b flex-wrap">
          <form onSubmit={handleSearch} className="flex gap-2 flex-1">
            <input
              type="text"
              placeholder="Search records"
              className="border border-gray-300 rounded px-3 py-1.5 text-sm flex-1 max-w-xs focus:outline-none focus:ring-2 focus:ring-[#ec7211]"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <select
              className="border border-gray-300 rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#ec7211]"
              value={typeFilter}
              onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
            >
              <option value="">All types</option>
              {RECORD_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <button type="submit" className="border border-gray-300 px-3 py-1.5 rounded text-sm hover:bg-gray-50">Search</button>
          </form>
          <button
            onClick={() => {
              setRecordForm({ name: '', type: 'A', ttl: 300, routing_policy: 'Simple', alias: false, value: '' });
              setShowCreate(true);
            }}
            className="bg-[#ec7211] text-white px-4 py-1.5 rounded text-sm font-medium hover:bg-[#d45f00]"
          >
            Create record
          </button>
          {selected.size > 0 && (
            <div className="flex gap-2">
              <button
                onClick={() => {
                  const record = records.find((r) => r.id === [...selected][0]);
                  if (record) {
                    setRecordForm({
                      name: record.name,
                      type: record.type,
                      ttl: record.ttl || 300,
                      routing_policy: record.routing_policy,
                      alias: record.alias,
                      value: record.value,
                    });
                    setShowEdit(record);
                  }
                }}
                disabled={selected.size !== 1}
                className="border border-gray-300 px-3 py-1.5 rounded text-sm hover:bg-gray-50 disabled:opacity-40"
              >
                Edit
              </button>
              <button
                onClick={() => setShowDelete(true)}
                className="border border-red-300 text-red-600 px-3 py-1.5 rounded text-sm hover:bg-red-50"
              >
                Delete ({selected.size})
              </button>
            </div>
          )}
        </div>

        {/* Table */}
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="w-10 px-4 py-3 text-left">
                <input type="checkbox" checked={selected.size === records.length && records.length > 0} onChange={toggleAll} />
              </th>
              <th className="px-4 py-3 text-left font-medium text-gray-700">Record name</th>
              <th className="px-4 py-3 text-left font-medium text-gray-700">Type</th>
              <th className="px-4 py-3 text-left font-medium text-gray-700">Routing policy</th>
              <th className="px-4 py-3 text-left font-medium text-gray-700">Alias</th>
              <th className="px-4 py-3 text-left font-medium text-gray-700">Value/Route traffic to</th>
              <th className="px-4 py-3 text-left font-medium text-gray-700">TTL</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="text-center py-8 text-gray-400">Loading...</td></tr>
            ) : records.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-12 text-gray-400">No records found</td></tr>
            ) : (
              records.map((record) => (
                <tr key={record.id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <input type="checkbox" checked={selected.has(record.id)} onChange={() => toggleSelect(record.id)} />
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-900">{record.name}</td>
                  <td className="px-4 py-3 text-gray-600">{record.type}</td>
                  <td className="px-4 py-3 text-gray-600">{record.routing_policy}</td>
                  <td className="px-4 py-3 text-gray-600">{record.alias ? 'Yes' : 'No'}</td>
                  <td className="px-4 py-3 text-gray-600 font-mono text-xs max-w-md truncate">
                    {record.value.replace(/\n/g, ', ')}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{record.ttl || '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <Pagination page={page} pageSize={PAGE_SIZE} total={total} onChange={setPage} />
      </div>

      {/* Create/Edit Modal */}
      {(showCreate || showEdit) && (
        <Modal title={showCreate ? 'Create record' : 'Edit record'} onClose={() => { setShowCreate(false); setShowEdit(null); }}>
          <form onSubmit={showCreate ? handleCreate : handleEdit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Record name <span className="text-red-500">*</span></label>
              <input
                type="text"
                placeholder="subdomain.example.com"
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#ec7211]"
                value={recordForm.name}
                onChange={(e) => setRecordForm({ ...recordForm, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Record type <span className="text-red-500">*</span></label>
              <div className="flex flex-wrap gap-2">
                {RECORD_TYPES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    disabled={!!showEdit}
                    onClick={() => setRecordForm({ ...recordForm, type: t })}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                      recordForm.type === t
                        ? 'bg-[#ec7211] text-white border-[#ec7211]'
                        : showEdit
                        ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                        : 'bg-white text-gray-700 border-gray-300 hover:border-[#ec7211] hover:text-[#ec7211]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              {showEdit && <p className="text-xs text-gray-400 mt-1">Record type cannot be changed. Delete and recreate the record to use a different type.</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Value <span className="text-red-500">*</span></label>
              <textarea
                placeholder="Enter values (one per line for multiple values)"
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#ec7211] font-mono"
                rows={4}
                value={recordForm.value}
                onChange={(e) => setRecordForm({ ...recordForm, value: e.target.value })}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">TTL (seconds)</label>
                <input
                  type="number"
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#ec7211]"
                  value={recordForm.ttl}
                  onChange={(e) => setRecordForm({ ...recordForm, ttl: parseInt(e.target.value) || 300 })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Routing policy</label>
                <select
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#ec7211]"
                  value={recordForm.routing_policy}
                  onChange={(e) => setRecordForm({ ...recordForm, routing_policy: e.target.value })}
                >
                  {['Simple', 'Weighted', 'Latency', 'Failover', 'Geolocation'].map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => { setShowCreate(false); setShowEdit(null); }} className="px-4 py-2 border rounded text-sm hover:bg-gray-50">Cancel</button>
              <button type="submit" disabled={submitting} className="px-4 py-2 bg-[#ec7211] text-white rounded text-sm hover:bg-[#d45f00] disabled:opacity-60">
                {submitting ? 'Saving...' : showCreate ? 'Create record' : 'Save changes'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete Confirm Modal */}
      {showDelete && (
        <Modal title="Delete records" onClose={() => setShowDelete(false)} size="sm">
          <p className="text-sm text-gray-700 mb-4">
            Are you sure you want to delete <strong>{selected.size}</strong> record(s)? This action cannot be undone.
          </p>
          <div className="flex justify-end gap-3">
            <button onClick={() => setShowDelete(false)} className="px-4 py-2 border rounded text-sm hover:bg-gray-50">Cancel</button>
            <button onClick={handleDeleteSelected} disabled={submitting} className="px-4 py-2 bg-red-600 text-white rounded text-sm hover:bg-red-700 disabled:opacity-60">
              {submitting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}
