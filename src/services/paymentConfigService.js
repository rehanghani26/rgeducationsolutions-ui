import api from './api.js';
import { PAYMENT_CONFIG_URLS } from '../constants/urls.js';

export async function getPaymentConfigWorkspace(sessionId = '', options = {}) {
  const params = sessionId ? { sessionId } : undefined;
  const response = await api.get(PAYMENT_CONFIG_URLS.WORKSPACE, {
    params,
    signal: options.signal,
  });
  return response.data?.data || response.data;
}

export async function saveGlobalPaymentPolicies(payload) {
  const response = await api.put(PAYMENT_CONFIG_URLS.GLOBAL, payload);
  return response.data?.data || response.data;
}

export async function saveClassFeeStructure(payload) {
  const response = await api.put(PAYMENT_CONFIG_URLS.SCHOOL_FEES, payload);
  return response.data?.data || response.data;
}

export async function bulkApplyClassFeeStructure(payload) {
  const response = await api.post(PAYMENT_CONFIG_URLS.SCHOOL_FEES_BULK, payload);
  return response.data?.data || response.data;
}

export async function saveTransportFeeConfig(payload) {
  const response = await api.put(PAYMENT_CONFIG_URLS.TRANSPORT, payload);
  return response.data?.data || response.data;
}

export async function simulateTransportFare(payload) {
  const response = await api.post(PAYMENT_CONFIG_URLS.TRANSPORT_SIMULATE, payload);
  return response.data?.data?.simulation || response.data?.simulation || response.data;
}

export async function saveHostelFeeConfig(payload) {
  const response = await api.put(PAYMENT_CONFIG_URLS.HOSTEL, payload);
  return response.data?.data || response.data;
}

export async function createFeeHead(payload) {
  const response = await api.post(PAYMENT_CONFIG_URLS.FEE_HEADS, payload);
  return response.data?.data || response.data;
}

export async function updateFeeHead(id, payload) {
  const response = await api.put(PAYMENT_CONFIG_URLS.FEE_HEAD_BY_ID(id), payload);
  return response.data?.data || response.data;
}

export async function deleteFeeHead(id) {
  const response = await api.delete(PAYMENT_CONFIG_URLS.FEE_HEAD_BY_ID(id));
  return response.data?.data || response.data;
}

export async function clonePaymentConfiguration(payload) {
  const response = await api.post(PAYMENT_CONFIG_URLS.CLONE, payload);
  return response.data?.data || response.data;
}

const paymentConfigService = {
  getWorkspace: getPaymentConfigWorkspace,
  saveGlobalPolicies: saveGlobalPaymentPolicies,
  saveClassStructure: saveClassFeeStructure,
  bulkApplyClassStructure: bulkApplyClassFeeStructure,
  saveTransportConfig: saveTransportFeeConfig,
  simulateTransportFare,
  saveHostelConfig: saveHostelFeeConfig,
  createFeeHead,
  updateFeeHead,
  deleteFeeHead,
  cloneFromSession: clonePaymentConfiguration,
};

export default paymentConfigService;
