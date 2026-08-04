import { escapeHtml } from "./utils.js";
import { signInWithGoogle, signOutUser } from "./firebase.js";

/**
 * UserAuth Component
 * React-compatible UI component for handling Firebase authentication state,
 * toggling between 'Login' and 'Logout' buttons based on auth state,
 * and displaying current user profile information in the navigation bar.
 */
export function UserAuth(state) {
  if (state.authLoading) {
    return `
      <div class="user-auth-container" style="display: flex; align-items: center; gap: 0.5rem; background: var(--panel); padding: 0.25rem 0.75rem; border-radius: 99px; border: 1px solid var(--border); font-size: 0.8rem; opacity: 0.8;">
        <div class="spinner-nano" style="width: 12px; height: 12px; border: 2px solid var(--border); border-top-color: var(--accent); border-radius: 50%; animation: spin 1s linear infinite;"></div>
        <span style="color: var(--text-muted); font-weight: 500;">Checking Auth...</span>
      </div>
    `;
  }

  if (state.user) {
    const initials = state.user.displayName
      ? state.user.displayName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)
      : (state.user.email ? state.user.email.slice(0, 2).toUpperCase() : "US");
    
    const photo = state.user.photoURL
      ? `<img src="${escapeHtml(state.user.photoURL)}" alt="Avatar" style="width: 26px; height: 26px; border-radius: 50%; object-fit: cover; border: 1px solid rgba(255,255,255,0.1);" />`
      : `<div class="avatar-badge" style="width: 26px; height: 26px; font-size: 0.75rem; margin: 0; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #3b82f6, #8b5cf6); color: #fff; font-weight: 600; border-radius: 50%;">${initials}</div>`;

    const verifiedIcon = state.user.emailVerified
      ? `<span title="Verified Email" style="color: #10b981; font-size: 0.75rem; display: flex; align-items: center;">✓</span>`
      : "";

    return `
      <div class="user-auth-bar" style="display: flex; align-items: center; gap: 0.6rem; background: rgba(15, 23, 42, 0.6); padding: 0.2rem 0.2rem 0.2rem 0.4rem; border-radius: 99px; border: 1px solid rgba(255,255,255,0.08); box-shadow: 0 2px 8px rgba(0,0,0,0.2);">
        <div style="cursor: pointer; display: flex; align-items: center; gap: 0.5rem;" data-action="toggle-profile-modal" title="Click to view full Firebase user profile">
          ${photo}
          <div style="display: flex; flex-direction: column; justify-content: center; line-height: 1.1;">
            <div style="display: flex; align-items: center; gap: 0.25rem;">
              <span style="color: #f8fafc; font-size: 0.8rem; font-weight: 600; max-width: 130px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                ${escapeHtml(state.user.displayName || state.user.email?.split('@')[0] || "User")}
              </span>
              ${verifiedIcon}
            </div>
            <span style="color: #94a3b8; font-size: 0.68rem; max-width: 130px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
              ${escapeHtml(state.user.email || "Authenticated")}
            </span>
          </div>
        </div>

        <button class="button button-nano" style="margin-left: 0.2rem; padding: 0.35rem 0.75rem; background: rgba(239, 68, 68, 0.15); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.3); border-radius: 99px; font-size: 0.75rem; font-weight: 600; cursor: pointer; transition: all 0.2s;" data-action="logout-firebase" title="Sign out of Firebase">
          Logout
        </button>
      </div>
    `;
  }

  return `
    <button class="button button-nano button-primary" style="display: flex; align-items: center; gap: 0.5rem; padding: 0.4rem 0.95rem; background: linear-gradient(135deg, #2563eb, #3b82f6); color: #fff; border: 1px solid rgba(255,255,255,0.15); border-radius: 99px; font-size: 0.8rem; cursor: pointer; font-weight: 600; box-shadow: 0 2px 6px rgba(37, 99, 235, 0.3); transition: all 0.2s;" data-action="login-google" title="Log in with Google Account">
      <svg style="width: 16px; height: 16px;" viewBox="0 0 24 24" fill="currentColor">
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
      </svg>
      Login
    </button>
  `;
}

export const renderAuthBar = UserAuth;

