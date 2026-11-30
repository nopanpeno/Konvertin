import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
const INITIAL = { search: '', level: '', status: '', page: 0 };
async function request(payload) {
  try { const { data } = await base44.functions.invoke('adminUsers', payload); if (data.error) throw new Error(data.error); return data; }
  catch (error) { throw new Error(error.response?.data?.error || error.data?.error || error.message); }
}
export default function useAdminUsers() {
  const client = useQueryClient(), [filters, setFilters] = useState(INITIAL), [search, setSearch] = useState(''), [detail, setDetail] = useState(null), [message, setMessage] = useState('');
  const [notifForm, setNotifForm] = useState({ kind: 'info', title: '', message: '' });
  useEffect(() => { const timer = setTimeout(() => setSearch(filters.search), 300); return () => clearTimeout(timer); }, [filters.search]);
  const query = useQuery({ queryKey: ['admin-users', search, filters.level, filters.status, filters.page], queryFn: () => request({ action: 'list', ...filters, search }), retry: false });
  const mutation = useMutation({ mutationFn: request, onSuccess: (data, variables) => {
    setMessage('Perubahan akun berhasil disimpan.'); client.invalidateQueries({ queryKey: ['admin-users'] });
    setDetail(current => current?.id !== variables.user_id ? current : variables.action === 'delete' ? null : { ...current, ...data.account, ...(data.notification ? { notifs: [data.notification, ...(current.notifs || [])].slice(0, 10) } : {}) });
  } });
  const openDetail = async user => {
    setDetail({ ...user, loading: true }); mutation.reset(); setNotifForm({ kind: 'info', title: '', message: '' });
    try { const value = await request({ action: 'detail', user_id: user.id }); setDetail(current => current?.id === user.id ? value : current); }
    catch (error) { setDetail(current => current?.id === user.id ? { ...current, loading: false, detailError: error.message } : current); }
  };
  const action = (name, payload = {}) => mutation.mutateAsync({ action: name, user_id: detail.id, ...payload });
  const send = async event => { event.preventDefault(); await action('notify', notifForm); setNotifForm({ kind: 'info', title: '', message: '' }); };
  return { query, mutation, filters, setFilters, detail, setDetail, message, openDetail, action, notifForm, setNotifForm, send };
}