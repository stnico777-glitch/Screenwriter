import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { register, login, loginAsGuest } from '../services/authService';
import { getSportsThemeColors, sportsTheme } from '../utils/sportsTheme';

const Login: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const colors = getSportsThemeColors('light');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      const response = isLogin
        ? await login({ email: email || username, password, username }) // Use email for Supabase, username for mock
        : await register({ username, email, password });

      localStorage.setItem('token', response.token);
      localStorage.setItem('user', JSON.stringify(response.user));
      navigate('/projects');
    } catch (err) {
      const error = err as Error & { response?: { data?: { error?: string } } };
      setError(error.response?.data?.error || error.message || 'An error occurred');
    }
  };

  const handleGuestLogin = async () => {
    setError('');
    try {
      const response = await loginAsGuest();
      localStorage.setItem('token', response.token);
      localStorage.setItem('user', JSON.stringify(response.user));
      navigate('/projects');
    } catch (err) {
      const error = err as Error;
      console.error('Guest login error:', error);
      setError(error.message || 'Failed to continue as guest. Check browser console for details.');
    }
  };

  return (
    <div style={{ 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      minHeight: '100vh',
      backgroundColor: colors.bg
    }}>
      <div style={{
        backgroundColor: colors.cardBg,
        padding: '3rem',
        borderRadius: '8px',
        border: `1px solid ${colors.border}`,
        width: '100%',
        maxWidth: '450px'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h1 style={{ 
            margin: 0, 
            fontSize: '32px', 
            fontWeight: sportsTheme.typography.header.fontWeight,
            letterSpacing: sportsTheme.typography.header.letterSpacing,
            color: colors.text,
            fontFamily: sportsTheme.typography.header.fontFamily,
            textTransform: 'uppercase'
          }}>
            Screenwriter
          </h1>
          <p style={{ 
            margin: '0.5rem 0 0 0', 
            color: colors.textMuted,
            fontFamily: sportsTheme.typography.body.fontFamily,
            fontSize: '14px'
          }}>
            Professional Screenplay Writing Tool
          </p>
        </div>
        <h2 style={{ 
          marginTop: 0, 
          marginBottom: '1.5rem',
          fontSize: '24px',
          fontWeight: sportsTheme.typography.header.fontWeight,
          letterSpacing: sportsTheme.typography.header.letterSpacing,
          color: colors.text,
          fontFamily: sportsTheme.typography.header.fontFamily,
          textTransform: 'uppercase'
        }}>
          {isLogin ? 'Login' : 'Create Account'}
        </h2>
        {error && (
          <div style={{
            padding: '0.75rem',
            backgroundColor: colors.warning,
            border: `1px solid ${colors.warning}`,
            color: colors.text,
            borderRadius: '4px',
            marginBottom: '1rem',
            fontFamily: sportsTheme.typography.body.fontFamily,
            fontSize: '14px',
            fontWeight: '600',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <div style={{ marginBottom: '1rem' }}>
              <input
                type="text"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: `1px solid ${colors.border}`,
                  borderRadius: '4px',
                  backgroundColor: colors.bg,
                  color: colors.text,
                  fontFamily: sportsTheme.typography.body.fontFamily,
                  fontSize: '14px',
                  outline: 'none'
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = colors.active;
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = colors.border;
                }}
              />
            </div>
          )}
          <div style={{ marginBottom: '1rem' }}>
            <input
              type={isLogin ? "email" : "email"}
              placeholder={isLogin ? "Email" : "Email"}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '0.75rem',
                border: `1px solid ${colors.border}`,
                borderRadius: '4px',
                backgroundColor: colors.bg,
                color: colors.text,
                fontFamily: sportsTheme.typography.body.fontFamily,
                fontSize: '14px',
                outline: 'none'
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = colors.active;
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = colors.border;
              }}
            />
          </div>
          <div style={{ marginBottom: '1rem' }}>
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '0.75rem',
                border: `1px solid ${colors.border}`,
                borderRadius: '4px',
                backgroundColor: colors.bg,
                color: colors.text,
                fontFamily: sportsTheme.typography.body.fontFamily,
                fontSize: '14px',
                outline: 'none'
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = colors.active;
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = colors.border;
              }}
            />
          </div>
          <button
            type="submit"
            style={{
              width: '100%',
              padding: '0.875rem',
              backgroundColor: 'transparent',
              color: colors.text,
              border: `1px solid ${colors.border}`,
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: 700,
              fontFamily: sportsTheme.typography.header.fontFamily,
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              transition: 'all 0.2s',
              marginTop: '0.5rem'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = colors.hover;
              e.currentTarget.style.borderColor = colors.active;
              e.currentTarget.style.color = colors.active;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
              e.currentTarget.style.borderColor = colors.border;
              e.currentTarget.style.color = colors.text;
            }}
          >
            {isLogin ? 'Login' : 'Register'}
          </button>
        </form>
        <p style={{ 
          textAlign: 'center', 
          marginTop: '1rem',
          color: colors.textMuted,
          fontFamily: sportsTheme.typography.body.fontFamily,
          fontSize: '14px'
        }}>
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <button
            onClick={() => setIsLogin(!isLogin)}
            style={{
              background: 'none',
              border: 'none',
              color: colors.active,
              cursor: 'pointer',
              textDecoration: 'underline',
              fontFamily: sportsTheme.typography.body.fontFamily,
              fontSize: '14px',
              fontWeight: 600
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = colors.active;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = colors.active;
            }}
          >
            {isLogin ? 'Register' : 'Login'}
          </button>
        </p>
        <div style={{
          marginTop: '1.5rem',
          paddingTop: '1.5rem',
          borderTop: `1px solid ${colors.border}`,
          textAlign: 'center'
        }}>
          <p style={{ 
            margin: '0 0 0.75rem 0', 
            color: colors.textMuted, 
            fontSize: '14px',
            fontFamily: sportsTheme.typography.body.fontFamily
          }}>
            Or continue without an account
          </p>
          <button
            onClick={handleGuestLogin}
            style={{
              width: '100%',
              padding: '0.875rem',
              backgroundColor: 'transparent',
              color: colors.text,
              border: `1px solid ${colors.border}`,
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: 700,
              fontFamily: sportsTheme.typography.header.fontFamily,
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = colors.hover;
              e.currentTarget.style.borderColor = colors.active;
              e.currentTarget.style.color = colors.active;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
              e.currentTarget.style.borderColor = colors.border;
              e.currentTarget.style.color = colors.text;
            }}
          >
            Continue as Guest
          </button>
          <p style={{ 
            margin: '0.75rem 0 0 0', 
            color: colors.textMuted, 
            fontSize: '12px',
            fontStyle: 'italic',
            fontFamily: sportsTheme.typography.body.fontFamily
          }}>
            Note: Guest data is stored locally and will be lost when you clear your browser data
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;

