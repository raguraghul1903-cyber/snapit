import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Flame,
  Loader2,
  Plus,
  Scale,
  Send,
  Sparkles,
  Target,
  Trash2,
  Utensils,
} from 'lucide-react';

const DIET_PREFS = ['Any', 'Vegetarian', 'High Protein', 'Indian', 'Low Carb', 'Vegan'];

const STARTER_PROMPTS = [
  'Suggest dinner for my remaining calories',
  'How much protein per kg do I need?',
  'High-protein vegetarian Indian combo',
  'Build a full-day meal plan for my weight',
];

const round1 = (n) => Math.round((Number(n) || 0) * 10) / 10;

// Render **bold** and line breaks safely as React nodes
function FormattedText({ text = '' }) {
  return (
    <div className="coach-text">
      {text.split('\n').map((line, i) => {
        if (!line.trim()) return <div key={i} className="coach-spacer" />;
        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        return (
          <p key={i}>
            {parts.map((part, idx) =>
              part.startsWith('**') && part.endsWith('**') ? (
                <strong key={idx}>{part.slice(2, -2)}</strong>
              ) : (
                <React.Fragment key={idx}>{part}</React.Fragment>
              )
            )}
          </p>
        );
      })}
    </div>
  );
}

const getProteinFactor = (weightGoal) => {
  if (weightGoal === 'Lose weight') return { min: 1.6, max: 2.0, target: 1.8 };
  if (weightGoal === 'Gain weight') return { min: 1.6, max: 2.2, target: 1.9 };
  return { min: 1.2, max: 1.6, target: 1.4 };
};

