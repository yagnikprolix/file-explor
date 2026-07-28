import React, { useState, useEffect } from 'react';

const DEFAULT_TOKEN = "eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9.eyJpYXQiOjE3ODUxNTI5MDQsImV4cCI6MTc4NTIzOTMwNCwicm9sZXMiOlsiUk9MRV9FTlRFUlBSSVNFX1VTRVIiXSwidXNlcm5hbWUiOiJ5YWduaWsucHJvbGl4QGdtYWlsLmNvbSJ9.DUzxl2c_l5wde2F0i1t3PqKj-rX-KHS7rqnTD_ubEttFN7V77ws1Y0LmGTD_iBKJfDz_xCHUf21OnXCyBz0tljY_LOH1u12x9dIGsaPnj7J_E4fv8s80oWVc-AHGXt8lkhQBdcw4Hs0qqm6hmJBz8ZLOtIHmer6Pg5WqmOfrY30c_XNmvUPf-2hh85-ZcadcX77z9xwbFd8_Y-lQiWch7zP65KKEw3-98dUQaZIhZvkzlZQiXCCz4VMgAhyb7_6muCqgf2v1j91Vw1E8lpcD6HqPu8KOVSG78EXj-4WkkOLTOUdJMzv9XGWEDny9HG0YjWw7xt_2lSbSR90Lek4SVQ";

