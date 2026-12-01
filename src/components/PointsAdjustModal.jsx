import React, { useState, useEffect, useRef } from 'react';
import { Award, X } from 'lucide-react';

/**
 * PointsAdjustModal
 * Direct numeric input mode for Admin, styled with rak-ui-microinteractions:
 * - Autofocus & select for instant typing
 * - Live tabular-nums delta badge
 * - #22 Error Shake + inline validation
 * - #13 Spinner + #21 Self-Drawing Success Checkmark
 * - GPU-only motion, >= 44x44px hit targets, keyboard accessible, prefers-reduced-motion
 */
export const PointsAdjustModal = ({ customer, onClose, onSave }) => {
  const initialPoints = Number(customer?.current_points) || 0;
  const [inputVal, setInputVal] = useState(String(initialPoints));
  const [errorMsg, setErrorMsg] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [status, setStatus] = useState('idle'); // 'idle' | 'saving' | 'success'
  const inputRef = useRef(null);

  useEffect(() => {
    // Autofocus and select current value so Admin can type immediately
    if (inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }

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
  const isValid =
    !Number.isNaN(parsedPoints) &&
    Number.isFinite(parsedPoints) &&
    parsedPoints >= 0 &&
    Number.isInteger(parsedPoints);
  const delta = isValid ? parsedPoints - initialPoints : 0;

  const handleInputChange = (e) => {
    if (status !== 'idle') return;
    // Allow digits only (up to 6 digits)
    const raw = e.target.value.replace(/\D/g, '').slice(0, 6);
    setInputVal(raw);
    if (errorMsg) setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (status !== 'idle') return;

    if (!isValid) {
      setErrorMsg('กรุณากรอกจำนวนแต้มเป็นตัวเลขจำนวนเต็มตั้งแต่ 0 ขึ้นไป');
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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '20px' }}>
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
          {/* Direct Numeric Input Box + #22 Error Shake */}
          <label
            htmlFor="admin-points-input"
            style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--brown)', marginBottom: '8px' }}
          >
            กรอกจำนวนแต้มสะสมใหม่
          </label>

          <div
            key={shakeKey > 0 ? `shake-${shakeKey}` : 'input-box'}
            className={shakeKey > 0 && errorMsg ? 'mi-shake' : ''}
            style={{
              backgroundColor: errorMsg ? 'var(--danger-light)' : 'var(--bg)',
              border: `1.5px solid ${errorMsg ? 'var(--danger)' : 'var(--border)'}`,
              borderRadius: '16px',
              padding: '12px 16px',
              marginBottom: '12px',
              transition: 'border-color 180ms ease, background-color 180ms ease'
            }}
          >
            <input
              id="admin-points-input"
              ref={inputRef}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="กรอกจำนวนแต้ม เช่น 10"
              className="mi-stepper-input"
              value={inputVal}
              onChange={handleInputChange}
              disabled={status !== 'idle'}
              aria-label="กรอกจำนวนแต้มสะสมใหม่"
            />

            {/* Live Delta Readout */}
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '6px' }}>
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
                {!isValid
                  ? 'กรุณากรอกตัวเลข'
                  : delta > 0
                    ? `เพิ่มขึ้น +${delta} แต้ม`
                    : delta < 0
                      ? `ลดลง ${delta} แต้ม`
                      : 'เท่าเดิม (ยังไม่เปลี่ยนแปลง)'}
              </span>
            </div>
          </div>

          {/* Inline Error Text (#22) */}
          {errorMsg && (
            <div role="alert" style={{ color: 'var(--danger)', fontSize: '0.78rem', fontWeight: 600, marginBottom: '14px', paddingLeft: '4px' }}>
              {errorMsg}
            </div>
          )}

          {/* Action Buttons (#13 Spinner + #21 Self-Drawing Success Checkmark) */}
          <div style={{ display: 'flex', gap: '10px', marginTop: '18px' }}>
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
