import api from './api.js';

export const roleAccessService = {
  async getRolePermissions(options) {
    return (await api.get('/role-access', options)).data.data;
  },
  async getMyPermissions(options) {
    return (await api.get('/role-access/my', options)).data.data;
  },
  async createRole(name) {
    return (await api.post('/role-access', { name })).data.data;
  },
  async updateRolePermissions(role, policy) {
    return (await api.put(`/role-access/${encodeURIComponent(role)}`, policy)).data.data;
  },
  async resetRolePermissions(role) {
    return (await api.post(`/role-access/reset/${encodeURIComponent(role)}`)).data.data;
  },
};

export default roleAccessService;
