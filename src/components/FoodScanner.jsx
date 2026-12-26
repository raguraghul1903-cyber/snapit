import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  History,
  Image as ImageIcon,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Zap,
} from 'lucide-react';

const PORTION_SCALES = [0.5, 1, 1.5, 2];
const EXAMPLE_DESCRIPTIONS = [
  'Biriyani with 2 chicken pieces and raita',
  '2 idli with sambar and coconut chutney',
  '2 boiled eggs, 1 bowl oatmeal and 1 banana',
  'Masala dosa with sambar and coconut chutney',
];

const round1 = (n) => Math.round((Number(n) || 0) * 10) / 10;

const summarize = (items) =>
  items.reduce(
    (acc, item) => ({
      calories: Math.round(acc.calories + Number(item.calories || 0)),
      protein: round1(acc.protein + Number(item.protein || 0)),
      carbs: round1(acc.carbs + Number(item.carbs || 0)),
      fat: round1(acc.fat + Number(item.fat || 0)),
      fiber: round1(acc.fiber + Number(item.fiber || 0)),
      sugar: round1(acc.sugar + Number(item.sugar || 0)),
      sodium: Math.round(acc.sodium + Number(item.sodium || 0)),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, sodium: 0 }
  );

export default function FoodScanner({
  initialFile,
  onClearInitialFile,
  isAuthenticated,
  backendReachable,
  aiStatus,
  scans,
  onRecognize,
  onEstimateText,
  onSaveScan,
  onOpenAuth,
  notify,
}) {
  const [tab, setTab] = useState('photo');
  const [file, setFile] = useState(initialFile || null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [hint, setHint] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [editableItems, setEditableItems] = useState([]);
  const [mealName, setMealName] = useState('');
  const [category, setCategory] = useState('Lunch');
  const [portionScale, setPortionScale] = useState(1);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    if (initialFile) {
      setFile(initialFile);
      setTab('photo');
      setScanResult(null);
      onClearInitialFile?.();
    }
  }, [initialFile, onClearInitialFile]);

  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const applyResult = (scan) => {
    setScanResult(scan);
    setEditableItems(
      (scan.items || []).map((item, idx) => ({
        ...item,
        _uid: `${idx}-${item.name}`,
        _base: { ...item },
      }))
    );
    setMealName(scan.mealName || 'Scanned meal');
    setCategory(scan.suggestedCategory || 'Lunch');
    setPortionScale(1);
  };

  const handleFilePick = (picked) => {
    if (!picked) return;
    if (!picked.type.startsWith('image/')) {
      setError('Please select a valid image file (JPG, PNG, WEBP).');
      return;
    }
    setError('');
    setFile(picked);
    setScanResult(null);
  };

  const runImageRecognition = async () => {
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      const scan = await onRecognize(file, hint);
      applyResult(scan);
      if (scan.needsHint) {
        notify('Add a quick meal description below (e.g. "biriyani with 2 chicken pieces") for accurate calories.');
      } else {
        notify(
          scan.provider === 'demo-classifier'
            ? 'Estimated using the Indian/global nutrition database.'
            : `Analyzed with ${scan.provider}!`
        );
      }
    } catch (err) {
      setError(err.message || 'Unable to analyze this image right now.');
    } finally {
      setBusy(false);
    }
  };

  const runTextEstimation = async (e) => {
    e?.preventDefault();
    if (description.trim().length < 2) {
      setError('Enter a meal description first (e.g. "2 boiled eggs and oatmeal").');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const scan = await onEstimateText(description.trim());
      applyResult(scan);
      notify('Nutrition breakdown estimated!');
    } catch (err) {
      setError(err.message || 'Unable to estimate nutrition.');
    } finally {
      setBusy(false);
    }
  };

  const scaleAllItems = (scale) => {
    setPortionScale(scale);
    setEditableItems((prev) =>
      prev.map((item) => {
        const b = item._base || item;
        return {
          ...item,
          estimatedGrams: Math.max(1, Math.round((b.estimatedGrams || 100) * scale)),
          calories: Math.round((b.calories || 0) * scale),
          protein: round1((b.protein || 0) * scale),
          carbs: round1((b.carbs || 0) * scale),
          fat: round1((b.fat || 0) * scale),
          fiber: round1((b.fiber || 0) * scale),
          sugar: round1((b.sugar || 0) * scale),
          sodium: Math.round((b.sodium || 0) * scale),
        };
      })
    );
  };

  const updateItemWeight = (uid, nextGramsRaw) => {
    const nextGrams = Math.max(5, Math.min(2000, Math.round(Number(nextGramsRaw) || 5)));
    setPortionScale(0); // custom weights active
    setEditableItems((prev) =>
      prev.map((item) => {
        if (item._uid !== uid) return item;
        const b = item._base || item;
        const baseGrams = Math.max(1, Number(b.estimatedGrams) || 100);
        const factor = nextGrams / baseGrams;
        return {
          ...item,
          estimatedGrams: nextGrams,
          calories: Math.round((b.calories || 0) * factor),
          protein: round1((b.protein || 0) * factor),
          carbs: round1((b.carbs || 0) * factor),
          fat: round1((b.fat || 0) * factor),
          fiber: round1((b.fiber || 0) * factor),
          sugar: round1((b.sugar || 0) * factor),
          sodium: Math.round((b.sodium || 0) * factor),
        };
      })
    );
  };

  const removeItem = (uid) => {
    setEditableItems((prev) => prev.filter((item) => item._uid !== uid));
  };

  const liveSummary = summarize(editableItems);
  const totalWeightGrams = editableItems.reduce(
    (sum, item) => sum + Math.max(0, Math.round(Number(item.estimatedGrams) || 0)),
    0
  );

  const handleSaveMeal = async () => {
    if (!scanResult) return;
    if (editableItems.length === 0) {
      setError('Keep at least one food item before saving.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const detail = editableItems
        .map((i) => `${i.name} (${i.estimatedGrams}g)`)
        .slice(0, 3)
        .join(' · ');
      await onSaveScan(scanResult, {
        name: mealName.trim() || scanResult.mealName,
        category,
        detail,
        nutritionSummary: liveSummary,
        items: editableItems.map(({ _uid, _base, ...rest }) => rest),
      });
      setScanResult(null);
      setEditableItems([]);
      setFile(null);
      setHint('');
      setDescription('');
    } catch (err) {
      setError(err.message || 'Failed to save meal.');
    } finally {
      setBusy(false);
    }
  };

  const scoreTone =
    (scanResult?.healthScore ?? 70) >= 80
      ? 'high'
      : (scanResult?.healthScore ?? 70) >= 60
      ? 'mid'
      : 'low';

  return (
    <section className="scanner-page-grid">
      <div className="scanner-main-col">
        <article className="card scanner-workspace">
          <div className="section-heading">
            <div>
              <span className="card-kicker">PHASES 4 &amp; 5 · AI ENGINE</span>
              <h2>Food Recognition &amp; Nutrition Estimator</h2>
            </div>
            <span className={`provider-pill ${aiStatus?.mode === 'live' ? 'live' : 'fallback'}`}>
              <Sparkles size={12} />
              {aiStatus?.mode === 'live'
                ? `${aiStatus.provider} live`
                : 'Local engine'}
            </span>
          </div>

          <p className="settings-intro">
            Upload a meal photo for AI food recognition or describe your meal in plain text for
            instant macro, micronutrient, and health-score estimation.
          </p>

          {!isAuthenticated && backendReachable && (
            <div className="inline-alert info">
              <span>
                You are in guest mode. Sign in to save scan history to the backend database.
              </span>
              <button type="button" className="text-btn" onClick={onOpenAuth}>
                Sign in
              </button>
            </div>
          )}

          <div className="scanner-mode-tabs">
            <button
              type="button"
              className={tab === 'photo' ? 'selected' : ''}
              onClick={() => {
                setTab('photo');
                setError('');
              }}
            >
              <Camera size={15} /> Photo scan
            </button>
            <button
              type="button"
              className={tab === 'text' ? 'selected' : ''}
              onClick={() => {
                setTab('text');
                setError('');
              }}
            >
              <Type size={15} /> Describe meal
            </button>
          </div>

          {tab === 'photo' ? (
            <>
              <input
                ref={fileRef}
                className="hidden-file"
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => handleFilePick(e.target.files?.[0])}
              />
              {previewUrl ? (
                <div className="image-preview">
                  <img src={previewUrl} alt="Selected food preview" />
                  <div className="preview-actions">
                    <button
                      className="secondary-btn"
                      type="button"
                      onClick={() => fileRef.current?.click()}
                    >
                      Change photo
                    </button>
                    <button
                      className="secondary-btn"
                      type="button"
                      onClick={() => {
                        setFile(null);
                        setScanResult(null);
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  className={`upload-zone ${dragOver ? 'drag-over' : ''}`}
                  onClick={() => fileRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    handleFilePick(e.dataTransfer.files?.[0]);
                  }}
                  type="button"
                >
                  <Upload size={26} />
                  <strong>Drop a food photo or click to upload</strong>
                  <span>JPG, PNG or WEBP · Up to 8 MB · Camera capture supported</span>
                </button>
              )}

              {aiStatus?.mode !== 'live' && (
                <div className="inline-alert info scanner-guide-note">
                  <Sparkles size={15} />
                  <span>
                    Type your dish below (e.g. <em>&quot;biriyani with 2 chicken pieces and raita&quot;</em>) to calculate approximate calories, macros, and gram weights accurately.
                  </span>
                </div>
              )}

              <div className="hint-field">
                <label>
                  {aiStatus?.mode === 'live'
                    ? 'Optional meal hint (improves portion count accuracy)'
                    : 'What food is in this photo? (recommended for accurate calories)'}
                  <input
                    value={hint}
                    onChange={(e) => setHint(e.target.value)}
                    placeholder="e.g. biriyani with 2 chicken pieces and raita"
                  />
                </label>
                <div className="example-chips">
                  {EXAMPLE_DESCRIPTIONS.map((ex) => (
                    <button key={ex} type="button" onClick={() => setHint(ex)}>
                      {ex}
                    </button>
                  ))}
                </div>
              </div>

              {file && (
                <button
                  className="primary-btn scan-action"
                  type="button"
                  disabled={busy}
                  onClick={runImageRecognition}
                >
                  {busy ? <Loader2 size={16} className="spin" /> : <Zap size={16} />}
                  {busy ? 'Analyzing food image...' : 'Recognize food & estimate nutrition'}
                </button>
              )}
            </>
          ) : (
            <form className="text-estimator-form" onSubmit={runTextEstimation}>
              <label>
                Describe what you ate
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. 2 boiled eggs, 1 bowl oatmeal, and 1 banana"
                />
              </label>
              <div className="example-chips">
                {EXAMPLE_DESCRIPTIONS.map((ex) => (
                  <button key={ex} type="button" onClick={() => setDescription(ex)}>
                    {ex}
                  </button>
                ))}
              </div>
              <button className="primary-btn scan-action" type="submit" disabled={busy}>
                {busy ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />}
                {busy ? 'Calculating nutrition...' : 'Estimate nutrition'}
              </button>
            </form>
          )}

          {error && (
            <div className="inline-alert error">
              <AlertCircle size={15} /> {error}
            </div>
          )}

          {scanResult && scanResult.needsHint && (
            <div className="scan-result">
              <div className="scan-result-top">
                <div>
                  <span className="card-kicker">MEAL DETAILS NEEDED</span>
                  <h3>Tell SNAPIT what&apos;s on your plate</h3>
                </div>
              </div>
              {scanResult.warnings?.length > 0 && (
                <div className="inline-alert warning">
                  <AlertCircle size={15} />
                  <div>
                    {scanResult.warnings.map((w, idx) => (
                      <div key={idx}>{w}</div>
                    ))}
                  </div>
                </div>
              )}
              <div className="hint-field">
                <label>
                  Dish &amp; piece count
                  <input
                    value={hint}
                    onChange={(e) => setHint(e.target.value)}
                    placeholder="e.g. biriyani with 2 chicken pieces and raita"
                  />
                </label>
              </div>
              <button
                className="primary-btn scan-action"
                type="button"
                disabled={busy || hint.trim().length < 2}
                onClick={runImageRecognition}
              >
                {busy ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />}
                {busy ? 'Estimating...' : 'Estimate accurate calories & macros'}
              </button>
            </div>
          )}

          {scanResult && !scanResult.needsHint && (
            <div className="scan-result">
              <div className="scan-result-top">
                <div>
                  <span className="card-kicker">
                    {scanResult.provider.toUpperCase()} · {Math.round((scanResult.confidence || 0.85) * 100)}% CONFIDENCE
                  </span>
                  <h3>{scanResult.mealName}</h3>
                </div>
                <div className={`health-score-badge ${scoreTone}`}>
                  <strong>{scanResult.healthScore ?? 75}</strong>
                  <span>Health score</span>
                </div>
              </div>

              {scanResult.warnings?.length > 0 && (
                <div className="inline-alert warning">
                  <AlertCircle size={15} />
                  <div>
                    {scanResult.warnings.map((w, idx) => (
                      <div key={idx}>{w}</div>
                    ))}
                  </div>
                </div>
              )}

              <div className="scan-edit-row">
                <label>
                  Meal name
                  <input value={mealName} onChange={(e) => setMealName(e.target.value)} />
                </label>
                <label>
                  Category
                  <select value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option>Breakfast</option>
                    <option>Lunch</option>
                    <option>Dinner</option>
                    <option>Snack</option>
                  </select>
                </label>
              </div>

              <div className="portion-bar">
                <span>Portion multiplier:</span>
                <div className="portion-chips">
                  {PORTION_SCALES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={portionScale === s ? 'selected' : ''}
                      onClick={() => scaleAllItems(s)}
                    >
                      {s}×
                    </button>
                  ))}
                </div>
              </div>

              <div className="scan-macro-grid">
                <span>
                  <strong>{liveSummary.calories}</strong> kcal
                </span>
                <span>
                  <strong>{liveSummary.protein}g</strong> protein
                </span>
                <span>
                  <strong>{liveSummary.carbs}g</strong> carbs
                </span>
                <span>
                  <strong>{liveSummary.fat}g</strong> fat
                </span>
              </div>

              <div className="micro-strip">
                <span>Total weight: <strong>~{totalWeightGrams} g</strong></span>
                <span>Fiber: <strong>{liveSummary.fiber} g</strong></span>
                <span>Sugar: <strong>{liveSummary.sugar} g</strong></span>
                <span>Sodium: <strong>{liveSummary.sodium} mg</strong></span>
              </div>

              <div className="detected-items-list">
                <div className="items-list-head">
                  <span className="card-kicker">FOOD ITEMS &amp; WEIGHTS ({editableItems.length})</span>
                  <span className="items-list-tip">Edit grams to recalculate live</span>
                </div>
                {editableItems.map((item) => {
                  const kcalPer100 =
                    item.estimatedGrams > 0
                      ? Math.round((Number(item.calories || 0) / item.estimatedGrams) * 100)
                      : 0;
                  return (
                    <div key={item._uid} className="detected-item-row">
                      <div className="detected-item-main">
                        <strong>{item.name}</strong>
                        <small>
                          ~{kcalPer100} kcal / 100g · {Math.round((item.confidence || 0.85) * 100)}% match
                        </small>
                        <div className="weight-editor" aria-label={`Adjust weight for ${item.name}`}>
                          <button
                            type="button"
                            onClick={() => updateItemWeight(item._uid, Number(item.estimatedGrams) - 25)}
                            aria-label="Decrease 25 grams"
                          >
                            −
                          </button>
                          <input
                            type="number"
                            min="5"
                            max="2000"
                            step="5"
                            value={item.estimatedGrams}
                            onChange={(e) => updateItemWeight(item._uid, e.target.value)}
                            aria-label="Weight in grams"
                          />
                          <span className="weight-unit">g</span>
                          <button
                            type="button"
                            onClick={() => updateItemWeight(item._uid, Number(item.estimatedGrams) + 25)}
                            aria-label="Increase 25 grams"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <div className="detected-item-macros">
                        <strong>{item.calories} kcal</strong>
                        <span>
                          P {item.protein}g · C {item.carbs}g · F {item.fat}g
                        </span>
                      </div>
                      <button
                        type="button"
                        className="icon-btn mini-icon-btn"
                        aria-label={`Remove ${item.name}`}
                        onClick={() => removeItem(item._uid)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>

              {scanResult.insights?.length > 0 && (
                <div className="insights-box">
                  <span className="card-kicker">AI NUTRITION INSIGHTS</span>
                  <ul>
                    {scanResult.insights.map((tip, idx) => (
                      <li key={idx}>
                        <CheckCircle2 size={14} /> {tip}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <button className="primary-btn" type="button" onClick={handleSaveMeal} disabled={busy}>
                <Plus size={16} /> Save to meal journal
              </button>
            </div>
          )}
        </article>

        {scans?.length > 0 && (
          <article className="card scanner-history-card">
            <div className="section-heading">
              <div>
                <span className="card-kicker">RECENT ACTIVITY</span>
                <h2>
                  <History size={16} /> Recent AI scans
                </h2>
              </div>
              <span className="count-badge">{scans.length}</span>
            </div>
            <div className="scan-history-list">
              {scans.slice(0, 6).map((s) => (
                <div key={s.id} className="scan-history-row">
                  <div className="meal-thumb green">
                    {s.type === 'text-estimate' ? <Type size={16} /> : <ImageIcon size={16} />}
                  </div>
                  <div className="meal-info">
                    <strong>{s.mealName}</strong>
                    <span className="meal-detail">
                      {s.provider} · {s.items?.length || 0} item(s) · Score {s.healthScore ?? '—'}
                    </span>
                  </div>
                  <div className="meal-nutrition">
                    <strong>
                      {s.nutritionSummary?.calories || 0} <small>kcal</small>
                    </strong>
                    <span>{s.savedMealId ? 'Saved' : 'Unsaved'}</span>
                  </div>
                </div>
              ))}
            </div>
          </article>
        )}
      </div>

      <aside className="scanner-info-card">
        <div className="scanner-icon">
          <Zap size={22} />
        </div>
        <h3>How SNAPIT AI works</h3>
        <ol>
          <li>Upload a food photo or type what you ate.</li>
          <li>Phase 4 identifies food items and confidence scores.</li>
          <li>Phase 5 computes calories, macros, fiber, sugar, sodium, and health score.</li>
          <li>Scale portions or remove items, then save straight to your journal.</li>
        </ol>
        <p>
          <strong>Engine status:</strong>{' '}
          {aiStatus?.mode === 'live'
            ? `Connected to ${aiStatus.provider} (${aiStatus.model}) for live vision and text analysis.`
            : 'Local USDA/IFCT nutrition engine is active. Add GEMINI_API_KEY in backend/.env to enable live vision recognition from photo pixels.'}
        </p>
      </aside>
    </section>
  );
}
