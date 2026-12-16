import { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { checkSubscription, prepareCheckout } from '../services/subscriptionService.js';
import { logoutUser } from '../store/slices/authSlice.js';
import { fetchRolePermissions } from '../store/slices/roleAccessSlice.js';
import { formatCurrency, formatDateTime } from '../utils/formatters.js';
import Button from './ui/Button.jsx';
import { Input } from './ui/FormControls.jsx';
import Modal from './ui/Modal.jsx';

function SubscriptionGate({ subscription }) {
  const { amount, canRenew, expiresAt, hasAccess, history, mode, pending, resumable, status, termDays } = subscription;
  const { token, user } = useSelector(state => state.auth);
  const dispatch = useDispatch();
  const [phone, setPhone] = useState(() => String(user?.phone || user?.mobile || '').replace(/\D/g, '').slice(-10));
  const [isOpen, setOpen] = useState(false);
  const [isBusy, setBusy] = useState(false);
  const [checkoutUrl, setCheckoutUrl] = useState('');
  const [message, setMessage] = useState('');
  const checking = useRef(false);

  const refresh = useCallback(() => dispatch(fetchRolePermissions({ token, force: true })), [dispatch, token]);

  const checkPayment = useCallback(async (manual = false) => {
    if (checking.current) return;
    checking.current = true;
    if (manual) setBusy(true);
    try {
      const latest = await checkSubscription();
      if (!latest.pending) setCheckoutUrl('');
      if (manual) setMessage(latest.pending ? 'Awaiting payment confirmation. If already charged, check again before retrying.' : '');
      if (latest.status !== status || latest.pending !== pending || manual) await refresh();
    } catch (error) {
      if (manual) setMessage(error.response?.data?.message || 'Unable to check payment. Try again shortly.');
    } finally {
      checking.current = false;
      if (manual) setBusy(false);
    }
  }, [pending, refresh, status]);

  useEffect(() => {
    const open = () => setOpen(true);
    window.addEventListener('account:subscription', open);
    return () => window.removeEventListener('account:subscription', open);
  }, []);

  useEffect(() => {
    if (!resumable && !checkoutUrl) return undefined;
    const check = () => { if (!document.hidden) checkPayment(); };
    const timer = window.setInterval(check, 15000);
    window.addEventListener('focus', check);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', check);
    };
  }, [resumable, checkoutUrl, checkPayment]);

  const reminderKey = 'subscription-reminder-' + user?.schoolId + '-' + (user?._id || user?.id) + '-' + expiresAt;
  const shouldRemind = status === 'expiring' && !sessionStorage.getItem(reminderKey);

  function dismiss() {
    if (shouldRemind) sessionStorage.setItem(reminderKey, 'seen');
    setOpen(false);
  }

  async function handleSubscribe() {
    setBusy(true);
    setMessage('');
    const popup = window.open('about:blank', '_blank');
    if (popup) popup.opener = null;
    try {
      const result = await prepareCheckout(subscription, phone);
      if (result.checkoutUrl) {
        setCheckoutUrl(result.checkoutUrl);
        if (popup) popup.location.replace(result.checkoutUrl);
      } else {
        popup?.close();
        setMessage('Checkout status updated. Please review your subscription.');
      }
      await refresh();
    } catch (error) {
      popup?.close();
      setMessage(error.response?.data?.message || 'Checkout could not start. Please try again.');
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  const open = !hasAccess || shouldRemind || isOpen;
  const title = hasAccess ? 'My subscription' : status === 'expired' ? 'Renew your subscription' : 'Subscribe to continue';
  const price = formatCurrency(amount);
  const canSubscribe = resumable || /^\d{10}$/.test(phone);
  const action = resumable ? 'Resume checkout' : hasAccess ? 'Renew now' : 'Subscribe now';
  const label = hasAccess ? 'Access until ' : 'Expired on ';
  const account = user?.name || user?.username;
  const validity = expiresAt && label + formatDateTime(expiresAt);
  const paymentRows = history.map(item => ({
    ...item, date: formatDateTime(item.paidAt || item.createdAt), price: formatCurrency(item.amount),
  }));
  if (!open) return null;

  return (
    <Modal open size="sm" title={title} subtitle={account} showCloseButton={hasAccess}
      onClose={hasAccess ? dismiss : undefined} closeOnOverlayClick={hasAccess} closeOnEsc={hasAccess} zIndex="z-[1100]">
      <div className="space-y-4 text-sm text-slate-700 dark:text-slate-200">
        {validity && <p className="font-semibold">{validity}</p>}
        {canRenew && <>
          <div className="rounded-xl bg-orange-500/10 p-4">
            <p className="text-lg font-bold">{price} for {termDays} days</p>
            <p className="mt-1">Prepaid access to your school account. No automatic renewal.</p>
            {hasAccess && <p>Your new term starts after your current term ends.</p>}
            {mode === 'sandbox' && <p className="mt-1 font-semibold">Test checkout · No real charge</p>}
          </div>
          {!resumable && <Input label="Mobile number for checkout" type="tel" inputMode="numeric" autoComplete="tel"
            value={phone} maxLength={10} disabled={isBusy} onChange={event => setPhone(event.target.value.replace(/\D/g, ''))} />}
          <p>Complete payment in the checkout tab, then return here. Access updates after confirmation.</p>
          {checkoutUrl && <a href={checkoutUrl} target="_blank" rel="noopener noreferrer" className="font-semibold underline">Open checkout in a new tab</a>}
          {message && <p role="status">{message}</p>}
          <div className="flex flex-wrap gap-2">
            <Button disabled={!canSubscribe || isBusy} onClick={handleSubscribe}>{action}</Button>
            <Button variant="secondary" disabled={isBusy} onClick={() => checkPayment(true)}>Check payment</Button>
          </div>
        </>}
        {paymentRows.length > 0 && <details>
          <summary className="cursor-pointer font-semibold">Subscription history</summary>
          {paymentRows.map(row => <div key={row.orderId} className="mt-2 border-t pt-2 text-xs">
            <p className="font-bold capitalize">{row.status} · {row.price} · {row.termDays} days</p>
            <p>{row.date}</p><p className="break-all">{row.paymentId || row.orderId}</p>
          </div>)}
        </details>}
        {hasAccess ? <Button variant="secondary" onClick={dismiss}>Continue to school</Button>
          : <Button variant="secondary" onClick={() => dispatch(logoutUser())}>Sign out</Button>}
      </div>
    </Modal>
  );
}

export default SubscriptionGate;
