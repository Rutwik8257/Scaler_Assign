'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import { toast } from '@/components/Toast';

interface HostedZone {
  id: string;
  name: string;
  type: string;
  comment: string;
  record_count: number;
  created_at: string;
}

export default function HostedZonesPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [zones, setZones] = useState<HostedZone[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showCreate, setShowCreate] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showEdit, setShowEdit] = useState<HostedZone | null>(null);
  const [createForm, setCreateForm] = useState({ name: '', type: 'Public', comment: '' });
  const [editForm, setEditForm] = useState({ comment: '', type: 'Public' });
  const [submitting, setSubmitting] = useState(false);
  const PAGE_SIZE = 20;

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  const fetchZones = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await api.zones.list(search, page, PAGE_SIZE);
      setZones(data.items || []);
      setTotal(data.total || 0);
    } finally {
      setLoading(false);
    }
  }, [user, search, page]);

  useEffect(() => { fetchZones(); }, [fetchZones]);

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
    if (selected.size === zones.length) setSelected(new Set());
    else setSelected(new Set(zones.map((z) => z.id)));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = await api.zones.create(createForm);
      if (data.detail) {
        toast(data.detail, 'error');
      } else {
        toast(`Hosted zone ${data.name} created successfully`);
        setShowCreate(false);
        setCreateForm({ name: '', type: 'Public', comment: '' });
        fetchZones();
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
      const data = await api.zones.update(showEdit.id, editForm);
      if (data.detail) {
        toast(data.detail, 'error');
      } else {
        toast('Hosted zone updated');
        setShowEdit(null);
        fetchZones();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSelected = async () => {
    setSubmitting(true);
    try {
      await Promise.all([...selected].map((id) => api.zones.delete(id)));
      toast(`Deleted ${selected.size} hosted zone(s)`);
      setSelected(new Set());
      setShowDelete(false);
      fetchZones();
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading) return null;

  return (
    <main className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Hosted zones</h1>
          <p className="text-sm text-gray-500 mt-1">
            A hosted zone is a container for records, which define how you want to route traffic for a domain.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="bg-[#ec7211] text-white px-4 py-2 rounded text-sm font-medium hover:bg-[#d45f00]"
        >
          Create hosted zone
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        {/* Toolbar */}
        <div className="flex items-center gap-3 p-4 border-b">
          <form onSubmit={handleSearch} className="flex gap-2 flex-1">
            <input
              type="text"
              placeholder="Search by zone name"
              className="border border-gray-300 rounded px-3 py-1.5 text-sm flex-1 max-w-xs focus:outline-none focus:ring-2 focus:ring-[#ec7211]"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <button type="submit" className="border border-gray-300 px-3 py-1.5 rounded text-sm hover:bg-gray-50">
              Search
            </button>
          </form>
          {selected.size > 0 && (
            <div className="flex gap-2">
              <button
                onClick={() => {
                  const zone = zones.find((z) => z.id === [...selected][0]);
                  if (zone) {
                    setEditForm({ comment: zone.comment, type: zone.type });
                    setShowEdit(zone);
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
                <input type="checkbox" checked={selected.size === zones.length && zones.length > 0} onChange={toggleAll} />
              </th>
              <th className="px-4 py-3 text-left font-medium text-gray-700">Domain name</th>
              <th className="px-4 py-3 text-left font-medium text-gray-700">Type</th>
              <th className="px-4 py-3 text-left font-medium text-gray-700">Record count</th>
              <th className="px-4 py-3 text-left font-medium text-gray-700">Hosted zone ID</th>
              <th className="px-4 py-3 text-left font-medium text-gray-700">Description</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="text-center py-8 text-gray-400">Loading...</td>
              </tr>
            ) : zones.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-12 text-gray-400">
                  <div className="text-base font-medium">No hosted zones</div>
                  <div className="text-sm mt-1">Create a hosted zone to get started</div>
                </td>
              </tr>
            ) : (
              zones.map((zone) => (
                <tr key={zone.id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <input type="checkbox" checked={selected.has(zone.id)} onChange={() => toggleSelect(zone.id)} />
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => router.push(`/hosted-zones/${zone.id}`)}
                      className="text-[#0073bb] hover:underline font-medium"
                    >
                      {zone.name}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{zone.type}</td>
                  <td className="px-4 py-3 text-gray-600">{zone.record_count}</td>
                  <td className="px-4 py-3 text-gray-500 font-mono text-xs">{zone.id}</td>
                  <td className="px-4 py-3 text-gray-500">{zone.comment || '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <Pagination page={page} pageSize={PAGE_SIZE} total={total} onChange={setPage} />
      </div>

      {/* Create Modal */}
      {showCreate && (
        <Modal title="Create hosted zone" onClose={() => setShowCreate(false)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Domain name <span className="text-red-500">*</span></label>
              <input
                type="text"
                placeholder="example.com"
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#ec7211]"
                value={createForm.name}
                onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                required
              />
              <p className="text-xs text-gray-400 mt-1">Enter a domain name, e.g. example.com</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <input
                type="text"
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#ec7211]"
                value={createForm.comment}
                onChange={(e) => setCreateForm({ ...createForm, comment: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
              <div className="space-y-2">
                {['Public', 'Private'].map((t) => (
                  <label key={t} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="type"
                      value={t}
                      checked={createForm.type === t}
                      onChange={() => setCreateForm({ ...createForm, type: t })}
                    />
                    <span className="text-sm">
                      <strong>{t} hosted zone</strong>
                      <span className="text-gray-500 ml-2">
                        {t === 'Public' ? '— Routes traffic on the internet' : '— Routes traffic within VPC'}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 border rounded text-sm hover:bg-gray-50">Cancel</button>
              <button type="submit" disabled={submitting} className="px-4 py-2 bg-[#ec7211] text-white rounded text-sm hover:bg-[#d45f00] disabled:opacity-60">
                {submitting ? 'Creating...' : 'Create hosted zone'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit Modal */}
      {showEdit && (
        <Modal title="Edit hosted zone" onClose={() => setShowEdit(null)}>
          <form onSubmit={handleEdit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Domain name</label>
              <input type="text" value={showEdit.name} disabled className="w-full border border-gray-200 rounded px-3 py-2 text-sm bg-gray-50 text-gray-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <input
                type="text"
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#ec7211]"
                value={editForm.comment}
                onChange={(e) => setEditForm({ ...editForm, comment: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setShowEdit(null)} className="px-4 py-2 border rounded text-sm hover:bg-gray-50">Cancel</button>
              <button type="submit" disabled={submitting} className="px-4 py-2 bg-[#ec7211] text-white rounded text-sm hover:bg-[#d45f00] disabled:opacity-60">
                {submitting ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete Confirm Modal */}
      {showDelete && (
        <Modal title="Delete hosted zones" onClose={() => setShowDelete(false)} size="sm">
          <p className="text-sm text-gray-700 mb-4">
            Are you sure you want to delete <strong>{selected.size}</strong> hosted zone(s)? This action cannot be undone.
          </p>
          <div className="flex justify-end gap-3">
            <button onClick={() => setShowDelete(false)} className="px-4 py-2 border rounded text-sm hover:bg-gray-50">Cancel</button>
            <button
              onClick={handleDeleteSelected}
              disabled={submitting}
              className="px-4 py-2 bg-red-600 text-white rounded text-sm hover:bg-red-700 disabled:opacity-60"
            >
              {submitting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}