export function renderProfileModal(state) {
  if (!state.profileModalOpen || !state.user) return "";

  const user = state.user;
  const initials = user.displayName
    ? user.displayName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)
    : (user.email ? user.email.slice(0, 2).toUpperCase() : "US");

  const photo = user.photoURL
    ? `<img src="${escapeHtml(user.photoURL)}" alt="Avatar" style="width: 64px; height: 64px; border-radius: 50%; object-fit: cover; border: 2px solid #3b82f6; box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);" />`
    : `<div style="width: 64px; height: 64px; border-radius: 50%; background: linear-gradient(135deg, #3b82f6, #8b5cf6); color: #fff; font-size: 1.5rem; font-weight: 700; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);">${initials}</div>`;

  const createdAt = user.metadata?.creationTime ? new Date(user.metadata.creationTime).toLocaleString() : "N/A";
  const lastLogin = user.metadata?.lastSignInTime ? new Date(user.metadata.lastSignInTime).toLocaleString() : "N/A";

  return `
    <div class="command-palette-backdrop" style="display: flex; align-items: center; justify-content: center; z-index: 1000;" data-action="close-profile-modal">
      <div class="command-palette-modal" style="width: 100%; max-width: 480px; background: #0f172a; border: 1px solid #1e293b; border-radius: 16px; padding: 1.5rem; box-shadow: 0 20px 40px rgba(0,0,0,0.5);" onclick="event.stopPropagation()">
        
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1.2rem;">
          <div style="display: flex; align-items: center; gap: 1rem;">
            ${photo}
            <div>
              <h3 style="margin: 0; color: #f8fafc; font-size: 1.25rem; font-weight: 700; display: flex; align-items: center; gap: 0.4rem;">
                ${escapeHtml(user.displayName || "User Profile")}
                ${user.emailVerified ? '<span style="background: rgba(16, 185, 129, 0.15); color: #34d399; font-size: 0.7rem; padding: 0.15rem 0.5rem; border-radius: 99px; border: 1px solid rgba(16, 185, 129, 0.3); font-weight: 600;">Verified ✓</span>' : ''}
              </h3>
              <p style="margin: 0.2rem 0 0; color: #94a3b8; font-size: 0.9rem;">${escapeHtml(user.email || "")}</p>
            </div>
          </div>
          <button class="button button-nano" style="background: transparent; color: #94a3b8; border: none; font-size: 1.2rem; cursor: pointer; padding: 0.2rem;" data-action="close-profile-modal" title="Close modal">✕</button>
        </div>

        <div style="background: #1e293b; border-radius: 12px; padding: 1rem; margin-bottom: 1.25rem; border: 1px solid #334155;">
          <div style="font-size: 0.75rem; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.75rem;">Firebase Auth SDK Profile Details</div>
          
          <div style="display: grid; grid-template-columns: 130px 1fr; gap: 0.5rem; font-size: 0.85rem; margin-bottom: 0.5rem;">
            <span style="color: #64748b; font-weight: 500;">User UID:</span>
            <span style="color: #e2e8f0; font-family: monospace; font-size: 0.8rem; background: #0f172a; padding: 0.15rem 0.4rem; border-radius: 4px; overflow: hidden; text-overflow: ellipsis;" title="${escapeHtml(user.uid)}">${escapeHtml(user.uid)}</span>
          </div>

          <div style="display: grid; grid-template-columns: 130px 1fr; gap: 0.5rem; font-size: 0.85rem; margin-bottom: 0.5rem;">
            <span style="color: #64748b; font-weight: 500;">Auth Provider:</span>
            <span style="color: #38bdf8; font-weight: 500;">Google OAuth 2.0 (firebase.auth)</span>
          </div>

          <div style="display: grid; grid-template-columns: 130px 1fr; gap: 0.5rem; font-size: 0.85rem; margin-bottom: 0.5rem;">
            <span style="color: #64748b; font-weight: 500;">Account Created:</span>
            <span style="color: #cbd5e1;">${escapeHtml(createdAt)}</span>
          </div>

          <div style="display: grid; grid-template-columns: 130px 1fr; gap: 0.5rem; font-size: 0.85rem;">
            <span style="color: #64748b; font-weight: 500;">Last Sign In:</span>
            <span style="color: #cbd5e1;">${escapeHtml(lastLogin)}</span>
          </div>
        </div>

        <div style="display: flex; justify-content: flex-end; gap: 0.75rem;">
          <button class="button button-secondary" style="padding: 0.5rem 1rem;" data-action="close-profile-modal">Close</button>
          <button class="button" style="background: #ef4444; color: white; border: none; padding: 0.5rem 1rem; font-weight: 600;" data-action="logout-firebase">Logout of Firebase</button>
        </div>
      </div>
    </div>
  `;
}