export default function App() {
  const [keyFeatures, setKeyFeatures] = useState([]);
  const [featureInput, setFeatureInput] = useState('');
  const [patentInput, setPatentInput] = useState('');
  const [baseUrl, setBaseUrl] = useState('/parser-api');
  const [token, setToken] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [jsonData, setJsonData] = useState({ keyFeatures: [], patents: [] });
  const [claimFilterMode, setClaimFilterMode] = useState('both');

  useEffect(() => {
    let storedToken = localStorage.getItem('rwire_auth_token') || localStorage.getItem('token');
    if (!storedToken) {
      storedToken = DEFAULT_TOKEN;
      localStorage.setItem('rwire_auth_token', storedToken);
      localStorage.setItem('token', storedToken);
    }
    setToken(storedToken);
  }, []);

  const addToast = (message, type = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3500);
  };

  const handleSaveToken = (val) => {
    const cleanToken = val.trim();
    setToken(cleanToken);
    if (cleanToken) {
      localStorage.setItem('rwire_auth_token', cleanToken);
      localStorage.setItem('token', cleanToken);
      addToast('JWT Token saved to LocalStorage', 'success');
    }
  };

  const handleAddFeature = () => {
    const text = featureInput.trim();
    if (!text) {
      addToast('Please enter a key feature text', 'warning');
      return;
    }
    if (keyFeatures.some(f => f.text === text)) {
      addToast('Feature already exists in list', 'warning');
      return;
    }
    const nextId = keyFeatures.length > 0 ? Math.max(...keyFeatures.map(f => f.id)) + 1 : 1;
    const updated = [...keyFeatures, { id: nextId, text }];
    setKeyFeatures(updated);
    setFeatureInput('');
    setJsonData(prev => ({ ...prev, keyFeatures: updated }));
    addToast('Key feature added', 'success');
  };

  const handleRemoveFeature = (id) => {
    const filtered = keyFeatures.filter(f => f.id !== id);
    const reindexed = filtered.map((f, idx) => ({ id: idx + 1, text: f.text }));
    setKeyFeatures(reindexed);
    setJsonData(prev => ({ ...prev, keyFeatures: reindexed }));
    addToast('Key feature removed', 'info');
  };

  const handleClearFeatures = () => {
    if (keyFeatures.length === 0) return;
    setKeyFeatures([]);
    setJsonData(prev => ({ ...prev, keyFeatures: [] }));
    addToast('All features cleared', 'info');
  };

  const handleLoadSampleFeatures = () => {
    const samples = [
      {
        id: 1,
        text: "An organic photovoltaic (OPV) cell comprising an organic photoactive layer comprising bis-(8-quinolinolato-N,O)platinum (II) (PtQ2)..."
      },
      {
        id: 2,
        text: "The organic photoactive layer further comprises..."
      },
      {
        id: 3,
        text: "The OPV cell further comprises..."
      }
    ];
    setKeyFeatures(samples);
    setJsonData(prev => ({ ...prev, keyFeatures: samples }));
    addToast('Sample key features loaded', 'success');
  };

  const parsePatentList = (raw) => {
    if (!raw) return [];
    return raw
      .split(/[\n,;\s]+/)
      .map(p => p.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''))
      .filter(p => p.length >= 4);
  };

  const handleCleanPatentInput = () => {
    const list = parsePatentList(patentInput);
    setPatentInput(list.join('\n'));
    addToast(`Cleaned & formatted ${list.length} patent numbers`, 'info');
  };

  const handleLoadSamplePatents = () => {
    setPatentInput("ATE536577T1\nUS11559570B2\nUS11458195B2");
    addToast('Sample patent numbers loaded', 'success');
  };

  const stripXmlTags = (str) => {
    if (typeof str !== 'string') return '';
    return str
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  };

  const isIndependentClaim = (rawStr) => {
    const raw = String(rawStr || '');
    if (/independent\s*=\s*["']true["']/i.test(raw)) {
      return true;
    }
    if (/independent\s*=\s*["']false["']/i.test(raw) || /<claim-ref\b/i.test(raw)) {
      return false;
    }
    return false;
  };

  const normalizePatentObject = (s3Doc, fallbackPN, seqIndex) => {
    const data = s3Doc._source || s3Doc;

    let pn = data.PN || data.PN_B || data.patentnumber || data.patentNumber || data.publication_number || fallbackPN;
    pn = String(pn).trim();

    let title = data.TI_EN || data.TI || data.title || data.title_txt || "N/A";
    if (Array.isArray(title)) title = title.join(" ");
    if (typeof title === 'object' && title !== null) title = JSON.stringify(title);
    title = stripXmlTags(String(title)) || "N/A";

    let abstract = data.AB_EN || data.AB || data.abstract || data.abstract_txt || "N/A";
    if (Array.isArray(abstract)) abstract = abstract.join(" ");
    if (typeof abstract === 'object' && abstract !== null) abstract = JSON.stringify(abstract);
    abstract = stripXmlTags(String(abstract)) || "N/A";

    let claimsRaw = data.CL_EN || data.CL || data.claims || data.claims_txt || [];
    let parsedClaims = [];
    if (Array.isArray(claimsRaw)) {
      parsedClaims = claimsRaw
        .map(c => {
          const rawStr = typeof c === 'object' && c !== null ? (c.text || JSON.stringify(c)) : String(c);
          const cleaned = stripXmlTags(rawStr);
          return { raw: rawStr, cleaned };
        })
        .filter(item => Boolean(item.cleaned));
    } else if (typeof claimsRaw === 'string' && claimsRaw.trim()) {
      const cleaned = stripXmlTags(claimsRaw);
      if (cleaned) parsedClaims = [{ raw: claimsRaw, cleaned }];
    } else if (typeof claimsRaw === 'object' && claimsRaw !== null) {
      const rawStr = JSON.stringify(claimsRaw);
      const cleaned = stripXmlTags(rawStr);
      if (cleaned) parsedClaims = [{ raw: rawStr, cleaned }];
    }

    let claimsArray = [];
    if (claimFilterMode === 'true') {
      const independentItems = parsedClaims.filter(item => isIndependentClaim(item.raw));
      claimsArray = (independentItems.length > 0 ? independentItems : parsedClaims).map(item => item.cleaned);
    } else if (claimFilterMode === 'false') {
      const dependentItems = parsedClaims.filter(item => !isIndependentClaim(item.raw));
      claimsArray = (dependentItems.length > 0 ? dependentItems : parsedClaims).map(item => item.cleaned);
    } else {
      claimsArray = parsedClaims.map(item => item.cleaned);
    }

    if (claimsArray.length === 0) claimsArray = ["N/A"];

    return {
      sequence: seqIndex,
      PN: pn,
      TI: title,
      AB: abstract,
      CL: claimsArray
    };
  };

  const fetchPatentFromApi = async (pn, seqIndex, baseUrl, authHeader) => {
    const cleanBase = (baseUrl.trim() || '/parser-api').replace(/\/+$/, '').replace(/\/search$/, '');
    const candidateBases = Array.from(new Set([cleanBase, "/parser-api", "http://analytics.researchwire.in:8085/parser-api"].filter(Boolean)));

    for (const base of candidateBases) {
      try {
        const res = await fetch(`${base}/s3-single-search/${pn}`, {
          method: 'GET',
          headers: { 'authorization': authHeader }
        });
        if (res.ok) {
          const data = await res.json();
          if (data) {
            return normalizePatentObject(data, pn, seqIndex);
          }
        }
      } catch (e) {}

      try {
        const res = await fetch(`${base}/search`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'authorization': authHeader
          },
          body: JSON.stringify({
            queryToSearch: `PN=(${pn})`,
            dataSize: 10,
            dataFrom: 0,
            sortBy: "_score",
            sortType: "desc"
          })
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.hits?.hits?.[0]) {
            return normalizePatentObject(data.hits.hits[0], pn, seqIndex);
          }
        }
      } catch (e) {}
    }
    return null;
  };

  const handleExecuteSearch = async () => {
    const pns = parsePatentList(patentInput);
    if (pns.length === 0) {
      addToast('Please enter at least one patent number', 'warning');
      return;
    }

    setIsLoading(true);
    const authHeader = token.startsWith('Bearer ') ? token : `Bearer ${token}`;

    const BATCH_SIZE = 10;
    const rawFetchedPatents = [];
    const failedPNs = [];

    for (let i = 0; i < pns.length; i += BATCH_SIZE) {
      const batchPNs = pns.slice(i, i + BATCH_SIZE);
      const batchPromises = batchPNs.map((pn, batchIdx) =>
        fetchPatentFromApi(pn, i + batchIdx + 1, baseUrl, authHeader)
      );

      const batchResults = await Promise.all(batchPromises);

      batchResults.forEach((result, idx) => {
        if (result) {
          rawFetchedPatents.push(result);
        } else {
          failedPNs.push(batchPNs[idx]);
        }
      });
    }

    const fetchedPatents = rawFetchedPatents.map((p, i) => ({ ...p, sequence: i + 1 }));

    const finalResult = {
      keyFeatures: [...keyFeatures],
      patents: fetchedPatents
    };

    setJsonData(finalResult);
    setIsLoading(false);

    if (fetchedPatents.length > 0) {
      addToast(`Successfully processed ${fetchedPatents.length} patent records.`, 'success');
    }
    if (failedPNs.length > 0) {
      addToast(`Could not retrieve ${failedPNs.length} patent(s): ${failedPNs.join(', ')}`, 'warning');
    }
  };

  const handleCopyJson = () => {
    const str = JSON.stringify(jsonData, null, 2);
    navigator.clipboard.writeText(str).then(() => {
      addToast('JSON copied to clipboard!', 'success');
    });
  };

  const handleExportJson = () => {
    const str = JSON.stringify(jsonData, null, 2);
    const blob = new Blob([str], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `patent_keyfeatures_export_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    addToast('JSON file export started!', 'success');
  };

  return (
    <div className="app-container">
      {/* Header */}
      <header className="header">
        <div className="header-title-box">
          <h1>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
            Patent Key Feature Exporter (React & Vite)
          </h1>
          <p>Standalone React App - Add key features, fetch patent JSONs via Cors-Free Proxy, and export structured JSON.</p>
        </div>
        <span className="badge">Vite React App</span>
      </header>

      {/* Top Section: Add Key Feature */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
              Add Key Features
            </h2>
            <p className="panel-subtitle">Define key features with auto-assigned IDs to include in your JSON export.</p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-secondary btn-sm" onClick={handleLoadSampleFeatures}>Load Examples</button>
            <button className="btn btn-danger btn-sm" onClick={handleClearFeatures}>Clear All</button>
          </div>
        </div>

        <div className="input-group">
          <input
            type="text"
            value={featureInput}
            onChange={e => setFeatureInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAddFeature()}
            placeholder="Enter key feature text (e.g. An organic photovoltaic (OPV) cell comprising...)"
          />
          <button className="btn" onClick={handleAddFeature}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
            Add Feature
          </button>
        </div>

        <div className="features-grid">
          {keyFeatures.length === 0 ? (
            <span className="empty-placeholder">No key features added yet. Type above and click "Add Feature".</span>
          ) : (
            keyFeatures.map(feat => (
              <div className="feature-tag" key={feat.id}>
                <span className="feature-id-badge">ID {feat.id}</span>
                <span className="feature-text-content">{feat.text}</span>
                <button className="remove-btn" onClick={() => handleRemoveFeature(feat.id)} title="Remove feature">&times;</button>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Middle Section: Patent Numbers & Retrieval */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
              Patent Numbers & Proxy Retrieval
            </h2>
            <p class="panel-subtitle">Queries search API & MinIO S3 endpoints to fetch patent details.</p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-secondary btn-sm" onClick={handleCleanPatentInput}>Clean Input</button>
            <button className="btn btn-secondary btn-sm" onClick={handleLoadSamplePatents}>Load Sample Patents</button>
          </div>
        </div>

        <details className="settings-drawer">
          <summary className="settings-summary">
            <span>Server & Authentication Settings</span>
            <span style={{ fontSize: '0.75rem', color: '#818cf8' }}>Configure Endpoint & Token</span>
          </summary>
          <div className="settings-body">
            <div className="form-field">
              <label>Parser API Base URL</label>
              <input type="text" value={baseUrl} onChange={e => setBaseUrl(e.target.value)} />
            </div>
            <div className="form-field">
              <label>JWT Authorization Token</label>
              <input type="password" value={token} onChange={e => handleSaveToken(e.target.value)} />
            </div>
            <div className="form-field" style={{ gridColumn: '1 / -1' }}>
              <label style={{ fontWeight: 600, color: '#e2e8f0', marginBottom: '0.4rem' }}>
                Claim Filter Option (isIndependentClaim):
              </label>
              <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#cbd5e1', fontSize: '0.875rem' }}>
                  <input
                    type="radio"
                    name="claimFilterMode"
                    value="true"
                    checked={claimFilterMode === 'true'}
                    onChange={e => setClaimFilterMode(e.target.value)}
                  />
                  <span><strong>True</strong> (Independent Only)</span>
                </label>
                <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#cbd5e1', fontSize: '0.875rem' }}>
                  <input
                    type="radio"
                    name="claimFilterMode"
                    value="false"
                    checked={claimFilterMode === 'false'}
                    onChange={e => setClaimFilterMode(e.target.value)}
                  />
                  <span><strong>False</strong> (Dependent Only)</span>
                </label>
                <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#cbd5e1', fontSize: '0.875rem' }}>
                  <input
                    type="radio"
                    name="claimFilterMode"
                    value="both"
                    checked={claimFilterMode === 'both'}
                    onChange={e => setClaimFilterMode(e.target.value)}
                  />
                  <span><strong>Both</strong> (All Claims)</span>
                </label>
              </div>
            </div>
          </div>
        </details>

        <div className="form-field" style={{ marginBottom: '1.25rem' }}>
          <label>Patent / Publication Numbers (One per line or comma-separated):</label>
          <textarea
            value={patentInput}
            onChange={e => setPatentInput(e.target.value)}
            placeholder="Enter patent numbers, e.g.:&#10;ATE536577T1&#10;US11559570B2&#10;US11458195B2"
          />
        </div>

        <button className="btn btn-accent" style={{ width: '100%', justifyContent: 'center' }} onClick={handleExecuteSearch} disabled={isLoading}>
          {isLoading ? (
            <>
              <span className="spinner"></span>
              Processing Patent JSONs...
            </>
          ) : (
            'Fetch JSONs & Build Final Export'
          )}
        </button>
      </section>

      {/* Bottom Section: JSON Viewer & Action Buttons */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>
              Generated JSON Output
            </h2>
            <p className="panel-subtitle">Combined JSON document containing keyFeatures (id, text) and patents (sequence, PN, TI, AB, CL).</p>
          </div>
        </div>

        <div className="json-output-wrapper">
          <pre className="json-output">{JSON.stringify(jsonData, null, 2)}</pre>
        </div>

        <div className="action-bar">
          <button className="btn btn-secondary" onClick={handleCopyJson}>Copy JSON</button>
          <button className="btn" onClick={handleExportJson}>Export JSON</button>
        </div>
      </section>

      {/* Toast Notifications */}
      <div className="toast-container">
        {toasts.map(t => (
          <div key={t.id} className={`toast ${t.type}`}>
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}
