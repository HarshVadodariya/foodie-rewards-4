// src/pages/DashboardPage.jsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { adminAPI } from '../api/client';

const COLORS = ['#4caf7d', '#c97b20'];

function StatCard({ label, value, sub, color }) {
  return (
    <div className="card stat-card">
      <div className="stat-label">{label}</div>
      <div className="stat-value" style={color ? { color } : {}}>{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminAPI.dashboard()
      .then(({ data: d }) => setData(d))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 60 }}>
      <div style={{ width: 32, height: 32, border: '2px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
    </div>
  );

  if (!data) return null;

  const { stats, ordersPerDay, reviewStatus, topDishes } = data;
  const pieData = [
    { name: 'Reviewed', value: reviewStatus.reviewed },
    { name: 'Pending', value: reviewStatus.pending },
  ];

  return (
    <div className="fade-in">
      {/* Stat cards */}
      <div className="stat-grid">
        <StatCard label="Total Orders" value={stats.totalOrders} sub="All time" />
        <StatCard label="Pending Reviews" value={stats.pendingReview} sub="Awaiting customer review" color="var(--red)" />
        <StatCard label="Completed Orders" value={stats.completedOrders} sub="Fully reviewed" color="var(--green)" />
        <StatCard label="Total Customers" value={stats.totalCustomers} sub="Registered users" color="var(--accent)" />
      </div>

      {/* Charts row */}
      <div className="chart-grid">
        {/* Bar chart - orders per day */}
        <div className="card" style={{ padding: 20 }}>
          <div className="section-header" style={{ marginBottom: 16 }}>
            <span className="section-title">Orders Per Day</span>
            <span style={{ fontSize: 12, color: 'var(--muted)' }}>Last 7 days</span>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={ordersPerDay} barSize={28}>
              <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#9a9790' }} />
              <YAxis hide />
              <Tooltip
                contentStyle={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                cursor={{ fill: 'rgba(201,123,32,0.07)' }}
              />
              <Bar dataKey="orders" fill="#c97b20" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Pie chart - review status */}
        <div className="card" style={{ padding: 20 }}>
          <div className="section-header" style={{ marginBottom: 16 }}>
            <span className="section-title">Review Status</span>
            <span style={{ fontSize: 12, color: 'var(--muted)' }}>All orders</span>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={48} outerRadius={72}
                dataKey="value" paddingAngle={3}>
                {pieData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
              </Pie>
              <Legend
                formatter={(val) => <span style={{ fontSize: 12, color: 'var(--text2)' }}>{val}</span>}
              />
              <Tooltip
                contentStyle={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top dishes */}
      <div className="section-header">
        <span className="section-title">Top 5 Most Ordered Dishes</span>
        <button className="btn btn-outline btn-sm" onClick={() => navigate('/menu')}>
          Manage Menu →
        </button>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Dish</th>
              <th>Restaurant</th>
              <th>Orders</th>
              <th>Popularity</th>
            </tr>
          </thead>
          <tbody>
            {topDishes.map((d, i) => (
              <tr key={i}>
                <td style={{ color: 'var(--muted)', fontWeight: 600, fontSize: 13 }}>#{i + 1}</td>
                <td>
                  <span style={{ marginRight: 8 }}>{d.emoji}</span>
                  <strong style={{ fontWeight: 500 }}>{d.name}</strong>
                </td>
                <td style={{ color: 'var(--muted)', fontSize: 13 }}>{d.restaurant?.name}</td>
                <td><strong>{d.totalOrdered}</strong></td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 100, height: 6, background: 'var(--bg)', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{
                        height: '100%', background: 'var(--accent)', borderRadius: 3,
                        width: `${(d.totalOrdered / topDishes[0].totalOrdered) * 100}%`,
                      }} />
                    </div>
                    <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                      {Math.round((d.totalOrdered / topDishes[0].totalOrdered) * 100)}%
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
