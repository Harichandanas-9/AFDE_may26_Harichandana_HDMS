/**
 * API Service Layer
 * Centralized HTTP client for the HDMS backend.
 * Falls back to mock data when the backend is unavailable.
 */

import axios from 'axios';

const API_BASE = 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 8000,
  headers: { 'Content-Type': 'application/json' },
});

// ── Tickets ────────────────────────────────────────────────────────────────

export const getTickets = (params = {}) =>
  api.get('/tickets', { params }).then(r => r.data);

export const getTicket = (id) =>
  api.get(`/tickets/${id}`).then(r => r.data);

export const createTicket = (data) =>
  api.post('/tickets', data).then(r => r.data);

export const updateTicket = (id, data) =>
  api.put(`/tickets/${id}`, data).then(r => r.data);

export const deleteTicket = (id) =>
  api.delete(`/tickets/${id}`).then(r => r.data);

export const searchTickets = (params = {}) =>
  api.get('/search', { params }).then(r => r.data);

export const getDashboardStats = () =>
  api.get('/dashboard').then(r => r.data);

// ── Analytics ──────────────────────────────────────────────────────────────

export const getAnalyticsOverview = () =>
  api.get('/analytics/overview').then(r => r.data);

export const getTrends = (days = 30) =>
  api.get('/analytics/trends', { params: { days } }).then(r => r.data);

export const getRootCauses = () =>
  api.get('/analytics/root-cause').then(r => r.data);

export const getDepartmentStats = () =>
  api.get('/analytics/departments').then(r => r.data);

export const getSLAStats = () =>
  api.get('/analytics/sla').then(r => r.data);

export const getHeatmap = () =>
  api.get('/analytics/heatmap').then(r => r.data);

export const getPredictions = () =>
  api.get('/analytics/predictions').then(r => r.data);

export const getAIInsights = () =>
  api.get('/analytics/insights').then(r => r.data);

// ── ETL ────────────────────────────────────────────────────────────────────

export const getETLStatus = () =>
  api.get('/etl/status').then(r => r.data);

export const runETL = () =>
  api.post('/etl/run').then(r => r.data);

// ── Health ─────────────────────────────────────────────────────────────────

export const checkHealth = () =>
  api.get('/health').then(r => r.data).catch(() => null);

export default api;
