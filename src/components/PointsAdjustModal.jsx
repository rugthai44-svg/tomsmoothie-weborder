import React, { useState, useEffect, useRef } from 'react';
import { Award, Minus, Plus, X, RotateCcw } from 'lucide-react';

/**
 * PointsAdjustModal
 * Built with rak-ui-microinteractions standards:
 * - #06 Odometer Stepper (tactile squish + vertical roll + tabular-nums)
 * - #36 Filter Chips (quick delta preset pills)
 * - #13 Spinner + #21 Self-Drawing Success Checkmark
 * - #22 Error Shake + inline validation
 * - GPU-only motion, >= 44x44px hit targets, keyboard accessible, prefers-reduced-motion
 */
export const PointsAdjustModal = ({ customer, onClose, onSave }) => {
  const initialPoints = Number(customer?.current_points) || 0;
  const [inputVal, setInputVal] = useState(String(initialPoints));
  const [rollDir, setRollDir] = useState(null); // 'up' | 'down' | null
  const [rollKey, setRollKey] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [status, setStatus] = useState('idle'); // 'idle' | 'saving' | 'success'
  const inputRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && status === 'idle') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, status]);

  if (!customer) return null;

  const parsedPoints = inputVal.trim() === '' ? NaN : Number(inputVal);
  const isValid = !Number.isNaN(parsedPoints) && Number.isFinite(parsedPoints) && parsedPoints >= 0 && Number.isInteger(parsedPoints);
  const delta = isValid ? parsedPoints - initialPoints : 0;

  const triggerStep = (nextVal) => {
    if (status !== 'idle') return;
    const clamped = Math.max(0, Math.min(99999, Math.round(nextVal)));
    const prev = isValid ? parsedPoints : initialPoints;
    if (clamped !== prev) {
      setRollDir(clamped > prev ? 'up' : 'down');
      setRollKey((k) => k + 1);
    }
    setInputVal(String(clamped));
    setErrorMsg('');
  };

  const handleInputChange = (e) => {
    if (status !== 'idle') return;
    const raw = e.target.value.replace(/[^\d-]/g, '');
    setInputVal(raw);
    setRollDir(null);
    if (errorMsg) setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (status !== 'idle') return;

    if (!isValid) {
      setErrorMsg('กรุณาระบุจำนวนแต้มเป็นตัวเลขจำนวนเต็มตั้งแต่ 0 ขึ้นไป');
      setShakeKey((k) => k + 1);
      inputRef.current?.focus();
      return;
    }

    setStatus('saving');
    try {
      await onSave(customer.id, parsedPoints);
      setStatus('success');
      setTimeout(() => {
        onClose();
      }, 650);
    } catch (err) {
      setStatus('idle');
      setErrorMsg('ไม่สามารถบันทึกแต้มได้ กรุณาลองใหม่อีกครั้ง');
      setShakeKey((k) => k + 1);
    }
  };

  const quickPresets = [-10, -5, -1, 1, 5, 10];

  return (
    <div
      className="mi-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="points-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && status === 'idle') {
          onClose();
        }
      }}
    >
      <div className="mi-modal-card">
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '44px',
              height: '44px',
              borderRadius: '14px',
              backgroundColor: 'var(--primary-light)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <Award size={22} strokeWidth={2} />
            </div>
            <div>
              <h3 id="points-modal-title" style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--brown)', lineHeight: 1.3 }}>
                ปรับแต่งแต้มสะสมสมาชิก
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                {customer.full_name} • ปัจจุบัน <strong style={{ color: 'var(--brown)', fontVariantNumeric: 'tabular-nums' }}>{initialPoints}</strong> แต้ม
              </p>
            </div>
          </div>

          <button
            type="button"
            className="mi-close-btn"
            onClick={onClose}
            disabled={status !== 'idle'}
            aria-label="ปิดหน้าต่าง"
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* #06 Odometer Stepper + #22 Error Shake */}
          <div
            key={shakeKey > 0 ? `shake-${shakeKey}` : 'stepper-box'}
            className={shakeKey > 0 && errorMsg ? 'mi-shake' : ''}
            style={{
              backgroundColor: errorMsg ? 'var(--danger-light)' : 'var(--bg)',
              border: `1.5px solid ${errorMsg ? 'var(--danger)' : 'var(--border)'}`,
              borderRadius: '18px',
              padding: '14px',
              marginBottom: '10px',
              transition: 'border-color 180ms ease, background-color 180ms ease'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
              <button
                type="button"
                className="mi-stepper-btn"
                onClick={() => triggerStep((isValid ? parsedPoints : initialPoints) - 1)}
                disabled={status !== 'idle' || (isValid && parsedPoints <= 0)}
                aria-label="ลด 1 แต้ม"
              >
                <Minus size={20} strokeWidth={2.2} />
              </button>

              <div style={{ flex: 1, textAlign: 'center', overflow: 'hidden' }}>
                <input
                  ref={inputRef}
                  key={rollKey > 0 ? `roll-${rollKey}` : 'points-input'}
                  type="text"
                  inputMode="numeric"
                  className={`mi-stepper-input ${rollDir === 'up' ? 'mi-roll-up' : rollDir === 'down' ? 'mi-roll-down' : ''}`}
                  value={inputVal}
                  onChange={handleInputChange}
                  disabled={status !== 'idle'}
                  aria-label="จำนวนแต้มสะสมใหม่"
                />
                <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginTop: '-4px' }}>
                  แต้มสะสมใหม่
                </div>
              </div>

              <button
                type="button"
                className="mi-stepper-btn"
                onClick={() => triggerStep((isValid ? parsedPoints : initialPoints) + 1)}
                disabled={status !== 'idle'}
                aria-label="เพิ่ม 1 แต้ม"
              >
                <Plus size={20} strokeWidth={2.2} />
              </button>
            </div>

            {/* Live Delta Readout */}
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '10px' }}>
              <span
                aria-live="polite"
                style={{
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  fontVariantNumeric: 'tabular-nums',
                  padding: '3px 10px',
                  borderRadius: '999px',
                  backgroundColor:
                    delta > 0
                      ? 'var(--success-light)'
                      : delta < 0
                        ? 'var(--warning-light)'
                        : 'var(--brown-pale)',
                  color:
                    delta > 0
                      ? 'var(--success)'
                      : delta < 0
                        ? 'var(--warning)'
                        : 'var(--text-muted)'
                }}
              >
                {delta > 0 && `เพิ่มขึ้น +${delta} แต้ม`}
                {delta < 0 && `ลดลง ${delta} แต้ม`}
                {delta === 0 && 'เท่าเดิม (ยังไม่เปลี่ยนแปลง)'}
              </span>
            </div>
          </div>

          {/* Inline Error Text (#22) */}
          {errorMsg && (
            <div role="alert" style={{ color: 'var(--danger)', fontSize: '0.78rem', fontWeight: 600, marginBottom: '12px', paddingLeft: '4px' }}>
              {errorMsg}
            </div>
          )}

          {/* #36 Quick Delta Preset Chips */}
          <div style={{ marginTop: '14px', marginBottom: '20px' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '8px' }}>
              ปรับแต้มด่วน
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              {quickPresets.map((step) => (
                <button
                  key={step}
                  type="button"
                  className="mi-chip-btn"
                  disabled={status !== 'idle'}
                  onClick={() => triggerStep((isValid ? parsedPoints : initialPoints) + step)}
                >
                  {step > 0 ? `+${step}` : step} แต้ม
                </button>
              ))}
            </div>

            <button
              type="button"
              className="mi-chip-btn"
              disabled={status !== 'idle' || (isValid && parsedPoints === 0)}
              onClick={() => triggerStep(0)}
              style={{ width: '100%', marginTop: '8px', color: 'var(--text-muted)' }}
            >
              <RotateCcw size={14} strokeWidth={2} />
              รีเซ็ตเป็น 0 แต้ม
            </button>
          </div>

          {/* Action Buttons (#13 Spinner + #21 Self-Drawing Success Checkmark) */}
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={status !== 'idle'}
              className="mi-chip-btn"
              style={{ flex: '0 0 110px', minHeight: '48px', borderRadius: '14px' }}
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={status !== 'idle'}
              className={`mi-save-btn ${status === 'success' ? 'is-success' : ''}`}
              style={{ flex: 1 }}
            >
              {status === 'idle' && <span>ยืนยันบันทึกแต้ม</span>}

              {status === 'saving' && (
                <>
                  <svg className="mi-spinner" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <circle cx="12" cy="12" r="9" strokeOpacity="0.3" />
                    <path d="M12 3a9 9 0 0 1 9 9" strokeLinecap="round" />
                  </svg>
                  <span>กำลังบันทึก...</span>
                </>
              )}

              {status === 'success' && (
                <>
                  <svg className="mi-check-svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M8 12.5l2.8 2.8L16.5 9.5" />
                  </svg>
                  <span>บันทึกสำเร็จ!</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
