import PropTypes from 'prop-types';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import api from '../../../services/api.js';

const BirthdayContext = createContext(null);

export function BirthdayProvider({ children }) {
  const user = useSelector((state) => state.auth?.user);
  const userScope = user ? [user.schoolId, user._id || user.id, user.role].filter(Boolean).join(':') : '';

  const [data, setData] = useState(null);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const [sendingKey, setSendingKey] = useState('');
  const [isSendingAll, setSendingAll] = useState(false);

  const reload = useCallback(() => {
    setVersion((current) => current + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    api
      .get('/dashboard/birthdays', { params: { days: 30 }, signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        setData(response.data?.data || null);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(err.response?.data?.message || err.message || 'Unable to load birthdays.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [userScope, version]);

  const sendWish = useCallback(
    async (personKey) => {
      if (!personKey || sendingKey || isSendingAll) return false;
      setSendingKey(personKey);
      try {
        const response = await api.post('/dashboard/birthdays/send-wishes', { personKey });
        toast.success(response.data?.message || 'Birthday wish email sent.');
        reload();
        return true;
      } catch (err) {
        toast.error(err.response?.data?.message || err.message || 'Unable to send birthday wish.');
        return false;
      } finally {
        setSendingKey('');
      }
    },
    [sendingKey, isSendingAll, reload]
  );

  const sendAllWishes = useCallback(async () => {
    if (sendingKey || isSendingAll) return false;
    setSendingAll(true);
    try {
      const response = await api.post('/dashboard/birthdays/send-wishes', {});
      toast.success(response.data?.message || 'Processed today’s birthday wishes.');
      reload();
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Unable to send birthday wishes.');
      return false;
    } finally {
      setSendingAll(false);
    }
  }, [sendingKey, isSendingAll, reload]);

  const value = useMemo(
    () => ({
      data,
      loading: isLoading,
      error,
      reload,
      sendingKey,
      isSendingAll,
      sendWish,
      sendAllWishes,
    }),
    [data, isLoading, error, reload, sendingKey, isSendingAll, sendWish, sendAllWishes]
  );

  return <BirthdayContext.Provider value={value}>{children}</BirthdayContext.Provider>;
}

BirthdayProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

export function useBirthdays() {
  const ctx = useContext(BirthdayContext);
  if (ctx) return ctx;
  return {
    data: null,
    loading: false,
    error: '',
    reload: () => {},
    sendingKey: '',
    isSendingAll: false,
    sendWish: async () => false,
    sendAllWishes: async () => false,
  };
}
