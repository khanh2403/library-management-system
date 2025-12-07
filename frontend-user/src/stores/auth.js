import { defineStore } from "pinia";
import axios from "axios";

const API_BASE_URL = "/api";

// Configure axios defaults
axios.defaults.baseURL = API_BASE_URL;

export const useAuthStore = defineStore("auth", {
  state: () => ({
    user: null,
    token: localStorage.getItem("token"),
    isAuthenticated: false,
  }),

  actions: {
    async login(credentials) {
      try {
        const response = await axios.post("/auth/user/login", credentials);
        const { token, user } = response.data;

        this.token = token;
        this.user = user;
        this.isAuthenticated = true;

        localStorage.setItem("token", token);
        axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;

        return { success: true };
      } catch (error) {
        return {
          success: false,
          error: error.response?.data?.error || "Đăng nhập thất bại",
        };
      }
    },

    async register(userData) {
      try {
        const response = await axios.post("/auth/user/register", userData);
        const { token, user } = response.data;

        this.token = token;
        this.user = user;
        this.isAuthenticated = true;

        localStorage.setItem("token", token);
        axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;

        return { success: true };
      } catch (error) {
        console.error("Register error:", error);
        let errorMessage = "Đăng ký thất bại";

        if (error.response?.data?.errors) {
          // Validation errors from express-validator
          errorMessage = error.response.data.errors
            .map((e) => e.msg)
            .join(", ");
        } else if (error.response?.data?.error) {
          errorMessage = error.response.data.error;
        } else if (error.message) {
          errorMessage = error.message;
        }

        return {
          success: false,
          error: errorMessage,
        };
      }
    },

    logout() {
      this.user = null;
      this.token = null;
      this.isAuthenticated = false;

      localStorage.removeItem("token");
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
