<template>
  <div id="app">
    <nav class="navbar">
      <div class="container">
        <div class="nav-brand">
          <router-link to="/" class="brand-link">
            📚 Thư Viện
          </router-link>
        </div>
        <div class="nav-links">
          <router-link to="/books" class="nav-link">Tìm Sách</router-link>
          <template v-if="isAuthenticated">
            <router-link to="/my-books" class="nav-link">Sách Của Tôi</router-link>
            <router-link to="/profile" class="nav-link">Hồ Sơ</router-link>
            <button @click="logout" class="nav-link logout-btn">Đăng Xuất</button>
          </template>
          <template v-else>
            <router-link to="/login" class="nav-link">Đăng Nhập</router-link>
            <router-link to="/register" class="nav-link">Đăng Ký</router-link>
          </template>
        </div>
      </div>
    </nav>

    <main class="main-content">
      <router-view />
    </main>

    <footer class="footer">
      <div class="container">
        <p>&copy; 2025 Hệ Thống Quản Lý Thư Viện - Dành cho Độc Giả</p>
      </div>
    </footer>
  </div>
</template>

<script>
import { computed } from 'vue'
import { useAuthStore } from './stores/auth'
import { useRouter } from 'vue-router'

export default {
  name: 'App',
  setup() {
    const authStore = useAuthStore()
    const router = useRouter()

    const isAuthenticated = computed(() => authStore.isAuthenticated)

    const logout = () => {
      authStore.logout()
      router.push('/login')
    }

    return {
      isAuthenticated,
      logout
    }
  }
}
</script>

<style scoped>
.navbar {
  background-color: #007bff;
  padding: 1rem 0;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.navbar .container {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.brand-link {
  color: white;
  text-decoration: none;
  font-size: 1.5rem;
  font-weight: bold;
}

.nav-links {
  display: flex;
  gap: 1rem;
  align-items: center;
}

.nav-link {
  color: white;
  text-decoration: none;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  transition: background-color 0.3s;
}

.nav-link:hover,
.router-link-active {
  background-color: rgba(255, 255, 255, 0.1);
}

.logout-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 14px;
}

.main-content {
  min-height: calc(100vh - 140px);
  padding: 2rem 0;
}

.footer {
  background-color: #6c757d;
  color: white;
  text-align: center;
  padding: 1rem 0;
  margin-top: 2rem;
}
</style>