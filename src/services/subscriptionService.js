import api from './api.js';

export async function prepareCheckout({ amount, termDays }, phone) {
  return (await api.post('/subscriptions/order', { amount, termDays, phone }, { localErrorUi: true })).data.data;
}

export async function checkSubscription() {
  return (await api.post('/subscriptions/check', {}, { localErrorUi: true })).data.data;
}
