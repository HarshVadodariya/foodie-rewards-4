// src/pages/MenuPage.jsx
import React, { useEffect, useState, useCallback } from 'react';
import { adminAPI } from '../api/client';
import Modal from '../components/Modal';

const CATEGORIES = ['Starter', 'Main', 'Bread', 'Dessert', 'Drink', 'Side'];
const EMPTY_DISH = { emoji: '🍽', name: '', description: '', price: '', category: 'Main', isAvailable: true };
const EMPTY_REWARD = { emoji: '🎁', name: '', pointsNeeded: '' };

export default function MenuPage() {
  const [restaurants, setRestaurants] = useState([]);
  const [activeRest, setActiveRest] = useState(null);
  const [dishes, setDishes] = useState([]);
  const [redeemItems, setRedeemItems] = useState([]);
  const [loading, setLoading] = useState(false);

  // Modals
  const [dishModal, setDishModal] = useState(false);
  const [rewardModal, setRewardModal] = useState(false);
  const [editingDish, setEditingDish] = useState(null);
  const [editingReward, setEditingReward] = useState(null);
  const [dishForm, setDishForm] = useState(EMPTY_DISH);
  const [rewardForm, setRewardForm] = useState(EMPTY_REWARD);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Load restaurants once
  useEffect(() => {
    adminAPI.restaurants().then(({ data }) => {
      setRestaurants(data);
      if (data.length > 0) setActiveRest(data[0]);
    });
  }, []);

  // Load dishes + rewards whenever active restaurant changes
  const loadMenuData = useCallback(() => {
    if (!activeRest) return;
    setLoading(true);
    Promise.all([
      adminAPI.dishes(activeRest.id),
      adminAPI.redeemItems(activeRest.id),
    ]).then(([dRes, rRes]) => {
      setDishes(dRes.data);
      setRedeemItems(rRes.data);
    }).catch(console.error).finally(() => setLoading(false));
  }, [activeRest]);

  useEffect(() => { loadMenuData(); }, [loadMenuData]);

  // ── Dish CRUD ────────────────────────────────────────────
  function openAddDish() { setEditingDish(null); setDishForm(EMPTY_DISH); setError(''); setDishModal(true); }
  function openEditDish(d) { setEditingDish(d); setDishForm({ emoji: d.emoji, name: d.name, description: d.description || '', price: String(d.price), category: d.category, isAvailable: d.isAvailable }); setError(''); setDishModal(true); }

  async function saveDish() {
    if (!dishForm.name || !dishForm.price) { setError('Name and price are required'); return; }
    setSaving(true); setError('');
    try {
      if (editingDish) {
        const { data } = await adminAPI.updateDish(editingDish.id, dishForm);
        setDishes(prev => prev.map(d => d.id === editingDish.id ? data : d));
      } else {
        const { data } = await adminAPI.createDish(activeRest.id, dishForm);
        setDishes(prev => [...prev, data]);
      }
      setDishModal(false);
    } catch (err) {
      setError(err.response?.data?.error || 'Save failed');
    } finally { setSaving(false); }
  }

  async function deleteDish(id) {
    if (!window.confirm('Delete this dish?')) return;
    try {
      await adminAPI.deleteDish(id);
      setDishes(prev => prev.filter(d => d.id !== id));
    } catch (err) { alert(err.response?.data?.error || 'Delete failed'); }
  }

  // ── Reward CRUD ──────────────────────────────────────────
  function openAddReward() { setEditingReward(null); setRewardForm(EMPTY_REWARD); setError(''); setRewardModal(true); }

  async function saveReward() {
    if (!rewardForm.name || !rewardForm.pointsNeeded) { setError('Name and points are required'); return; }
    setSaving(true); setError('');
    try {
      if (editingReward) {
        const { data } = await adminAPI.updateRedeemItem(editingReward.id, rewardForm);
        setRedeemItems(prev => prev.map(r => r.id === editingReward.id ? data : r));
      } else {
        const { data } = await adminAPI.createRedeemItem(activeRest.id, rewardForm);
        setRedeemItems(prev => [...prev, data]);
      }
      setRewardModal(false);
    } catch (err) {
      setError(err.response?.data?.error || 'Save failed');
    } finally { setSaving(false); }
  }

  async function deleteReward(id) {
    if (!window.confirm('Remove this reward?')) return;
    try {
      await adminAPI.deleteRedeemItem(id);
      setRedeemItems(prev => prev.filter(r => r.id !== id));
    } catch (err) { alert('Delete failed'); }
  }

  const setDish = (k) => (e) => setDishForm(f => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const setReward = (k) => (e) => setRewardForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <div className="fade-in">
      {/* Restaurant tabs */}
      <div className="rest-tabs">
        {restaurants.map(r => (
          <button
            key={r.id}
            className={`rest-tab ${activeRest?.id === r.id ? 'active' : ''}`}
            onClick={() => setActiveRest(r)}
          >
            {r.emoji} {r.name}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 40 }}>
          <div style={{ width: 28, height: 28, border: '2px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
        </div>
      ) : (
        <>
          {/* ── Dishes ───────────────────────────────── */}
          <div className="section-header" style={{ marginBottom: 12 }}>
            <span className="section-title">Menu Items</span>
            <button className="btn btn-primary btn-sm" onClick={openAddDish}>+ Add Dish</button>
          </div>

          <div className="table-wrap" style={{ marginBottom: 28 }}>
            <table>
              <thead>
                <tr>
                  <th>Dish</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {dishes.length === 0 && (
                  <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--muted)', padding: '28px 0' }}>No dishes yet — add one!</td></tr>
                )}
                {dishes.map(d => (
                  <tr key={d.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ fontSize: 22, width: 32, textAlign: 'center' }}>{d.emoji}</span>
                        <div>
                          <div style={{ fontWeight: 500 }}>{d.name}</div>
                          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 1 }}>{d.description}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ color: 'var(--muted)', fontSize: 13 }}>{d.category}</td>
                    <td><strong style={{ color: 'var(--accent)' }}>₹{d.price}</strong></td>
                    <td>
                      <span className={`badge ${d.isAvailable ? 'badge-done' : 'badge-pending'}`}>
                        {d.isAvailable ? 'Available' : 'Hidden'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn btn-outline btn-sm" onClick={() => openEditDish(d)}>Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={() => deleteDish(d.id)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ── Redeem Rewards ────────────────────────── */}
          <div className="section-header" style={{ marginBottom: 12 }}>
            <span className="section-title">Redeem Rewards</span>
            <button className="btn btn-primary btn-sm" onClick={openAddReward}>+ Add Reward</button>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Reward</th><th>Points Required</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {redeemItems.length === 0 && (
                  <tr><td colSpan={4} style={{ textAlign: 'center', color: 'var(--muted)', padding: '28px 0' }}>No rewards configured.</td></tr>
                )}
                {redeemItems.map(r => (
                  <tr key={r.id}>
                    <td>
                      <span style={{ fontSize: 20, marginRight: 10 }}>{r.emoji}</span>
                      <strong style={{ fontWeight: 500 }}>{r.name}</strong>
                    </td>
                    <td><strong style={{ color: 'var(--accent)' }}>⭐ {r.pointsNeeded}</strong></td>
                    <td>
                      <span className={`badge ${r.isActive ? 'badge-done' : 'badge-pending'}`}>
                        {r.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <button className="btn btn-danger btn-sm" onClick={() => deleteReward(r.id)}>Remove</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* ── Dish Modal ───────────────────────────────── */}
      {dishModal && (
        <Modal
          title={editingDish ? 'Edit Dish' : 'Add New Dish'}
          onClose={() => setDishModal(false)}
          footer={<>
            <button className="btn btn-outline" onClick={() => setDishModal(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={saveDish} disabled={saving}>
              {saving ? 'Saving…' : editingDish ? 'Save Changes' : 'Add Dish'}
            </button>
          </>}
        >
          {error && <div style={{ background: 'var(--red-light)', border: '1px solid rgba(192,57,43,.2)', color: 'var(--red)', padding: '8px 12px', borderRadius: 'var(--radius-sm)', fontSize: 13, marginBottom: 14 }}>{error}</div>}
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Emoji</label>
              <input className="form-input" value={dishForm.emoji} onChange={setDish('emoji')} placeholder="🍽" />
            </div>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="form-input" value={dishForm.category} onChange={setDish('category')}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Dish Name *</label>
            <input className="form-input" value={dishForm.name} onChange={setDish('name')} placeholder="e.g. Butter Chicken" />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <input className="form-input" value={dishForm.description} onChange={setDish('description')} placeholder="Short description" />
          </div>
          <div className="form-group">
            <label className="form-label">Price (₹) *</label>
            <input className="form-input" type="number" min="1" value={dishForm.price} onChange={setDish('price')} placeholder="249" />
          </div>
          <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <input type="checkbox" id="avail" checked={dishForm.isAvailable} onChange={setDish('isAvailable')} style={{ width: 16, height: 16, accentColor: 'var(--accent)' }} />
            <label htmlFor="avail" style={{ fontSize: 13, color: 'var(--text2)', cursor: 'pointer' }}>Available on menu</label>
          </div>
        </Modal>
      )}

      {/* ── Reward Modal ─────────────────────────────── */}
      {rewardModal && (
        <Modal
          title={editingReward ? 'Edit Reward' : 'Add Redeem Reward'}
          onClose={() => setRewardModal(false)}
          footer={<>
            <button className="btn btn-outline" onClick={() => setRewardModal(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={saveReward} disabled={saving}>
              {saving ? 'Saving…' : editingReward ? 'Save Changes' : 'Add Reward'}
            </button>
          </>}
        >
          {error && <div style={{ background: 'var(--red-light)', border: '1px solid rgba(192,57,43,.2)', color: 'var(--red)', padding: '8px 12px', borderRadius: 'var(--radius-sm)', fontSize: 13, marginBottom: 14 }}>{error}</div>}
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Emoji</label>
              <input className="form-input" value={rewardForm.emoji} onChange={setReward('emoji')} placeholder="🎁" />
            </div>
            <div className="form-group">
              <label className="form-label">Points Required *</label>
              <input className="form-input" type="number" min="1" value={rewardForm.pointsNeeded} onChange={setReward('pointsNeeded')} placeholder="200" />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Reward Name *</label>
            <input className="form-input" value={rewardForm.name} onChange={setReward('name')} placeholder="e.g. 1 Free Coffee" />
          </div>
        </Modal>
      )}
    </div>
  );
}
