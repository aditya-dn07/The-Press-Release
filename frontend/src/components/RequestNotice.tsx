import type { ReactNode } from 'react';
import PublicPage from './PublicPage';
import { PublicApiError } from '@/lib/public-api';
import { StaffReadError } from '@/lib/staff-server';
import { rateLimitMessage } from '@/lib/retry-after';

function RequestNotice({ staff = false, status, retryAfter }: { staff?: boolean; status: number; retryAfter?: number }) {
  return <section role="alert" className={staff ? 'admin-panel-error' : 'notice'}>
    <div><h2>{status === 429 ? 'Too many requests' : 'Workspace temporarily unavailable'}</h2>
      <p>{status === 429 ? rateLimitMessage(retryAfter) : 'The request could not be completed. Please try again.'}</p></div>
    <a className="submit-link" href="">Try again</a>
  </section>;
}

export function withStaffRead<Props extends unknown[]>(render: (...args: Props) => ReactNode | Promise<ReactNode>) {
  return async (...args: Props) => {
    try { return await render(...args); }
    catch (error) {
      if (!(error instanceof StaffReadError)) throw error;
      return <RequestNotice staff status={error.status} retryAfter={error.retryAfter}/>;
    }
  };
}

export function withPublicRateLimit<Props extends unknown[]>(render: (...args: Props) => Promise<ReactNode>, insidePage = false) {
  return async (...args: Props) => {
    try { return await render(...args); }
    catch (error) {
      if (!(error instanceof PublicApiError) || error.status !== 429) throw error;
      const notice=<><meta name="robots" content="noindex"/><RequestNotice status={error.status} retryAfter={error.retryAfter}/></>;
      return insidePage?notice:<PublicPage title="Please try again shortly">{notice}</PublicPage>;
    }
  };
}
