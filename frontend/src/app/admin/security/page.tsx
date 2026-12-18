import StaffMfa from '@/components/StaffMfa';
import {accountData} from '@/lib/reader-account';
import AdminIcon from '@/components/AdminIcon';
import {redirect} from 'next/navigation';
import {staffRead} from '@/lib/staff-server';
export default async function Page() {
  const context=await staffRead<{passwordOnlyAdmin:boolean}>('context');
  if(context.passwordOnlyAdmin)redirect('/admin');
  const {csrfToken}=await accountData<{csrfToken:string}>('/me','/admin/security');
  return <div className="admin-security-layout"><section className="admin-security-card"><header className="admin-section-heading"><span className="admin-section-icon"><AdminIcon name="shield"/></span><div><h2>Account security</h2><p>Verify a fresh authenticator or backup code before sensitive account actions.</p></div></header><StaffMfa csrf={csrfToken} target="/admin/security"/></section><aside className="admin-help-card"><AdminIcon name="shield" size={24}/><h3>Protect your workspace</h3><p>Use your authenticator for a fresh verification. Backup codes are single use.</p><ul><li>Keep backup codes in a secure place.</li><li>Never share your verification code.</li><li>Return here when a sensitive action asks for fresh verification.</li></ul></aside></div>;
}
