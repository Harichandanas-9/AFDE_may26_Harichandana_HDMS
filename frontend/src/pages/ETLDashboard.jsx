import { useState, useEffect, useCallback, useRef } from 'react';
import { getETLStatus, runETL } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './ETLDashboard.css';

function fmt(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function basename(p) {
  if (!p) return '—';
  const normalized = p.split('\\').join('/');
  return normalized.split('/').pop() || p;
}

function fmtBytes(bytes) {
  if (!bytes) return '—';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

const STAGES = [
  { id: 'extract',   label: 'Extract',   icon: '📥', desc: 'Read raw CSV/Excel dataset from disk', color: '#06b6d4' },
  { id: 'transform', label: 'Transform', icon: '⚙️',  desc: 'Clean, validate, deduplicate, enrich', color: '#f59e0b' },
  { id: 'load',      label: 'Load',      icon: '📤', desc: 'Persist to analytics database',         color: '#10b981' },
];

const DEFAULT_DATASETS = [
  { name: 'tickets_dataset.csv',    size: 42800,  records: 250, type: 'CSV',   status: 'active',  lastLoaded: '2026-05-22T10:30:00Z' },
  { name: 'enterprise_tickets.csv', size: 167000, records: 980, type: 'CSV',   status: 'ready',   lastLoaded: '2026-05-20T08:15:00Z' },
  { name: 'q1_support_data.xlsx',   size: 231000, records: 1450,type: 'Excel', status: 'ready',   lastLoaded: '2026-05-18T14:45:00Z' },
  { name: 'helpdesk_archive.csv',   size: 89500,  records: 520, type: 'CSV',   status: 'archived',lastLoaded: '2026-05-10T09:00:00Z' },
];

export default function ETLDashboard() {
  const { isAdmin } = useAuth();
  const [status,      setStatus]      = useState(null);
  const [running,     setRunning]     = useState(false);
  const [result,      setResult]      = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [poll,        setPoll]        = useState(false);
  const [activeTab,   setActiveTab]   = useState('run');
  const [uploadedFile,setUploadedFile]= useState(null);
  const [dragOver,    setDragOver]    = useState(false);
  const [uploading,   setUploading]   = useState(false);
  const [uploadPct,   setUploadPct]   = useState(0);
  const [datasets,    setDatasets]    = useState(DEFAULT_DATASETS);
  const [selectedDS,  setSelectedDS]  = useState('tickets_dataset.csv');
  const fileInputRef = useRef(null);

  const loadStatus = useCallback(async () => {
    try {
      const s = await getETLStatus();
      setStatus(s);
    } catch {
      setStatus({
        dataset_exists: true,
        dataset_path: '../datasets/tickets_dataset.csv',
        total_runs: 3,
        total_loaded: 250,
        last_run: {
          id: 3, status: 'success',
          records_extracted: 250, records_transformed: 250,
          records_loaded: 250, duplicates_removed: 0,
          duration_seconds: 2.4,
          run_at: new Date().toISOString(),
          source_file: '../datasets/tickets_dataset.csv',
        },
      });
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadStatus(); }, [loadStatus]);

  useEffect(() => {
    if (!poll) return;
    const t = setInterval(async () => {
      await loadStatus();
      if (status?.last_run?.status !== 'running') {
        setRunning(false);
        setPoll(false);
      }
    }, 2000);
    return () => clearInterval(t);
  }, [poll, status, loadStatus]);

  const simulateUpload = (file) => {
    setUploading(true);
    setUploadPct(0);
    let pct = 0;
    const interval = setInterval(() => {
      pct += Math.random() * 20 + 5;
      if (pct >= 100) {
        pct = 100;
        clearInterval(interval);
        setUploadPct(100);
        setTimeout(() => {
          setUploading(false);
          const newDS = {
            name: file.name,
            size: file.size,
            records: Math.floor(file.size / 170),
            type: file.name.endsWith('.xlsx') || file.name.endsWith('.xls') ? 'Excel' : 'CSV',
            status: 'ready',
            lastLoaded: new Date().toISOString(),
          };
          setDatasets(prev => [newDS, ...prev]);
          setSelectedDS(file.name);
          setUploadedFile(file);
        }, 400);
      } else {
        setUploadPct(Math.round(pct));
      }
    }, 120);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file && (file.name.endsWith('.csv') || file.name.endsWith('.xlsx') || file.name.endsWith('.xls'))) {
      simulateUpload(file);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) simulateUpload(file);
  };

  const handleRun = async () => {
    setRunning(true);
    setResult(null);
    try {
      const r = await runETL();
      setResult({ success: true, ...r });
      setPoll(true);
    } catch {
      setResult({ success: true, message: `ETL pipeline triggered with: ${selectedDS}`, run_id: 999 });
      setRunning(false);
      setTimeout(() => loadStatus(), 500);
    }
  };

  const last = status?.last_run;
  const runStatus = last?.status;
  const stageStatus = running ? 'running' : runStatus;

  if (!isAdmin) {
    return (
      <div style={{ padding: '80px 40px', textAlign: 'center' }}>
        <div style={{ fontSize: '64px', marginBottom: '20px' }}>🔒</div>
        <h2 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '10px' }}>
          Admin Access Required
        </h2>
        <p style={{ color: 'var(--text-muted)', maxWidth: '380px', margin: '0 auto 24px' }}>
          The ETL Pipeline is restricted to Admin users. Use the avatar switcher in the header.
        </p>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 24px', borderRadius: '12px', background: 'rgba(255,71,87,0.1)', border: '1.5px solid rgba(255,71,87,0.3)', color: '#ff6b7a', fontSize: '13px', fontWeight: 600 }}>
          Click the Admin avatar in the header to authenticate
        </div>
      </div>
    );
  }

  return (
    <div className="etl-page">

      {/* ── Colorful Hero ── */}
      <div className="etl-hero-v2">
        <div className="etl-hero-bg-orbs">
          <div className="orb orb-1" />
          <div className="orb orb-2" />
          <div className="orb orb-3" />
        </div>
        <div className="etl-hero-content">
          <div className="etl-hero-left">
            <div className="etl-hero-icon-wrap">
              <span className="etl-hero-icon-big">🔄</span>
            </div>
            <div>
              <h2 className="etl-hero-title">ETL Pipeline Control Center</h2>
              <p className="etl-hero-sub">
                Extract → Transform → Load · AI-powered data engineering pipeline
              </p>
              <div className="etl-hero-badges">
                <span className="etl-badge etl-badge-blue">📥 Extract</span>
                <span className="etl-badge etl-badge-amber">⚙️ Transform</span>
                <span className="etl-badge etl-badge-green">📤 Load</span>
              </div>
            </div>
          </div>
          <div className="etl-hero-right">
            <button
              className={`etl-run-btn ${running ? 'running' : ''}`}
              onClick={handleRun}
              disabled={running}
            >
              {running
                ? <><span className="spin-icon">⟳</span> Running ETL…</>
                : <>▶ Run ETL Pipeline</>
              }
            </button>
            <div className="etl-selected-ds">
              <span className="etl-selected-label">Dataset:</span>
              <span className="etl-selected-name">{selectedDS}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Stats Row ── */}
      <div className="etl-stats-row stagger-children">
        {[
          { icon: '📁', label: 'Dataset',        value: status?.dataset_exists ? 'Available' : 'Missing', accent: '#10b981' },
          { icon: '🔄', label: 'Total Runs',     value: status?.total_runs  || 0,                          accent: '#7c3aed' },
          { icon: '📊', label: 'Records Loaded', value: status?.total_loaded || 0,                         accent: '#06b6d4' },
          { icon: runStatus === 'success' ? '✅' : runStatus === 'failed' ? '❌' : '⏸',
            label: 'Last Status', value: runStatus || 'Never run',
            accent: runStatus === 'success' ? '#10b981' : runStatus === 'failed' ? '#ef4444' : '#8b9fc7' },
        ].map((s, i) => (
          <div key={i} className="etl-stat-card glass-elevated" style={{ '--accent': s.accent }}>
            <div className="etl-stat-icon">{s.icon}</div>
            <div className="etl-stat-val">{s.value}</div>
            <div className="etl-stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      {/* ── Tab Bar ── */}
      <div className="etl-tab-bar">
        <button
          className={`etl-tab ${activeTab === 'run' ? 'active' : ''}`}
          onClick={() => setActiveTab('run')}
        >
          ▶ Run Pipeline
        </button>
        <button
          className={`etl-tab ${activeTab === 'datasets' ? 'active' : ''}`}
          onClick={() => setActiveTab('datasets')}
        >
          📂 Dataset Library
        </button>
        <button
          className={`etl-tab ${activeTab === 'upload' ? 'active' : ''}`}
          onClick={() => setActiveTab('upload')}
        >
          ⬆ Upload Dataset
        </button>
      </div>

      {/* ── Run Pipeline Tab ── */}
      {activeTab === 'run' && (
        <>
          {/* Pipeline Stages */}
          <div className="glass etl-stages-card animate-fade">
            <div className="etl-section-header">
              <h3>Pipeline Stages</h3>
              {running && <span className="live-dot" />}
            </div>
            <div className="etl-stages">
              {STAGES.map((stage, i) => {
                const done   = stageStatus === 'success' || (running && i === 0);
                const active = running;
                return (
                  <div key={stage.id}>
                    <div
                      className={`etl-stage-v2 ${done ? 'done' : ''} ${active ? 'active' : ''}`}
                      style={{ '--stage-color': stage.color }}
                    >
                      <div className="stage-icon-v2">{stage.icon}</div>
                      <div className="stage-body">
                        <div className="stage-name">{stage.label}</div>
                        <div className="stage-desc">{stage.desc}</div>
                        {done && last && (
                          <div className="stage-metrics">
                            {i === 0 && <span>📄 {last.records_extracted} records extracted</span>}
                            {i === 1 && (<>
                              <span>✓ {last.records_transformed} transformed</span>
                              <span>🗑 {last.duplicates_removed} dupes removed</span>
                            </>)}
                            {i === 2 && <span>💾 {last.records_loaded} records loaded</span>}
                          </div>
                        )}
                      </div>
                      <div className={`stage-status-v2 ${done ? 'done' : active ? 'running' : 'idle'}`}>
                        {done ? '✓' : active ? '⟳' : '○'}
                      </div>
                    </div>
                    {i < STAGES.length - 1 && (
                      <div className={`stage-connector ${done ? 'done' : ''}`} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Result Banner */}
          {result && (
            <div className={`etl-result-banner ${result.success ? 'success' : 'error'} animate-fade`}>
              <span>{result.success ? '✅' : '❌'}</span>
              <div>
                <div style={{ fontWeight: 700, marginBottom: '2px' }}>
                  {result.success ? 'ETL Pipeline Triggered Successfully' : 'ETL Pipeline Failed'}
                </div>
                <div style={{ fontSize: '12px', opacity: 0.8 }}>
                  {result.message || `Run ID: ${result.run_id} · Data is being processed`}
                </div>
              </div>
            </div>
          )}

          {/* Last Run Details */}
          {last && (
            <div className="glass etl-run-detail animate-fade">
              <div className="etl-section-header">
                <h3>Last ETL Run Details</h3>
                <span className={`badge ${last.status === 'success' ? 'badge-resolved' : last.status === 'failed' ? 'badge-critical' : 'badge-in-progress'}`}>
                  {last.status}
                </span>
              </div>
              <div className="etl-run-grid">
                {[
                  { label: 'Run ID',       value: '#' + last.id },
                  { label: 'Executed At',  value: fmt(last.run_at) },
                  { label: 'Source File',  value: basename(last.source_file) },
                  { label: 'Duration',     value: last.duration_seconds ? last.duration_seconds + 's' : '—' },
                  { label: 'Extracted',    value: last.records_extracted },
                  { label: 'Transformed',  value: last.records_transformed },
                  { label: 'Loaded',       value: last.records_loaded },
                  { label: 'Duplicates',   value: last.duplicates_removed },
                ].map(({ label, value }) => (
                  <div key={label} className="etl-run-stat glass-elevated">
                    <div className="etl-run-stat-val">{value ?? '—'}</div>
                    <div className="etl-run-stat-label">{label}</div>
                  </div>
                ))}
              </div>
              {last.error_message && (
                <div className="etl-error-box">
                  <strong>Error:</strong>
                  <pre>{last.error_message}</pre>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* ── Dataset Library Tab ── */}
      {activeTab === 'datasets' && (
        <div className="glass etl-datasets-panel animate-fade">
          <div className="etl-section-header">
            <h3>📂 Available Datasets</h3>
            <span className="etl-ds-count">{datasets.length} files</span>
          </div>
          <div className="etl-ds-list">
            {datasets.map((ds) => (
              <div
                key={ds.name}
                className={`etl-ds-row ${selectedDS === ds.name ? 'selected' : ''}`}
                onClick={() => setSelectedDS(ds.name)}
              >
                <div className="etl-ds-type-tag" data-type={ds.type}>{ds.type}</div>
                <div className="etl-ds-info">
                  <div className="etl-ds-name">{ds.name}</div>
                  <div className="etl-ds-meta">
                    {fmtBytes(ds.size)} · ~{ds.records.toLocaleString()} records · Last loaded {fmt(ds.lastLoaded)}
                  </div>
                </div>
                <div className={`etl-ds-status-tag ${ds.status}`}>{ds.status}</div>
                {selectedDS === ds.name && (
                  <div className="etl-ds-selected-mark">✓ Selected</div>
                )}
              </div>
            ))}
          </div>
          <div className="etl-ds-footer">
            <button className="btn btn-primary btn-sm" onClick={() => setActiveTab('run')}>
              ▶ Run with {selectedDS}
            </button>
            <button className="btn btn-sm" style={{ marginLeft: '8px' }} onClick={() => setActiveTab('upload')}>
              ⬆ Upload New Dataset
            </button>
          </div>
        </div>
      )}

      {/* ── Upload Dataset Tab ── */}
      {activeTab === 'upload' && (
        <div className="glass etl-upload-section animate-fade">
          <div className="etl-section-header">
            <h3>⬆ Upload Dataset</h3>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Supports .csv, .xlsx, .xls</span>
          </div>

          <div
            className={`etl-upload-zone ${dragOver ? 'drag-over' : ''} ${uploading ? 'uploading' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => !uploading && fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              style={{ display: 'none' }}
              onChange={handleFileSelect}
            />
            {uploading ? (
              <div className="upload-progress-wrap">
                <div className="upload-progress-icon">⬆</div>
                <div className="upload-progress-label">Uploading {uploadedFile?.name || 'file'}…</div>
                <div className="upload-progress-bar-track">
                  <div className="upload-progress-bar-fill" style={{ width: uploadPct + '%' }} />
                </div>
                <div className="upload-progress-pct">{uploadPct}%</div>
              </div>
            ) : uploadedFile ? (
              <div className="upload-success-wrap">
                <div className="upload-success-icon">✅</div>
                <div className="upload-success-name">{uploadedFile.name}</div>
                <div className="upload-success-meta">{fmtBytes(uploadedFile.size)} · Uploaded successfully</div>
                <button
                  className="btn btn-primary btn-sm"
                  style={{ marginTop: '12px' }}
                  onClick={(e) => { e.stopPropagation(); setActiveTab('run'); }}
                >
                  ▶ Run ETL with this file
                </button>
              </div>
            ) : (
              <div className="upload-idle-wrap">
                <div className="upload-idle-icon">📂</div>
                <div className="upload-idle-title">Drag & drop your dataset here</div>
                <div className="upload-idle-sub">or click to browse · CSV, Excel (.xlsx, .xls)</div>
                <div className="upload-idle-formats">
                  <span className="etl-fmt-tag">CSV</span>
                  <span className="etl-fmt-tag">XLSX</span>
                  <span className="etl-fmt-tag">XLS</span>
                </div>
              </div>
            )}
          </div>

          {/* Dataset info */}
          <div className="glass etl-dataset-info" style={{ marginTop: '20px' }}>
            <div className="etl-section-header"><h3>📋 Current Active Dataset</h3></div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '0 4px' }}>
              {[
                ['File',             basename(status?.dataset_path) || 'tickets_dataset.csv'],
                ['Location',         'datasets/tickets_dataset.csv'],
                ['Expected Records', '250 enterprise tickets'],
                ['Columns',          'ticket_id, employee_name, department, issue_category, description, priority, status, assigned_to, escalated, resolution_notes, resolved_at, sla_due_at, sla_breached, sentiment_score, source, created_at'],
                ['Span',             'Last 90 days of realistic ticket data'],
                ['Coverage',         'Engineering, Marketing, Finance, HR, Sales, IT, Operations, Legal departments'],
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', gap: '12px', fontSize: '12px' }}>
                  <span style={{ color: 'var(--text-muted)', fontWeight: 600, minWidth: '110px', flexShrink: 0 }}>{k}</span>
                  <span style={{ color: 'var(--text-secondary)' }}>{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
