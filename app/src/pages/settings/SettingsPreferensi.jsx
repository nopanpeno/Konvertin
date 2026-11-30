import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { toast } from '@/components/ui/use-toast';

export default function SettingsPreferensi() {
  const { user, updateUser } = useAuth();
  const [prefs, setPrefs] = useState({ default_format: 'webp', default_quality: 80 });
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const saved = user?.convert_prefs;
    setPrefs({ default_format: saved?.default_format || 'webp', default_quality: saved?.default_quality ?? 80 });
    setLoaded(true);
  }, [user?.id, user?.convert_prefs?.default_format, user?.convert_prefs?.default_quality]);

  const save = async () => {
    setSaving(true);
    try {
      await updateUser({ convert_prefs: prefs });
      toast({ title: 'Preferensi tersimpan', description: 'Pilihan format dan kualitas ini dipakai otomatis saat kamu membuka tool gambar.' });
    } catch (e) {
      toast({ title: 'Gagal menyimpan', description: e.message || 'Coba lagi.', variant: 'destructive' });
    }
    setSaving(false);
  };

  return (
    <div className="account-card">
      <h2>Preferensi konversi</h2>
      <p className="hint">Pilihan ini menjadi nilai awal di tool gambar setiap kali kamu membukanya. Kamu tetap bisa mengubahnya per konversi.</p>

      <label>
        Format output default (gambar)
        <select
          value={prefs.default_format}
          onChange={e => setPrefs(p => ({ ...p, default_format: e.target.value }))}
          disabled={!loaded}
        >
          <option value="webp">WEBP — paling kecil, cocok untuk web</option>
          <option value="jpg">JPG — kompatibel di mana saja</option>
          <option value="png">PNG — tanpa kehilangan data</option>
        </select>
      </label>

      <label>
        Kualitas hasil default: <b>{prefs.default_quality}</b>
        <input
          type="range" min="10" max="100" step="1"
          value={prefs.default_quality}
          onChange={e => setPrefs(p => ({ ...p, default_quality: parseInt(e.target.value, 10) }))}
          disabled={!loaded}
        />
        <span className="hint">80 biasanya sudah bagus; turunkan kalau ukuran file lebih penting.</span>
      </label>

      <div className="actions" style={{ marginTop: 14 }}>
        <button type="button" className="btn-neu" disabled={saving || !loaded} onClick={save}>
          {saving ? 'Menyimpan…' : 'Simpan preferensi'}
        </button>
      </div>
    </div>
  );
}