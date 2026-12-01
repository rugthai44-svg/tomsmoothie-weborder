import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { Mail, Lock, User, Phone, CheckCircle, ShieldAlert, Play, Volume2, VolumeX, ChefHat, Crown } from 'lucide-react';
import heroVideo from '../assets/hero-video.mp4';
import heroPoster from '../assets/hero.png';

export const AuthPortal = () => {
  const { login, registerCustomer, registerAdmin, logout, loginWithGoogle, loginWithGoogleRedirect, updateUserPhone, users } = useApp();
  const [isRegister, setIsRegister] = useState(false);
  const [loginRole, setLoginRole] = useState(() => {
    try {
      const savedRole = localStorage.getItem('tomsmoothie_last_role');
      return ['CUSTOMER', 'STAFF', 'ADMIN'].includes(savedRole) ? savedRole : 'CUSTOMER';
    } catch (e) {
      return 'CUSTOMER';
    }
  }); // 'CUSTOMER' | 'STAFF' | 'ADMIN'
  const [email, setEmail] = useState('customer1@tomsmoothie.com');
  const [password, setPassword] = useState('cust123');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [adminSecurityKey, setAdminSecurityKey] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  // Video autoplay and interaction states
  const videoRef = useRef(null);
  const [isVideoPaused, setIsVideoPaused] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(true);

  // Ensure video autoplays smoothly across all browsers (Chrome, Edge, Safari, Mobile)
  useEffect(() => {
    if (loginRole !== 'CUSTOMER') return;

    const video = videoRef.current;
    if (!video) return;

    // Explicitly set DOM property to bypass Chrome/Safari autoplay policy
    video.defaultMuted = true;
    video.muted = true;
    video.setAttribute('muted', '');
    video.playsInline = true;

    const playVideo = () => {
      const promise = video.play();
      if (promise !== undefined) {
        promise
          .then(() => setIsVideoPaused(false))
          .catch((e) => {
            console.warn('Autoplay prevented by browser:', e);
            setIsVideoPaused(true);
          });
      }
    };

    playVideo();

    // Fallback: unlock playback on first user touch/click anywhere on page
    const handleUnlock = () => {
      if (video && video.paused) {
        playVideo();
      }
    };
    window.addEventListener('click', handleUnlock, { once: true });
    window.addEventListener('touchstart', handleUnlock, { once: true });

    return () => {
      window.removeEventListener('click', handleUnlock);
      window.removeEventListener('touchstart', handleUnlock);
    };
  }, [loginRole]);

  // Google OAuth flow states
  const [isGoogleModalOpen, setIsGoogleModalOpen] = useState(false);
  const [showPhonePrompt, setShowPhonePrompt] = useState(false);
  const [pendingPhoneUserId, setPendingPhoneUserId] = useState(null);
  const [tempPhone, setTempPhone] = useState('');
  const [customGoogleName, setCustomGoogleName] = useState('');
  const [customGoogleEmail, setCustomGoogleEmail] = useState('');

  // Load remembered credentials from localStorage
  const getSavedCredentials = () => {
    try {
      const saved = localStorage.getItem('tomsmoothie_remembered_credentials');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  };

  const saveCredentials = (userEmail, userPass, shouldRemember) => {
    try {
      const creds = getSavedCredentials();
      const normalizedEmail = userEmail.toLowerCase().trim();
      if (shouldRemember) {
        creds[normalizedEmail] = userPass;
      } else {
        delete creds[normalizedEmail];
      }
      localStorage.setItem('tomsmoothie_remembered_credentials', JSON.stringify(creds));
    } catch (e) {
      console.error(e);
    }
  };

  // Load last logged in role and credentials
  useEffect(() => {
    let lastRole = localStorage.getItem('tomsmoothie_last_role') || 'CUSTOMER';
    if (!['CUSTOMER', 'STAFF', 'ADMIN'].includes(lastRole)) {
      lastRole = 'CUSTOMER';
    }
    setLoginRole(lastRole);

    let lastEmail = localStorage.getItem(`tomsmoothie_last_email_${lastRole}`) || '';
    setEmail(lastEmail);

    if (lastEmail) {
      const creds = getSavedCredentials();
      const savedPass = creds[lastEmail.toLowerCase().trim()] || '';
      if (savedPass) {
        setPassword(savedPass);
        setRememberMe(true);
      } else {
        setPassword('');
        setRememberMe(false);
      }
    } else {
      setPassword('');
      setRememberMe(false);
    }
  }, []);

  const switchRoleTab = (role) => {
    setLoginRole(role);
    setIsRegister(false);
    setError('');
    localStorage.setItem('tomsmoothie_last_role', role);

    const creds = getSavedCredentials();
    const savedEmail = localStorage.getItem(`tomsmoothie_last_email_${role}`) || '';
    setEmail(savedEmail);
    
    if (savedEmail) {
      const savedPass = creds[savedEmail.toLowerCase().trim()] || '';
      setPassword(savedPass);
      setRememberMe(!!savedPass);
    } else {
      setPassword('');
      setRememberMe(false);
    }
  };

  const handleEmailChange = (val) => {
    setEmail(val);
    const creds = getSavedCredentials();
    const savedPass = creds[val.toLowerCase().trim()];
    if (savedPass) {
      setPassword(savedPass);
      setRememberMe(true);
    } else {
      setRememberMe(false);
    }
  };

  // Google OAuth select handlers
  const handleGoogleLoginSelect = async (name, googleEmail) => {
    setIsGoogleModalOpen(false);
    
    // Simulate google sub/id
    const googleId = 'g-sub-' + btoa(googleEmail).substring(0, 10);
    const res = await loginWithGoogle({
      email: googleEmail,
      name: name,
      google_id: googleId
    });

    if (res?.success) {
      if (res.user.role !== loginRole) {
        setError(`สิทธิ์การเข้าใช้งานไม่ถูกต้องสำหรับหน้าล็อกอินบทบาทนี้`);
        await logout();
        return;
      }
      
      // If phone number is missing, prompt for it
      if (!res.user.phone && !res.user.phone_number) {
        setPendingPhoneUserId(res.user.id);
        setTempPhone('');
        setShowPhonePrompt(true);
      }
    }
  };

  const handleCustomGoogleSubmit = () => {
    if (!customGoogleName.trim() || !customGoogleEmail.trim()) return;
    
    const name = customGoogleName.trim();
    const googleEmail = customGoogleEmail.trim();
    
    setCustomGoogleName('');
    setCustomGoogleEmail('');
    
    handleGoogleLoginSelect(name, googleEmail);
  };

  const handlePhoneSubmit = async (e) => {
    e.preventDefault();
    if (!tempPhone.trim() || !pendingPhoneUserId) return;

    await updateUserPhone(pendingPhoneUserId, tempPhone.trim());
    
    setShowPhonePrompt(false);
    setPendingPhoneUserId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (isRegister) {
      if (!email || !password || !fullName || !phone) {
        setError('กรุณากรอกข้อมูลให้ครบถ้วนทุกช่อง');
        return;
      }
      if (password.length < 6) {
        setError('รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร');
        return;
      }

      if (loginRole === 'ADMIN') {
        if (confirmPassword && password !== confirmPassword) {
          setError('รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน');
          return;
        }

        const res = await registerAdmin({
          email,
          password,
          full_name: fullName,
          phone_number: phone
        });

        if (!res.success) {
          setError(res.message);
        } else {
          saveCredentials(email, password, true);
          localStorage.setItem(`tomsmoothie_last_email_ADMIN`, email);
          localStorage.setItem('tomsmoothie_last_email', email);
          localStorage.setItem('tomsmoothie_last_role', 'ADMIN');
        }
      } else {
        const res = await registerCustomer({
          email,
          password,
          full_name: fullName,
          phone_number: phone
        });
        if (!res.success) {
          setError(res.message);
        } else {
          // Switch back to login tab
          setIsRegister(false);
          setError('');
          setConfirmPassword('');
          setFullName('');
          setPhone('');
          saveCredentials(email, password, rememberMe);
          localStorage.setItem('tomsmoothie_last_email_CUSTOMER', email);
          localStorage.setItem('tomsmoothie_last_email', email);
          localStorage.setItem('tomsmoothie_last_role', 'CUSTOMER');
        }
      }
    } else {
      if (!email || !password) {
        setError('กรุณากรอกอีเมลและรหัสผ่าน');
        return;
      }
      const res = await login(email, password);
      if (!res.success) {
        setError(res.message);
      } else {
        if (res.user.role !== loginRole) {
          setError(`สิทธิ์การเข้าใช้งานไม่ถูกต้องสำหรับหน้าล็อกอินบทบาทนี้`);
          await logout();
          return;
        }
        saveCredentials(email, password, rememberMe);
        localStorage.setItem(`tomsmoothie_last_email_${loginRole}`, email);
        localStorage.setItem('tomsmoothie_last_email', email);
        localStorage.setItem('tomsmoothie_last_role', loginRole);
      }
    }
  };

  return (
    <div style={{ padding: '24px 20px', display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '520px', margin: '0 auto', width: '100%' }}>
      
      {/* Hero Video Banner - แสดงเฉพาะหน้าลูกค้าเท่านั้น พนักงานและแอดมินไม่ต้องมี */}
      {loginRole === 'CUSTOMER' && (
        <div style={{ textAlign: 'center', margin: '6px 0 4px' }}>
          <div 
            onClick={() => {
              const video = videoRef.current;
              if (!video) return;
              if (video.paused) {
                video.play().then(() => setIsVideoPaused(false)).catch(() => {});
              } else {
                video.pause();
                setIsVideoPaused(true);
              }
            }}
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: '520px',
              margin: '0 auto',
              borderRadius: '22px',
              overflow: 'hidden',
              boxShadow: '0 12px 32px rgba(230, 81, 0, 0.28), 0 2px 8px rgba(0, 0, 0, 0.08)',
              border: '2px solid rgba(255, 152, 0, 0.45)',
              aspectRatio: '16 / 9',
              backgroundColor: '#1a1a1a',
              cursor: 'pointer'
            }}
            title="คลิกเพื่อเล่นหรือหยุดวิดีโอ"
          >
            <video
              ref={videoRef}
              poster={heroPoster}
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              onPlay={() => setIsVideoPaused(false)}
              onPause={() => setIsVideoPaused(true)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
                transform: 'translateZ(0)',
                imageRendering: '-webkit-optimize-contrast'
              }}
            >
              <source src={heroVideo} type="video/mp4" />
              <source src="/hero-video.mp4" type="video/mp4" />
            </video>

            {/* Play Overlay if paused */}
            {isVideoPaused && (
              <div style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: 'rgba(0, 0, 0, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backdropFilter: 'blur(2px)',
                pointerEvents: 'none'
              }}>
                <div style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(255, 112, 67, 0.95)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                  boxShadow: '0 4px 18px rgba(0, 0, 0, 0.35)'
                }}>
                  <Play size={28} fill="white" style={{ marginLeft: '4px' }} />
                </div>
              </div>
            )}

            {/* Sound Mute/Unmute button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                const video = videoRef.current;
                if (!video) return;
                video.muted = !video.muted;
                setIsVideoMuted(video.muted);
              }}
              style={{
                position: 'absolute',
                bottom: '10px',
                right: '10px',
                backgroundColor: 'rgba(0, 0, 0, 0.7)',
                color: '#fff',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                borderRadius: '20px',
                padding: '4px 10px',
                fontSize: '0.72rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                cursor: 'pointer',
                backdropFilter: 'blur(4px)',
                zIndex: 2
              }}
            >
              {isVideoMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
              <span>{isVideoMuted ? 'ปิดเสียง' : 'เปิดเสียง'}</span>
            </button>
          </div>
        </div>
      )}

      <div className="card" style={{ padding: '28px 24px', margin: 0 }}>
        {loginRole === 'CUSTOMER' ? (
          <div style={{ display: 'flex', borderBottom: '2px solid var(--border)', marginBottom: '24px' }}>
            <button 
              type="button" 
              onClick={() => { setIsRegister(false); setError(''); }}
              style={{
                flex: 1,
                padding: '12px',
                background: 'none',
                border: 'none',
                borderBottom: !isRegister ? '3px solid var(--primary)' : '3px solid transparent',
                color: !isRegister ? 'var(--primary)' : 'var(--text-muted)',
                fontWeight: 700,
                fontSize: '1rem',
                cursor: 'pointer'
              }}
            >
              เข้าสู่ระบบ (Login)
            </button>
            <button 
              type="button" 
              onClick={() => { setIsRegister(true); setError(''); }}
              style={{
                flex: 1,
                padding: '12px',
                background: 'none',
                border: 'none',
                borderBottom: isRegister ? '3px solid var(--primary)' : '3px solid transparent',
                color: isRegister ? 'var(--primary)' : 'var(--text-muted)',
                fontWeight: 700,
                fontSize: '1rem',
                cursor: 'pointer'
              }}
            >
              สมัครสมาชิก (Register)
            </button>
          </div>
        ) : loginRole === 'ADMIN' ? (
          <div style={{ display: 'flex', borderBottom: '2px solid var(--border)', marginBottom: '24px' }}>
            <button 
              type="button" 
              onClick={() => { setIsRegister(false); setError(''); }}
              style={{
                flex: 1,
                padding: '12px',
                background: 'none',
                border: 'none',
                borderBottom: !isRegister ? '3px solid var(--primary)' : '3px solid transparent',
                color: !isRegister ? 'var(--primary)' : 'var(--text-muted)',
                fontWeight: 700,
                fontSize: '0.95rem',
                cursor: 'pointer'
              }}
            >
              👑 ล็อกอินผู้ดูแลระบบ
            </button>

          </div>
        ) : (
          <div style={{ borderBottom: '2px solid var(--border)', marginBottom: '24px', paddingBottom: '12px', textAlign: 'center' }}>
            <h3 style={{ color: 'var(--brown)', fontWeight: 700, fontSize: '1.2rem', margin: 0 }}>
              🧑‍🍳 ล็อกอินพนักงานร้าน (Staff Portal)
            </h3>
          </div>
        )}

        {error && (
          <div style={{
            backgroundColor: 'var(--danger-light)',
            color: 'var(--danger)',
            border: '1px solid rgba(211, 47, 47, 0.2)',
            borderRadius: 'var(--radius-md)',
            padding: '12px',
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '16px'
          }}>
            <ShieldAlert size={16} />
            <span>{error}</span>
          </div>
        )}

        {/* Google OAuth Button - แสดงเฉพาะหน้าเข้าสู่ระบบเท่านั้น */}
        {loginRole === 'CUSTOMER' && !isRegister && (
          <div style={{ marginBottom: '16px' }}>
            <button
              type="button"
              onClick={loginWithGoogleRedirect}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border)',
                backgroundColor: 'white',
                color: 'var(--text-dark)',
                fontSize: '0.95rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'var(--transition)',
                boxShadow: 'var(--shadow-sm)',
                marginBottom: '8px'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#f8f9fa';
                e.currentTarget.style.boxShadow = 'var(--shadow-md)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'white';
                e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
              }}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style={{ marginRight: '8px' }}>
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              เข้าสู่ระบบด้วย Google
            </button>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              color: 'var(--text-muted)',
              fontSize: '0.8rem',
              margin: '12px 0 0',
              fontWeight: 600
            }}>
              <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border)' }}></div>
              <span style={{ padding: '0 10px' }}>หรือ</span>
              <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border)' }}></div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

          {isRegister && (
            <>
              <div className="form-group" style={{ margin: 0 }}>
                <label>{loginRole === 'ADMIN' ? '👑 ชื่อ-นามสกุล ผู้ดูแลระบบ' : 'ชื่อ-นามสกุล'}</label>
                <div style={{ position: 'relative' }}>
                  <User size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder={loginRole === 'ADMIN' ? "เช่น คุณต้อม (ผู้ดูแลระบบ)" : "เช่น สมชาย รักน้ำปั่น"}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    onInvalid={(e) => e.target.setCustomValidity('กรุณากรอกชื่อ-นามสกุล')}
                    onInput={(e) => e.target.setCustomValidity('')}
                    style={{ paddingLeft: '40px' }}
                    maxLength={80}
                    required
                  />
                </div>
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label>{loginRole === 'ADMIN' ? 'เบอร์โทรศัพท์ติดต่อผู้ดูแลระบบ' : 'เบอร์โทรศัพท์'}</label>
                <div style={{ position: 'relative' }}>
                  <Phone size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input 
                    type="tel" 
                    className="form-input" 
                    placeholder="เช่น 0891234567"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                    onInvalid={(e) => e.target.setCustomValidity('กรุณากรอกเบอร์โทรศัพท์เป็นตัวเลข 11 หลัก')}
                    onInput={(e) => e.target.setCustomValidity('')}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    style={{ paddingLeft: '40px' }}
                    maxLength={11}
                    required
                  />
                </div>
              </div>
            </>
          )}

          <div className="form-group" style={{ margin: 0 }}>
            <label>อีเมล (Email)</label>
            <div style={{ position: 'relative' }}>
              <Mail size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input 
                type="email" 
                className="form-input" 
                placeholder={
                  loginRole === 'CUSTOMER' ? "customer1@tomsmoothie.com" :
                  loginRole === 'STAFF' ? "staff1@tomsmoothie.com" : "admin@tomsmoothie.com"
                }
                value={email}
                onChange={(e) => handleEmailChange(e.target.value.replace(/[^\x20-\x7E]/g, ''))}
                onInvalid={(e) => {
                  if (e.target.validity.valueMissing) {
                    e.target.setCustomValidity('กรุณากรอกอีเมล');
                  } else if (e.target.validity.typeMismatch) {
                    e.target.setCustomValidity('รูปแบบอีเมลไม่ถูกต้อง ตัวอย่าง: example@gmail.com');
                  } else {
                    e.target.setCustomValidity('กรุณากรอกอีเมลให้ถูกต้อง');
                  }
                }}
                onInput={(e) => e.target.setCustomValidity('')}
                style={{ paddingLeft: '40px' }}
                maxLength={100}
                required
              />
            </div>
          </div>

          <div className="form-group" style={{ margin: 0 }}>
            <label>รหัสผ่าน (Password)</label>
            <div style={{ position: 'relative' }}>
              <Lock size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input 
                type="password" 
                className="form-input" 
                placeholder={isRegister ? "กำหนดรหัสผ่าน (อย่างน้อย 6 ตัวอักษร)" : "รหัสผ่านเข้าใช้งาน"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onInvalid={(e) => e.target.setCustomValidity('กรุณากรอกรหัสผ่านอย่างน้อย 6 ตัวอักษร')}
                onInput={(e) => e.target.setCustomValidity('')}
                style={{ paddingLeft: '40px' }}
                maxLength={64}
                required
              />
            </div>
          </div>

          {isRegister && loginRole === 'ADMIN' && (
            <div className="form-group" style={{ margin: 0 }}>
              <label>ยืนยันรหัสผ่าน (Confirm Password)</label>
              <div style={{ position: 'relative' }}>
                <Lock size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input 
                  type="password" 
                  className="form-input" 
                  placeholder="กรอกรหัสผ่านอีกครั้งเพื่อยืนยัน"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onInvalid={(e) => e.target.setCustomValidity('กรุณายืนยันรหัสผ่าน')}
                  onInput={(e) => e.target.setCustomValidity('')}
                  style={{ paddingLeft: '40px' }}
                  maxLength={64}
                  required
                />
              </div>
            </div>
          )}

          {/* Remember Password Checkbox */}
          {!isRegister && (
            <div style={{ display: 'flex', alignItems: 'center', margin: '4px 0 8px' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', cursor: 'pointer', color: 'var(--text-muted)', userSelect: 'none' }}>
                <input 
                  type="checkbox" 
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  style={{ 
                    cursor: 'pointer', 
                    width: '16px', 
                    height: '16px', 
                    accentColor: 'var(--primary)',
                    borderRadius: '4px'
                  }}
                />
                จดจำรหัสผ่าน (Remember Password)
              </label>
            </div>
          )}

          <button type="submit" className="btn btn-primary" style={{ marginTop: '8px' }}>
            {isRegister ? (
              loginRole === 'ADMIN' ? '👑 ยืนยันสมัครสมาชิกผู้ดูแลระบบ' : 'ยืนยันสมัครสมาชิก & เริ่มสะสมแต้ม'
            ) : 'เข้าสู่ระบบ'}
          </button>
        </form>

        {/* Staff/Admin buttons below Customer Login form */}
        {loginRole === 'CUSTOMER' && !isRegister && (
          <div style={{ marginTop: '24px' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              textAlign: 'center',
              color: 'var(--text-muted)',
              fontSize: '0.75rem',
              marginBottom: '16px',
              fontWeight: 600
            }}>
              <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border)' }}></div>
              <span style={{ padding: '0 10px' }}>เข้าสู่ระบบสำหรับพนักงาน / แอดมิน</span>
              <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border)' }}></div>
            </div>
            
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => switchRoleTab('STAFF')}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border)',
                  backgroundColor: 'var(--brown-pale)',
                  color: 'var(--brown)',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  transition: 'var(--transition)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#f0e6df';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--brown-pale)';
                }}
              >
                <ChefHat size={16} /> พนักงานร้าน
              </button>
              <button
                type="button"
                onClick={() => switchRoleTab('ADMIN')}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border)',
                  backgroundColor: 'var(--brown-pale)',
                  color: 'var(--brown)',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  transition: 'var(--transition)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#f0e6df';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--brown-pale)';
                }}
              >
                <Crown size={16} /> แอดมิน
              </button>
            </div>
          </div>
        )}

        {/* Back to Customer Login button for Staff/Admin */}
        {loginRole !== 'CUSTOMER' && (
          <div style={{ marginTop: '20px', textAlign: 'center' }}>
            <button
              type="button"
              onClick={() => switchRoleTab('CUSTOMER')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--primary)',
                fontSize: '0.85rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                textDecoration: 'underline',
                whiteSpace: 'nowrap'
              }}
            >
              <User size={15} /> กลับสู่หน้าเข้าสู่ระบบสำหรับลูกค้า
            </button>
          </div>
        )}
      </div>


      {/* Simulated Google Accounts Chooser Modal */}
      {isGoogleModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 99999,
          padding: '20px'
        }}>
          <div className="card" style={{
            width: '100%',
            maxWidth: '400px',
            backgroundColor: 'white',
            padding: '24px',
            borderRadius: '8px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
            margin: 0
          }}>
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true" style={{ marginBottom: '8px' }}>
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#202124', margin: '4px 0' }}>ลงชื่อเข้าใช้งานด้วย Google</h3>
              <p style={{ fontSize: '0.85rem', color: '#5f6368', margin: 0 }}>เพื่อดำเนินการต่อยัง TomSmoothie</p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '300px', overflowY: 'auto', marginBottom: '16px' }}>
              {[
                { name: 'Ra K (สมาชิกสะสมแต้ม 10/10 แต้ม)', email: 'rugthai44@gmail.com', avatar: '🍹' },
                { name: 'สมชาย รักสุขภาพ', email: 'customer1@tomsmoothie.com', avatar: '👨‍⚕️' },
                { name: 'อรอนงค์ สมูทตี้ (บัญชีใหม่)', email: 'oranong.smooth@gmail.com', avatar: '👩' }
              ].map((acc, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => handleGoogleLoginSelect(acc.name, acc.email)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px',
                    width: '100%',
                    border: '1px solid #dadce0',
                    borderRadius: '6px',
                    backgroundColor: 'white',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'background-color 0.2s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8f9fa'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'white'}
                >
                  <span style={{ fontSize: '1.5rem' }}>{acc.avatar}</span>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#3c4043' }}>{acc.name}</div>
                    <div style={{ fontSize: '0.75rem', color: '#70757a', textOverflow: 'ellipsis', overflow: 'hidden' }}>{acc.email}</div>
                  </div>
                </button>
              ))}

              <div style={{ borderTop: '1px solid #dadce0', margin: '8px 0' }}></div>

              {/* Custom Google account inputs */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#5f6368' }}>ป้อนบัญชี Google อื่น:</span>
                <input 
                  type="text" 
                  placeholder="ชื่อเต็มภาษาไทย / อังกฤษ" 
                  value={customGoogleName}
                  onChange={(e) => setCustomGoogleName(e.target.value)}
                  style={{ 
                    padding: '8px 12px', 
                    fontSize: '0.8rem', 
                    border: '1px solid #dadce0', 
                    borderRadius: '4px',
                    outline: 'none'
                  }}
                />
                <input 
                  type="email" 
                  placeholder="username@gmail.com" 
                  value={customGoogleEmail}
                  onChange={(e) => setCustomGoogleEmail(e.target.value)}
                  style={{ 
                    padding: '8px 12px', 
                    fontSize: '0.8rem', 
                    border: '1px solid #dadce0', 
                    borderRadius: '4px',
                    outline: 'none'
                  }}
                />
                <button
                  type="button"
                  onClick={() => handleCustomGoogleSubmit()}
                  disabled={!customGoogleName.trim() || !customGoogleEmail.trim()}
                  className="btn btn-primary"
                  style={{ 
                    padding: '8px', 
                    fontSize: '0.8rem', 
                    backgroundColor: '#4285F4',
                    borderColor: '#4285F4',
                    cursor: (!customGoogleName.trim() || !customGoogleEmail.trim()) ? 'not-allowed' : 'pointer',
                    opacity: (!customGoogleName.trim() || !customGoogleEmail.trim()) ? 0.6 : 1
                  }}
                >
                  🚀 เข้าใช้งานด้วยบัญชีนี้
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsGoogleModalOpen(false)}
              style={{
                width: '100%',
                padding: '10px',
                border: 'none',
                backgroundColor: '#f1f3f4',
                color: '#5f6368',
                fontSize: '0.85rem',
                fontWeight: 700,
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              ยกเลิก (Cancel)
            </button>
          </div>
        </div>
      )}

      {/* One-time Phone Number Setup Modal */}
      {showPhonePrompt && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          backgroundColor: 'rgba(0,0,0,0.6)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 99999,
          padding: '20px'
        }}>
          <div className="card" style={{
            width: '100%',
            maxWidth: '380px',
            backgroundColor: 'white',
            padding: '28px 24px',
            borderRadius: '8px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.2)',
            margin: 0,
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '32px', marginBottom: '12px' }}>📱</div>
            <h3 style={{ color: 'var(--brown)', fontWeight: 700, fontSize: '1.2rem', marginBottom: '8px' }}>
              ระบุเบอร์โทรศัพท์ (One-time Setup)
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '20px', lineHeight: 1.4 }}>
              ยินดีต้อนรับครับ! กรุณาระบุเบอร์โทรศัพท์มือถือของคุณ เพื่อใช้สำหรับการติดต่อและยืนยันการรับสินค้าที่หน้าร้าน
            </p>

            <form onSubmit={handlePhoneSubmit}>
              <input
                type="tel"
                placeholder="เช่น 0891234567"
                value={tempPhone}
                onChange={(e) => setTempPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={11}
                style={{
                  width: '100%',
                  padding: '12px',
                  fontSize: '0.95rem',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  marginBottom: '16px',
                  textAlign: 'center',
                  outline: 'none'
                }}
                required
              />

              <button 
                type="submit" 
                className="btn btn-primary"
                style={{ width: '100%', padding: '12px', fontWeight: 700 }}
              >
                บันทึกและเข้าใช้งานระบบ
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
