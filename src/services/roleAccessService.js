import api from './api.js';

export const roleAccessService = {
  async getRolePermissions() {
    return (await api.get('/role-access')).data.data;
  },
  async getMyPermissions() {
    return (await api.get('/role-access/my')).data.data;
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
