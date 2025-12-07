import { defineStore } from "pinia";
import axios from "axios";

const API_BASE_URL = "/api";

// Configure axios defaults
axios.defaults.baseURL = API_BASE_URL;

export const useAuthStore = defineStore("auth", {
  state: () => ({
    user: null,
    token: localStorage.getItem("admin_token"),
    isAuthenticated: false,
  }),

  actions: {
    async login(credentials) {
      try {
        const response = await axios.post("/auth/admin/login", {
          MSNV: credentials.MSNV,
          password: credentials.password,
        });
        const { token, user } = response.data;

        this.token = token;
        this.user = user;
        this.isAuthenticated = true;

        localStorage.setItem("admin_token", token);
        axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;

        return { success: true };
      } catch (error) {
        return {
          success: false,
          error: error.response?.data?.error || "Đăng nhập thất bại",
        };
      }
    },

    logout() {
      this.user = null;
      this.token = null;
      this.isAuthenticated = false;

      localStorage.removeItem("admin_token");
      delete axios.defaults.headers.common["Authorization"];
    },

    async checkAuth() {
      if (!this.token) {
        return false;
      }

      try {
        axios.defaults.headers.common["Authorization"] = `Bearer ${this.token}`;
        const response = await axios.get("/users/profile");

        this.user = response.data;
        this.isAuthenticated = true;
        return true;
      } catch (error) {
        this.logout();
        return false;
      }
    },

    async updateProfile(profileData) {
      try {
        const response = await axios.put("/users/profile", profileData);
        this.user = response.data;
        return { success: true };
      } catch (error) {
        return {
          success: false,
          error: error.response?.data?.error || "Cập nhật thất bại",
        };
      }
    },
  },
});
