<template>
  <div id="app">
    <nav class="navbar" v-if="isAuthenticated">
      <div class="container">
        <div class="nav-brand">
          <router-link to="/" class="brand-link">
            📊 Quản Trị Thư Viện
          </router-link>
        </div>
        <div class="nav-links">
          <router-link to="/" class="nav-link">Trang Chủ</router-link>
          <router-link to="/books" class="nav-link">Quản Lý Sách</router-link>
          <router-link to="/borrowing" class="nav-link">Mượn Sách</router-link>
          <router-link to="/users" class="nav-link">Độc Giả</router-link>
          <router-link to="/publishers" class="nav-link">Nhà XB</router-link>
          <div class="user-menu">
            <span class="user-name">{{ user?.HoTenNV }}</span>
            <button @click="logout" class="logout-btn">Đăng Xuất</button>
          </div>
        </div>
      </div>
    </nav>

    <main class="main-content" :class="{ 'no-nav': !isAuthenticated }">
      <router-view />
    </main>

    <footer class="footer" v-if="isAuthenticated">
      <div class="container">
        <p>&copy; 2025 Hệ Thống Quản Lý Thư Viện - Quản Trị Viên</p>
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
    const user = computed(() => authStore.user)

    const logout = () => {
      authStore.logout()
      router.push('/login')
    }

    return {
      isAuthenticated,
      user,
      logout
    }
  }
}
</script>

<style scoped>
.navbar {
  background-color: #6c757d;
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

.user-menu {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-left: 1rem;
  padding-left: 1rem;
  border-left: 1px solid rgba(255, 255, 255, 0.3);
}

.user-name {
  color: white;
  font-weight: 500;
}

.logout-btn {
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.3);
  color: white;
  padding: 0.4rem 0.8rem;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.3s;
  font-size: 14px;
}

.logout-btn:hover {
  background: rgba(255, 255, 255, 0.2);
}

.main-content {
  min-height: calc(100vh - 140px);
  padding: 2rem 0;
}

.main-content.no-nav {
  min-height: 100vh;
  padding: 0;
}

.footer {
  background-color: #495057;
  color: white;
  text-align: center;
  padding: 1rem 0;
  margin-top: 2rem;
}

@media (max-width: 768px) {
  .navbar .container {
    flex-direction: column;
    gap: 1rem;
  }
  
  .nav-links {
    flex-wrap: wrap;
    justify-content: center;
  }
  
  .user-menu {
    margin-left: 0;
    padding-left: 0;
    border-left: none;
    border-top: 1px solid rgba(255, 255, 255, 0.3);
    padding-top: 1rem;
  }
}
</style>