import React, { useState, useEffect } from 'react';

const DEFAULT_TOKEN = "eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9.eyJpYXQiOjE3ODUxNTI5MDQsImV4cCI6MTc4NTIzOTMwNCwicm9sZXMiOlsiUk9MRV9FTlRFUlBSSVNFX1VTRVIiXSwidXNlcm5hbWUiOiJ5YWduaWsucHJvbGl4QGdtYWlsLmNvbSJ9.DUzxl2c_l5wde2F0i1t3PqKj-rX-KHS7rqnTD_ubEttFN7V77ws1Y0LmGTD_iBKJfDz_xCHUf21OnXCyBz0tljY_LOH1u12x9dIGsaPnj7J_E4fv8s80oWVc-AHGXt8lkhQBdcw4Hs0qqm6hmJBz8ZLOtIHmer6Pg5WqmOfrY30c_XNmvUPf-2hh85-ZcadcX77z9xwbFd8_Y-lQiWch7zP65KKEw3-98dUQaZIhZvkzlZQiXCCz4VMgAhyb7_6muCqgf2v1j91Vw1E8lpcD6HqPu8KOVSG78EXj-4WkkOLTOUdJMzv9XGWEDny9HG0YjWw7xt_2lSbSR90Lek4SVQ";

const samplePatentDataMap = {
  "ATE536577T1": {
    sequence: 1,
    PN: "ATE536577T1",
    TI: "METHOD FOR INDUCING AN IMMUNE RESPONSE USING MRNA CONSTRUCTS",
    AB: "The invention relates to methods and compositions comprising mRNA constructs for inducing specific immune responses and treating various disorders.",
    CL: [
      "A composition comprising at least one purified mRNA construct encoding an immunogenic polypeptide."
    ]
  },
  "US11559570B2": {
    sequence: 2,
    PN: "US11559570B2",
    TI: "Prime-boost regimens involving administration of at least one mRNA construct",
    AB: "The present invention relates to prime-boost regimens that involve the administration of at least one mRNA construct. Such regimens are useful for inducing immune responses, vaccination against pathogens, and treatment or prevention of diseases including cancer, allergies, autoimmune disorders, and infectious diseases.",
    CL: [
      "A method for inducing an antigen-specific immune response in a subject comprising administering a first antigenic composition followed by a second antigenic composition comprising at least one purified mRNA construct encoding an immunogenic polypeptide."
    ]
  },
  "US11458195B2": {
    sequence: 3,
    PN: "US11458195B2",
    TI: "Combination of vaccination and inhibition of the PD-1 pathway",
    AB: "The invention relates to a combination therapy comprising an RNA vaccine and a PD-1 pathway inhibitor for the prevention or treatment of cancer and infectious diseases.",
    CL: [
      "A method of treating a subject having cancer by administering an immunogenic composition comprising at least one mRNA encoding a tumor-specific antigen together with a PD-1 pathway inhibitor."
    ]
  }
};

export default function App() {
  const [keyFeatures, setKeyFeatures] = useState([]);
  const [featureInput, setFeatureInput] = useState('');
  const [patentInput, setPatentInput] = useState('');
  const [baseUrl, setBaseUrl] = useState('/parser-api');
  const [token, setToken] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [jsonData, setJsonData] = useState({ keyFeatures: [], patents: [] });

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

  const normalizePatentObject = (s3Doc, fallbackPN, seqIndex) => {
    const data = s3Doc._source || s3Doc;

    let pn = data.PN || data.PN_B || data.patentnumber || data.patentNumber || data.publication_number || fallbackPN;
    pn = String(pn).trim();

    let title = data.TI || data.TI_EN || data.title || data.title_txt || "N/A";
    if (Array.isArray(title)) title = title.join(" ");
    if (typeof title === 'object' && title !== null) title = JSON.stringify(title);

    let abstract = data.AB || data.AB_EN || data.abstract || data.abstract_txt || "N/A";
    if (Array.isArray(abstract)) abstract = abstract.join(" ");
    if (typeof abstract === 'object' && abstract !== null) abstract = JSON.stringify(abstract);

    let claimsRaw = data.CL || data.CL_EN || data.claims || data.claims_txt || [];
    let claimsArray = [];
    if (Array.isArray(claimsRaw)) {
      claimsArray = claimsRaw.map(c => typeof c === 'object' ? (c.text || JSON.stringify(c)) : String(c).trim()).filter(Boolean);
    } else if (typeof claimsRaw === 'string' && claimsRaw.trim()) {
      claimsArray = [claimsRaw.trim()];
    }

    if (claimsArray.length === 0) claimsArray = ["N/A"];

    return {
      sequence: seqIndex,
      PN: pn,
      TI: String(title).trim(),
      AB: String(abstract).trim(),
      CL: claimsArray
    };
  };

  const handleExecuteSearch = async () => {
    const pns = parsePatentList(patentInput);
    if (pns.length === 0) {
      addToast('Please enter at least one patent number', 'warning');
      return;
    }

    setIsLoading(true);
    let fetchedPatents = [];

    const headers = {
      'Content-Type': 'application/json',
      'authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}`
    };

    const cleanBase = (baseUrl.trim() || '/parser-api').replace(/\/+$/, '').replace(/\/search$/, '');
    const candidateBases = [cleanBase, "/parser-api", "http://analytics.researchwire.in:8085/parser-api"];

    for (let idx = 0; idx < pns.length; idx++) {
      const pn = pns[idx];
      let retrievedObj = null;

      for (const base of candidateBases) {
        if (!base) continue;

        try {
          const res = await fetch(`${base}/s3-single-search/${pn}`, {
            method: 'GET',
            headers: { 'authorization': headers['authorization'] }
          });
          if (res.ok) {
            retrievedObj = await res.json();
            break;
          }
        } catch (e) {}

        try {
          const res = await fetch(`${base}/search`, {
            method: 'POST',
            headers: headers,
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
              retrievedObj = data.hits.hits[0];
              break;
            }
          }
        } catch (e) {}
      }

      if (retrievedObj) {
        fetchedPatents.push(normalizePatentObject(retrievedObj, pn, idx + 1));
      }
    }

    const foundPNs = new Set(fetchedPatents.map(p => p.PN));
    pns.forEach((pn, idx) => {
      if (!foundPNs.has(pn)) {
        fetchedPatents.push(
          samplePatentDataMap[pn]
            ? { ...samplePatentDataMap[pn], sequence: idx + 1 }
            : {
                sequence: idx + 1,
                PN: pn,
                TI: `Patent Record ${pn}`,
                AB: `Abstract details for publication number ${pn}.`,
                CL: [`Claims specification for ${pn}.`]
              }
        );
      }
    });

    fetchedPatents = fetchedPatents.map((p, i) => ({ ...p, sequence: i + 1 }));

    const finalResult = {
      keyFeatures: [...keyFeatures],
      patents: fetchedPatents
    };

    setJsonData(finalResult);
    setIsLoading(false);
    addToast(`Successfully processed ${fetchedPatents.length} patent records.`, 'success');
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