export default function NutritionCoach({
  goals,
  totals,
  isAuthenticated,
  backendReachable,
  aiStatus,
  messages,
  onSendMessage,
  onClearHistory,
  onLogCombo,
  onOpenAuth,
  notify,
}) {
  const [input, setInput] = useState('');
  const [dietPreference, setDietPreference] = useState('Any');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loggedIds, setLoggedIds] = useState(() => new Set());
  const bottomRef = useRef(null);

  const metrics = useMemo(() => {
    const parsedW = Number(goals?.weight);
    const weightKg = Number.isFinite(parsedW) && parsedW >= 25 && parsedW <= 300 ? parsedW : 65;
    const weightGoal = goals?.weightGoal || 'Maintain weight';
    const factor = getProteinFactor(weightGoal);
    const calorieGoal = Number(goals?.calories) || 2200;
    const proteinGoal = Number(goals?.protein) || Math.round(weightKg * factor.target);
    const consumedCal = Math.round(Number(totals?.calories) || 0);
    const consumedPro = round1(Number(totals?.protein) || 0);
    return {
      weightKg,
      weightGoal,
      calorieGoal,
      proteinGoal,
      proteinPerKgRange: `${factor.min}–${factor.max} g/kg`,
      currentProteinPerKg: round1(consumedPro / Math.max(weightKg, 1)),
      targetProteinPerKg: round1(proteinGoal / Math.max(weightKg, 1)),
      remainingCalories: Math.max(0, calorieGoal - consumedCal),
      remainingProtein: Math.max(0, round1(proteinGoal - consumedPro)),
      caloriesPerKgGoal: round1(calorieGoal / Math.max(weightKg, 1)),
    };
  }, [goals, totals]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, busy]);

  const send = async (textToSend) => {
    const trimmed = String(textToSend ?? input).trim();
    if (trimmed.length < 2 || busy) return;
    setError('');
    setInput('');
    setBusy(true);
    try {
      await onSendMessage(trimmed, dietPreference);
    } catch (err) {
      setError(err.message || 'Could not get a reply from the AI Coach.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogCombo = async (combo) => {
    try {
      await onLogCombo(combo);
      setLoggedIds((prev) => new Set(prev).add(combo.id));
      notify(`Logged "${combo.title}" to today's meals!`);
    } catch (err) {
      notify(err.message || 'Unable to log meal combination.');
    }
  };

  return (
    <section className="coach-layout">
      <div className="coach-metrics-strip">
        <article className="card coach-stat">
          <div className="metric-icon green"><Scale size={18} /></div>
          <div>
            <span className="card-kicker">BODY WEIGHT</span>
            <strong>{metrics.weightKg} <small>kg</small></strong>
            <span className="stat-sub">{metrics.caloriesPerKgGoal} kcal/kg goal</span>
          </div>
        </article>
        <article className="card coach-stat">
          <div className="metric-icon purple"><Sparkles size={18} /></div>
          <div>
            <span className="card-kicker">PROTEIN RATIO</span>
            <strong>{metrics.currentProteinPerKg} <small>/ {metrics.targetProteinPerKg} g/kg</small></strong>
            <span className="stat-sub">Ideal: {metrics.proteinPerKgRange}</span>
          </div>
        </article>
        <article className="card coach-stat">
          <div className="metric-icon orange"><Flame size={18} /></div>
          <div>
            <span className="card-kicker">REMAINING TODAY</span>
            <strong>{metrics.remainingCalories.toLocaleString()} <small>kcal</small></strong>
            <span className="stat-sub">{metrics.remainingProtein} g protein left</span>
          </div>
        </article>
        <article className="card coach-stat">
          <div className="metric-icon blue"><Target size={18} /></div>
          <div>
            <span className="card-kicker">WEIGHT GOAL</span>
            <strong className="goal-word">{metrics.weightGoal.replace(' weight', '')}</strong>
            <span className="stat-sub">Target: {metrics.calorieGoal.toLocaleString()} kcal/day</span>
          </div>
        </article>
      </div>

      <article className="card coach-chat-card">
        <div className="coach-header">
          <div className="coach-header-left">
            <div className="coach-avatar-lg"><Bot size={20} /></div>
            <div>
              <h2>SNAPIT AI Nutrition Coach</h2>
              <p>Personalized food combinations based on your body weight &amp; daily calories</p>
            </div>
          </div>
          <div className="coach-header-actions">
            <span className={`provider-pill ${aiStatus?.mode === 'live' ? 'live' : 'fallback'}`}>
              <Sparkles size={12} />
              {aiStatus?.mode === 'live' ? `${aiStatus.provider} live` : 'Ratio AI engine'}
            </span>
            {messages.length > 0 && (
              <button
                type="button"
                className="icon-btn"
                title="Clear conversation"
                onClick={async () => {
                  await onClearHistory();
                  notify('Conversation cleared.');
                }}
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        </div>

        <div className="coach-diet-bar">
          <span className="coach-diet-label">Preference:</span>
          <div className="coach-diet-pills">
            {DIET_PREFS.map((pref) => (
              <button
                key={pref}
                type="button"
                className={dietPreference === pref ? 'selected' : ''}
                onClick={() => setDietPreference(pref)}
              >
                {pref}
              </button>
            ))}
          </div>
        </div>

        {!isAuthenticated && backendReachable && (
          <div className="inline-alert info coach-guest-bar">
            <span>Sign in to save your AI Coach chat history across sessions.</span>
            <button type="button" className="text-btn" onClick={onOpenAuth}>Sign in</button>
          </div>
        )}

        <div className="coach-messages">
          {messages.length === 0 && (
            <div className="coach-welcome">
              <div className="coach-welcome-icon"><Bot size={28} /></div>
              <h3>Ask me what to eat today</h3>
              <p>
                I calculate food combinations around your <strong>{metrics.weightKg} kg</strong> body weight,{' '}
                <strong>{metrics.remainingCalories.toLocaleString()} kcal</strong> left today, and{' '}
                <strong>{metrics.proteinPerKgRange}</strong> protein ratio.
              </p>
              <div className="coach-starter-grid">
                {STARTER_PROMPTS.map((prompt) => (
                  <button key={prompt} type="button" onClick={() => send(prompt)}>
                    <Sparkles size={13} /> {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div key={msg.id} className={`coach-msg ${msg.role}`}>
              {msg.role === 'assistant' && (
                <div className="coach-msg-avatar"><Bot size={15} /></div>
              )}
              <div className="coach-msg-body">
                <div className={`coach-bubble ${msg.role}`}>
                  <FormattedText text={msg.content} />
                  {msg.role === 'assistant' && (
                    <span className="coach-msg-meta">
                      {msg.provider === 'gemini' || msg.provider === 'openai'
                        ? `Powered by ${msg.provider}`
                        : 'SNAPIT Ratio AI Engine'}
                    </span>
                  )}
                </div>

                {msg.suggestedCombos?.length > 0 && (
                  <div className="combo-grid">
                    {msg.suggestedCombos.map((combo) => {
                      const isLogged = loggedIds.has(combo.id);
                      const ratioContribution = round1(combo.protein / Math.max(metrics.weightKg, 1));
                      return (
                        <div key={combo.id} className="combo-card">
                          <div className="combo-card-top">
                            <span className="meal-type">{combo.category}</span>
                            <span className="combo-ratio-pill">+{ratioContribution} g/kg protein</span>
                          </div>
                          <h4>{combo.title}</h4>
                          <ul className="combo-items">
                            {(combo.items || []).map((it, idx) => (
                              <li key={idx}>
                                <Utensils size={11} /> {it.name} <span>({it.portion})</span>
                              </li>
                            ))}
                          </ul>
                          <div className="combo-macros">
                            <span><strong>{combo.calories}</strong> kcal</span>
                            <span><strong>{combo.protein}g</strong> P</span>
                            <span><strong>{combo.carbs}g</strong> C</span>
                            <span><strong>{combo.fat}g</strong> F</span>
                          </div>
                          {combo.whyItFits && <p className="combo-why">{combo.whyItFits}</p>}
                          <button
                            type="button"
                            className={`combo-log-btn ${isLogged ? 'logged' : ''}`}
                            onClick={() => handleLogCombo(combo)}
                            disabled={isLogged}
                          >
                            {isLogged ? 'Logged to today' : <><Plus size={14} /> Log this combo</>}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {msg.role === 'assistant' && msg.followUpPrompts?.length > 0 && (
                  <div className="followup-chips">
                    {msg.followUpPrompts.map((fp) => (
                      <button key={fp} type="button" onClick={() => send(fp)}>
                        {fp}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {busy && (
            <div className="coach-msg assistant">
              <div className="coach-msg-avatar"><Bot size={15} /></div>
              <div className="coach-bubble assistant typing-bubble">
                <Loader2 size={15} className="spin" />
                <span>Calculating food combinations for your weight &amp; calorie ratio...</span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {error && <div className="inline-alert error coach-error">{error}</div>}

        <form
          className="coach-composer"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            placeholder="Ask e.g. 'I weigh 70 kg, suggest a high-protein dinner under 550 kcal'"
          />
          <button type="submit" className="primary-btn coach-send-btn" disabled={busy || input.trim().length < 2}>
            <Send size={15} /> Send
          </button>
        </form>
      </article>
    </section>
  );
}
